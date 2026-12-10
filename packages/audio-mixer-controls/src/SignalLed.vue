<script setup lang="ts">
withDefaults(defineProps<{ on: boolean; label: string; tone?: 'signal' | 'normal' | 'hot' | 'clip' }>(), { tone: 'signal' })
</script>
<template>
  <span class="cc-led" :class="{ 'cc-led-on': on }" :style="{ '--cc-led-color': `var(--cc-led-${tone})` }"
        role="img" :aria-label="`${label}: ${on ? 'on' : 'off'}`" />
</template>
<style>
.cc-led{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--cc-led-off);box-shadow:inset 0 1px 2px #0008}
.cc-led-on{background:var(--cc-led-color);box-shadow:0 0 8px var(--cc-led-color)}
</style>
