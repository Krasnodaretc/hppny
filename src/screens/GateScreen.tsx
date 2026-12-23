import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { isBlank, matchesCodeWord } from '../lib/answers'
import { pickDifferent } from '../lib/pick'
import { shake } from '../lib/shake'
import { Reveal } from '../components/Reveal'

export type GateScreenProps = {
  /** Принимаемые кодовые слова. Пробелы внутри не важны. */
  accept: string[]
  /** Подсказки по порядку: с каждой ошибкой берётся следующая. */
  hints: string[]
  wrong: string[]
  /** После стольких промахов пропускаем любой непустой ввод. */
  giveUpAfter: number
  onUnlock: () => void
  /** Промах: комната на него отзывается. */
  onWrong?: () => void
}

export function GateScreen({
  accept,
  hints,
  wrong,
  giveUpAfter,
  onUnlock,
  onWrong,
}: GateScreenProps) {
  const [value, setValue] = useState('')
  const [misses, setMisses] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const card = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)

  const hint = hints.length > 0 ? hints[Math.min(misses, hints.length - 1)] : null
  // Довольно мучений: после стольких промахов открываем на любой ответ.
  const forgiving = misses >= giveUpAfter

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Пустой ответ — это не попытка. Подсказка не двигается.
    if (isBlank(value)) return

    if (forgiving || matchesCodeWord(value, accept)) {
      onUnlock()
      return
    }

    setMisses(misses + 1)
    setMessage(pickDifferent(wrong, message))
    setValue('')
    shake(card.current)
    onWrong?.()
    // Синхронно, иначе на iOS клавиатура уедет и каждая попытка будет
    // стоить лишнего тапа по полю.
    input.current?.focus()
  }

  return (
    <section className="card gate" ref={card}>
      <Reveal as="h1" className="gate__title" text="С Новым годом" delay={0.75} step={0.1} />
      <p className="gate__lead">Скажи кодовое слово, и я тебя пущу.</p>

      <form className="gate__form" onSubmit={handleSubmit}>
        <input
          ref={input}
          className="field"
          type="text"
          aria-label="Кодовое слово"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        <button className="button" type="submit">
          Войти
        </button>
      </form>

      {message !== null && (
        <p className="message message--wrong" role="alert" key={misses}>
          {message}
        </p>
      )}

      {hint !== null && <p className="gate__hint">{hint}</p>}
    </section>
  )
}
