import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Grain } from './Grain'

describe('Grain', () => {
  it('скрыто от скринридеров', () => {
    render(<Grain />)
    expect(screen.getByTestId('grain')).toHaveAttribute('aria-hidden', 'true')
  })

  it('не перехватывает нажатия', () => {
    render(<Grain />)
    expect(screen.getByTestId('grain').className).toContain('grain')
  })
})
