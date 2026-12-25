<script setup lang="ts">
import { ref } from 'vue'
import { events, props as propRows } from './props'

defineProps<{ id: string; title: string; component?: string; code: string }>()
const showCode = ref(false)
</script>

<template>
  <section :id="id" class="doc-section">
    <h2>{{ title }}</h2>
    <p class="doc-lead"><slot name="lead" /></p>
    <div class="doc-demo"><slot /></div>
    <div class="doc-code">
      <button class="doc-code-toggle" :aria-expanded="showCode" @click="showCode = !showCode">{{ showCode ? 'Hide code' : 'Show code' }}</button>
      <pre v-if="showCode"><code>{{ code.trim() }}</code></pre>
    </div>
    <template v-if="component && propRows[component]">
      <table class="doc-props">
        <thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
        <tbody><tr v-for="p in propRows[component]" :key="p.name"><td><code>{{ p.name }}</code></td><td><code>{{ p.type }}</code></td><td>{{ p.default ?? '' }}</td><td>{{ p.description }}</td></tr></tbody>
      </table>
      <p v-if="events[component]" class="doc-events"><b>Events and methods:</b> {{ events[component] }}</p>
    </template>
  </section>
</template>
