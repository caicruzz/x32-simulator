<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { LOCALES, setLocale } from './i18n'

const { t, locale } = useI18n()
</script>

<template>
  <span class="lang-switch" role="group" :aria-label="t('app.language')">
    <button v-for="l in LOCALES" :key="l.code" type="button" :lang="l.code" :aria-label="l.name"
            :aria-pressed="locale === l.code" :class="{ current: locale === l.code }" @click="setLocale(l.code)">{{ l.label }}</button>
  </span>
</template>

<style>
.header-end{display:flex;align-items:center;gap:14px;text-align:right}
header .brand{white-space:nowrap;margin-right:12px}
.lang-switch{display:inline-flex;flex-shrink:0;border:1px solid #55575b;border-radius:5px;overflow:hidden}
.lang-switch button{padding:4px 8px;font-size:11px;letter-spacing:1px;background:transparent;color:#a9abaf;border:0;border-radius:0}
.lang-switch button.current{background:#e4e5e8;color:#1c1d1f}
@media(max-width:600px){.header-end>span:first-child{display:none}}
</style>
