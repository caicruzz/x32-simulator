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
    '--cc-text': '#a8b9ad',
    '--cc-accent': '#d8ef9a',
    '--cc-highlight': '#f4ffcf',
    '--cc-track': '#101b13',
    '--cc-track-border': '#425646',
    '--cc-cap': 'linear-gradient(#cfd8ca 44%,#3c493d 45%,#3c493d 54%,#a8b5a3 55%)',
    '--cc-cap-border': '#d5dfd0',
    '--cc-knob-body': '#1d2620',
    '--cc-knob-pointer': '#e8eee8',
    '--cc-ring-off': '#2b3a2f',
    '--cc-ring-on': 'var(--accent, #d8ef9a)',
    '--cc-button': '#3a463d',
    '--cc-button-text': '#d4dfd2',
    '--cc-button-lit': 'var(--accent, #d8ef9a)',
    '--cc-button-lit-text': '#1e2922',
    '--cc-led-off': '#17221a',
    '--cc-led-signal': '#3f8f4a',
    '--cc-led-normal': '#a3d891',
    '--cc-led-hot': '#efbe73',
    '--cc-led-clip': '#ee6a59',
    '--cc-zone': 'rgba(163,216,145,.18)',
    '--cc-meter-bg': '#0d1710',
  },
  faderMarks: [6, 0, -12, -24, -60],
  meterSegments: ladder([-60, -54, -48, -42, -36, -30, -27, -24, -21, -18, -15, -12, -9, -6, -4, -2, 0]),
}

export const skinKey: InjectionKey<Skin> = Symbol('console-skin')

export function useSkin(): Skin {
  return inject(skinKey, genericSkin)
}
