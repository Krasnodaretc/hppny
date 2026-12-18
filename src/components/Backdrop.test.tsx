import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Backdrop } from './Backdrop'

describe('Backdrop', () => {
  it('скрыт от скринридеров', () => {
    render(<Backdrop />)
    expect(screen.getByTestId('backdrop')).toHaveAttribute('aria-hidden', 'true')
  })

  it('кладёт несколько слоёв свечения', () => {
    render(<Backdrop />)
    expect(screen.getByTestId('backdrop').children.length).toBeGreaterThan(2)
  })
})
