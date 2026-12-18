import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Scene } from './Scene'

describe('Scene', () => {
  it('скрыта от скринридеров целиком', () => {
    render(<Scene />)
    expect(screen.getByTestId('scene')).toHaveAttribute('aria-hidden', 'true')
  })

  it('ставит ёлку', () => {
    render(<Scene />)
    expect(screen.getByTestId('scene-tree')).toBeInTheDocument()
  })

  it('ставит камин', () => {
    render(<Scene />)
    expect(screen.getByTestId('scene-fireplace')).toBeInTheDocument()
  })

  it('вешает на ёлку несколько игрушек', () => {
    render(<Scene />)
    expect(
      screen.getByTestId('scene-tree').querySelectorAll('.tree__bauble').length,
    ).toBeGreaterThan(5)
  })
})
