import { computed, onBeforeUnmount, ref } from 'vue'
import { clamp, quantize, type Taper } from './taper'

export interface ContinuousControlOptions {
  value: () => number
  set: (value: number) => void
  min: () => number
  max: () => number
  defaultValue: () => number
  /** Keyboard and wheel step, in value units. */
  step: () => number
  /** Value rounding while dragging, in value units. */
  resolution: () => number
  taper: () => Taper
  /** Pixels of pointer travel for the full range. */
  dragPixels: () => number
  disabled: () => boolean
  format: (value: number) => string
  onInteractionStart?: () => void
  onInteractionEnd?: () => void
}

/** Fine-adjust divisor while Shift is held during a drag. */
export const FINE_FACTOR = 0.25

/**
 * Behavior shared by faders and knobs: pointer drag (Shift for fine), keyboard,
 * wheel when focused, double-click reset, slider ARIA, and an animated demo move.
 * No visuals: components bind the returned handlers and attributes.
 */
export function useContinuousControl(o: ContinuousControlOptions) {
  const dragging = ref(false)
  const position = computed(() => o.taper().toPosition(o.value()))
  let dragPosition = 0, lastY = 0, animation = 0

  const normalize = (v: number) => clamp(quantize(v, o.resolution()), o.min(), o.max())
  const commit = (v: number) => { const next = normalize(v); if (next !== o.value()) o.set(next) }
  const setPosition = (p: number) => commit(o.taper().toValue(clamp(p, 0, 1)))

  function stopAnimation() { if (animation) { cancelAnimationFrame(animation); animation = 0 } }

  function move(e: PointerEvent) {
    if (!dragging.value) return
    const factor = e.shiftKey ? FINE_FACTOR : 1
    dragPosition = clamp(dragPosition + ((lastY - e.clientY) / o.dragPixels()) * factor, 0, 1)
    lastY = e.clientY
    setPosition(dragPosition)
  }
  function end(e: PointerEvent) {
    if (!dragging.value) return
    dragging.value = false
    const el = e.currentTarget as Element | null
    el?.removeEventListener('pointermove', move as EventListener)
    el?.removeEventListener('pointerup', end as EventListener)
    el?.removeEventListener('pointercancel', end as EventListener)
    o.onInteractionEnd?.()
  }
  /** Start a relative drag from the current position. `el` receives the pointer capture. */
  function beginDrag(e: PointerEvent, el: Element) {
    if (o.disabled() || e.button !== 0) return
    e.preventDefault()
    stopAnimation()
    ;(el as HTMLElement).focus?.()
    el.setPointerCapture?.(e.pointerId)
    dragging.value = true
    dragPosition = position.value
    lastY = e.clientY
    el.addEventListener('pointermove', move as EventListener)
    el.addEventListener('pointerup', end as EventListener)
    el.addEventListener('pointercancel', end as EventListener)
    o.onInteractionStart?.()
  }

  function stepBy(steps: number) {
    stopAnimation()
    commit(o.value() + steps * o.step())
  }

  function onKeydown(e: KeyboardEvent) {
    if (o.disabled()) return
    const big = 10
    const actions: Record<string, () => void> = {
      ArrowUp: () => stepBy(1), ArrowRight: () => stepBy(1),
      ArrowDown: () => stepBy(-1), ArrowLeft: () => stepBy(-1),
      PageUp: () => stepBy(big), PageDown: () => stepBy(-big),
      Home: () => commit(o.min()), End: () => commit(o.max()),
    }
    const action = actions[e.key]
    if (!action) return
    e.preventDefault()
    o.onInteractionStart?.()
    action()
    o.onInteractionEnd?.()
  }

  function onWheel(e: WheelEvent) {
    if (o.disabled() || document.activeElement !== e.currentTarget || !e.deltaY) return
    e.preventDefault()
    stepBy(e.deltaY < 0 ? 1 : -1)
  }

  function onDblclick() {
    if (o.disabled()) return
    stopAnimation()
    commit(o.defaultValue())
  }

  /** Animate to a value (the "Show me" hint). Resolves when the move finishes. */
  function animateTo(target: number, durationMs = 700) {
    stopAnimation()
    const from = position.value, to = o.taper().toPosition(normalize(target))
    return new Promise<void>(resolve => {
      const start = performance.now()
      const frame = (now: number) => {
        const t = clamp((now - start) / durationMs, 0, 1)
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        setPosition(from + (to - from) * eased)
        if (t < 1) animation = requestAnimationFrame(frame)
        else { animation = 0; commit(target); resolve() }
      }
      animation = requestAnimationFrame(frame)
    })
  }

  onBeforeUnmount(stopAnimation)

  const aria = computed(() => ({
    role: 'slider',
    tabindex: o.disabled() ? -1 : 0,
    'aria-valuemin': o.min(),
    'aria-valuemax': o.max(),
    'aria-valuenow': o.value(),
    'aria-valuetext': o.format(o.value()),
    'aria-disabled': o.disabled() || undefined,
  }))

  return { position, dragging, setPosition, beginDrag, onKeydown, onWheel, onDblclick, animateTo, aria }
}

/** Default dB formatter: the minimum reads as −∞. */
export function formatDb(min: number) {
  return (v: number) => {
    if (v <= min) return '−∞ dB'
    const text = Number.isInteger(v) ? String(Math.abs(v)) : Math.abs(v).toFixed(1)
    return `${v > 0 ? '+' : v < 0 ? '−' : ''}${text} dB`
  }
}
