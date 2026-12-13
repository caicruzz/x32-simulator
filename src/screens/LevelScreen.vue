<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { x32Compact } from '../console/profile'
import { createConsoleState } from '../console/state'
import X32Surface from '../console/X32Surface.vue'
import CoachPanel from '../game/CoachPanel.vue'
import SignalFlow from '../game/SignalFlow.vue'
import StepCallout from '../game/StepCallout.vue'
import StepText from '../game/StepText.vue'
import type { SignalSnapshot } from '../game/flow'
import { LEVEL1_LOOP, LEVEL1_SOURCES } from '../game/level1'
import { completedStages, completeStage, resetLevel, restartStage, type Progress } from '../game/progress'
import { StageRunner } from '../game/runner'
import { useGameText } from '../game/text'
import { SignalMonitor } from '../game/signal'
import type { Level, Objective, ObjectiveContext, ShowMeTools } from '../game/types'
import { useConsoleAudio } from '../useConsoleAudio'

const props = defineProps<{ level: Level; progress: Progress }>()
const emit = defineEmits<{ progress: [Progress] }>()

const profile = x32Compact
const sources = LEVEL1_SOURCES
const state = createConsoleState(profile, sources, {})
// Levels loop the chorus, where every track plays, so levels don't swing between song sections.
const audio = useConsoleAudio(state, profile, sources, { loopRegion: LEVEL1_LOOP })
const { t, channelName, objectiveText, stageText, levelText } = useGameText()
const monitor = new SignalMonitor()
const answers = reactive<Record<string, string>>({})
const ctx: ObjectiveContext = {
  state, profile, signal: monitor, answers,
  get playing() { return audio.playing.value },
}

const done = computed(() => completedStages(props.progress, props.level.id))
const firstOpen = props.level.stages.findIndex(s => !done.value.includes(s.id))
/** The newest progress, including changes emitted but not yet passed back down as a prop. */
let latest = props.progress
watch(() => props.progress, p => { latest = p })
function save(p: Progress) { if (p !== latest) { latest = p; emit('progress', p) } }
// Opening a finished level plays it again from the top, with fresh progress.
if (firstOpen < 0) save(resetLevel(latest, props.level.id))
const stageIndex = ref(firstOpen < 0 ? 0 : firstOpen)
const stage = computed(() => props.level.stages[stageIndex.value]!)
const runner = shallowRef<StageRunner>()
const view = reactive({ index: 0, hint: false, hold: 0, learned: undefined as Objective | undefined, wrong: '', stageDone: false, showingMe: false, showMeReady: false, stepsDone: [] as boolean[] })
const snapshot = reactive<SignalSnapshot>({ playing: false, inputDb: [], inputClip: [], outputDb: -Infinity })
const levelDone = computed(() => props.level.stages.every(s => done.value.includes(s.id)))
const isLast = computed(() => stageIndex.value === props.level.stages.length - 1)

/** Bumped on every stage (re)start so a running "Show me" stops moving controls. */
let showMeRun = 0

function startStage(i: number) {
  showMeRun++
  stageIndex.value = i
  save(restartStage(latest, props.level.id, props.level.stages[i]!.id))
  const r = new StageRunner(props.level.stages[i]!, performance.now())
  r.start(state, profile)
  runner.value = r
  monitor.reset()
  for (const k of Object.keys(answers)) delete answers[k]
  Object.assign(view, { index: 0, hint: false, hold: 0, learned: undefined, wrong: '', stageDone: false, showingMe: false, showMeReady: false, stepsDone: [] })
}

const objective = computed(() => { void view.index; return view.stageDone ? undefined : runner.value?.current })
/** The channel the flow strip follows: the selected one, or the first. */
const focus = computed(() => (typeof state.selected === 'number' && state.channels[state.selected]?.stem ? state.selected : 0))
const text = computed(() => (objective.value ? objectiveText(objective.value) : undefined))
const levelCopy = computed(() => levelText(props.level))
/** The first step not done yet. */
const currentStep = computed(() => { const i = view.stepsDone.indexOf(false); return i < 0 ? view.stepsDone.length - 1 : i })
/** Once the hint is up, a callout on the console points at the control for the current step. */
const callout = computed(() => {
  const o = objective.value, st = o?.steps?.[currentStep.value]
  if (!view.hint || !o || !st || !text.value) return undefined
  const target = st.target?.(ctx) ?? o.highlight(ctx)[0]
  return target && { target, text: text.value.steps[currentStep.value]!.text, n: currentStep.value + 1 }
})
const highlight = computed(() => (view.hint && objective.value ? objective.value.highlight(ctx) : []))

// ---- Frame loop: measure, judge, report -----------------------------------
let raf = 0, lastSnapshot = 0
function frame(now: number) {
  raf = requestAnimationFrame(frame)
  const r = runner.value
  if (!r) return
  const live = sources.length
  const inputs = Array.from({ length: live }, (_, i) => (audio.playing.value ? audio.level(i) : 0))
  const outputs = audio.playing.value ? [audio.output(0), audio.output(1)] : [0, 0]
  monitor.push(now, inputs, outputs, state.channels.map(c => c.gain))
  for (const e of r.tick(now, ctx)) {
    if (e.type === 'objective-complete') { view.learned = e.objective; view.wrong = ''; audio.chime() }
    else { view.stageDone = true; save(completeStage(latest, props.level.id, r.stage.id)) }
  }
  view.index = r.index
  view.hint = r.hintVisible(now)
  view.showMeReady = r.showMeAvailable(now)
  const steps = r.current?.steps ?? []
  const doneNow = steps.map(s => s.done?.(ctx) ?? false)
  if (doneNow.some((d, i) => d !== view.stepsDone[i]) || doneNow.length !== view.stepsDone.length) view.stepsDone = doneNow
  view.hold = r.holdProgress(now)
  if (now - lastSnapshot > 100) {
    lastSnapshot = now
    snapshot.playing = audio.playing.value
    snapshot.inputDb = inputs.map((_, i) => monitor.inputLevelDb(i, state.channels[i]!.gain))
    snapshot.inputClip = inputs.map((_, i) => monitor.inputClipped(i))
    snapshot.outputDb = monitor.outputPeakDb()
  }
}
// The console is taller than most screens: when the coach scrolls away, a slim bar keeps the objective in view.
const coachEl = ref<HTMLElement>()
const coachHidden = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  startStage(stageIndex.value); raf = requestAnimationFrame(frame)
  if (typeof IntersectionObserver === 'function' && coachEl.value) {
    observer = new IntersectionObserver(([e]) => { coachHidden.value = !e!.isIntersecting })
    observer.observe(coachEl.value)
  }
})
onBeforeUnmount(() => { cancelAnimationFrame(raf); observer?.disconnect() })

// ---- Coach actions --------------------------------------------------------
async function requestHint() {
  runner.value?.requestHint(performance.now()); view.hint = true
  await nextTick()
  document.querySelector('.x32-surface .cc-highlighted, .x32-surface .x32-ladder-highlighted')
    ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
}

/** Show-me plays at this fraction of the authored speed so learners can follow each move. */
const SHOW_ME_PACE = 0.5
const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
class ShowMeCancelled extends Error {}
/**
 * Show-me tools for one run. Once the stage restarts, they reject, so a show-me stops at its next
 * wait or animation and never writes to the new stage's console.
 */
function showMeTools(run: number): ShowMeTools {
  const live = () => run === showMeRun
  return {
    wait: ms => new Promise((resolve, reject) => setTimeout(() => (live() ? resolve() : reject(new ShowMeCancelled())), ms / SHOW_ME_PACE)),
    animate: (get, set, target, authoredMs = 900) => new Promise((resolve, reject) => {
      if (!live()) { reject(new ShowMeCancelled()); return }
      const ms = authoredMs / SHOW_ME_PACE
      const from = get(), t0 = performance.now()
      if (reduceMotion || from === target) { set(target); resolve(); return }
      const step = (t: number) => {
        if (!live()) { reject(new ShowMeCancelled()); return }
        const k = Math.min(1, (t - t0) / ms), ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
        set(from + (target - from) * ease)
        if (k < 1) requestAnimationFrame(step); else resolve()
      }
      requestAnimationFrame(step)
    }),
  }
}
async function showMe() {
  const o = objective.value
  if (!o?.showMe || view.showingMe || !view.showMeReady) return
  const run = showMeRun
  view.showingMe = true
  try { await o.showMe(ctx, showMeTools(run)) }
  catch (e) { if (!(e instanceof ShowMeCancelled)) throw e }
  finally { if (run === showMeRun) view.showingMe = false }
}
function answer(id: string) {
  const o = objective.value
  if (!o?.quiz) return
  answers[o.id] = id
  view.wrong = id === o.quiz.answer ? '' : id
}
</script>

<template>
  <main class="level">
    <nav class="stage-nav" :aria-label="t('level.stages')">
      <small>{{ t('level.heading', { n: level.number, title: levelCopy.title.toUpperCase() }) }}</small>
      <ol>
        <li v-for="(s, i) in level.stages" :key="s.id">
          <button class="stage-tab" :class="{ current: i === stageIndex, done: done.includes(s.id) }" :aria-current="i === stageIndex ? 'step' : undefined" @click="startStage(i)">
            <span aria-hidden="true">{{ done.includes(s.id) ? '✓' : i + 1 }}</span> {{ stageText(s).title }}
          </button>
        </li>
      </ol>
    </nav>

    <div class="level-grid">
      <div ref="coachEl">
        <section v-if="view.stageDone" class="stage-done" aria-live="polite">
          <small>{{ t('level.stageComplete', { n: stageIndex + 1 }) }}</small>
          <h2>{{ stageText(stage).title }} ✓</h2>
          <p v-if="view.learned">{{ objectiveText(view.learned).learned }}</p>
          <template v-if="isLast || levelDone">
            <div v-if="levelDone" class="recap">
              <h3>{{ t('level.levelComplete', { n: level.number }) }}</h3>
              <dl><template v-for="term in levelCopy.terms" :key="term.id"><dt>{{ term.term }}</dt><dd>{{ term.meaning }}</dd></template></dl>
            </div>
            <div class="stage-done-actions">
              <button v-if="!isLast" @click="startStage(stageIndex + 1)">{{ t('level.next', { title: stageText(level.stages[stageIndex + 1]!).title }) }}</button>
              <a class="button" href="#/">{{ t('level.home') }}</a>
              <a class="button secondary" href="#/free-play">{{ t('level.freePlay') }}</a>
            </div>
          </template>
          <div v-else class="stage-done-actions">
            <button @click="startStage(stageIndex + 1)">{{ t('level.next', { title: stageText(level.stages[stageIndex + 1]!).title }) }}</button>
            <button class="secondary" @click="startStage(stageIndex)">{{ t('level.replay') }}</button>
          </div>
        </section>
        <CoachPanel v-else :stage="stage" :objective="objective" :index="view.index" :playing="audio.playing.value" :busy="audio.busy.value"
                    :hint-visible="view.hint" :hold="view.hold" :learned="view.learned" :wrong-answer="view.wrong" :showing-me="view.showingMe" :show-me-ready="view.showMeReady" :steps-done="view.stepsDone" :current-step="currentStep"
                    @start="audio.start" @hint="requestHint" @show-me="showMe" @answer="answer" />
        <p v-if="audio.error.value" role="alert">{{ t(audio.error.value) }}</p>
      </div>
      <section class="level-flow" :aria-label="t('level.flow')">
        <div class="level-flow-head">
          <small>{{ t('level.flowHead', { name: channelName(state.channels[focus]!).toUpperCase() }) }}</small>
          <button class="secondary small" @click="audio.toggle" :disabled="audio.busy.value">{{ audio.playing.value ? t('audio.stopShort') : t('audio.playShort') }}</button>
        </div>
        <SignalFlow :state="state" :profile="profile" :signal="snapshot" :channel="focus" />
        <p class="level-flow-note">{{ t('level.flowNote') }}</p>
      </section>
    </div>
  </main>
  <div v-if="coachHidden && (objective || view.stageDone)" class="objective-bar" role="status">
    <span v-if="view.stageDone">{{ t('level.barDone') }} <a href="#" @click.prevent="coachEl?.scrollIntoView({ behavior: 'smooth' })">{{ t('level.barNext') }}</a></span>
    <template v-else-if="objective && text">
      <span class="objective-bar-text"><small>{{ view.index + 1 }}/{{ stage.objectives.length }}</small> {{ text.title }}</span>
      <span v-if="text.steps[currentStep]" class="objective-bar-step"><b>{{ currentStep + 1 }}.</b> <StepText :text="text.steps[currentStep]!.text" /></span>
      <span class="objective-bar-hint" v-if="view.hint && !objective.quiz">{{ text.hint }}</span>
      <span class="objective-bar-actions">
        <button v-if="objective.quiz" class="small" @click="coachEl?.scrollIntoView({ behavior: 'smooth' })">{{ t('coach.answer') }}</button>
        <template v-else>
          <button class="secondary small" :disabled="view.hint" @click="requestHint">{{ t('coach.hint') }}</button>
          <button v-if="objective.showMe && (view.showMeReady || view.showingMe)" class="secondary small" :disabled="view.showingMe || !audio.playing.value" @click="showMe">{{ t('coach.showMe') }}</button>
        </template>
      </span>
      <span class="coach-hold objective-bar-hold" :style="{ '--hold': view.hold }" aria-hidden="true"><span /></span>
    </template>
  </div>
  <StepCallout v-if="callout" :target="callout.target" :text="callout.text" :n="callout.n" />
  <X32Surface :state="state" :profile="profile" :level="audio.level" :output="audio.output" :highlight="highlight" />
</template>

<style>
.level{padding-top:18px;padding-bottom:18px}
.stage-nav ol{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:8px 0 16px;padding:0}
.stage-tab{background:#2a2b2e;color:#c9cbce;border:1px solid #45474b;padding:8px 12px;font-size:12px}
.stage-tab span{display:inline-block;min-width:16px;font-weight:700}
.stage-tab.done span{color:#7dff8f}
.stage-tab.current{background:#e4e5e8;color:#1c1d1f;border-color:#e4e5e8}
.stage-tab.current.done span{color:#1b7a2c}
.level-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:start;margin-bottom:18px}
.level-flow{padding:14px;border-radius:10px;background:#2a2b2e;border:1px solid #45474b}
.level-flow-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.level-flow-note{margin:6px 0 0;font-size:11px}
button.small{padding:6px 10px;font-size:11px}
.stage-done{padding:18px;border-radius:10px;background:#203826;border:1px solid #2f5a39}
.stage-done h2{margin:6px 0;font-size:22px;font-weight:500}
.stage-done p{color:#c9f2d0}
.stage-done-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
a.button{display:inline-block;background:#e4e5e8;color:#1c1d1f;border-radius:5px;padding:12px;text-decoration:none;font-size:13px}
a.button.secondary{background:transparent;color:#e4e5e8;border:1px solid #7d8794}
.recap h3{font-size:15px;color:#e4e5e8;margin:12px 0 8px}
.recap dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:0;font-size:13px}
.recap dt{font-weight:700;color:#e4e5e8}.recap dd{margin:0;color:#c9f2d0}
.objective-bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10;width:min(760px,calc(100vw - 24px));display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 14px 12px;border-radius:10px;background:#2a2b2eee;border:1px solid #6a6d72;box-shadow:0 10px 30px #000a;font-size:13px;backdrop-filter:blur(6px)}
.objective-bar a{color:#7dff8f}
.objective-bar-text{flex:1;min-width:200px;color:#e4e5e8}
.objective-bar-text small{color:#a9abaf;margin-right:6px}
.objective-bar-step{flex-basis:100%;order:2;color:#e6e9ee}
.objective-bar-step .step-key{font-size:11px;padding:3px 6px}
.objective-bar-hint{flex-basis:100%;order:3;font-size:12px;color:#eadfb8}
.objective-bar-actions{display:flex;gap:6px}
.objective-bar-hold{position:absolute;left:0;right:0;bottom:0;margin:0;border-radius:0 0 10px 10px}
@media(max-width:850px){.level-grid{grid-template-columns:minmax(0,1fr)}}
</style>
