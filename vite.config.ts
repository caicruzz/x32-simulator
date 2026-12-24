/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// The app uses the control library straight from source, so no library build is needed for dev or tests.
const controls = fileURLToPath(new URL('./packages/audio-mixer-controls/src/index.ts', import.meta.url))

// Pages builds set BASE_PATH (e.g. /x32-simulator/); local builds serve from /.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [vue()],
  // vue-i18n build flags: Composition API only, no global $t components, no devtools in production.
  define: { __VUE_I18N_FULL_INSTALL__: false, __VUE_I18N_LEGACY_API__: false, __INTLIFY_PROD_DEVTOOLS__: false },
  // Two pages: the First Mix game and the audio-mixer-controls docs at /controls/.
  build: { rollupOptions: { input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), controls: fileURLToPath(new URL('./controls/index.html', import.meta.url)) } } },
  resolve: { alias: { 'audio-mixer-controls': controls } },
  test: { environment: 'jsdom', include: ['src/**/*.test.ts', 'packages/*/src/**/*.test.ts'] },
})
