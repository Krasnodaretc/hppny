# hppny — новогодний квест-подарок: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Одностраничный новогодний квест: кодовое слово → шесть вопросов про
год → экран с подарком, который разворачивается по кнопке.

**Architecture:** Экран — это состояние в `App`, роутера нет. Весь текст лежит
в `src/content/quiz.json` и типизируется в `src/content/quiz.ts`. Чистая
логика (нормализация ответов, прогресс в `localStorage`) вынесена в `src/lib`
и покрыта unit-тестами; экраны покрыты тестами взаимодействия через
Testing Library. Анимации переходов — `motion`, салют — `canvas-confetti`,
снег — свой canvas-слой.

**Tech Stack:** Vite 8, React 19, TypeScript 7, `motion`, `canvas-confetti`,
Vitest + jsdom + @testing-library/react, oxlint.

**Spec:** [docs/superpowers/specs/2026-12-18-hppny-quest-design.md](../specs/2026-12-18-hppny-quest-design.md)

## Global Constraints

- Только клиентский код. Никакого бэкенда и внешних API.
- `vite.config.ts` держит `base: './'` — все пути к ассетам относительные.
- Все тексты на русском.
- Целевые браузеры: Safari на iPhone и свежий десктопный браузер.
- Высота экрана только через `100dvh`, никогда `100vh`.
- Отступы по краям через `env(safe-area-inset-*)`.
- У любого `<input>` размер шрифта не меньше `16px`, иначе Safari зумит
  страницу при фокусе.
- Не больше одного слоя `backdrop-filter` на экран.
- Никакого звука и музыки.
- Деплой — push в `main`, `.github/workflows/deploy.yml`, адрес
  `https://krasnodaretc.github.io/hppny/`.
- Коммиты только с личной идентичностью
  (`user.email` = `24586966+Krasnodaretc@users.noreply.github.com`).
  В репозитории она уже настроена — проверить `git config user.email`
  перед первым коммитом, не менять.
- Анти-цель, которой подчиняются все спорные решения: Вика не должна
  застрять. Любая неоднозначность трактуется в её пользу.

## Review Focus

Случаи, которые спека подразумевает, но прямо не описывает. Тест на каждый
добавлен в задачу, которой принадлежит код.

1. **Пустой или пробельный ответ.** Жмёт «Ответить» с пустым полем — не
   должно засчитаться даже у `acceptAny`-вопроса, иначе она проскочит вопрос
   и не поймёт, что произошло. → Задачи 2 и 5.
2. **Прогресс в `localStorage` указывает за пределы списка.** Егор правит
   JSON после того, как Вика начала, и сохранённый индекс больше числа
   вопросов. Должно откатиться на валидный шаг, а не показать белый экран.
   → Задача 3.
3. **Двойное нажатие «Ответить» во время анимации успеха.** Не должно
   проскочить следующий вопрос. → Задача 5.
4. **Enter на экранной клавиатуре iPhone.** Клавиатура закрывает кнопку, и
   отправка идёт кнопкой «Готово». Поля обязаны жить внутри `<form>` с
   `onSubmit`. → Задачи 4 и 5.
5. **Включён `prefers-reduced-motion`.** Анимации смягчаются, но экраны
   обязаны сменяться — иначе квест встанет насмерть. → Задача 7.

---

### Задача 1: Оснастка тестов, модель контента и `quiz.json`

**Files:**
- Modify: `package.json` (зависимости и скрипт `test`)
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/content/quiz.ts`
- Create: `src/content/quiz.json`
- Test: `src/content/quiz.test.ts`

**Interfaces:**
- Consumes: ничего.
- Produces:
  ```ts
  export type ChoiceOption = { id: string; label: string }

  export type BaseQuestion = {
    id: string
    title: string
    hint?: string
    acceptAny?: boolean
    wrong: string[]
    success: string
    successByOption?: Record<string, string>
  }

  export type InputQuestion = BaseQuestion & { type: 'input'; accept: string[] }
  export type ChoiceQuestion = BaseQuestion & {
    type: 'choice'
    options: ChoiceOption[]
    correct: string[]
    wrongByOption?: Record<string, string>
  }
  export type Question = InputQuestion | ChoiceQuestion

  export type Finale = {
    title: string
    text: string
    button: string
    reveal: { title: string; text: string }
  }

  export type Quiz = {
    codeWord: string
    codeWordHints: string[]
    codeWordWrong: string[]
    codeWordGiveUpAfter: number
    questions: Question[]
    finale: Finale
  }

  export const quiz: Quiz
  ```

- [ ] **Шаг 1: Поставить зависимости**

```bash
npm install motion canvas-confetti
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @types/canvas-confetti
```

Добавить в `package.json` скрипт `"test": "vitest run"`.

- [ ] **Шаг 2: Настроить Vitest**

`vitest.config.ts` — `environment: 'jsdom'`, `globals: true`,
`setupFiles: ['./src/test/setup.ts']`. В `src/test/setup.ts` — импорт
`@testing-library/jest-dom/vitest`.

Включить `vitest/globals` в `types` у `tsconfig.app.json`, чтобы `tsc -b`
не падал на `describe`/`it`.

- [ ] **Шаг 3: Написать падающий тест на целостность контента**

`src/content/quiz.test.ts`:

```ts
describe('quiz.json', () => {
  it('содержит ровно шесть вопросов', ...)
  it('не имеет повторяющихся id вопросов', ...)
  it('у каждого вопроса непустой title и непустой пул wrong', ...)
  it('у каждого input-вопроса непустой accept, если он не acceptAny', ...)
  it('у каждого choice-вопроса не меньше двух вариантов и уникальные id', ...)
  it('каждый id в correct существует среди options', ...)
  it('каждый ключ wrongByOption и successByOption существует среди options', ...)
  it('codeWordHints и codeWordWrong непусты, codeWordGiveUpAfter > 0', ...)
  it('finale и finale.reveal заполнены', ...)
})
```

- [ ] **Шаг 4: Прогнать тест и убедиться, что он падает**

Run: `npm test`
Expected: FAIL — `src/content/quiz.ts` не существует.

- [ ] **Шаг 5: Написать `src/content/quiz.ts` и `src/content/quiz.json`**

`quiz.ts` импортирует JSON и экспортирует его как `quiz: Quiz`.

`quiz.json` заполнить по разделу «Контент» спеки: шесть вопросов из таблицы
со всеми полями, тексты финала, кодовое слово-заглушка `НОВЫЙГОД` с
подсказками под неё.

Чего спека требует именно здесь:
- вопрос 1 `countries`, `accept: ["5", "пять"]`;
- вопрос 2 `best`, правильный `vika`, у варианта `all` своя шутка в
  `wrongByOption`;
- вопросы 3, 5, 6 — `acceptAny: true` с `successByOption` на каждый вариант;
- вопрос 4 `bella`, `accept: ["белла", "bella"]`;
- тон отбивок: подъёбка над ситуацией и над Егором, не над Викой; у каждого
  вопроса минимум три отбивки в пуле.

- [ ] **Шаг 6: Прогнать тесты**

Run: `npm test`
Expected: PASS

- [ ] **Шаг 7: Коммит**

```bash
git add package.json package-lock.json vitest.config.ts tsconfig.app.json src/test src/content
git commit -m "feat: модель контента квеста и тестовая оснастка"
```

---

### Задача 2: Сравнение ответов

**Files:**
- Create: `src/lib/answers.ts`
- Test: `src/lib/answers.test.ts`

**Interfaces:**
- Consumes: ничего.
- Produces:
  ```ts
  export function normalize(value: string): string
  export function isBlank(value: string): boolean
  export function matchesInput(value: string, accept: string[]): boolean
  export function isChoiceCorrect(optionId: string, correct: string[]): boolean
  ```

- [ ] **Шаг 1: Написать падающие тесты**

`src/lib/answers.test.ts`:

```ts
describe('normalize', () => {
  it('приводит к нижнему регистру и срезает пробелы по краям', ...)
  it('схлопывает повторяющиеся пробелы внутри', ...)
  it('заменяет ё на е', ...)
  it('убирает пунктуацию', ...) // 'Белла!' и 'белла' дают одно и то же
})

describe('isBlank', () => {
  it('пустая строка и строка из пробелов — пустые', ...)
  it('строка из одной только пунктуации — пустая', ...)
})

describe('matchesInput', () => {
  it('совпадение без учёта регистра и пробелов', ...)   // ' Белла ' ~ 'белла'
  it('принимает любой вариант из accept', ...)           // '5' и 'пять'
  it('не считает правильным пустой ввод', ...)           // '' при accept ['5']
  it('не считает правильным ответ с разорванным словом', ...) // 'бел ла'
})

describe('isChoiceCorrect', () => {
  it('правильный id проходит', ...)
  it('посторонний id не проходит', ...)
})
```

- [ ] **Шаг 2: Прогнать и убедиться, что падает**

Run: `npm test -- answers`
Expected: FAIL — модуль не найден.

- [ ] **Шаг 3: Реализовать `src/lib/answers.ts`**

`normalize`: нижний регистр → `ё`→`е` → удалить всё, кроме букв, цифр и
пробелов → схлопнуть пробелы → `trim`.
`matchesInput` возвращает `false` при `isBlank(value)` ещё до сравнения.

- [ ] **Шаг 4: Прогнать тесты**

Run: `npm test -- answers`
Expected: PASS

- [ ] **Шаг 5: Коммит**

```bash
git add src/lib/answers.ts src/lib/answers.test.ts
git commit -m "feat: щадящее сравнение ответов"
```

---

### Задача 3: Прогресс в `localStorage`

**Files:**
- Create: `src/lib/progress.ts`
- Test: `src/lib/progress.test.ts`

**Interfaces:**
- Consumes: ничего.
- Produces:
  ```ts
  export type Progress = { unlocked: boolean; questionIndex: number }

  export function readProgress(questionCount: number): Progress
  export function writeProgress(progress: Progress): void
  export function clearProgress(): void

  export function useProgress(questionCount: number): {
    progress: Progress
    unlock: () => void
    advance: () => void
    reset: () => void
  }
  ```
  Ключ хранилища — `hppny:progress`. `advance` увеличивает `questionIndex`
  на единицу без верхнего предела: `questionIndex === questionCount`
  означает «финал».

- [ ] **Шаг 1: Написать падающие тесты**

`src/lib/progress.test.ts`:

```ts
describe('readProgress', () => {
  it('на пустом хранилище даёт { unlocked: false, questionIndex: 0 }', ...)
  it('читает ранее записанное значение', ...)
  it('чинит индекс больше числа вопросов, возвращая questionCount', ...)
  it('чинит отрицательный индекс, возвращая 0', ...)
  it('переживает мусор в хранилище и даёт начальное состояние', ...)
  it('переживает недоступный localStorage и даёт начальное состояние', ...)
})

describe('useProgress', () => {
  it('unlock ставит unlocked и сохраняет', ...)
  it('advance двигает индекс и сохраняет', ...)
  it('reset чистит хранилище и возвращает в начало', ...)
})
```

Тест «чинит индекс больше числа вопросов» закрывает пункт 2 из Review Focus:
записать `{ unlocked: true, questionIndex: 99 }` при `questionCount = 6` и
ожидать `questionIndex === 6` (финал), а не падение.

- [ ] **Шаг 2: Прогнать и убедиться, что падает**

Run: `npm test -- progress`
Expected: FAIL — модуль не найден.

- [ ] **Шаг 3: Реализовать `src/lib/progress.ts`**

Любой доступ к `localStorage` обернуть в `try/catch`: в приватном режиме
Safari он кидает. Разбор JSON — тоже. При любой ошибке — начальное
состояние, без выброса наружу.

- [ ] **Шаг 4: Прогнать тесты**

Run: `npm test -- progress`
Expected: PASS

- [ ] **Шаг 5: Коммит**

```bash
git add src/lib/progress.ts src/lib/progress.test.ts
git commit -m "feat: прогресс квеста в localStorage"
```

---

### Задача 4: Экран входа

**Files:**
- Create: `src/screens/GateScreen.tsx`
- Test: `src/screens/GateScreen.test.tsx`

**Interfaces:**
- Consumes: `matchesInput`, `isBlank` из `src/lib/answers.ts`.
- Produces:
  ```ts
  export function GateScreen(props: {
    codeWord: string
    hints: string[]
    wrong: string[]
    giveUpAfter: number
    onUnlock: () => void
  }): JSX.Element
  ```
  Контент приходит пропсами, а не импортом из `quiz.ts` — иначе тесты гейта
  сломаются, как только Егор поправит кодовое слово в JSON. Значения
  подставляет `App` в задаче 6.

- [ ] **Шаг 1: Написать падающие тесты**

`src/screens/GateScreen.test.tsx`:

```tsx
describe('GateScreen', () => {
  it('показывает первую подсказку сразу', ...)
  it('правильное слово вызывает onUnlock', ...)
  it('правильное слово в другом регистре и с пробелами тоже проходит', ...)
  it('неправильное слово показывает отбивку и не вызывает onUnlock', ...)
  it('после каждой ошибки показывает следующую подсказку', ...)
  it('последняя подсказка держится, когда ошибок больше, чем подсказок', ...)
  it('после giveUpAfter ошибок пропускает любой непустой ввод', ...)
  it('пустой ввод не засчитывается и не увеличивает счётчик ошибок', ...)
  it('отправка по submit формы работает без клика по кнопке', ...)
})
```

Последний тест закрывает пункт 4 из Review Focus: `fireEvent.submit` по форме
обязан дать тот же результат, что клик.

- [ ] **Шаг 2: Прогнать и убедиться, что падает**

Run: `npm test -- GateScreen`
Expected: FAIL — компонент не найден.

- [ ] **Шаг 3: Реализовать `GateScreen`**

Разметка — `<form onSubmit>`, внутри `<input type="text">` и кнопка
`type="submit"`. Поле получает `autoFocus`, `autoComplete="off"`,
`autoCorrect="off"`, `autoCapitalize="characters"`.

Состояние: `value`, `misses`, `message`. Подсказка — элемент `misses` из
`hints`, но не дальше последнего. Отбивка — случайная из `wrong`, не
повторяющая предыдущую. При `misses >= giveUpAfter` любой непустой ввод
вызывает `onUnlock`.

Анимации не трогать — экран приходит и уходит через `AnimatePresence`
родителя, здесь только тряска карточки при ошибке.

- [ ] **Шаг 4: Прогнать тесты**

Run: `npm test -- GateScreen`
Expected: PASS

- [ ] **Шаг 5: Коммит**

```bash
git add src/screens/GateScreen.tsx src/screens/GateScreen.test.tsx
git commit -m "feat: экран входа с прощающим кодовым словом"
```

---

### Задача 5: Экран вопроса

**Files:**
- Create: `src/screens/QuizScreen.tsx`
- Test: `src/screens/QuizScreen.test.tsx`

**Interfaces:**
- Consumes: `Question` из `src/content/quiz.ts`, `matchesInput`,
  `isChoiceCorrect`, `isBlank`.
- Produces:
  ```ts
  export function QuizScreen(props: {
    question: Question
    index: number
    total: number
    onSolved: () => void
  }): JSX.Element
  ```
  `onSolved` зовётся один раз, после показа `success`.

- [ ] **Шаг 1: Написать падающие тесты**

`src/screens/QuizScreen.test.tsx`:

```tsx
describe('QuizScreen — вопрос с вводом', () => {
  it('показывает title и hint', ...)
  it('правильный ответ показывает success и зовёт onSolved', ...)
  it('неправильный показывает отбивку, не зовёт onSolved и чистит поле', ...)
  it('пустой ответ не засчитывается даже у acceptAny-вопроса', ...)
  it('у acceptAny-вопроса любой непустой ответ ведёт дальше', ...)
  it('submit формы работает без клика по кнопке', ...)
})

describe('QuizScreen — вопрос с вариантами', () => {
  it('рисует все варианты', ...)
  it('правильный вариант зовёт onSolved', ...)
  it('неправильный вариант показывает отбивку и оставляет на вопросе', ...)
  it('у варианта из wrongByOption своя отбивка вместо случайной', ...)
  it('у acceptAny-вопроса берёт текст из successByOption по выбранному id', ...)
  it('падает на success, когда варианта нет в successByOption', ...)
})

describe('QuizScreen — защита от двойного ответа', () => {
  it('повторная отправка до onSolved не зовёт onSolved второй раз', ...)
  it('после правильного ответа поле и кнопки заблокированы', ...)
})

describe('QuizScreen — прогресс', () => {
  it('рисует total точек и index+1 заполненных', ...)
  it('не показывает числовой счёт', ...) // нет текста вида '4 из 6'
})
```

Блок «защита от двойного ответа» закрывает пункт 3 из Review Focus, тест про
пустой ответ — пункт 1, тест про submit — пункт 4, последний тест про
прогресс — требование спеки «только точки, без цифр».

- [ ] **Шаг 2: Прогнать и убедиться, что падает**

Run: `npm test -- QuizScreen`
Expected: FAIL — компонент не найден.

- [ ] **Шаг 3: Реализовать `QuizScreen`**

Состояние: `value`, `message` (`{ kind: 'wrong' | 'success'; text: string }`),
`locked`. На правильный ответ: `locked = true`, показать `success`, через
паузу позвать `onSolved`. Пока `locked`, любая отправка игнорируется, поле и
кнопки получают `disabled`.

Выбор отбивки: сперва `wrongByOption[optionId]`, иначе случайная из `wrong`,
не повторяющая предыдущую. Выбор поздравления: `successByOption[optionId]`,
иначе `success`.

Поле ввода — внутри `<form onSubmit>`, `inputMode` числовой для вопроса
`countries`, текстовый для остальных.

- [ ] **Шаг 4: Прогнать тесты**

Run: `npm test -- QuizScreen`
Expected: PASS

- [ ] **Шаг 5: Коммит**

```bash
git add src/screens/QuizScreen.tsx src/screens/QuizScreen.test.tsx
git commit -m "feat: экран вопроса с отбивками и защитой от двойного ответа"
```

---

### Задача 6: Финал и сборка приложения

**Files:**
- Create: `src/screens/FinaleScreen.tsx`
- Create: `src/lib/confetti.ts`
- Modify: `src/App.tsx`
- Test: `src/screens/FinaleScreen.test.tsx`
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: `useProgress` (задача 3), `GateScreen` (4), `QuizScreen` (5),
  `quiz` и `Finale` (1).
- Produces:
  ```ts
  export function FinaleScreen(props: { finale: Finale }): JSX.Element
  export function burst(kind: 'small' | 'grand'): void   // src/lib/confetti.ts
  ```

- [ ] **Шаг 1: Написать падающие тесты**

`src/screens/FinaleScreen.test.tsx`:

```tsx
describe('FinaleScreen', () => {
  it('показывает title, text и кнопку', ...)
  it('до нажатия не показывает reveal', ...)
  it('по кнопке показывает reveal.title и reveal.text', ...)
  it('после нажатия кнопка пропадает', ...)
})
```

`src/App.test.tsx`:

```tsx
describe('App', () => {
  beforeEach(() => localStorage.clear())

  it('без прогресса показывает экран входа', ...)
  it('после верного кодового слова показывает первый вопрос', ...)
  it('проходит весь квест от входа до финала', ...)  // сквозной сценарий
  it('поднимает сохранённый прогресс после перемонтирования', ...)
  it('с ?reset в адресе начинает заново, несмотря на прогресс', ...)
})
```

Сквозной тест — главная страховка анти-цели: он доказывает, что квест
проходится до конца.

- [ ] **Шаг 2: Прогнать и убедиться, что падает**

Run: `npm test`
Expected: FAIL — `FinaleScreen` не найден, `App` всё ещё заглушка.

- [ ] **Шаг 3: Реализовать `src/lib/confetti.ts`**

Обёртка над `canvas-confetti`: `small` — короткий всплеск от центра,
`grand` — длинный залп из двух нижних углов. Внутри учитывать
`prefers-reduced-motion`: при включённом — один короткий всплеск вместо
серии, но не тишина.

- [ ] **Шаг 4: Реализовать `FinaleScreen`**

Состояние `revealed`. На монтировании — `burst('grand')`. По кнопке —
`revealed = true` и ещё один `burst('grand')`, кнопка убирается.

- [ ] **Шаг 5: Реализовать `App`**

`useProgress(quiz.questions.length)` даёт текущий экран:
`!unlocked` → `GateScreen` с `codeWord`, `codeWordHints`, `codeWordWrong` и
`codeWordGiveUpAfter` из `quiz`; `questionIndex < questions.length` →
`QuizScreen`; иначе `FinaleScreen`. Правильный ответ зовёт `advance` и
`burst('small')`. `?reset` в `location.search` вызывает `reset` один раз при
первом рендере.

Переходы между экранами — `AnimatePresence` из `motion`, уход влево и приход
справа, ключ — идентификатор текущего экрана.

- [ ] **Шаг 6: Прогнать все тесты**

Run: `npm test`
Expected: PASS

- [ ] **Шаг 7: Коммит**

```bash
git add src/screens/FinaleScreen.tsx src/screens/FinaleScreen.test.tsx src/lib/confetti.ts src/App.tsx src/App.test.tsx
git commit -m "feat: финал с подарком и сборка квеста целиком"
```

---

### Задача 7: Праздничный вид

**Files:**
- Create: `src/components/Snowfall.tsx`
- Create: `src/components/Garland.tsx`
- Modify: `src/index.css`
- Modify: `src/App.tsx` (вставить фон)
- Modify: `index.html` (`theme-color`, `apple-mobile-web-app-*`)
- Test: `src/components/Snowfall.test.tsx`

**Interfaces:**
- Consumes: ничего.
- Produces:
  ```ts
  export function Snowfall(): JSX.Element
  export function Garland(): JSX.Element
  ```

- [ ] **Шаг 1: Написать падающие тесты**

`src/components/Snowfall.test.tsx`:

```tsx
describe('Snowfall', () => {
  it('рисует canvas с aria-hidden', ...)
  it('снимает слушатели и останавливает цикл при размонтировании', ...)
  it('при prefers-reduced-motion не запускает requestAnimationFrame', ...)
})
```

Третий тест закрывает пункт 5 из Review Focus со стороны снега; проверка, что
экраны всё равно сменяются при `prefers-reduced-motion`, уже в сквозном тесте
задачи 6 — он ходит по квесту без участия анимаций.

- [ ] **Шаг 2: Прогнать и убедиться, что падает**

Run: `npm test -- Snowfall`
Expected: FAIL — компонент не найден.

- [ ] **Шаг 3: Реализовать `Snowfall`**

`<canvas>` на весь экран, `position: fixed`, `pointer-events: none`,
`aria-hidden`. Цикл на `requestAnimationFrame`. Число снежинок считается от
площади экрана и ограничено сверху; на узком экране — меньше. Цикл
останавливается на `visibilitychange`, когда вкладка скрыта, и при
`prefers-reduced-motion` не запускается вовсе.

- [ ] **Шаг 4: Реализовать `Garland` и общий стиль**

`Garland` — ряд огоньков вдоль верхней кромки, мигание на CSS-анимации,
`aria-hidden`.

В `src/index.css` — тёмный зимний фон с тёплым золотым свечением, типографика,
стиль карточки, кнопок и полей. Обязательное из Global Constraints: `100dvh`,
`env(safe-area-inset-*)`, `font-size: 16px` у полей,
`-webkit-text-size-adjust: 100%`, не больше одного `backdrop-filter`.
Под `@media (prefers-reduced-motion: reduce)` — убрать мигание гирлянды и
длинные переходы.

Десктоп: та же карточка по центру, крупнее и с более щедрым снегом.

- [ ] **Шаг 5: Прогнать тесты и линтер**

Run: `npm test && npm run lint`
Expected: PASS, без предупреждений.

- [ ] **Шаг 6: Коммит**

```bash
git add src/components src/index.css src/App.tsx index.html
git commit -m "feat: снег, гирлянда и зимний стиль"
```

---

### Задача 8: Живая проверка и деплой

**Files:**
- Modify: `.github/workflows/deploy.yml` (прогон тестов перед сборкой)
- Modify: `README.md`

- [ ] **Шаг 1: Собрать и проверить сборку локально**

Run: `npm run build && npm run preview`
Expected: сборка без ошибок `tsc -b`, превью открывается.

- [ ] **Шаг 2: Пройти квест в браузере на мобильном вьюпорте**

Открыть превью, выставить вьюпорт iPhone. Пройти целиком: неверное кодовое
слово → верное → все шесть вопросов, на каждом сперва неверный ответ, потом
верный → финал → кнопка подарка. Проверить, что подсказки на гейте
эскалируют, отбивки не повторяются подряд, снег не тормозит, клавиатура не
перекрывает поле ввода.

- [ ] **Шаг 3: Проверить восстановление прогресса и `?reset`**

Обновить страницу в середине квеста — должна открыться та же, где была.
Открыть с `?reset` — должен открыться экран входа.

- [ ] **Шаг 4: Добавить тесты в деплой**

В `.github/workflows/deploy.yml` вставить шаг `- run: npm test` между
`npm ci` и `npm run build`.

- [ ] **Шаг 5: Обновить README**

Добавить адрес сайта, команду `npm test`, и абзац о том, что весь текст
правится в `src/content/quiz.json` без изменения кода.

- [ ] **Шаг 6: Коммит и пуш**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "chore: тесты в CI и обновлённый README"
git push origin main
```

- [ ] **Шаг 7: Проверить деплой**

Run: `gh run watch`
Expected: workflow зелёный, `https://krasnodaretc.github.io/hppny/` отдаёт
сайт. Пройти квест на живом адресе с телефона.

---

## Что остаётся исполнителю

- Палитра, шрифты и тайминги в рамках «тёмный зимний фон, тёплые золотые
  акценты».
- Формулировки отбивок и поздравлений — по тону из спеки. Егор вычитает их
  в `quiz.json` после первой сборки.
- Устройство canvas-снега и гирлянды.
- Кодовое слово в `quiz.json` — заглушка `НОВЫЙГОД` до ответа Егора.
