import type { ConsoleProfile } from '../console/profile'
import type { ConsoleState } from '../console/state'
import type { Level, Objective, ObjectiveContext } from './types'

/** Stems in channel order. Gains put each stem's peaks near −12 dBFS on its input meter. */
export const LEVEL1_SOURCES = [
  { name: 'Vocal', color: '#2f6dff', stem: 'vocal', gain: 43 },
  { name: 'Guitar', color: '#f0a531', stem: 'guitar', gain: 35 },
  { name: 'Bass', color: '#a44df0', stem: 'bass', gain: 37 },
  { name: 'Drums', color: '#2fc65a', stem: 'drums', gain: 34 },
]
const VOCAL = 0, GUITAR = 1, BASS = 2, DRUMS = 3
const GOOD_GAIN = LEVEL1_SOURCES.map(s => s.gain)
const LOW_GAIN_DROP = 20

// ---- Checks -------------------------------------------------------------

const ch = (c: ObjectiveContext, i: number) => c.state.channels[i]!
const faderNear = (db: number, lo: number, hi: number) => db >= lo && db <= hi
/** Input peaks sit in the target zone with no clipping. */
export const gainGood = (c: ObjectiveContext, i: number) => {
  const peak = c.signal.inputPeakDb(i)
  return c.signal.warm() && peak >= c.profile.targetZone[0] && peak <= c.profile.targetZone[1] && !c.signal.inputClipped(i)
}
/** The whole chain for one channel is open and set sensibly. */
const channelReady = (c: ObjectiveContext, i: number) =>
  gainGood(c, i) && ch(c, i).fader > -20 && ch(c, i).mainLR && !ch(c, i).mute
const mainOpen = (c: ObjectiveContext) => c.state.main.fader > c.profile.fader.min && !c.state.main.mute
/** Level a channel contributes to the mix: its recent input peak plus its fader, or silence. */
export const postFaderDb = (c: ObjectiveContext, i: number) => {
  const x = ch(c, i)
  if (!x.mainLR || x.mute || x.fader <= c.profile.fader.min) return -Infinity
  return c.signal.inputPeakDb(i) + x.fader
}

// ---- Console set-up helpers ---------------------------------------------

function silentConsole(s: ConsoleState, p: ConsoleProfile) {
  s.channels.forEach((c, i) => {
    c.gain = GOOD_GAIN[i] ?? p.gain.defaultValue
    c.fader = p.fader.min; c.mainLR = false; c.mute = false
  })
  s.main.fader = p.fader.min; s.main.mute = false; s.selected = VOCAL
}
function vocalUp(s: ConsoleState) {
  const v = s.channels[VOCAL]!; v.fader = 0; v.mainLR = true; s.main.fader = -5
}
function bandUp(s: ConsoleState) {
  for (const i of [GUITAR, BASS, DRUMS]) { const c = s.channels[i]!; c.gain = GOOD_GAIN[i]!; c.fader = -5; c.mainLR = true }
}

// ---- Show-me moves --------------------------------------------------------

const select = (c: ObjectiveContext, i: number | 'main') => { c.state.selected = i }

function stripObjectives(i: number, name: string, guided: boolean): Objective[] {
  const n = i + 1
  const ready: Objective = {
    id: `${name.toLowerCase()}-ready`,
    title: `Get the ${name.toLowerCase()} to the room.`,
    why: 'Same chain as the vocal: gain, fader, send to Main LR.',
    learned: `The ${name.toLowerCase()} is in the mix.`,
    hint: `Select channel ${n}, set its GAIN so the meter peaks in the green, raise its fader, and press MAIN LR BUS.`,
    highlight: () => [`ch${n}.select`, 'sel.gain', `ch${n}.fader`, 'sel.mainLR'],
    check: c => channelReady(c, i),
    holdMs: 2000,
    showMe: async (c, t) => {
      select(c, i)
      await t.animate(() => ch(c, i).gain, v => (ch(c, i).gain = v), GOOD_GAIN[i]!)
      await t.animate(() => ch(c, i).fader, v => (ch(c, i).fader = v), -5)
      ch(c, i).mainLR = true
    },
  }
  if (!guided) return [ready]
  return [
    {
      id: `${name.toLowerCase()}-gain`,
      title: `Select ${name} and set its gain so the meter peaks in the green.`,
      why: 'Every channel needs its own input level set first.',
      learned: `${name} gain is set.`,
      hint: `Press SELECT on channel ${n}, then turn GAIN until the LEVEL meter peaks around −12.`,
      highlight: c => (c.state.selected === i ? ['sel.gain', 'sel.meter'] : [`ch${n}.select`]),
      check: c => gainGood(c, i),
      holdMs: 3000,
      showMe: async (c, t) => { select(c, i); await t.animate(() => ch(c, i).gain, v => (ch(c, i).gain = v), GOOD_GAIN[i]!) },
    },
    {
      id: `${name.toLowerCase()}-fader`,
      title: `Raise the ${name} fader to around 0.`,
      why: 'The fader sets how much of this channel goes into the mix.',
      learned: `${name} fader is up.`,
      hint: `Drag the channel ${n} fader up to the 0 mark.`,
      highlight: () => [`ch${n}.fader`],
      check: c => ch(c, i).fader > -20,
      showMe: async (c, t) => { await t.animate(() => ch(c, i).fader, v => (ch(c, i).fader = v), 0) },
    },
    {
      id: `${name.toLowerCase()}-send`,
      title: `Send ${name} to the main speakers.`,
      why: 'A channel only reaches the room when it is sent to Main LR.',
      learned: `${name} is in the mix.`,
      hint: `With channel ${n} selected, press MAIN LR BUS.`,
      highlight: c => (c.state.selected === i ? ['sel.mainLR'] : [`ch${n}.select`]),
      check: c => channelReady(c, i),
      holdMs: 1000,
      showMe: async (c, t) => { select(c, i); await t.wait(300); ch(c, i).mainLR = true },
    },
  ]
}

// ---- The level ------------------------------------------------------------

export const level1: Level = {
  id: 'level-1',
  number: 1,
  title: 'Get the band to the room',
  summary: 'Follow the signal from the stage to the speakers: gain, channel fader, Main LR bus, main fader, front of house.',
  terms: [
    { term: 'Signal', meaning: 'Sound turned into electricity (and then numbers) so the mixer can work with it.' },
    { term: 'Gain', meaning: 'How strong the signal is when it enters the mixer. Set it so the meter peaks around −12.' },
    { term: 'Clipping', meaning: 'Too much gain. The signal hits the ceiling and distorts; the fader cannot fix it.' },
    { term: 'Channel fader', meaning: 'How much of one channel goes into the mix.' },
    { term: 'Main LR bus', meaning: 'The path that carries channels to the main speakers. A channel must be sent to it to be heard.' },
    { term: 'Main fader', meaning: 'The overall level of everything going to the main speakers.' },
    { term: 'FOH (front of house)', meaning: 'The main speakers the audience hears, and the mix position that runs them.' },
  ],
  stages: [
    {
      id: 'singer',
      title: 'Get the singer to the room',
      intro: 'The band is playing and the singer is singing, but the audience hears nothing. Follow the signal and open each stage of the path.',
      init: silentConsole,
      objectives: [
        {
          id: 'find-signal',
          title: 'Watch the Vocal meter on channel 1. Signal is arriving from the mic.',
          why: 'The meter shows sound reaching the mixer, even though the room is silent.',
          learned: 'Signal is arriving. Now open the path to the speakers.',
          hint: 'Look at the small LED meter on channel 1, under SELECT.',
          highlight: () => ['ch1.meter'],
          check: c => c.playing && c.signal.inputPresent(VOCAL),
          holdMs: 2500,
        },
        {
          id: 'vocal-fader',
          title: 'Raise the Vocal fader (channel 1) to the 0 mark.',
          why: 'The fader sets how much of this channel goes into the mix.',
          learned: 'The fader is up, but the channel is not sent anywhere yet.',
          hint: 'Drag the channel 1 fader cap up until it sits on 0, between −5 and +5.',
          highlight: () => ['ch1.fader'],
          check: c => faderNear(ch(c, VOCAL).fader, -5, 3),
          showMe: async (c, t) => { await t.animate(() => ch(c, VOCAL).fader, v => (ch(c, VOCAL).fader = v), 0) },
        },
        {
          id: 'vocal-send',
          title: 'Send the Vocal to the main speakers: SELECT channel 1, then press MAIN LR BUS.',
          why: 'A channel only reaches the room when it is sent to the Main LR bus.',
          learned: 'The vocal is on the Main LR bus. One more stage to open.',
          hint: 'SELECT is the top button on channel 1. MAIN LR BUS is in the BUS MIXES section at the top.',
          highlight: c => (c.state.selected === VOCAL ? ['sel.mainLR'] : ['ch1.select']),
          check: c => ch(c, VOCAL).mainLR,
          showMe: async (c, t) => { select(c, VOCAL); await t.wait(300); ch(c, VOCAL).mainLR = true },
        },
        {
          id: 'main-up',
          title: 'Raise the MAIN fader on the right.',
          why: 'Every channel meets at the main fader, which feeds the front-of-house speakers.',
          learned: 'First sound! Stage → gain → fader → Main LR → main fader → FOH speakers.',
          hint: 'The MAIN fader is the last fader on the right. Bring it up to around −5.',
          highlight: () => ['main.fader'],
          check: c => faderNear(c.state.main.fader, -10, 3) && mainOpen(c) && c.signal.outputPresent(),
          showMe: async (c, t) => { await t.animate(() => c.state.main.fader, v => (c.state.main.fader = v), -5) },
        },
      ],
    },
    {
      id: 'gain',
      title: 'Input level (gain)',
      intro: 'The singer stepped back from the mic, so the vocal arrives too quiet. Gain sets how strong the signal is when it enters the mixer.',
      init: (s, p) => { silentConsole(s, p); vocalUp(s); s.channels[VOCAL]!.gain = GOOD_GAIN[VOCAL]! - LOW_GAIN_DROP },
      objectives: [
        {
          id: 'gain-green',
          title: 'Select the Vocal and turn GAIN until the LEVEL meter peaks around −12.',
          why: 'Gain sets the input level. Aim for peaks between −18 and −6.',
          learned: 'Good gain: strong signal with room to spare.',
          hint: 'GAIN is the big knob in CONFIG / PREAMP. Watch the LEVEL / dB meter next to it.',
          highlight: c => (c.state.selected === VOCAL ? ['sel.gain', 'sel.meter'] : ['ch1.select']),
          check: c => gainGood(c, VOCAL),
          holdMs: 3000,
          showMe: async (c, t) => { select(c, VOCAL); await t.animate(() => ch(c, VOCAL).gain, v => (ch(c, VOCAL).gain = v), GOOD_GAIN[VOCAL]!) },
        },
        {
          id: 'gain-clip',
          title: 'Now push GAIN too far, until the CLIP light comes on.',
          why: 'You need to hear what too much gain sounds like.',
          learned: 'That crunch is clipping. Too much gain distorts, and pulling the fader down cannot fix it.',
          hint: 'Keep turning GAIN up until the top red CLIP LED lights.',
          highlight: () => ['sel.gain', 'sel.meter'],
          check: c => c.signal.inputClipped(VOCAL),
          holdMs: 300,
          showMe: async (c, t) => { select(c, VOCAL); await t.animate(() => ch(c, VOCAL).gain, v => (ch(c, VOCAL).gain = v), 60) },
        },
        {
          id: 'gain-back',
          title: 'Bring GAIN back down until the meter peaks in the green again.',
          why: 'Good gain is about the right level going in, not loudness.',
          learned: 'Clean again. Gain is for the input; faders are for the mix.',
          hint: 'Turn GAIN down until CLIP stays dark and peaks land around −12.',
          highlight: () => ['sel.gain', 'sel.meter'],
          check: c => gainGood(c, VOCAL),
          holdMs: 3000,
          showMe: async (c, t) => { select(c, VOCAL); await t.animate(() => ch(c, VOCAL).gain, v => (ch(c, VOCAL).gain = v), GOOD_GAIN[VOCAL]!) },
        },
        {
          id: 'gain-quiz',
          title: 'Quick check.',
          why: 'Gain and faders both change level, but they do different jobs.',
          learned: 'Right: the meter is green, so the input is fine. Use the fader to change how loud it is in the mix.',
          hint: 'Ask yourself: is the input level wrong, or just its place in the mix?',
          highlight: () => [],
          check: c => c.answers['gain-quiz'] === 'fader',
          holdMs: 0,
          quiz: {
            question: 'The vocal is too loud in the room, but its meter is peaking in the green. What do you move?',
            options: [{ id: 'gain', text: 'Its GAIN' }, { id: 'fader', text: 'Its channel fader' }, { id: 'main', text: 'The MAIN fader' }],
            answer: 'fader',
            explain: 'Gain is already right (green). The channel fader changes this channel in the mix without touching the others.',
          },
        },
      ],
    },
    {
      id: 'band',
      title: 'Bring in the band',
      intro: 'The guitar, bass and drums are playing into the console, but none of them reach the room yet, and their gain is too low.',
      init: (s, p) => {
        silentConsole(s, p); vocalUp(s)
        for (const i of [GUITAR, BASS, DRUMS]) s.channels[i]!.gain = GOOD_GAIN[i]! - LOW_GAIN_DROP
      },
      objectives: [...stripObjectives(GUITAR, 'Guitar', true), ...stripObjectives(BASS, 'Bass', false), ...stripObjectives(DRUMS, 'Drums', false)],
    },
    {
      id: 'balance',
      title: 'Make it sound like a band',
      intro: 'Everything reaches the room, but the singer is buried under the band. Balance the faders.',
      init: (s, p) => { silentConsole(s, p); vocalUp(s); bandUp(s); s.channels[VOCAL]!.fader = -25; for (const i of [GUITAR, BASS, DRUMS]) s.channels[i]!.fader = 0 },
      objectives: [
        {
          id: 'balance',
          title: 'Make the singer easy to hear over the band, with nothing in the red.',
          why: 'Mixing is mostly faders: bring up what matters, tuck in the rest.',
          learned: 'That is a mix. The vocal sits on top and nothing clips.',
          hint: 'Raise the Vocal fader, or lower the others, until the vocal is about as loud as the loudest instrument. Keep the main meters out of the red.',
          highlight: () => ['ch1.fader', 'ch2.fader', 'ch3.fader', 'ch4.fader'],
          check: c => {
            const levels = [VOCAL, GUITAR, BASS, DRUMS].map(i => postFaderDb(c, i))
            const loudest = Math.max(...levels)
            const out = c.signal.outputPeakDb()
            return c.signal.warm() && levels[VOCAL]! >= loudest - 3 && out >= -24 && !c.signal.outputClipped()
              && [VOCAL, GUITAR, BASS, DRUMS].every(i => !c.signal.inputClipped(i))
          },
          holdMs: 5000,
          showMe: async (c, t) => { await t.animate(() => ch(c, VOCAL).fader, v => (ch(c, VOCAL).fader = v), 0) },
        },
      ],
    },
    {
      id: 'faults',
      title: 'Fix the gig',
      intro: 'Something goes wrong at every gig. Each problem below has one cause. Find it and fix it.',
      hintDelayMs: 30000,
      init: (s, p) => { silentConsole(s, p); vocalUp(s); bandUp(s); s.selected = 'main' },
      objectives: [
        {
          id: 'fault-guitar',
          title: '“The audience can’t hear the guitar.”',
          why: 'Follow the guitar’s path: input, fader, send, main.',
          learned: 'The guitar was not sent to the Main LR bus.',
          hint: 'Its meter moves and its fader is up. Select the guitar and check MAIN LR BUS.',
          highlight: c => (c.state.selected === GUITAR ? ['sel.mainLR'] : ['ch2.select']),
          setup: s => { s.channels[GUITAR]!.mainLR = false },
          check: c => channelReady(c, GUITAR) && mainOpen(c),
          holdMs: 1500,
          showMe: async (c, t) => { select(c, GUITAR); await t.wait(300); ch(c, GUITAR).mainLR = true },
        },
        {
          id: 'fault-bass',
          title: '“The bass sounds crunchy.”',
          why: 'Crunch usually means clipping at the input.',
          learned: 'The bass gain was too high and clipping.',
          hint: 'Look for a red CLIP light. Select the bass and turn its GAIN down.',
          highlight: c => (c.state.selected === BASS ? ['sel.gain', 'sel.meter'] : ['ch3.select', 'ch3.meter']),
          setup: s => { s.channels[BASS]!.gain = GOOD_GAIN[BASS]! + 18 },
          check: c => gainGood(c, BASS),
          holdMs: 3000,
          showMe: async (c, t) => { select(c, BASS); await t.animate(() => ch(c, BASS).gain, v => (ch(c, BASS).gain = v), GOOD_GAIN[BASS]!) },
        },
        {
          id: 'fault-main',
          title: '“The whole room just went silent.”',
          why: 'When everything stops at once, look where everything meets.',
          learned: 'The main fader had been pulled down. Everything passes through it.',
          hint: 'Every channel meter still moves. Check the MAIN fader.',
          highlight: () => ['main.fader'],
          setup: (s, p) => { s.main.fader = p.fader.min },
          check: c => faderNear(c.state.main.fader, -15, 3) && mainOpen(c) && c.signal.outputPresent(),
          holdMs: 1500,
          showMe: async (c, t) => { await t.animate(() => c.state.main.fader, v => (c.state.main.fader = v), -5) },
        },
      ],
    },
  ],
}
