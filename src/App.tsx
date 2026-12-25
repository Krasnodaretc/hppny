import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Backdrop } from './components/Backdrop'
import { Garland } from './components/Garland'
import { Grain } from './components/Grain'
import { Intro } from './components/Intro'
import { PhotoWall } from './components/PhotoWall'
import { Scene } from './components/Scene'
import { ScreenSwitch } from './components/ScreenSwitch'
import { Weather } from './components/Weather'
import { quiz } from './content/quiz'
import { burst } from './lib/confetti'
import type { ParallaxController } from './lib/parallax'
import { startParallax } from './lib/parallax'
import { useReaction } from './lib/reaction'
import type { Progress } from './lib/progress'
import { useProgress } from './lib/progress'
import { BriefScreen } from './screens/BriefScreen'
import { FinaleScreen } from './screens/FinaleScreen'
import { GateScreen } from './screens/GateScreen'
import { QuizScreen } from './screens/QuizScreen'

const QUESTION_COUNT = quiz.questions.length

/** Сколько комната отыгрывает ответ. */
const REACTION_MS = 900

/**
 * Свет комнаты от вопроса к вопросу: каждый шаг выводит вперёд своё
 * свечение, поэтому квест не стоит на месте даже визуально.
 */
const MOODS = [
  { gold: 1, pine: 0.45, berry: 0.4, frost: 0.55 },
  { gold: 0.55, pine: 0.4, berry: 1, frost: 0.45 },
  { gold: 0.7, pine: 1, berry: 0.4, frost: 0.5 },
  { gold: 0.5, pine: 0.45, berry: 0.6, frost: 1 },
  { gold: 1, pine: 0.5, berry: 0.7, frost: 0.4 },
  { gold: 0.6, pine: 0.8, berry: 1, frost: 0.5 },
  { gold: 1, pine: 0.7, berry: 0.9, frost: 0.8 },
]

function moodFor(index: number) {
  return MOODS[Math.min(index, MOODS.length - 1)] ?? MOODS[0]
}

type Stage = 'gate' | 'brief' | 'quiz' | 'finale'

function stageOf(progress: Progress, briefed: boolean): Stage {
  if (!progress.unlocked) return 'gate'
  // Разминка — только на входе в квест. Кто уже отвечал, после рефреша
  // возвращается сразу к вопросу, а не читает правила заново.
  if (!briefed && progress.questionIndex === 0) return 'brief'
  if (progress.questionIndex < QUESTION_COUNT) return 'quiz'
  return 'finale'
}

export function App() {
  const { progress, unlock, advance, reset } = useProgress(QUESTION_COUNT)
  const resetChecked = useRef(false)
  const stageRef = useRef<HTMLElement>(null)
  // Вступление играет только когда квест открывают с начала. useState с
  // ленивой инициализацией, а не ref: значение берётся один раз, но читать
  // его во время рендера при этом законно.
  const [showIntro] = useState(() => !progress.unlocked)
  const [briefed, setBriefed] = useState(false)
  const { reaction, fire } = useReaction(REACTION_MS)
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

  // Доступ к наклону на iOS спрашивают только в ответ на жест. Ловим
  // самое первое касание страницы, чтобы системное окно всплыло один раз
  // и как можно раньше, а не посреди квеста.
  useEffect(() => {
    function askOnce() {
      void parallax.current?.requestTilt()
    }
    window.addEventListener('pointerdown', askOnce, { once: true })
    return () => window.removeEventListener('pointerdown', askOnce)
  }, [])

  const stage = stageOf(progress, briefed)
  const question = quiz.questions[progress.questionIndex]

  function handleSolved() {
    // На последнем вопросе салют даёт сам финал — двойной залп ни к чему.
    if (progress.questionIndex + 1 < QUESTION_COUNT) burst('small')
    fire('right')
    advance()
  }

  function handleWrong() {
    fire('wrong')
  }

  const mood = moodFor(progress.unlocked ? progress.questionIndex : 0)
  // Камера медленно подъезжает по мере продвижения по квесту.
  const push = QUESTION_COUNT === 0 ? 0 : progress.questionIndex / QUESTION_COUNT

  return (
    <main
      className="app"
      ref={stageRef}
      data-reaction={reaction ?? undefined}
      data-stage={stage}
      style={
        {
          '--glow-gold': mood?.gold ?? 1,
          '--glow-pine': mood?.pine ?? 0.5,
          '--glow-berry': mood?.berry ?? 0.5,
          '--glow-frost': mood?.frost ?? 0.5,
          '--push': push,
        } as CSSProperties
      }
    >
      <Backdrop />
      <Scene />
      <PhotoWall photos={quiz.wallPhotos} />
      <Weather />
      <Garland />
      <Grain />
      {showIntro && <Intro />}
      <ScreenSwitch screenKey={stage === 'quiz' ? `q${progress.questionIndex}` : stage}>
        {stage === 'gate' && (
          <GateScreen
            accept={[quiz.codeWord, ...(quiz.codeWordAccept ?? [])]}
            hints={quiz.codeWordHints}
            wrong={quiz.codeWordWrong}
            giveUpAfter={quiz.codeWordGiveUpAfter}
            onUnlock={unlock}
            onWrong={handleWrong}
          />
        )}
        {stage === 'brief' && (
          <BriefScreen brief={quiz.brief} onStart={() => setBriefed(true)} />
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
            onWrong={handleWrong}
          />
        )}
        {stage === 'finale' && <FinaleScreen finale={quiz.finale} />}
      </ScreenSwitch>
    </main>
  )
}

export default App
