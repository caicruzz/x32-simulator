<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { plainStep } from './text'

/**
 * A label pinned beside a console control, naming the step to do there. It follows the control
 * as the page scrolls, and hides while the control is off screen.
 */
const props = defineProps<{ target: string; text: string; n: number }>()
const pos = ref<{ left: number; top: number; side: 'right' | 'left' } | undefined>()
const el = ref<HTMLElement>()
let raf = 0

function place() {
  raf = requestAnimationFrame(place)
  const t = document.querySelector(`.x32-surface [data-control-id="${CSS.escape(props.target)}"]`)
  if (!t) { pos.value = undefined; return }
  const r = t.getBoundingClientRect()
  if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || !r.width) { pos.value = undefined; return }
  const w = el.value?.offsetWidth ?? 220, gap = 12
  // A tall control (a fader) gets the label near its top, where the cap travels to.
  const top = Math.max(8, Math.min(innerHeight - 44, r.height > 120 ? r.top + 40 : r.top + r.height / 2 - 18))
  const side = r.right + gap + w <= innerWidth - 8 ? 'right' : 'left'
  pos.value = { left: side === 'right' ? r.right + gap : Math.max(8, r.left - gap - w), top, side }
}
onMounted(place)
onBeforeUnmount(() => cancelAnimationFrame(raf))
watch(() => props.target, () => { pos.value = undefined })
</script>

<template>
  <div ref="el" class="step-callout" :class="pos ? `step-callout-${pos.side}` : 'step-callout-off'"
       :style="pos ? { left: `${pos.left}px`, top: `${pos.top}px` } : undefined" aria-hidden="true">
    <span class="step-callout-n">{{ n }}</span>{{ plainStep(text) }}
  </div>
</template>

<style>
.step-callout{position:fixed;z-index:20;display:flex;align-items:center;gap:8px;max-width:min(320px,calc(100vw - 32px));padding:7px 12px 7px 8px;border-radius:8px;background:#4d8dff;color:#0d1622;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 8px 24px #0009;pointer-events:none}
.step-callout-off{visibility:hidden;left:0;top:0}
.step-callout-n{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;border:2px solid #0d1622;font-size:12px}
.step-callout::after{content:'';position:absolute;top:50%;transform:translateY(-50%);border:8px solid transparent}
.step-callout-right::after{left:-8px;border-left:0;border-right-color:#4d8dff}
.step-callout-left::after{right:-8px;border-right:0;border-left-color:#4d8dff}
</style>
