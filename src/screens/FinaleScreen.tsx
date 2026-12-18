import { useEffect, useState } from 'react'
import type { Finale } from '../content/quiz'
import { burst } from '../lib/confetti'

export type FinaleScreenProps = {
  finale: Finale
}

export function FinaleScreen({ finale }: FinaleScreenProps) {
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    burst('grand')
  }, [])

  function handleReveal() {
    setRevealed(true)
    burst('grand')
  }

  return (
    <section className="card finale">
      <h2 className="finale__title">{finale.title}</h2>
      <p className="finale__text">{finale.text}</p>

      {revealed ? (
        <div className="finale__reveal">
          <p className="finale__reveal-title">{finale.reveal.title}</p>
          <p className="finale__reveal-text">{finale.reveal.text}</p>
        </div>
      ) : (
        <button className="button button--gift" type="button" onClick={handleReveal}>
          {finale.button}
        </button>
      )}
    </section>
  )
}
