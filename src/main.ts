import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

// Dev-only control playground: http://localhost:5173/?playground
if (import.meta.env.DEV && new URLSearchParams(location.search).has('playground')) {
  import('./playground/Playground.vue').then(m => createApp(m.default).mount('#app'))
} else {
  createApp(App).mount('#app')
}
