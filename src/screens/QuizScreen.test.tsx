import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChoiceQuestion, InputQuestion } from '../content/quiz'
import { QuizScreen, SUCCESS_PAUSE_MS } from './QuizScreen'

// userEvent и фейковые таймеры в этих версиях виснут друг на друге, а пауза
// перед переходом к следующему вопросу без фейковых таймеров стоит секунду
// реального времени на каждый тест. Поэтому здесь fireEvent.

const inputQuestion: InputQuestion = {
  id: 'countries',
  type: 'input',
  title: 'Сколько стран мы посетили?',
  hint: 'считаем всё',
  accept: ['5', 'пять'],
  wrong: ['отбивка раз', 'отбивка два'],
  success: 'пять, верно',
}

const anyInputQuestion: InputQuestion = {
  id: 'next-year',
  type: 'input',
  acceptAny: true,
  title: 'Чего ты ждёшь от года?',
  success: 'записал',
}

const choiceQuestion: ChoiceQuestion = {
  id: 'best',
  type: 'choice',
  title: 'Кто самый пиздатый?',
  options: [
    { id: 'all', label: 'Все' },
    { id: 'egor', label: 'Егор' },
    { id: 'vika', label: 'Вика' },
  ],
  correct: ['vika'],
  wrongByOption: { all: 'дипломатично и трусливо' },
  wrong: ['общая отбивка'],
  success: 'ты, конечно',
}

const anyChoiceQuestion: ChoiceQuestion = {
  id: 'event',
  type: 'choice',
  acceptAny: true,
  title: 'Лучшее событие года?',
  options: [
    { id: 'budapest', label: 'Будапешт' },
    { id: 'thai', label: 'Тай' },
  ],
  successByOption: { budapest: 'про Будапешт' },
  success: 'запасной текст',
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
})

function setup(
  question: InputQuestion | ChoiceQuestion,
  { index = 0, total = 6 } = {},
) {
  const onSolved = vi.fn()
  render(
    <QuizScreen
      question={question}
      index={index}
      total={total}
      onSolved={onSolved}
    />,
  )
  return { onSolved }
}

function waitOutPause() {
  act(() => {
    vi.advanceTimersByTime(SUCCESS_PAUSE_MS)
  })
}

function field() {
  return screen.getByLabelText('Твой ответ')
}

function formOf(element: HTMLElement): HTMLFormElement {
  const form = element.closest('form')
  if (form === null) throw new Error('поле ввода должно жить внутри формы')
  return form
}

function answer(value: string) {
  fireEvent.change(field(), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
}

function choose(label: string) {
  fireEvent.click(screen.getByRole('button', { name: label }))
}

describe('QuizScreen — вопрос со свободным вводом', () => {
  it('показывает вопрос и подсказку', () => {
    setup(inputQuestion)
    expect(
      screen.getByRole('heading', { name: inputQuestion.title }),
    ).toBeInTheDocument()
    expect(screen.getByText('считаем всё')).toBeInTheDocument()
  })

  it('правильный ответ показывает поздравление и ведёт дальше', () => {
    const { onSolved } = setup(inputQuestion)
    answer('пять')
    expect(screen.getByText('пять, верно')).toBeInTheDocument()
    expect(onSolved).not.toHaveBeenCalled()
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('ответ в другом регистре и с пунктуацией тоже верный', () => {
    const { onSolved } = setup(inputQuestion)
    answer('  Пять!  ')
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('неправильный ответ показывает отбивку и оставляет на вопросе', () => {
    const { onSolved } = setup(inputQuestion)
    answer('четыре')
    expect(inputQuestion.wrong).toContain(screen.getByRole('alert').textContent)
    waitOutPause()
    expect(onSolved).not.toHaveBeenCalled()
  })

  it('после неправильного ответа поле очищается', () => {
    setup(inputQuestion)
    answer('четыре')
    expect(field()).toHaveValue('')
  })

  it('после неправильного ответа фокус возвращается в поле', () => {
    setup(inputQuestion)
    answer('четыре')
    expect(field()).toHaveFocus()
  })

  it('ответ из одних эмодзи засчитывается у непроваливаемого вопроса', () => {
    const { onSolved } = setup(anyInputQuestion)
    answer('❤️🏝')
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('ответ из одной пунктуации даёт отбивку, а не тишину', () => {
    setup(inputQuestion)
    answer('...')
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('повторная одинаковая отбивка пересоздаёт сообщение', () => {
    // Иначе второй промах выглядит так, будто ничего не произошло:
    // узел тот же, анимация не переигрывается, скринридер молчит.
    const single: InputQuestion = { ...inputQuestion, wrong: ['единственная'] }
    setup(single)
    answer('мимо')
    const first = screen.getByRole('alert')
    answer('снова мимо')
    expect(screen.getByRole('alert')).not.toBe(first)
  })

  it('пустой ответ не засчитывается', () => {
    const { onSolved } = setup(inputQuestion)
    answer('')
    waitOutPause()
    expect(onSolved).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('пустой ответ не засчитывается даже у непроваливаемого вопроса', () => {
    const { onSolved } = setup(anyInputQuestion)
    answer('   ')
    waitOutPause()
    expect(onSolved).not.toHaveBeenCalled()
  })

  it('у непроваливаемого вопроса любой непустой ответ ведёт дальше', () => {
    const { onSolved } = setup(anyInputQuestion)
    answer('мало спать и много путешествовать')
    expect(screen.getByText('записал')).toBeInTheDocument()
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('отправка формы работает без клика по кнопке', () => {
    const { onSolved } = setup(inputQuestion)
    fireEvent.change(field(), { target: { value: 'пять' } })
    fireEvent.submit(formOf(field()))
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })
})

describe('QuizScreen — вопрос с вариантами', () => {
  it('рисует все варианты', () => {
    setup(choiceQuestion)
    for (const option of choiceQuestion.options) {
      expect(screen.getByRole('button', { name: option.label })).toBeInTheDocument()
    }
  })

  it('правильный вариант ведёт дальше', () => {
    const { onSolved } = setup(choiceQuestion)
    choose('Вика')
    expect(screen.getByText('ты, конечно')).toBeInTheDocument()
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('неправильный вариант показывает отбивку и оставляет на вопросе', () => {
    const { onSolved } = setup(choiceQuestion)
    choose('Егор')
    expect(screen.getByRole('alert')).toHaveTextContent('общая отбивка')
    waitOutPause()
    expect(onSolved).not.toHaveBeenCalled()
  })

  it('у варианта со своей отбивкой показывает именно её', () => {
    setup(choiceQuestion)
    choose('Все')
    expect(screen.getByRole('alert')).toHaveTextContent('дипломатично и трусливо')
  })

  it('у непроваливаемого вопроса берёт поздравление по выбранному варианту', () => {
    const { onSolved } = setup(anyChoiceQuestion)
    choose('Будапешт')
    expect(screen.getByText('про Будапешт')).toBeInTheDocument()
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('без своего поздравления падает на общий текст', () => {
    setup(anyChoiceQuestion)
    choose('Тай')
    expect(screen.getByText('запасной текст')).toBeInTheDocument()
  })
})

describe('QuizScreen — защита от двойного ответа', () => {
  it('повторный клик по правильному варианту не ведёт дальше дважды', () => {
    const { onSolved } = setup(choiceQuestion)
    choose('Вика')
    choose('Вика')
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('повторная отправка формы не ведёт дальше дважды', () => {
    const { onSolved } = setup(inputQuestion)
    const form = formOf(field())
    fireEvent.change(field(), { target: { value: 'пять' } })
    fireEvent.submit(form)
    fireEvent.submit(form)
    waitOutPause()
    expect(onSolved).toHaveBeenCalledTimes(1)
  })

  it('после правильного ответа варианты заблокированы', () => {
    setup(choiceQuestion)
    choose('Вика')
    for (const option of choiceQuestion.options) {
      expect(screen.getByRole('button', { name: option.label })).toBeDisabled()
    }
  })

  it('после правильного ответа поле и кнопка заблокированы', () => {
    setup(inputQuestion)
    answer('пять')
    expect(field()).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Ответить' })).toBeDisabled()
  })
})

describe('QuizScreen — прогресс', () => {
  it('рисует точку на каждый вопрос и закрашивает только пройденные', () => {
    setup(inputQuestion, { index: 3, total: 6 })
    const dots = [...screen.getByTestId('progress').children]
    expect(dots).toHaveLength(6)
    const filled = dots.filter((dot) => dot.getAttribute('data-filled') === 'true')
    expect(filled).toHaveLength(3)
  })

  it('отмечает текущий вопрос отдельно от пройденных', () => {
    setup(inputQuestion, { index: 3, total: 6 })
    const dots = [...screen.getByTestId('progress').children]
    const current = dots.filter(
      (dot) => dot.getAttribute('data-current') === 'true',
    )
    expect(current).toHaveLength(1)
    expect(dots.indexOf(current[0])).toBe(3)
  })

  it('на последнем вопросе не закрашивает все точки', () => {
    setup(inputQuestion, { index: 5, total: 6 })
    const dots = [...screen.getByTestId('progress').children]
    const filled = dots.filter((dot) => dot.getAttribute('data-filled') === 'true')
    expect(filled).toHaveLength(5)
  })

  it('не показывает числовой счёт', () => {
    setup(inputQuestion, { index: 3, total: 6 })
    expect(screen.queryByText(/\d+\s*из\s*\d+/)).not.toBeInTheDocument()
  })
})
