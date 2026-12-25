import type { Brief } from '../content/quiz'
import { Reveal } from '../components/Reveal'
import { photoSrc } from '../lib/photos'

export type BriefScreenProps = {
  brief: Brief
  onStart: () => void
}

/**
 * Разминка между кодовым словом и первым вопросом: стопка фотографий
 * и правила игры. Нужна, чтобы тест не начинался с места в карьер.
 */
export function BriefScreen({ brief, onStart }: BriefScreenProps) {
  return (
    <section className="card brief">
      <div className="brief__stack" aria-hidden="true">
        {brief.photos.map((name, index) => (
          <span className="brief__card" key={`${index}-${name}`} data-slot={index % 4}>
            <img src={photoSrc(name)} alt="" decoding="async" />
          </span>
        ))}
      </div>

      <Reveal as="h2" className="brief__title" text={brief.title} delay={0.3} step={0.09} />

      <ul className="brief__lines">
        {brief.lines.map((line, index) => (
          <li
            className="brief__line"
            key={`${index}-${line}`}
            style={{ animationDelay: `${(0.6 + index * 0.22).toFixed(2)}s` }}
          >
            {line}
          </li>
        ))}
      </ul>

      <button className="button button--gift brief__button" type="button" onClick={onStart}>
        {brief.button}
      </button>
    </section>
  )
}
