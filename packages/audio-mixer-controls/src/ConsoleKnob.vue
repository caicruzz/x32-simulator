<script setup lang="ts">
import { computed } from 'vue'
import { linearTaper, type Taper } from './taper'
import { formatDb, useContinuousControl } from './useContinuousControl'

const props = withDefaults(defineProps<{
  modelValue: number
  min?: number
  max?: number
  defaultValue?: number
  step?: number
  resolution?: number
  taper?: Taper
  /** Value ring grows from the centre (pan) instead of from the left (gain). */
  bipolar?: boolean
  label: string
  controlId?: string
  size?: number
  format?: (value: number) => string
  highlighted?: boolean
  disabled?: boolean
  hidden?: boolean
}>(), { min: 0, max: 1, defaultValue: 0, step: 1, resolution: 0.1, size: 56 })

const emit = defineEmits<{
  'update:modelValue': [value: number]
  'interaction-start': []
  'interaction-end': []
}>()

const SWEEP = 270, START = -135
const taper = computed(() => props.taper ?? linearTaper(props.min, props.max))
const format = computed(() => props.format ?? formatDb(Number.NEGATIVE_INFINITY))
const control = useContinuousControl({
  // modelValue can be briefly unset when used as a custom element, before properties are assigned.
  value: () => props.modelValue ?? props.defaultValue,
  set: v => emit('update:modelValue', v),
  min: () => props.min, max: () => props.max, defaultValue: () => props.defaultValue,
  step: () => props.step, resolution: () => props.resolution,
  taper: () => taper.value,
  dragPixels: () => 200,
  disabled: () => props.disabled,
  format: v => format.value(v),
  onInteractionStart: () => emit('interaction-start'),
  onInteractionEnd: () => emit('interaction-end'),
})

const angle = computed(() => START + control.position.value * SWEEP)
const R = 42
const point = (deg: number) => {
  const rad = ((deg - 90) * Math.PI) / 180
  return `${50 + R * Math.cos(rad)} ${50 + R * Math.sin(rad)}`
}
const arc = (from: number, to: number) => {
  if (Math.abs(to - from) < 0.01) return ''
  const [a, b] = from < to ? [from, to] : [to, from]
  return `M ${point(a)} A ${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${point(b)}`
}
const valueArc = computed(() => arc(props.bipolar ? 0 : START, angle.value))

defineExpose({ demo: (target: number, ms?: number) => control.animateTo(target, ms) })
</script>

<template>
  <div v-show="!hidden" class="cc-knob" :class="{ 'cc-highlighted': highlighted, 'cc-disabled': disabled, 'cc-dragging': control.dragging.value }"
       :style="{ width: `${size}px`, height: `${size}px` }" :data-control-id="controlId" :aria-label="label" v-bind="control.aria.value"
       @pointerdown="control.beginDrag($event, $event.currentTarget as Element)" @keydown="control.onKeydown" @wheel="control.onWheel" @dblclick="control.onDblclick">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path class="cc-knob-ring" :d="arc(START, START + SWEEP)" />
      <path v-if="valueArc" class="cc-knob-value" :d="valueArc" />
      <circle class="cc-knob-body" cx="50" cy="50" r="32" />
      <line class="cc-knob-pointer" x1="50" y1="50" x2="50" y2="22" :transform="`rotate(${angle} 50 50)`" />
    </svg>
  </div>
</template>

<style>
.cc-knob{position:relative;border-radius:50%;touch-action:none;user-select:none;cursor:grab;outline:none}
.cc-knob.cc-dragging{cursor:grabbing}
.cc-knob:focus-visible{box-shadow:0 0 0 2px var(--cc-highlight,#fff)}
.cc-knob svg{width:100%;height:100%;display:block;overflow:visible}
.cc-knob-ring{fill:none;stroke:var(--cc-ring-off);stroke-width:var(--cc-ring-width,6);stroke-linecap:var(--cc-ring-cap,round);stroke-dasharray:var(--cc-ring-dash,none)}
.cc-knob-value{fill:none;stroke:var(--cc-ring-on);stroke-width:var(--cc-ring-width,6);stroke-linecap:var(--cc-ring-cap,round);stroke-dasharray:var(--cc-ring-dash,none);filter:var(--cc-ring-glow,none)}
.cc-knob-body{fill:var(--cc-knob-body);stroke:var(--cc-knob-edge,#0008);stroke-width:2}
.cc-knob-pointer{stroke:var(--cc-knob-pointer);stroke-width:4;stroke-linecap:round}
</style>
