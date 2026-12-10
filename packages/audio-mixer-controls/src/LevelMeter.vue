<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { MeterState, defaultMeterOptions, type MeterOptions } from './meterMath'
import { onMeterFrame } from './meterTicker'
import { useSkin, type MeterSegment } from './skin'

const props = withDefaults(defineProps<{
  /** Called every frame; returns the current linear peak (0..1+). Kept out of Vue reactivity on purpose. */
  source: () => number
  label: string
  controlId?: string
  segments?: MeterSegment[]
  /** dBFS range shaded as the target, e.g. [-18, -6]. */
  targetZone?: readonly [number, number]
  options?: Partial<MeterOptions>
  hidden?: boolean
}>(), {})

const skin = useSkin()
const canvas = ref<HTMLCanvasElement>()
const state = new MeterState({ ...defaultMeterOptions, ...props.options }, props.targetZone)
watch(() => props.targetZone, z => { state.zone = z })
/** Latest reading, for the objective engine. Updated every frame without triggering renders. */
const reading = shallowRef(state.reading)
let colors: Record<string, string> = {}
let lastAria = 0
let stop: (() => void) | undefined

function readColors() {
  if (!canvas.value) return
  const css = getComputedStyle(canvas.value)
  for (const key of ['off', 'signal', 'normal', 'hot', 'clip']) colors[key] = css.getPropertyValue(`--cc-led-${key}`).trim() || '#333'
  colors.zone = css.getPropertyValue('--cc-zone').trim() || 'transparent'
  colors.bg = css.getPropertyValue('--cc-meter-bg').trim() || '#000'
}

function draw(now: number) {
  const el = canvas.value
  if (!el) return
  const r = state.update(Math.abs(props.source()), now)
  reading.value = r
  if (now - lastAria > 100) {
    lastAria = now
    el.dataset.peak = String(10 ** (r.db / 20))
    el.setAttribute('aria-valuenow', String(Number.isFinite(r.displayDb) ? Math.round(r.displayDb) : -100))
  }
  const ctx = el.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr)
  if (!w || !h) return
  if (el.width !== w || el.height !== h) { el.width = w; el.height = h }
  const segments = props.segments ?? skin.meterSegments
  const n = segments.length, gap = Math.max(1, Math.round(dpr)), cell = (h - gap * (n - 1)) / n
  ctx.fillStyle = colors.bg!; ctx.fillRect(0, 0, w, h)
  const zone = props.targetZone
  segments.forEach((seg, i) => {
    const y = h - (i + 1) * cell - i * gap
    if (zone && seg.db >= zone[0] && seg.db <= zone[1]) { ctx.fillStyle = colors.zone!; ctx.fillRect(0, y - gap / 2, w, cell + gap) }
    const lit = seg.tone === 'clip' ? r.clipped : r.displayDb >= seg.db
    const held = !lit && seg.tone !== 'clip' && r.holdDb >= seg.db && (segments[i + 1] === undefined || r.holdDb < segments[i + 1]!.db)
    ctx.fillStyle = lit || held ? colors[seg.tone]! : colors.off!
    ctx.fillRect(1, y, w - 2, cell)
  })
}

onMounted(() => { readColors(); stop = onMeterFrame(draw) })
watch(() => skin.name, () => requestAnimationFrame(readColors))
onBeforeUnmount(() => stop?.())

defineExpose({ reading })
</script>

<template>
  <canvas v-show="!hidden" ref="canvas" class="cc-meter" role="meter" :aria-label="label" aria-valuemin="-100" aria-valuemax="0"
          aria-valuenow="-100" :data-control-id="controlId" />
</template>

<style>
.cc-meter{display:block;width:10px;height:100%;min-height:80px;border-radius:2px}
</style>
