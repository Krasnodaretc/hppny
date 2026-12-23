import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Finale } from '../content/quiz'
import { burst } from '../lib/confetti'
import { FinaleScreen } from './FinaleScreen'

vi.mock('../lib/confetti', () => ({ burst: vi.fn() }))

const fired = vi.mocked(burst)

const finale: Finale = {
  title: 'ты прошла всё',
  text: 'весь наш год в шести вопросах',
  button: 'Забрать подарок',
  reveal: {
    title: 'подарок уже рядом',
    text: 'посмотри на Егора',
  },
}

beforeEach(() => {
  fired.mockClear()
})

describe('FinaleScreen', () => {
  it('показывает заголовок, текст и кнопку', () => {
    render(<FinaleScreen finale={finale} />)
    expect(screen.getByRole('heading', { name: finale.title })).toBeInTheDocument()
    expect(screen.getByText(finale.text)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: finale.button })).toBeInTheDocument()
  })

  it('до нажатия не раскрывает последнюю надпись', () => {
    render(<FinaleScreen finale={finale} />)
    expect(screen.queryByText(finale.reveal.title)).not.toBeInTheDocument()
    expect(screen.queryByText(finale.reveal.text)).not.toBeInTheDocument()
  })

  it('по кнопке раскрывает последнюю надпись', () => {
    render(<FinaleScreen finale={finale} />)
    fireEvent.click(screen.getByRole('button', { name: finale.button }))
    expect(screen.getByText(finale.reveal.title)).toBeInTheDocument()
    expect(screen.getByText(finale.reveal.text)).toBeInTheDocument()
  })

  it('после нажатия кнопка пропадает', () => {
    render(<FinaleScreen finale={finale} />)
    fireEvent.click(screen.getByRole('button', { name: finale.button }))
    expect(
      screen.queryByRole('button', { name: finale.button }),
    ).not.toBeInTheDocument()
  })

  it('даёт салют при появлении', () => {
    render(<FinaleScreen finale={finale} />)
    expect(fired).toHaveBeenCalledWith('grand')
  })

  it('даёт ещё один салют по кнопке', () => {
    render(<FinaleScreen finale={finale} />)
    fired.mockClear()
    fireEvent.click(screen.getByRole('button', { name: finale.button }))
    expect(fired).toHaveBeenCalledWith('grand')
  })
})
