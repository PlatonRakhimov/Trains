import { expect, it } from 'vitest'
import { exerciseHints, journalMonths } from '../history.js'

function session(id, date, workoutId, sets = []) {
  return { id, date, workoutId, cycle: id, exercises: [{ exerciseId: 'press', sets }] }
}

it('показывает последние четыре рабочих подхода и отдельно тот же день прошлого цикла', () => {
  const prior = session(1, '2026-12-01', 'a', [{ weight: 75, reps: 6 }])
  const other = session(2, '2026-12-03', 'b', [
    ...[10, 9, 8, 7, 6].map(reps => ({ weight: 80, reps })),
    { weight: 30, reps: 12, warmup: true },
  ])
  const warmup = session(3, '2026-12-04', 'c', [{ weight: 30, reps: 12, warmup: true }])
  const current = session(4, '2026-12-05', 'a')
  const hints = exerciseHints([prior, other, warmup, current], current, 'press')
  expect(hints.last.text).toBe('80×9/8/7/6')
  expect(hints.previous.text).toBe('75×6')
})

it('учитывает исправленные даты и порядок записей одного дня', () => {
  const make = (id, day) => session(id, '2026-11-' + day, 'a', [{ weight: 40, reps: id }])
  const log = [make(1, 21), make(2, 20), make(3, 20), make(4, 20), make(5, 18)]
  const hints = exerciseHints(log, log[2], 'press')
  expect(hints.last.text).toBe('40×2')
  expect(hints.previous.text).toBe(hints.last.text)
  expect(exerciseHints(log, log[4], 'press').last).toBeNull()
})

it('делит неделю на границе года, начинает новую в понедельник и сохраняет все записи', () => {
  const dates = ['2025-12-31', '2026-01-01', '2026-01-04', '2026-01-05']
  const log = Array.from({ length: 24 }, (_, i) => session(i, dates[i % 4], 'a'))
  const months = journalMonths(log)
  expect(months.map(m => m.key)).toEqual(['2026-01', '2025-12'])
  expect(months[0].weeks.map(w => w.label)).toEqual(['5–11 января', '1–4 января'])
  expect(months[1].weeks[0].label).toBe('29–31 декабря')
  expect(months.flatMap(m => m.weeks.flatMap(w => w.sessions))).toEqual(
    log.slice().reverse().sort((a, b) => b.date.localeCompare(a.date)),
  )
  expect(log[0].id).toBe(0)
})
