/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// The app uses the control library straight from source, so no library build is needed for dev or tests.
const controls = fileURLToPath(new URL('./packages/audio-mixer-controls/src/index.ts', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { 'audio-mixer-controls': controls } },
  test: { environment: 'jsdom', include: ['src/**/*.test.ts', 'packages/*/src/**/*.test.ts'] },
})
