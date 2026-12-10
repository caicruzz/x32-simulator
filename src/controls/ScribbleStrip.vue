<script setup lang="ts">
withDefaults(defineProps<{ number: number | string; name: string; color: string; dim?: boolean }>(), {})
</script>
<template>
  <div class="cc-scribble" :class="{ 'cc-scribble-dim': dim }" :style="{ '--cc-scribble-color': color }" role="img" :aria-label="`Channel ${number}: ${name}`">
    <span class="cc-scribble-number">{{ number }}</span>
    <span class="cc-scribble-name">{{ name }}</span>
  </div>
</template>
<style>
.cc-scribble{position:relative;display:flex;flex-direction:column;justify-content:space-between;width:100%;max-width:var(--cc-scribble-width,64px);height:var(--cc-scribble-height,44px);padding:4px 6px;border-radius:4px;overflow:hidden;
  background:linear-gradient(160deg,color-mix(in srgb,var(--cc-scribble-color) 85%,white) 0%,var(--cc-scribble-color) 55%,color-mix(in srgb,var(--cc-scribble-color) 75%,black) 100%);
  border:1px solid color-mix(in srgb,var(--cc-scribble-color) 60%,white);box-shadow:0 0 10px color-mix(in srgb,var(--cc-scribble-color) 55%,transparent);
  color:#fff;font-weight:700;font-size:12px;line-height:1.1;text-shadow:0 1px 2px #0009}
.cc-scribble-number{font-size:13px}
.cc-scribble-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cc-scribble-dim{background:#26272a;border-color:#3a3b3f;box-shadow:none;color:#55575c;text-shadow:none}
</style>
