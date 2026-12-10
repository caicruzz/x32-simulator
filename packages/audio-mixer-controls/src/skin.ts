import { inject, type InjectionKey } from 'vue'

export type SegmentTone = 'signal' | 'normal' | 'hot' | 'clip'
/** One LED in a meter ladder: lit when the level reaches `db`. */
export interface MeterSegment { db: number; tone: SegmentTone }

/**
 * A skin is everything visual about a console: design tokens (CSS custom properties
 * on the SkinProvider), default fader scale marks and the meter LED ladder.
 * Controls read tokens through CSS, so a new console is a new skin, not new controls.
 */
export interface Skin {
  name: string
  tokens: Record<`--cc-${string}`, string>
  faderMarks: number[]
  meterSegments: MeterSegment[]
}

const ladder = (dbs: number[]): MeterSegment[] =>
  dbs.map(db => ({ db, tone: db >= 0 ? 'clip' : db >= -6 ? 'hot' : db <= -48 ? 'signal' : 'normal' }))

export const genericSkin: Skin = {
  name: 'generic',
  tokens: {
    '--cc-text': '#a9abaf',
    '--cc-accent': '#e4e5e8',
    '--cc-highlight': '#ffffff',
    '--cc-track': '#111214',
    '--cc-track-border': '#4a4c50',
    '--cc-cap': 'linear-gradient(#d8d9db 44%,#3c3d40 45%,#3c3d40 54%,#b3b5b8 55%)',
    '--cc-cap-border': '#dcdde0',
    '--cc-knob-body': '#1f2022',
    '--cc-knob-pointer': '#e9eaec',
    '--cc-ring-off': '#3a3b3f',
    '--cc-ring-on': 'var(--accent, #e4e5e8)',
    '--cc-button': '#45464a',
    '--cc-button-text': '#d6d7da',
    '--cc-button-lit': 'var(--accent, #e4e5e8)',
    '--cc-button-lit-text': '#2a2b2e',
    '--cc-led-off': '#1a1b1d',
    '--cc-led-signal': '#3f8f4a',
    '--cc-led-normal': '#a3d891',
    '--cc-led-hot': '#efbe73',
    '--cc-led-clip': '#ee6a59',
    '--cc-zone': 'rgba(255,255,255,.10)',
    '--cc-meter-bg': '#0e0f10',
  },
  faderMarks: [6, 0, -12, -24, -60],
  meterSegments: ladder([-60, -54, -48, -42, -36, -30, -27, -24, -21, -18, -15, -12, -9, -6, -4, -2, 0]),
}

/** Dark digital-console look: chrome fader caps with tick scales, segmented LED-ring knobs, rubber buttons. */
export const digitalConsoleSkin: Skin = {
  name: 'digital-console',
  tokens: {
    '--cc-text': '#d9dbde',
    '--cc-print': '#d9dbde',
    '--cc-accent': '#ff6a2a',
    '--cc-highlight': '#ffffff',
    '--cc-track': '#050505',
    '--cc-track-border': '#000',
    '--cc-ticks': '#c9cbce',
    '--cc-tick-gap': '7px',
    '--cc-fader-width': '58px',
    '--cc-cap': 'linear-gradient(180deg,#f4f5f6 0%,#a3a6ab 16%,#e9eaec 38%,#55585d 46%,#55585d 53%,#dcdee1 60%,#8e9297 86%,#cfd1d4 100%)',
    '--cc-cap-border': '#6d7075',
    '--cc-cap-width': '46px',
    '--cc-cap-height': '58px',
    '--cc-cap-radius': '5px',
    '--cc-knob-body': '#121314',
    '--cc-knob-edge': '#000',
    '--cc-knob-pointer': '#ff7a3d',
    '--cc-ring-off': '#3a1f14',
    '--cc-ring-on': '#ff5a1f',
    '--cc-ring-width': '7',
    '--cc-ring-cap': 'butt',
    '--cc-ring-dash': '5 6',
    '--cc-ring-glow': 'drop-shadow(0 0 3px #ff5a1f)',
    '--cc-button': 'linear-gradient(#d9dce0,#aeb2b8)',
    '--cc-button-text': '#222',
    '--cc-button-lit': '#7dff8f',
    '--cc-button-lit-text': '#111',
    '--cc-button-size': '40px',
    '--cc-led-off': '#141516',
    '--cc-led-signal': '#2fd25a',
    '--cc-led-normal': '#2fd25a',
    '--cc-led-hot': '#ffc23a',
    '--cc-led-clip': '#ff3b2f',
    '--cc-zone': 'rgba(255,255,255,.12)',
    '--cc-meter-bg': '#0b0b0c',
  },
  faderMarks: [10, 5, 0, -5, -10, -20, -30, -40, -50, -60, -90],
  meterSegments: genericSkin.meterSegments,
}

export const skinKey: InjectionKey<Skin> = Symbol('console-skin')

export function useSkin(): Skin {
  return inject(skinKey, genericSkin)
}

/**
 * CSS text that applies a skin's tokens to the elements matched by `selector`.
 * Use it with the custom elements build, where SkinProvider isn't available.
 */
export function skinCss(skin: Skin, selector: string) {
  const body = Object.entries(skin.tokens).map(([k, v]) => `${k}:${v}`).join(';')
  return `${selector}{${body}}`
}
