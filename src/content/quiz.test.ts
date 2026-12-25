import { describe, expect, it } from 'vitest'
import type { ChoiceQuestion, InputQuestion } from './quiz'
import { quiz } from './quiz'

const inputQuestions = quiz.questions.filter(
  (q): q is InputQuestion => q.type === 'input',
)
const choiceQuestions = quiz.questions.filter(
  (q): q is ChoiceQuestion => q.type === 'choice',
)

describe('quiz.json', () => {
  it('содержит столько вопросов, чтобы квест оставался квестом', () => {
    // Точного числа здесь нет нарочно: Егор правит состав вопросов, и тест
    // не должен падать из-за этого. Ловим только вырождение — пустой список
    // или список, который уже не пройти за один присест.
    expect(quiz.questions.length).toBeGreaterThanOrEqual(4)
    expect(quiz.questions.length).toBeLessThanOrEqual(9)
  })

  it('у каждого вопроса тип из числа известных', () => {
    for (const question of quiz.questions) {
      expect(['input', 'choice'], `${question.id}: тип`).toContain(question.type)
    }
  })

  it('у каждого choice-вопроса options — непустой массив', () => {
    for (const question of quiz.questions) {
      if (question.type !== 'choice') continue
      expect(Array.isArray(question.options), `${question.id}: options`).toBe(true)
    }
  })

  it('не имеет повторяющихся id вопросов', () => {
    const ids = quiz.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('у каждого вопроса непустой title и непустой success', () => {
    for (const q of quiz.questions) {
      expect(q.title.trim(), q.id).not.toBe('')
      expect(q.success.trim(), q.id).not.toBe('')
    }
  })

  it('у каждого проваливаемого вопроса непустой пул отбивок', () => {
    for (const q of quiz.questions) {
      if (q.acceptAny) continue
      expect(q.wrong ?? [], `${q.id}: пул отбивок`).not.toHaveLength(0)
    }
  })

  it('у каждого проваливаемого input-вопроса непустой accept', () => {
    for (const q of inputQuestions) {
      if (q.acceptAny) continue
      expect(q.accept ?? [], `${q.id}: accept`).not.toHaveLength(0)
    }
  })

  it('у каждого choice-вопроса не меньше двух вариантов с уникальными id', () => {
    for (const q of choiceQuestions) {
      expect(q.options.length, `${q.id}: число вариантов`).toBeGreaterThanOrEqual(2)
      const ids = q.options.map((o) => o.id)
      expect(new Set(ids).size, `${q.id}: уникальность id вариантов`).toBe(ids.length)
      for (const option of q.options) {
        expect(option.label.trim(), `${q.id}/${option.id}: подпись`).not.toBe('')
      }
    }
  })

  it('у каждого проваливаемого choice-вопроса correct непуст и ссылается на существующие варианты', () => {
    for (const q of choiceQuestions) {
      if (q.acceptAny) continue
      const ids = q.options.map((o) => o.id)
      expect(q.correct ?? [], `${q.id}: correct`).not.toHaveLength(0)
      for (const id of q.correct ?? []) {
        expect(ids, `${q.id}: correct ссылается на известный вариант`).toContain(id)
      }
    }
  })

  it('каждый ключ wrongByOption и successByOption существует среди вариантов', () => {
    for (const q of choiceQuestions) {
      const ids = q.options.map((o) => o.id)
      for (const key of Object.keys(q.wrongByOption ?? {})) {
        expect(ids, `${q.id}: wrongByOption[${key}]`).toContain(key)
      }
      for (const key of Object.keys(q.successByOption ?? {})) {
        expect(ids, `${q.id}: successByOption[${key}]`).toContain(key)
      }
    }
  })

  it('у каждого непроваливаемого choice-вопроса есть поздравление на каждый вариант', () => {
    for (const q of choiceQuestions) {
      if (!q.acceptAny) continue
      for (const option of q.options) {
        expect(
          Object.keys(q.successByOption ?? {}),
          `${q.id}: successByOption для ${option.id}`,
        ).toContain(option.id)
      }
    }
  })

  it('кодовое слово непусто, подсказки и отбивки непусты, giveUpAfter положителен', () => {
    expect(quiz.codeWord.trim()).not.toBe('')
    expect(quiz.codeWordHints.length).toBeGreaterThan(0)
    expect(quiz.codeWordWrong.length).toBeGreaterThan(0)
    expect(quiz.codeWordGiveUpAfter).toBeGreaterThan(0)
  })

  it('последняя подсказка появляется ровно тогда, когда гейт сдаётся', () => {
    // Иначе подсказка пообещает «введи что угодно» раньше, чем это станет
    // правдой, и сайт соврёт в самый неподходящий момент.
    expect(quiz.codeWordGiveUpAfter).toBe(quiz.codeWordHints.length - 1)
  })

  it('финал заполнен целиком, включая раскрытие по кнопке', () => {
    expect(quiz.finale.title.trim()).not.toBe('')
    expect(quiz.finale.text.trim()).not.toBe('')
    expect(quiz.finale.button.trim()).not.toBe('')
    expect(quiz.finale.reveal.title.trim()).not.toBe('')
    expect(quiz.finale.reveal.text.trim()).not.toBe('')
  })
})
