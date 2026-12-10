import { consoleFaderTaper, type MeterSegment, type Taper } from 'audio-mixer-controls'

/** Everything console-specific that isn't visual: ranges, tapers, layout counts, meter ladders and labels. */
export interface ConsoleProfile {
  id: string
  name: string
  /** Input strips in one fader layer. */
  stripsPerLayer: number
  /** Bus/DCA strips shown to the right of the inputs (inactive for now). */
  busStrips: number
  fader: { min: number; max: number; defaultValue: number; taper: Taper; marks: number[] }
  gain: { min: number; max: number; defaultValue: number }
  /** Applied to every stem before gain, so sources arrive at mic level. */
  sourceTrimDb: number
  /** Strip LED meter, bottom to top, with its printed labels. */
  stripMeter: { segments: MeterSegment[]; labels: string[] }
  /** Config/Preamp LEVEL meter. */
  preampMeter: { segments: MeterSegment[]; labels: string[] }
  /** Main L/R meter bridge beside the screen. */
  mainMeter: { segments: MeterSegment[]; labels: string[] }
  /** Gain readings in this range count as a well-set input. */
  targetZone: readonly [number, number]
}

const seg = (db: number, tone: MeterSegment['tone']): MeterSegment => ({ db, tone })
const mainDbs = [-57, -54, -51, -48, -45, -42, -39, -36, -33, -30, -27, -24, -21, -18, -15, -12, -10, -8, -6, -4, -3, -2, -1]

export const x32Compact: ConsoleProfile = {
  id: 'x32-compact',
  name: 'X32 Compact',
  stripsPerLayer: 8,
  busStrips: 8,
  fader: { min: -90, max: 10, defaultValue: 0, taper: consoleFaderTaper, marks: [10, 5, 0, -5, -10, -20, -30, -40, -50, -60, -90] },
  gain: { min: -12, max: 60, defaultValue: 0 },
  sourceTrimDb: -40,
  stripMeter: {
    segments: [seg(-60, 'signal'), seg(-30, 'normal'), seg(-18, 'normal'), seg(-12, 'normal'), seg(-6, 'hot'), seg(0, 'clip')],
    labels: ['-60', '-30', '-18', '-12', '-6', 'CLIP'],
  },
  preampMeter: {
    segments: [seg(-50, 'signal'), seg(-30, 'normal'), seg(-18, 'normal'), seg(-12, 'normal'), seg(-9, 'normal'), seg(-6, 'hot'), seg(-3, 'hot'), seg(0, 'clip')],
    labels: ['SIG', '-30', '-18', '-12', '-9', '-6', '-3', 'CLIP'],
  },
  mainMeter: {
    segments: [...mainDbs.map(db => seg(db, db >= -6 ? 'hot' : 'normal')), seg(0, 'clip')],
    labels: [...mainDbs.map(String), 'CLIP'],
  },
  targetZone: [-18, -6],
}
