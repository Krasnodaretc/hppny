import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Reveal } from './Reveal'

describe('Reveal', () => {
  it('отдаёт скринридеру цельный текст, а не россыпь слов', () => {
    render(<Reveal as="h2" text="Лучшее событие этого года" />)
    expect(screen.getByRole('heading')).toHaveAccessibleName(
      'Лучшее событие этого года',
    )
  })

  it('разбивает текст на слова', () => {
    render(<Reveal as="h2" text="раз два три" />)
    const words = screen.getByRole('heading').querySelectorAll('.reveal__word')
    expect(words).toHaveLength(3)
  })

  it('прячет куски от скринридера, чтобы он не читал по слогам', () => {
    render(<Reveal as="h2" text="раз два" />)
    const first = screen.getByRole('heading').querySelector('.reveal__word')
    expect(first).toHaveAttribute('aria-hidden', 'true')
  })

  it('выдаёт словам нарастающую задержку', () => {
    render(<Reveal as="h2" text="раз два три" />)
    const words = [
      ...screen.getByRole('heading').querySelectorAll('.reveal__word'),
    ]
    const delays = words.map((word) =>
      Number.parseFloat((word as HTMLElement).style.animationDelay),
    )
    expect(delays[0]).toBeLessThan(delays[1] ?? 0)
    expect(delays[1]).toBeLessThan(delays[2] ?? 0)
  })

  it('переживает лишние пробелы', () => {
    render(<Reveal as="h2" text="  раз   два  " />)
    expect(
      screen.getByRole('heading').querySelectorAll('.reveal__word'),
    ).toHaveLength(2)
  })

  it('умеет быть обычным абзацем', () => {
    const { container } = render(<Reveal as="p" text="просто текст" />)
    const paragraph = container.querySelector('p')
    expect(paragraph).not.toBeNull()
    expect(paragraph).toHaveAttribute('aria-label', 'просто текст')
  })

  it('ставит настоящие пробелы между словами, а не склеивает их', () => {
    const { container } = render(<Reveal as="p" text="просто текст" />)
    expect(container.querySelector('p')?.textContent).toBe('просто текст')
  })
})
