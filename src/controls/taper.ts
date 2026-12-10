/**
 * A taper maps a control's physical travel (position 0..1) to its value and back.
 * Values are finite numbers (usually dB). By convention a control's `min` value means
 * "silence"; the audio layer treats anything at or below it as zero amplitude.
 */
export interface Taper {
  toValue(position: number): number
  toPosition(value: number): number
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Value changes evenly along the travel. */
export function linearTaper(min: number, max: number): Taper {
  return {
    toValue: p => min + clamp(p, 0, 1) * (max - min),
    toPosition: v => clamp((v - min) / (max - min), 0, 1),
  }
}

export interface Breakpoint { position: number; value: number }

/**
 * Piecewise-linear taper through breakpoints. Breakpoints must start at position 0,
 * end at position 1, and rise in both position and value.
 */
export function breakpointTaper(points: Breakpoint[]): Taper {
  if (points.length < 2 || points[0]!.position !== 0 || points[points.length - 1]!.position !== 1)
    throw new Error('Breakpoints must span positions 0 to 1')
  for (let i = 1; i < points.length; i++)
    if (points[i]!.position <= points[i - 1]!.position || points[i]!.value <= points[i - 1]!.value)
      throw new Error('Breakpoints must rise in position and value')
  const segment = <K extends keyof Breakpoint>(key: K, x: number) => {
    let i = 1
    while (i < points.length - 1 && x > points[i]![key]) i++
    return [points[i - 1]!, points[i]!] as const
  }
  return {
    toValue(p) {
      p = clamp(p, 0, 1)
      const [a, b] = segment('position', p)
      return a.value + ((p - a.position) / (b.position - a.position)) * (b.value - a.value)
    },
    toPosition(v) {
      v = clamp(v, points[0]!.value, points[points.length - 1]!.value)
      const [a, b] = segment('value', v)
      return a.position + ((v - a.value) / (b.value - a.value)) * (b.position - a.position)
    },
  }
}

/**
 * X32 channel and main fader law: +10 dB at the top, 0 dB at 75% of travel,
 * −10 at 50%, −30 at 25%, −60 at 6.25%, and −90 (treated as −∞) at the bottom.
 * Matches the printed fader scale on the X32 Compact.
 */
export const x32FaderTaper = breakpointTaper([
  { position: 0, value: -90 },
  { position: 0.0625, value: -60 },
  { position: 0.25, value: -30 },
  { position: 0.5, value: -10 },
  { position: 1, value: 10 },
])

/** Round to a resolution (e.g. 0.1 dB) without floating-point noise. */
export function quantize(value: number, resolution: number) {
  if (resolution <= 0) return value
  const decimals = Math.max(0, Math.ceil(-Math.log10(resolution)))
  return Number((Math.round(value / resolution) * resolution).toFixed(decimals))
}
