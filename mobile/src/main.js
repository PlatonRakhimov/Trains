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
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
}
watch(() => state.settings.theme, applyTheme, { immediate: true, flush: 'sync' })
systemTheme.addEventListener('change', applyTheme)

createApp(App).mount('#app')
