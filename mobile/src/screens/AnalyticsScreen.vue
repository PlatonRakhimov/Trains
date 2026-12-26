<script setup>
import { computed, ref, watch } from 'vue'
import { state } from '../store.js'
import { exercisesByDays, filterRows, sessionStats } from '@shared/analysis.js'
import { formatNumber as fmt, formatSets } from '@shared/calc.js'
import { formatDateRu } from '@shared/date.js'
import LineChart from '@shared/LineChart.vue'
import ChevronIcon from '../components/ChevronIcon.vue'

defineEmits(['back'])

const exercises = computed(() => exercisesByDays(state.sessions))
const exerciseId = ref(exercises.value[0]?.id ?? '')
const dateFrom = ref('')
const dateTo = ref('')
const cycle = ref(null)
const filtered = computed(() => !!(dateFrom.value || dateTo.value || cycle.value != null))
function reset() {
  dateFrom.value = dateTo.value = ''
  cycle.value = null
}

const all = computed(() => sessionStats(state.sessions, exerciseId.value))
const cycles = computed(() => [...new Set(state.sessions.map(s => s.cycle))].sort((a,b) => a-b))
const history = computed(() => filterRows(all.value, {
  dateFrom: dateFrom.value, dateTo: dateTo.value, cycleFrom: cycle.value, cycleTo: cycle.value,
}))
const hasWeight = computed(() => all.value.some(s => s.maxWeight > 0))
const metrics = computed(() => {
  if (!hasWeight.value) return [{ key: 'reps', title: 'Всего повторов', unit: '' }]
  if (!exerciseId.value) return [{ key: 'volume', title: 'Общий объём', unit: 'кг' }]
  return [
    { key: 'lombardi', label: 'Ломбарди', title: 'Расчётный 1ПМ', unit: 'кг', set: 'bestSet' },
    { key: 'maxWeight', label: 'Макс. вес', title: 'Максимальный вес', unit: 'кг', set: 'heaviestSet' },
  ]
})
const selected = ref('lombardi')
watch(exerciseId, () => { selected.value = 'lombardi' })
const metric = computed(() => metrics.value.find(m => m.key === selected.value) ?? metrics.value[0])
function setLabel(session) {
  const set = session[metric.value.set]
  return set ? set.weight + ' кг × ' + set.reps : ''
}
const values = computed(() => history.value.map(s => s[metric.value.key]))
const record = computed(() => history.value.reduce((best, s) =>
  !best || s[metric.value.key] >= best[metric.value.key] ? s : best, null))
const total = key => fmt(history.value.reduce((sum, s) => sum + s[key], 0))
const shortDate = date => date ? date.slice(5).split('-').reverse().join('.') : '—'
</script>

<template>
  <main class="screen analytics">
    <header class="topbar">
      <button class="btn btn--icon" aria-label="Назад" @click="$emit('back')">←</button>
      <h1 class="topbar__title">Аналитика</h1>
    </header>

    <section v-if="!exercises.length" class="card">
      <h2 class="card__title">Пока нет рабочих подходов</h2>
      <span>Запиши первый подход в дневнике, и здесь появится график.</span>
    </section>
    <template v-else>
      <section class="card controls">
        <select v-model="exerciseId" class="input exercise-select" aria-label="Упражнение">
          <option v-for="e in exercises" :key="e.id" :value="e.id">{{ e.name }} · {{ e.days }} дн.</option>
          <option value="">Все упражнения</option>
        </select>
        <details>
          <summary class="exercise-options__toggle">
            <ChevronIcon />
            {{ dateFrom ? formatDateRu(dateFrom, true) : dateTo ? 'С начала' : 'Всё время' }}
            {{ dateTo ? ' — ' + formatDateRu(dateTo, true) : dateFrom ? ' — сегодня' : '' }}
            · {{ cycle == null ? 'Все циклы' : 'Цикл ' + cycle }}
          </summary>
          <div class="dates">
            <label class="field"><span class="label">С даты</span><input v-model="dateFrom" type="date" class="input" /></label>
            <label class="field"><span class="label">По дату</span><input v-model="dateTo" type="date" class="input" /></label>
          </div>
          <div class="row filters">
            <select v-model="cycle" class="input" aria-label="Цикл">
              <option :value="null">Все циклы</option>
              <option v-for="n in cycles" :key="n" :value="n">Цикл {{ n }}</option>
            </select>
            <button class="btn" :disabled="!filtered" @click="reset">Сбросить</button>
          </div>
        </details>
      </section>

      <section v-if="!history.length" class="card">
        <span>{{ dateFrom && dateTo && dateFrom > dateTo ? 'Начальная дата позже конечной.' : 'За этот период нет рабочих подходов.' }}</span>
        <button class="btn" @click="reset">Сбросить фильтры</button>
      </section>
      <template v-else>
        <section class="card results">
          <div v-if="metrics.length > 1" class="segments" role="group" aria-label="Показатель">
            <button v-for="m in metrics" :key="m.key" class="segment"
              :class="{ 'segment--active': metric.key === m.key }"
              :aria-pressed="metric.key === m.key" @click="selected = m.key">{{ m.label }}</button>
          </div>
          <LineChart :title="metric.title" :unit="metric.unit" :values="values"
            :labels="history.map(s => shortDate(s.date))"
            :details="history.map(s => formatDateRu(s.date, true) + ' · цикл ' + s.cycle + (metric.set ? ' · ' + setLabel(s) : ''))">
            <template #caption="{ last }">
              <span class="label">{{ metric.title }} · {{ formatDateRu(history.at(-1).date, true) }}</span>
              <strong class="latest">{{ fmt(last) }} {{ metric.unit }}</strong>
            </template>
          </LineChart>
          <div class="totals">
            <span>Тренировок <b>{{ history.length }}</b></span>
            <span>Подходов <b>{{ total('workSets') }}</b></span>
            <span>Повторов <b>{{ total('reps') }}</b></span>
          </div>
        </section>

        <section class="card entries">
          <h2 class="card__title">По тренировкам</h2>
          <div v-for="s in history.slice().reverse()" :key="s.id" class="entry">
            <span class="entry-date">{{ formatDateRu(s.date, true) }} · цикл {{ s.cycle }}</span>
            <span v-if="metric.set">{{ setLabel(s) }}</span>
            <strong>{{ fmt(s[metric.key]) }} {{ metric.unit }}</strong>
            <span v-if="!metric.set" class="label entry-detail">{{ exerciseId ? formatSets(s.sets, '×') : 'Подходов ' + s.workSets + ' · повторов ' + s.reps }}</span>
            <span v-if="record.id === s.id" class="label entry-detail">{{ filtered ? 'Лучшее за период' : 'Личный рекорд' }}</span>
          </div>
          <details class="explanation">
            <summary class="exercise-options__toggle"><ChevronIcon />Как считается</summary>
            <p v-if="metric.key === 'lombardi'">Для каждого подхода считаем вес × повторы⁰·¹ и берём самую высокую оценку за тренировку.</p>
            <p v-if="metric.key === 'volume'">Суммируем вес × повторы по всем рабочим подходам.</p>
            <p>Каждая точка — одна тренировка. Подходы с отметкой «Разминка» исключены.</p>
          </details>
        </section>
      </template>
    </template>
  </main>
</template>

<style scoped>
.input, .field { min-width: 0; }
.dates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.dates input { padding: 0 4px; font-size: 14px; }
.filters { margin-top: 10px; }
.analytics { gap: 14px; }
.controls, .entries { gap: 0; }
.exercise-select {
  padding: 0;
  border: 0;
  border-radius: 0;
  font-size: clamp(20px, 6vw, 26px);
  font-weight: 650;
  letter-spacing: -0.025em;
  text-overflow: ellipsis;
}
.controls summary { font-size: 14px; }
.card.results { padding-top: 0; border-top: 0; gap: 14px; }
.segments { gap: 24px; }
.segment { flex: none; min-width: 0; padding: 0; }
.latest {
  display: block;
  font-size: 40px;
  line-height: 1.24;
  letter-spacing: -0.04em;
}
.chart { margin: 0; }
:deep(.chart__plot) { height: 180px; position: relative; margin-top: 10px; }
.totals {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  color: var(--muted);
  font-size: 13px;
}
.totals b { color: var(--text); }
.entries h2 { margin-bottom: 8px; }
.entry {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: baseline;
  padding: 14px 0;
  gap: 4px 12px;
  font-size: 15px;
}
.entry + .entry { border-top: 1px solid var(--border); }
.entry-date, .explanation { color: var(--muted); font-size: 14px; }
.entry strong { grid-column: 3; min-width: 72px; text-align: right; }
.entry-detail { grid-column: 1 / -1; overflow-wrap: anywhere; }
@media (max-width: 359px) {
  .entry-date { grid-column: 1 / -1; }
  .entry { row-gap: 6px; }
}
</style>
