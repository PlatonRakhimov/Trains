import { formatSets, isWorkSet } from './calc.js'
import { isISODate, parseISODate } from './date.js'
import { previousSameWorkout } from './order.js'

// При совпадении дат сохраняем порядок создания записей.
function chronological(sessions) {
  return sessions.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''))
}

export function exerciseHints(sessions, current, exerciseId) {
  const ordered = chronological(sessions)
  const index = ordered.findIndex(s => s.id === current.id)
  const earlier = index < 0 ? ordered : ordered.slice(0, index)
  function result(session) {
    const exercise = session?.exercises.find(e => e.exerciseId === exerciseId && e.sets.some(isWorkSet))
    if (!exercise) return null
    const sets = exercise.sets.filter(isWorkSet).slice(-4)
    return { session, exercise, sets, text: formatSets(sets, '×') }
  }

  const previous = result(previousSameWorkout(earlier, current))
  let last = null
  for (let i = earlier.length - 1; i >= 0 && !last; i--) last = result(earlier[i])
  return { last, previous }
}

const monthFormat = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })

export function journalMonths(sessions) {
  const months = []
  for (const session of chronological(sessions).reverse()) {
    const date = isISODate(session.date) ? parseISODate(session.date) : null
    const key = date ? session.date.slice(0, 7) : ''
    let month = months.at(-1)
    if (month?.key !== key) {
      month = { key, label: date ? monthFormat.format(date) : 'Без даты', weeks: [], count: 0 }
      months.push(month)
    }
    month.count++
    // Делим переходящую неделю по границе месяца.
    const start = date ? Math.max(1, date.getDate() - (date.getDay() + 6) % 7) : 0
    let week = month.weeks.at(-1)
    if (week?.start !== start) {
      let label = 'Без даты'
      if (date) {
        const end = new Date(date)
        end.setDate(date.getDate() + 6 - (date.getDay() + 6) % 7)
        if (end.getMonth() !== date.getMonth()) end.setDate(0)
        label = (start === end.getDate() ? '' : start + '–') + dayFormat.format(end)
      }
      week = { start, label, sessions: [] }
      month.weeks.push(week)
    }
    week.sessions.push(session)
  }
  return months
}
