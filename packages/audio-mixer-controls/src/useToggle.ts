export type ToggleMode = 'latch' | 'momentary'

export interface ToggleOptions {
  value: () => boolean
  set: (value: boolean) => void
  mode: () => ToggleMode
  disabled: () => boolean
  onPress?: () => void
  onRelease?: () => void
}

/** Latching buttons flip on each press; momentary buttons are on only while held. */
export function useToggle(o: ToggleOptions) {
  function press() {
    if (o.disabled()) return
    o.onPress?.()
    o.set(o.mode() === 'latch' ? !o.value() : true)
  }
  function release() {
    if (o.disabled()) return
    if (o.mode() === 'momentary' && o.value()) o.set(false)
    o.onRelease?.()
  }
  function onKeydown(e: KeyboardEvent) {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press() }
  }
  function onKeyup(e: KeyboardEvent) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release() }
  }
  return { press, release, onKeydown, onKeyup }
}
