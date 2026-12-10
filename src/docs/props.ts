/** Hand-written API reference for the docs site. Keep in step with the component props. */
export interface PropRow { name: string; type: string; default?: string; description: string }

const shared: PropRow[] = [
  { name: 'label', type: 'string', description: 'Accessible name (required).' },
  { name: 'controlId', type: 'string', description: 'Stable id written to data-control-id, for tutorials and tests.' },
  { name: 'highlighted', type: 'boolean', default: 'false', description: 'Pulsing glow that draws the eye to this control.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Visible but takes no input.' },
  { name: 'hidden', type: 'boolean', default: 'false', description: 'Kept in the layout tree but not shown.' },
]
const continuous = (min: string, max: string): PropRow[] => [
  { name: 'v-model', type: 'number', description: 'Current value.' },
  { name: 'min / max', type: 'number', default: `${min} / ${max}`, description: 'Value range.' },
  { name: 'defaultValue', type: 'number', default: '0', description: 'Value restored on double-click.' },
  { name: 'step', type: 'number', default: '1', description: 'Change per arrow key press (Shift for a tenth of it).' },
  { name: 'resolution', type: 'number', default: '0.1', description: 'Values are rounded to this.' },
  { name: 'taper', type: 'Taper', default: 'linear', description: 'Maps travel to value, e.g. consoleFaderTaper.' },
  { name: 'format', type: '(v: number) => string', default: 'dB', description: 'Text for the value readout and aria-valuetext.' },
]

export const props: Record<string, PropRow[]> = {
  ConsoleFader: [
    ...continuous('−60', '6'),
    { name: 'marks', type: 'number[]', default: 'skin marks', description: 'Values printed on the scale.' },
    ...shared,
  ],
  ConsoleKnob: [
    ...continuous('0', '1'),
    { name: 'bipolar', type: 'boolean', default: 'false', description: 'Value ring grows from the centre (pan) instead of the left (gain).' },
    { name: 'size', type: 'number', default: '56', description: 'Diameter in px.' },
    ...shared,
  ],
  ConsoleButton: [
    { name: 'v-model', type: 'boolean', description: 'Lit state.' },
    { name: 'mode', type: "'latch' | 'momentary'", default: "'latch'", description: 'Latch toggles on press; momentary is lit while held.' },
    { name: 'color', type: 'string', default: 'skin lit colour', description: 'Lit colour.' },
    { name: 'printed', type: 'boolean', default: 'false', description: 'Print the label on the panel below the button, as on hardware.' },
    { name: 'accessibleName', type: 'string', description: 'Accessible name when it should differ from the printed label.' },
    ...shared,
  ],
  LevelMeter: [
    { name: 'source', type: '() => number', description: 'Called every animation frame; return the current linear peak (0..1+). Kept out of Vue reactivity on purpose.' },
    { name: 'label', type: 'string', description: 'Accessible name (required).' },
    { name: 'segments', type: 'MeterSegment[]', default: 'skin ladder', description: 'LEDs, bottom to top: { db, tone }.' },
    { name: 'targetZone', type: '[number, number]', description: 'dBFS range shaded as the target, e.g. [−18, −6].' },
    { name: 'options', type: 'Partial<MeterOptions>', description: 'peakHoldMs (1000), clipLatchMs (2000), releaseDbPerSecond (24), clipDb (−0.1).' },
    { name: 'controlId / hidden', type: '', description: 'As above.' },
  ],
  SignalLed: [
    { name: 'on', type: 'boolean', description: 'Lit.' },
    { name: 'label', type: 'string', description: 'Accessible name.' },
    { name: 'tone', type: "'signal' | 'normal' | 'hot' | 'clip'", default: "'signal'", description: 'Colour, from the skin.' },
  ],
  ScribbleStrip: [
    { name: 'number', type: 'number | string', description: 'Channel number shown top left.' },
    { name: 'name', type: 'string', description: 'Channel name.' },
    { name: 'color', type: 'string', description: 'Backlight colour.' },
    { name: 'dim', type: 'boolean', default: 'false', description: 'Unlit look, for unused channels.' },
  ],
}

export const events: Record<string, string> = {
  ConsoleFader: 'update:modelValue, interaction-start, interaction-end · exposes demo(target, ms?)',
  ConsoleKnob: 'update:modelValue, interaction-start, interaction-end · exposes demo(target, ms?)',
  ConsoleButton: 'update:modelValue, press, release · exposes demo(value)',
  LevelMeter: 'exposes reading: { db, displayDb, holdDb, clipped, inZone }',
}
