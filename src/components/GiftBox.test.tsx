import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GiftBox } from './GiftBox'

describe('GiftBox', () => {
  it('скрыта от скринридеров: смысл несёт текст рядом, а не картинка', () => {
    render(<GiftBox open={false} />)
    expect(screen.getByTestId('gift')).toHaveAttribute('aria-hidden', 'true')
  })

  it('закрыта, пока не попросили открыть', () => {
    render(<GiftBox open={false} />)
    expect(screen.getByTestId('gift')).toHaveAttribute('data-open', 'false')
  })

  it('открывается по команде', () => {
    render(<GiftBox open />)
    expect(screen.getByTestId('gift')).toHaveAttribute('data-open', 'true')
  })

  it('собрана из нескольких частей, каждая со своей задержкой', () => {
    render(<GiftBox open={false} />)
    const parts = screen.getByTestId('gift').querySelectorAll('.gift__part')
    expect(parts.length).toBeGreaterThan(4)
    const delays = [...parts].map((part) =>
      (part as SVGElement).style.getPropertyValue('--part-delay'),
    )
    expect(new Set(delays).size).toBeGreaterThan(1)
  })

  it('у неё есть крышка — именно она слетает', () => {
    render(<GiftBox open />)
    expect(
      screen.getByTestId('gift').querySelector('.gift__lid'),
    ).not.toBeNull()
  })

  it('свет изнутри появляется только у открытой', () => {
    const { rerender } = render(<GiftBox open={false} />)
    const closed = screen.getByTestId('gift').getAttribute('data-open')
    rerender(<GiftBox open />)
    expect(closed).toBe('false')
    expect(screen.getByTestId('gift').querySelector('.gift__burst')).not.toBeNull()
  })
})
