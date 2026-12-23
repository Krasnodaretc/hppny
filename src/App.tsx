import { useEffect, useLayoutEffect, useRef } from 'react'
import { Backdrop } from './components/Backdrop'
import { Garland } from './components/Garland'
import { Grain } from './components/Grain'
import { Scene } from './components/Scene'
import { ScreenSwitch } from './components/ScreenSwitch'
import { Weather } from './components/Weather'
import { quiz } from './content/quiz'
import { burst } from './lib/confetti'
import type { ParallaxController } from './lib/parallax'
import { startParallax } from './lib/parallax'
import type { Progress } from './lib/progress'
import { useProgress } from './lib/progress'
import { FinaleScreen } from './screens/FinaleScreen'
import { GateScreen } from './screens/GateScreen'
import { QuizScreen } from './screens/QuizScreen'

const QUESTION_COUNT = quiz.questions.length

type Stage = 'gate' | 'quiz' | 'finale'

function stageOf(progress: Progress): Stage {
  if (!progress.unlocked) return 'gate'
  if (progress.questionIndex < QUESTION_COUNT) return 'quiz'
  return 'finale'
}

export function App() {
  const { progress, unlock, advance, reset } = useProgress(QUESTION_COUNT)
  const resetChecked = useRef(false)
  const stageRef = useRef<HTMLElement>(null)
  const parallax = useRef<ParallaxController | null>(null)

  // ?reset в адресе — чтобы прогнать квест заново перед вручением.
  // useLayoutEffect, а не useEffect: иначе на кадр мелькнёт старый прогресс.
  useLayoutEffect(() => {
    if (resetChecked.current) return
    resetChecked.current = true
    if (!new URLSearchParams(window.location.search).has('reset')) return
    reset()
    // Убираем параметр из адреса: иначе случайный рефреш посреди квеста
    // сбросит прогресс ещё раз, а README советует открывать именно ?reset.
    window.history.replaceState({}, '', window.location.pathname)
  }, [reset])

  useEffect(() => {
    const root = stageRef.current
    if (root === null) return
    const controller = startParallax(root)
    parallax.current = controller
    return () => {
      controller.stop()
      parallax.current = null
    }
  }, [])

  function handleUnlock() {
    // Доступ к наклону на iOS спрашивают только по жесту пользователя.
    // Этот обработчик вызван из submit формы, значит жест ещё «горячий».
    void parallax.current?.requestTilt()
    unlock()
  }

  const stage = stageOf(progress)
  const question = quiz.questions[progress.questionIndex]

  function handleSolved() {
    // На последнем вопросе салют даёт сам финал — двойной залп ни к чему.
    if (progress.questionIndex + 1 < QUESTION_COUNT) burst('small')
    advance()
  }

  return (
    <main className="app" ref={stageRef}>
      <Backdrop />
      <Scene />
      <Weather />
      <Garland />
      <Grain />
      <ScreenSwitch screenKey={stage === 'quiz' ? `q${progress.questionIndex}` : stage}>
        {stage === 'gate' && (
          <GateScreen
            accept={[quiz.codeWord, ...(quiz.codeWordAccept ?? [])]}
            hints={quiz.codeWordHints}
            wrong={quiz.codeWordWrong}
            giveUpAfter={quiz.codeWordGiveUpAfter}
            onUnlock={handleUnlock}
          />
        )}
        {stage === 'quiz' && question !== undefined && (
          // key — чтобы каждый вопрос приходил с чистым состоянием, не полагаясь
          // на то, что обёртка с анимацией его перемонтирует.
          <QuizScreen
            key={question.id}
            question={question}
            index={progress.questionIndex}
            total={QUESTION_COUNT}
            onSolved={handleSolved}
          />
        )}
        {stage === 'finale' && <FinaleScreen finale={quiz.finale} />}
      </ScreenSwitch>
    </main>
  )
}

export default App
