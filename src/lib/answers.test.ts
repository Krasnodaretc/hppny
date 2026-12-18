import { describe, expect, it } from 'vitest'
import {
  isBlank,
  isChoiceCorrect,
  matchesCodeWord,
  matchesInput,
  normalize,
} from './answers'

describe('normalize', () => {
  it('приводит к нижнему регистру и срезает пробелы по краям', () => {
    expect(normalize('  Белла  ')).toBe('белла')
  })

  it('схлопывает повторяющиеся пробелы внутри', () => {
    expect(normalize('один   дома')).toBe('один дома')
  })

  it('заменяет ё на е', () => {
    expect(normalize('ЁЛКА')).toBe('елка')
  })

  it('убирает пунктуацию', () => {
    expect(normalize('Белла!')).toBe(normalize('белла'))
    expect(normalize('«пять».')).toBe('пять')
  })
})

describe('isBlank', () => {
  it('пустая строка пустая', () => {
    expect(isBlank('')).toBe(true)
  })

  it('строка из одних пробелов пустая', () => {
    expect(isBlank('   ')).toBe(true)
  })

  it('строка из одной пунктуации НЕ пустая — это осознанный ответ', () => {
    expect(isBlank('...')).toBe(false)
  })

  it('строка из одних эмодзи НЕ пустая', () => {
    expect(isBlank('❤️🏝')).toBe(false)
  })

  it('строка с буквой не пустая', () => {
    expect(isBlank(' а ')).toBe(false)
  })
})

describe('matchesInput', () => {
  it('совпадает без учёта регистра и пробелов по краям', () => {
    expect(matchesInput(' Белла ', ['белла'])).toBe(true)
  })

  it('принимает любой вариант из списка', () => {
    expect(matchesInput('пять', ['5', 'пять'])).toBe(true)
    expect(matchesInput('5', ['5', 'пять'])).toBe(true)
  })

  it('принимает ответ с пунктуацией', () => {
    expect(matchesInput('Белла!', ['белла'])).toBe(true)
  })

  it('не принимает пустой ввод', () => {
    expect(matchesInput('', ['5'])).toBe(false)
    expect(matchesInput('   ', ['5'])).toBe(false)
  })

  it('не принимает ответ из одной пунктуации, но и не считает его пустым', () => {
    expect(matchesInput('...', ['5'])).toBe(false)
    expect(isBlank('...')).toBe(false)
  })

  it('не принимает пустой ввод даже при пустом списке принимаемых', () => {
    expect(matchesInput('', [])).toBe(false)
  })

  it('не принимает ответ с разорванным словом', () => {
    expect(matchesInput('бел ла', ['белла'])).toBe(false)
  })

  it('не принимает посторонний ответ', () => {
    expect(matchesInput('четыре', ['5', 'пять'])).toBe(false)
  })

  it('переживает отсутствующий список принимаемых', () => {
    expect(matchesInput('что угодно', undefined)).toBe(false)
  })
})

describe('isChoiceCorrect', () => {
  it('правильный id проходит', () => {
    expect(isChoiceCorrect('vika', ['vika'])).toBe(true)
  })

  it('посторонний id не проходит', () => {
    expect(isChoiceCorrect('egor', ['vika'])).toBe(false)
  })

  it('переживает отсутствующий список правильных', () => {
    expect(isChoiceCorrect('vika', undefined)).toBe(false)
  })
})

describe('matchesCodeWord', () => {
  it('принимает слово как есть', () => {
    expect(matchesCodeWord('НОВЫЙГОД', ['НОВЫЙГОД'])).toBe(true)
  })

  it('принимает слитное слово, написанное через пробел', () => {
    expect(matchesCodeWord('новый год', ['НОВЫЙГОД'])).toBe(true)
  })

  it('принимает слово с пробелами, написанное слитно', () => {
    expect(matchesCodeWord('новыйгод', ['новый год'])).toBe(true)
  })

  it('принимает любой вариант из списка', () => {
    expect(matchesCodeWord('ёлка', ['новыйгод', 'елка'])).toBe(true)
  })

  it('не принимает пустой ввод', () => {
    expect(matchesCodeWord('   ', ['новыйгод'])).toBe(false)
  })

  it('не принимает постороннее слово', () => {
    expect(matchesCodeWord('сосна', ['новыйгод'])).toBe(false)
  })
})
