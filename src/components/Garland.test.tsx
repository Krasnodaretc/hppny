import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Garland } from './Garland'

describe('Garland', () => {
  it('скрыта от скринридеров', () => {
    render(<Garland />)
    expect(screen.getByTestId('garland')).toHaveAttribute('aria-hidden', 'true')
  })

  it('вешает несколько огоньков', () => {
    render(<Garland />)
    expect(screen.getByTestId('garland').children.length).toBeGreaterThan(5)
  })
})
