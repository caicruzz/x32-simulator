<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{ done: [] }>()
// Phones and tablets: speakers can't reproduce bass and mislead level judgements.
const mobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
const toneOn = ref(false)

/** One second of a quiet 440 Hz tone, to set a safe listening volume. */
async function testTone() {
  if (toneOn.value) return
  toneOn.value = true
  const ctx = new AudioContext()
  try {
    await ctx.resume()
    const osc = ctx.createOscillator(), env = ctx.createGain(), t = ctx.currentTime
    osc.frequency.value = 440
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(0.06, t + 0.05)
    env.gain.setValueAtTime(0.06, t + 0.95); env.gain.linearRampToValueAtTime(0, t + 1)
    osc.connect(env); env.connect(ctx.destination); osc.start(t); osc.stop(t + 1.05)
    await new Promise(r => setTimeout(r, 1100))
  } finally { void ctx.close(); toneOn.value = false }
}
</script>

<template>
  <section class="welcome" aria-labelledby="welcome-title">
    <div>
      <small>BEFORE YOU START</small>
      <h2 id="welcome-title">🎧 {{ mobile ? 'Put on headphones.' : 'Use headphones or studio monitors.' }}</h2>
      <p v-if="mobile">Phone speakers can’t play the bass and drums properly, so you won’t hear what the faders are doing.</p>
      <p v-else>Laptop speakers hide the bass and drums. Headphones or monitors let you hear what every control really does.</p>
      <p>Start with your volume low, then play the test tone and raise it to a comfortable level.</p>
    </div>
    <div class="welcome-actions">
      <button class="secondary" :disabled="toneOn" @click="testTone">{{ toneOn ? 'Playing…' : '▶ Test tone' }}</button>
      <button @click="emit('done')">I’m ready</button>
    </div>
  </section>
</template>

<style>
.welcome{display:flex;gap:24px;justify-content:space-between;align-items:center;padding:22px;margin-bottom:16px;background:#333438;border:1px solid #55575b;border-radius:12px}
.welcome h2{margin:8px 0 4px;font-size:22px;font-weight:500}
.welcome p{margin:4px 0}
.welcome-actions{display:flex;gap:10px;flex-shrink:0}
button.secondary{background:transparent;color:#e4e5e8;border:1px solid #7d8794}
@media(max-width:850px){.welcome{flex-direction:column;align-items:stretch}}
</style>
