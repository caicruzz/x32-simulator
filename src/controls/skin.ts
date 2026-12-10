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

export const skinKey: InjectionKey<Skin> = Symbol('console-skin')

export function useSkin(): Skin {
  return inject(skinKey, genericSkin)
}
