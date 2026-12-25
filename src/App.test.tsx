import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import type { Question } from './content/quiz'
import { quiz } from './content/quiz'
import { PROGRESS_KEY, writeProgress } from './lib/progress'
import { SUCCESS_PHOTO_PAUSE_MS } from './screens/QuizScreen'

vi.mock('./lib/confetti', () => ({ burst: vi.fn() }))
// Переход между экранами держится на requestAnimationFrame, который фейковые
// таймеры не крутят. Здесь проверяется маршрутизация, а не анимация: как
// экраны выглядят в движении, проверяется вживую в браузере.
vi.mock('./components/ScreenSwitch', () => ({
  ScreenSwitch: ({ children }: { children: ReactNode }) => children,
}))

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
})

function enterCodeWord(value = quiz.codeWord) {
  fireEvent.change(screen.getByLabelText('Кодовое слово'), {
    target: { value },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Войти' }))
}

/** Проходит разминку, которая стоит между кодовым словом и первым вопросом. */
function skipBrief() {
  fireEvent.click(screen.getByRole('button', { name: quiz.brief.button }))
}

/** Отвечает верно на вопрос, каким бы он ни стал после правок контента. */
function answerCorrectly(question: Question) {
  if (question.type === 'input') {
    const value =
      question.acceptAny === true ? 'любой ответ' : (question.accept?.[0] ?? '')
    fireEvent.change(screen.getByLabelText('Твой ответ'), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
  } else {
    const correctId =
      question.acceptAny === true
        ? question.options[0]?.id
        : question.correct?.[0]
    const option = question.options.find((candidate) => candidate.id === correctId)
    if (option === undefined) {
      throw new Error(`у вопроса ${question.id} нет правильного варианта`)
    }
    fireEvent.click(screen.getByRole('button', { name: option.label }))
  }
  act(() => {
    // Самая долгая пауза из возможных: с фотографией ответ держится дольше.
    vi.advanceTimersByTime(SUCCESS_PHOTO_PAUSE_MS)
  })
}

describe('App', () => {
  it('без прогресса показывает экран входа', () => {
    render(<App />)
    expect(screen.getByLabelText('Кодовое слово')).toBeInTheDocument()
  })

  it('не пускает дальше с неверным кодовым словом', () => {
    render(<App />)
    enterCodeWord('точно не оно')
    expect(screen.getByLabelText('Кодовое слово')).toBeInTheDocument()
  })

  it('после верного кодового слова показывает разминку, а за ней первый вопрос', () => {
    render(<App />)
    enterCodeWord()
    expect(
      screen.getByRole('heading', { name: quiz.brief.title }),
    ).toBeInTheDocument()

    skipBrief()
    expect(
      screen.getByRole('heading', { name: quiz.questions[0].title }),
    ).toBeInTheDocument()
  })

  it('проходит весь квест от входа до подарка', () => {
    render(<App />)
    enterCodeWord()
    skipBrief()

    for (const question of quiz.questions) {
      expect(screen.getByRole('heading', { name: question.title })).toBeInTheDocument()
      answerCorrectly(question)
    }

    expect(
      screen.getByRole('heading', { name: quiz.finale.title }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: quiz.finale.button }))
    expect(screen.getByText(quiz.finale.reveal.title)).toBeInTheDocument()
  })

  it('поднимает сохранённый прогресс после перемонтирования', () => {
    writeProgress({ unlocked: true, questionIndex: 2 })
    render(<App />)
    expect(
      screen.getByRole('heading', { name: quiz.questions[2].title }),
    ).toBeInTheDocument()
  })

  it('с битым прогрессом за пределами списка показывает финал, а не пустоту', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ unlocked: true, questionIndex: 99 }),
    )
    render(<App />)
    expect(
      screen.getByRole('heading', { name: quiz.finale.title }),
    ).toBeInTheDocument()
  })

  it('убирает ?reset из адреса, чтобы рефреш не стирал прогресс', () => {
    // README советует открывать ?reset перед вручением. Если параметр
    // останется в адресе, случайный pull-to-refresh посреди квеста
    // отбросит Вику на экран входа.
    window.history.replaceState({}, '', '/?reset')
    render(<App />)
    expect(window.location.search).toBe('')
  })

  it('с ?reset в адресе начинает заново, несмотря на прогресс', () => {
    writeProgress({ unlocked: true, questionIndex: 3 })
    window.history.replaceState({}, '', '/?reset')
    render(<App />)
    expect(screen.getByLabelText('Кодовое слово')).toBeInTheDocument()
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull()
  })
})
