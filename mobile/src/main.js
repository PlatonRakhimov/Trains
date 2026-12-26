import { createApp, watch } from 'vue'
import App from './App.vue'
import './styles.css'
import { state } from './store.js'

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
function applyTheme() {
  const theme = state.settings.theme ?? 'dark'
  document.documentElement.dataset.theme = theme === 'system'
    ? (systemTheme.matches ? 'dark' : 'light')
    : theme
}
watch(() => state.settings.theme, applyTheme, { immediate: true, flush: 'sync' })
systemTheme.addEventListener('change', applyTheme)

createApp(App).mount('#app')
