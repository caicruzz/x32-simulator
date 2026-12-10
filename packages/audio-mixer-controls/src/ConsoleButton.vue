<script setup lang="ts">
import { useToggle, type ToggleMode } from './useToggle'

const props = withDefaults(defineProps<{
  modelValue: boolean
  label: string
  mode?: ToggleMode
  /** Lit colour; defaults to the skin's lit token. */
  color?: string
  controlId?: string
  highlighted?: boolean
  disabled?: boolean
  hidden?: boolean
  /** Show the label printed on the panel below the button, as on hardware, instead of on the button. */
  printed?: boolean
  /** Accessible name when it should differ from the printed label (e.g. "Select Vocal" for a SELECT button). */
  accessibleName?: string
}>(), { mode: 'latch' })

const emit = defineEmits<{ 'update:modelValue': [value: boolean]; press: []; release: [] }>()

const toggle = useToggle({
  value: () => props.modelValue,
  set: v => emit('update:modelValue', v),
  mode: () => props.mode,
  disabled: () => props.disabled,
  onPress: () => emit('press'),
  onRelease: () => emit('release'),
})

defineExpose({
  /** "Show me": flash the button, then set it. */
  async demo(target = true) {
    for (let i = 0; i < 2; i++) {
      emit('update:modelValue', !props.modelValue)
      await new Promise(r => setTimeout(r, 180))
    }
    emit('update:modelValue', target)
  },
})
</script>

<template>
  <span v-show="!hidden" class="cc-button-wrap" :class="{ 'cc-printed': printed }">
  <button type="button" :aria-label="accessibleName ?? (printed ? label : undefined)" class="cc-button" :class="{ 'cc-lit': modelValue, 'cc-highlighted': highlighted, 'cc-disabled': disabled }"
          :style="color ? { '--cc-button-lit': color } : undefined" :data-control-id="controlId"
          :role="mode === 'latch' ? 'switch' : undefined" :aria-checked="mode === 'latch' ? modelValue : undefined"
          :aria-pressed="mode === 'momentary' ? modelValue : undefined" :aria-disabled="disabled || undefined"
          @pointerdown.prevent="mode === 'momentary' ? toggle.press() : undefined"
          @pointerup="mode === 'momentary' ? toggle.release() : undefined"
          @pointerleave="mode === 'momentary' && modelValue ? toggle.release() : undefined"
          @click="mode === 'latch' ? toggle.press() : undefined"
          @keydown="mode === 'momentary' ? toggle.onKeydown($event) : undefined"
          @keyup="mode === 'momentary' ? toggle.onKeyup($event) : undefined">
    <template v-if="!printed">{{ label }}</template>
  </button>
  <span v-if="printed" class="cc-button-print" aria-hidden="true">{{ label }}</span>
  </span>
</template>

<style>
.cc-button-wrap{display:inline-flex;flex-direction:column;align-items:center;gap:5px}
.cc-button-print{font-weight:600;font-size:9px;line-height:1;letter-spacing:.5px;color:var(--cc-print,var(--cc-text));white-space:nowrap}
.cc-printed .cc-button{min-width:var(--cc-button-size,34px);height:calc(var(--cc-button-size,34px) * .8);padding:0}
.cc-button{min-width:52px;padding:8px 10px;border:0;border-radius:5px;background:var(--cc-button);color:var(--cc-button-text);font-weight:600;font-size:10px;line-height:1;letter-spacing:1px;cursor:pointer;box-shadow:inset 0 -2px 0 #0006;transition:background .08s,box-shadow .08s}
.cc-button.cc-lit{background:var(--cc-button-lit);color:var(--cc-button-lit-text);box-shadow:0 0 12px var(--cc-button-lit),inset 0 -2px 0 #0003}
.cc-button:focus-visible{outline:2px solid var(--cc-highlight,#fff);outline-offset:3px}
.cc-button.cc-disabled{opacity:.45;cursor:not-allowed}
</style>
