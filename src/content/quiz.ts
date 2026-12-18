import data from './quiz.json'

export type ChoiceOption = {
  id: string
  label: string
}

type BaseQuestion = {
  id: string
  title: string
  /** Подсказка под вопросом. Необязательна. */
  hint?: string
  /** Правильно всё: вопрос ведёт дальше при любом непустом ответе. */
  acceptAny?: boolean
  /** Пул отбивок на неверный ответ. Нужен только проваливаемым вопросам. */
  wrong?: string[]
  /** Текст при верном ответе. */
  success: string
  /** Свой текст успеха на конкретный вариант, по его id. */
  successByOption?: Record<string, string>
}

export type InputQuestion = BaseQuestion & {
  type: 'input'
  /** Принимаемые ответы. Сравнение идёт после нормализации. */
  accept?: string[]
}

export type ChoiceQuestion = BaseQuestion & {
  type: 'choice'
  options: ChoiceOption[]
  /** id правильных вариантов. Не нужен при acceptAny. */
  correct?: string[]
  /** Своя отбивка на конкретный неверный вариант, по его id. */
  wrongByOption?: Record<string, string>
}

export type Question = InputQuestion | ChoiceQuestion

export type Finale = {
  title: string
  text: string
  button: string
  /** Раскрывается по кнопке — последняя надпись перед вручением. */
  reveal: {
    title: string
    text: string
  }
}

export type Quiz = {
  codeWord: string
  /** Что ещё принять за кодовое слово. Пробелы внутри не важны. */
  codeWordAccept?: string[]
  /** Подсказки по порядку: с каждой ошибкой берётся следующая. */
  codeWordHints: string[]
  codeWordWrong: string[]
  /** После стольких промахов гейт пропускает любой непустой ввод. */
  codeWordGiveUpAfter: number
  questions: Question[]
  finale: Finale
}

// TypeScript выводит из JSON `type: string`, а не литералы 'input' | 'choice',
// поэтому форму приходится утверждать здесь. Содержимое стережёт quiz.test.ts:
// он падает, если в JSON разъедутся id, варианты или обязательные тексты.
export const quiz = data as Quiz
