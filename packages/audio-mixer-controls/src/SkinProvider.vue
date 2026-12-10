<script setup lang="ts">
import { provide, toRef } from 'vue'
import { genericSkin, skinKey, type Skin } from './skin'
const props = withDefaults(defineProps<{ skin?: Skin }>(), { skin: () => genericSkin })
// Provide a live getter-backed object so swapping skins updates every control.
const skin = toRef(props, 'skin')
provide(skinKey, new Proxy({} as Skin, { get: (_, key) => skin.value[key as keyof Skin] }))
</script>
<template>
  <div class="cc-skin" :data-skin="skin.name" :style="skin.tokens"><slot /></div>
</template>
