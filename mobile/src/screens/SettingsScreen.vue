<script setup>
import { state } from '../store.js'
import NumberStepper from '../components/NumberStepper.vue'
import ChevronIcon from '../components/ChevronIcon.vue'

defineEmits(['back', 'data', 'exercises'])

const themes = [
  { id: 'dark', name: 'Полночь' },
  { id: 'graphite', name: 'Графит' },
  { id: 'light', name: 'Светлая' },
  { id: 'system', name: 'Как в системе' },
]
</script>

<template>
  <main class="screen">
    <header class="topbar">
      <button class="btn btn--icon" aria-label="Назад" @click="$emit('back')">←</button>
      <h1 class="topbar__title">Настройки</h1>
    </header>

    <section class="card">
      <h2 class="card__title" id="theme-heading">Тема</h2>
      <div role="radiogroup" aria-labelledby="theme-heading">
        <label v-for="theme in themes" :key="theme.id" class="theme-row">
          <span class="swatch" :class="theme.id" aria-hidden="true"></span>
          <span class="grow">{{ theme.name }}</span>
          <input v-model="state.settings.theme" type="radio" name="theme" :value="theme.id" />
        </label>
      </div>
    </section>

    <section class="card">
      <h2 class="card__title">Вес</h2>
      <NumberStepper v-model="state.settings.weightStep" label="Шаг по умолчанию, кг" :step="0.5" :min="0.5" small />
      <button class="list-item" @click="$emit('exercises')">
        <span>Шаг для отдельных упражнений</span>
        <ChevronIcon />
      </button>
    </section>

    <section class="card">
      <button class="list-item" @click="$emit('data')">
        <span>
          <strong class="card__title">Данные</strong>
          <span class="label">Резервная копия и восстановление</span>
        </span>
        <ChevronIcon />
      </button>
    </section>
  </main>
</template>

<style scoped>
.theme-row {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 48px;
  cursor: pointer;
}
.theme-row input { width: 20px; height: 20px; accent-color: var(--series-1); }
.swatch {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1px solid var(--border);
}
.dark { background: linear-gradient(135deg, #0d1117 50%, #80b5ff 50%); }
.graphite { background: linear-gradient(135deg, #101113 50%, #a4e49f 50%); }
.light { background: linear-gradient(135deg, #fff 50%, #2563eb 50%); }
.system { background: linear-gradient(90deg, #fff 50%, #0d1117 50%); }
.list-item { padding: 0; }
.label { display: block; margin-top: 4px; }
</style>
