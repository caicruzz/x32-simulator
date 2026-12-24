<script setup lang="ts">
import { computed } from 'vue'
import { stepParts } from './text'

/** Step text with printed console labels drawn as key caps. */
const props = defineProps<{ text: string }>()
const parts = computed(() => stepParts(props.text))
</script>

<template>
  <span class="step-text"><template v-for="(p, i) in parts" :key="i"><kbd v-if="p.label" class="step-key">{{ p.text }}</kbd><template v-else>{{ p.text }}</template></template></span>
</template>

<style>
.step-key{display:inline-block;font:600 12px/1 system-ui,sans-serif;letter-spacing:.04em;padding:4px 7px;margin:0 1px;border-radius:4px;background:#d9dbde;color:#1c1d1f;box-shadow:0 2px 0 #8b8e93;vertical-align:1px}
</style>
