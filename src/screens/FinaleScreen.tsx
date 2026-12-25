import { useEffect, useState } from 'react'
import type { Finale } from '../content/quiz'
import { burst } from '../lib/confetti'
import { GiftBox } from '../components/GiftBox'
import { Photo } from '../components/Photo'
import { Reveal } from '../components/Reveal'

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
    <section className="card finale" data-revealed={revealed}>
      <Reveal as="h2" className="finale__title" text={finale.title} delay={0.15} step={0.09} />

      {finale.photo !== undefined && (
        <Photo
          name={finale.photo}
          className="photo--winner"
          alt="Вика в водопаде, руки вверх"
          caption={finale.photoCaption}
        />
      )}

      <p className="finale__text">{finale.text}</p>

      <GiftBox open={revealed} />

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
