<script setup lang="ts">
import { computed, ref } from 'vue'
import { linearTaper, type Taper } from './taper'
import { formatDb, useContinuousControl } from './useContinuousControl'
import { useSkin } from './skin'

const props = withDefaults(defineProps<{
  modelValue: number
  min?: number
  max?: number
  defaultValue?: number
  step?: number
  resolution?: number
  taper?: Taper
  label: string
  controlId?: string
  marks?: number[]
  format?: (value: number) => string
  highlighted?: boolean
  disabled?: boolean
  hidden?: boolean
}>(), { min: -60, max: 6, defaultValue: 0, step: 1, resolution: 0.1 })

const emit = defineEmits<{
  'update:modelValue': [value: number]
  'interaction-start': []
  'interaction-end': []
}>()

const skin = useSkin()
const taper = computed(() => props.taper ?? linearTaper(props.min, props.max))
const format = computed(() => props.format ?? formatDb(props.min))
const track = ref<HTMLElement>()
const control = useContinuousControl({
  // modelValue can be briefly unset when used as a custom element, before properties are assigned.
  value: () => props.modelValue ?? props.defaultValue,
  set: v => emit('update:modelValue', v),
  min: () => props.min, max: () => props.max, defaultValue: () => props.defaultValue,
  step: () => props.step, resolution: () => props.resolution,
  taper: () => taper.value,
  dragPixels: () => track.value?.clientHeight || 200,
  disabled: () => props.disabled,
  format: v => format.value(v),
  onInteractionStart: () => emit('interaction-start'),
  onInteractionEnd: () => emit('interaction-end'),
})

const marks = computed(() => (props.marks ?? skin.faderMarks)
  .filter(m => m >= props.min && m <= props.max)
  .map(m => ({ value: m, text: m <= props.min ? '−∞' : m > 0 ? `+${m}` : String(m), bottom: `${taper.value.toPosition(m) * 100}%` })))

/** Grabbing the cap drags from where it is; pressing the track jumps there first. */
function onPointerdown(e: PointerEvent) {
  const root = e.currentTarget as HTMLElement
  if (!(e.target as HTMLElement).closest('.cc-fader-cap') && track.value) {
    const rect = track.value.getBoundingClientRect()
    if (rect.height) control.setPosition((rect.bottom - e.clientY) / rect.height)
  }
  control.beginDrag(e, root)
}

defineExpose({ demo: (target: number, ms?: number) => control.animateTo(target, ms) })
</script>

<template>
  <div v-show="!hidden" class="cc-fader" :class="{ 'cc-highlighted': highlighted, 'cc-disabled': disabled, 'cc-dragging': control.dragging.value }"
       :data-control-id="controlId" :aria-label="label" aria-orientation="vertical" v-bind="control.aria.value"
       @pointerdown="onPointerdown" @keydown="control.onKeydown" @wheel="control.onWheel" @dblclick="control.onDblclick">
    <div class="cc-fader-scale" aria-hidden="true">
      <span v-for="m in marks" :key="m.value" :style="{ bottom: m.bottom }">{{ m.text }}</span>
    </div>
    <div ref="track" class="cc-fader-track">
      <div class="cc-fader-slot" />
      <div class="cc-fader-cap" :style="{ bottom: `${control.position.value * 100}%` }" />
    </div>
  </div>
</template>

<style>
.cc-fader{position:relative;display:flex;gap:6px;height:100%;min-height:120px;padding:12px 4px;touch-action:none;user-select:none;cursor:grab;border-radius:6px;outline:none}
.cc-fader.cc-dragging{cursor:grabbing}
.cc-fader:focus-visible{box-shadow:0 0 0 2px var(--cc-highlight,#fff)}
.cc-fader-scale{position:relative;width:22px;font-size:9px;color:var(--cc-text)}
.cc-fader-scale span{position:absolute;right:0;transform:translateY(50%);white-space:nowrap}
.cc-fader-track{position:relative;width:var(--cc-fader-width,40px)}
.cc-fader-track::before,.cc-fader-track::after{content:'';position:absolute;top:0;bottom:0;width:28%;background:repeating-linear-gradient(to top,var(--cc-ticks,transparent) 0 1px,transparent 1px var(--cc-tick-gap,8px))}
.cc-fader-track::before{left:0}.cc-fader-track::after{right:0}
.cc-fader-slot{position:absolute;left:50%;top:0;bottom:0;width:6px;transform:translateX(-50%);background:var(--cc-track);border:1px solid var(--cc-track-border);border-radius:4px}
.cc-fader-cap{position:absolute;z-index:1;left:50%;width:var(--cc-cap-width,36px);height:var(--cc-cap-height,21px);transform:translate(-50%,50%);background:var(--cc-cap);border:1px solid var(--cc-cap-border);border-radius:var(--cc-cap-radius,3px);box-shadow:0 3px 6px #0008}
.cc-disabled{opacity:.45;cursor:not-allowed}
.cc-highlighted{box-shadow:0 0 0 2px var(--cc-highlight),0 0 18px 2px var(--cc-highlight);animation:cc-pulse 1.4s ease-in-out infinite}
@keyframes cc-pulse{50%{box-shadow:0 0 0 2px var(--cc-highlight),0 0 6px 0 var(--cc-highlight)}}
@media (prefers-reduced-motion:reduce){.cc-highlighted{animation:none}}
</style>
