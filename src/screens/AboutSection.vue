<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <!-- Native disclosure: open on every visit, and keyboard and screen-reader friendly without script. -->
  <details class="about" open>
    <summary><h2>{{ t('about.title') }}</h2></summary>
    <p>{{ t('about.bio') }}</p>
    <p>{{ t('about.purpose') }}</p>
    <p>{{ t('about.hope') }}</p>
  </details>
</template>

<style>
.about{margin-bottom:40px;padding:0 22px;background:#2a2b2e;border:1px solid #45474b;border-radius:12px}
.about[open]{padding-bottom:18px}
.about summary{display:flex;justify-content:space-between;align-items:center;margin:0 -22px;padding:18px 22px;border-radius:12px;cursor:pointer;list-style:none}
.about summary::-webkit-details-marker{display:none}
.about summary::after{content:'';flex-shrink:0;width:8px;height:8px;margin:0 4px;border:solid #a9abaf;border-width:0 2px 2px 0;transform:rotate(45deg)}
.about[open] summary::after{transform:rotate(-135deg)}
.about summary:hover::after{border-color:#e4e5e8}
.about summary:focus-visible{outline:2px solid white;outline-offset:2px}
.about h2{margin:0;font-size:18px}
.about p{max-width:70ch;margin:0 0 10px;font-size:14px;color:#c3c5c9}
</style>
