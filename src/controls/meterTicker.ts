type Tick = (now: number) => void
const subscribers = new Set<Tick>()
let frame = 0

function loop(now: number) {
  subscribers.forEach(tick => tick(now))
  frame = subscribers.size ? requestAnimationFrame(loop) : 0
}

/** One shared animation-frame loop for every meter. Returns an unsubscribe function. */
export function onMeterFrame(tick: Tick) {
  subscribers.add(tick)
  if (!frame) frame = requestAnimationFrame(loop)
  return () => {
    subscribers.delete(tick)
    if (!subscribers.size && frame) { cancelAnimationFrame(frame); frame = 0 }
  }
}
