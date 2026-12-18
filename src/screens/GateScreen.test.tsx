import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GateScreen } from './GateScreen'

const HINTS = ['подсказка первая', 'подсказка вторая']
const WRONG = ['отбивка раз', 'отбивка два']

function setup(overrides: Partial<Parameters<typeof GateScreen>[0]> = {}) {
  const onUnlock = vi.fn()
  const user = userEvent.setup()
  render(
    <GateScreen
      accept={['ЁЛКА']}
      hints={HINTS}
      wrong={WRONG}
      giveUpAfter={3}
      onUnlock={onUnlock}
      {...overrides}
    />,
  )
  const field = screen.getByLabelText('Кодовое слово')
  return { onUnlock, user, field }
}

async function answer(user: ReturnType<typeof userEvent.setup>, value: string) {
  const field = screen.getByLabelText('Кодовое слово')
  if (value !== '') await user.type(field, value)
  await user.click(screen.getByRole('button', { name: 'Войти' }))
}

describe('GateScreen', () => {
  it('показывает первую подсказку сразу', () => {
    setup()
    expect(screen.getByText(HINTS[0])).toBeInTheDocument()
  })

  it('правильное слово открывает квест', async () => {
    const { onUnlock, user } = setup()
    await answer(user, 'ЁЛКА')
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('правильное слово в другом регистре и с пробелами тоже проходит', async () => {
    const { onUnlock, user } = setup()
    await answer(user, '  ёлка  ')
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('неправильное слово показывает отбивку и не открывает квест', async () => {
    const { onUnlock, user } = setup()
    await answer(user, 'сосна')
    expect(WRONG).toContain(screen.getByRole('alert').textContent)
    expect(onUnlock).not.toHaveBeenCalled()
  })

  it('после ошибки показывает следующую подсказку', async () => {
    const { user } = setup()
    await answer(user, 'сосна')
    expect(screen.getByText(HINTS[1])).toBeInTheDocument()
    expect(screen.queryByText(HINTS[0])).not.toBeInTheDocument()
  })

  it('последняя подсказка держится, когда ошибок больше, чем подсказок', async () => {
    const { user } = setup()
    await answer(user, 'сосна')
    await answer(user, 'пихта')
    expect(screen.getByText(HINTS[1])).toBeInTheDocument()
  })

  it('после giveUpAfter ошибок пропускает любой непустой ввод', async () => {
    const { onUnlock, user } = setup()
    await answer(user, 'раз')
    await answer(user, 'два')
    await answer(user, 'три')
    expect(onUnlock).not.toHaveBeenCalled()
    await answer(user, 'что угодно')
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('пустой ввод не засчитывается и не тратит попытку', async () => {
    const { onUnlock, user } = setup()
    await answer(user, '')
    expect(onUnlock).not.toHaveBeenCalled()
    expect(screen.getByText(HINTS[0])).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('отправка клавишей с клавиатуры работает без клика по кнопке', async () => {
    const { onUnlock, user, field } = setup()
    await user.type(field, 'ЁЛКА{Enter}')
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('после неверной попытки поле очищается', async () => {
    const { user, field } = setup()
    await answer(user, 'сосна')
    expect(field).toHaveValue('')
  })

  it('после неверной попытки фокус возвращается в поле', async () => {
    // На айфоне иначе уезжает клавиатура и каждая новая попытка стоит
    // лишнего тапа по полю.
    const { user, field } = setup()
    await answer(user, 'сосна')
    expect(field).toHaveFocus()
  })

  it('принимает слитное кодовое слово, написанное через пробел', async () => {
    const { onUnlock, user } = setup({ accept: ['НОВЫЙГОД'] })
    await answer(user, 'новый год')
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('последняя подсказка показывается ровно тогда, когда гейт сдаётся', async () => {
    const { onUnlock, user } = setup({
      hints: ['первая', 'вторая', 'сдаюсь, введи что угодно'],
      giveUpAfter: 2,
    })
    await answer(user, 'мимо')
    await answer(user, 'снова мимо')
    expect(screen.getByText('сдаюсь, введи что угодно')).toBeInTheDocument()
    await answer(user, 'что угодно')
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('ответ из одной пунктуации тратит попытку и даёт отбивку', async () => {
    const { user } = setup()
    await answer(user, '...')
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
