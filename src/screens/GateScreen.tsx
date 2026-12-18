import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { isBlank, matchesInput } from '../lib/answers'
import { pickDifferent } from '../lib/pick'
import { shake } from '../lib/shake'

export type GateScreenProps = {
  codeWord: string
  /** Подсказки по порядку: с каждой ошибкой берётся следующая. */
  hints: string[]
  wrong: string[]
  /** После стольких промахов пропускаем любой непустой ввод. */
  giveUpAfter: number
  onUnlock: () => void
}

export function GateScreen({
  codeWord,
  hints,
  wrong,
  giveUpAfter,
  onUnlock,
}: GateScreenProps) {
  const [value, setValue] = useState('')
  const [misses, setMisses] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const card = useRef<HTMLElement>(null)

  const hint = hints.length > 0 ? hints[Math.min(misses, hints.length - 1)] : null
  // Довольно мучений: после стольких промахов открываем на любой ответ.
  const forgiving = misses >= giveUpAfter

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Пустой ответ — это не попытка. Подсказка не двигается.
    if (isBlank(value)) return

    if (forgiving || matchesInput(value, [codeWord])) {
      onUnlock()
      return
    }

    setMisses(misses + 1)
    setMessage(pickDifferent(wrong, message))
    setValue('')
    shake(card.current)
  }

  return (
    <section className="card gate" ref={card}>
      <h1 className="gate__title">С Новым годом</h1>
      <p className="gate__lead">Скажи кодовое слово, и я тебя пущу.</p>

      <form className="gate__form" onSubmit={handleSubmit}>
        <input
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
