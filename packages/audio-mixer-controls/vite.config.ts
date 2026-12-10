/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Two library builds share one source tree:
//   default mode  → dist/index.js + dist/style.css (Vue components)
//   --mode elements → dist/elements.js (custom elements, styles inlined into each shadow root)
export default defineConfig(({ mode }) => {
  const elements = mode === 'elements'
  return {
    plugins: [vue({ customElement: elements })],
    build: {
      emptyOutDir: !elements,
      cssCodeSplit: false,
      lib: {
        entry: elements ? { elements: 'src/elements.ts' } : { index: 'src/index.ts' },
        formats: ['es'],
        cssFileName: 'style',
      },
      rollupOptions: { external: ['vue'] },
    },
    test: { environment: 'jsdom', include: ['src/**/*.test.ts'] },
  }
})
