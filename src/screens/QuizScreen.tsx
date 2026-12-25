import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { ChoiceOption, Question } from '../content/quiz'
import { isBlank, isChoiceCorrect, matchesInput } from '../lib/answers'
import { pickDifferent } from '../lib/pick'
import { shake } from '../lib/shake'
import { Photo } from '../components/Photo'
import { preloadPhotos } from '../lib/photos'
import { Reveal } from '../components/Reveal'

/** Сколько держим поздравление на экране, прежде чем уйти к следующему вопросу. */
export const SUCCESS_PAUSE_MS = 1300

/** С фотографией пауза длиннее: на неё надо успеть посмотреть. */
export const SUCCESS_PHOTO_PAUSE_MS = 3000

export type QuizScreenProps = {
  question: Question
  /** Сколько вопросов уже позади. */
  index: number
  total: number
  onSolved: () => void
  /** Промах: комната на него отзывается. */
  onWrong?: () => void
}

type Message = {
  kind: 'wrong' | 'success'
  text: string
}

export function QuizScreen({
  question,
  index,
  total,
  onSolved,
  onWrong,
}: QuizScreenProps) {
  const [value, setValue] = useState('')
  const [message, setMessage] = useState<Message | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const lastWrong = useRef<string | null>(null)
  // Ref, а не состояние: второй тап приходит раньше, чем React перерисует кнопки.
  const solved = useRef(false)
  const timer = useRef<number | null>(null)
  const card = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)

  // Фото ответа тянем заранее: иначе награда доезжает на глазах, уже после
  // того, как по ней скользнули взглядом.
  useEffect(() => {
    preloadPhotos([
      question.photo,
      ...(question.type === 'choice' ? question.options.map((o) => o.photo) : []),
    ])
  }, [question])

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current)
    },
    [],
  )

  function succeed(text: string, photoName?: string) {
    if (solved.current) return
    solved.current = true
    setLocked(true)
    setMessage({ kind: 'success', text })
    const shown = photoName ?? question.photo
    if (shown !== undefined) setPhoto(shown)
    timer.current = window.setTimeout(
      onSolved,
      shown === undefined ? SUCCESS_PAUSE_MS : SUCCESS_PHOTO_PAUSE_MS,
    )
  }

  function fail(text: string | null) {
    if (text !== null) {
      lastWrong.current = text
      setMessage({ kind: 'wrong', text })
    }
    setAttempts(attempts + 1)
    setValue('')
    shake(card.current)
    onWrong?.()
    // Синхронно: на iOS иначе уедет клавиатура.
    input.current?.focus()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked || question.type !== 'input') return
    // Пустой ответ — не ответ, даже у вопроса, где правильно всё.
    if (isBlank(value)) return

    if (question.acceptAny === true || matchesInput(value, question.accept)) {
      succeed(question.success)
      return
    }
    fail(pickDifferent(question.wrong ?? [], lastWrong.current))
  }

  function handleChoice(option: ChoiceOption) {
    if (locked || question.type !== 'choice') return

    if (question.acceptAny === true || isChoiceCorrect(option.id, question.correct)) {
      succeed(question.successByOption?.[option.id] ?? question.success, option.photo)
      return
    }
    fail(
      question.wrongByOption?.[option.id] ??
        pickDifferent(question.wrong ?? [], lastWrong.current),
    )
  }

  return (
    <section className="card quiz" ref={card} data-rewarded={photo !== null}>
      <div className="progress" data-testid="progress" aria-hidden="true">
        {Array.from({ length: total }, (_, dot) => (
          <span
            key={dot}
            className="progress__dot"
            data-filled={dot < index}
            data-current={dot === index}
          />
        ))}
      </div>

      <Reveal as="h2" className="quiz__title" text={question.title} delay={0.12} />
      {question.hint !== undefined && <p className="quiz__hint">{question.hint}</p>}

      {question.type === 'input' ? (
        <form className="quiz__form" onSubmit={handleSubmit}>
          <input
            ref={input}
            className="field"
            type="text"
            aria-label="Твой ответ"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={locked}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <button className="button" type="submit" disabled={locked}>
            Ответить
          </button>
        </form>
      ) : (
        <div className="quiz__options">
          {question.options.map((option) => (
            <button
              key={option.id}
              className="button button--option"
              type="button"
              disabled={locked}
              onClick={() => handleChoice(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {message !== null && (
        <p
          // Ключ меняется на каждую попытку: иначе две одинаковые отбивки
          // подряд не перемонтируют узел, анимация не переиграется и
          // скринридер промолчит — будто ничего не произошло.
          key={`${message.kind}-${attempts}`}
          className={`message message--${message.kind}`}
          role={message.kind === 'wrong' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      )}

      {photo !== null && <Photo name={photo} className="photo--reward" />}
    </section>
  )
}
