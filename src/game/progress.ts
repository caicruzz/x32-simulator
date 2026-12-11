/** Saved progress: completed stage ids per level. Stored in localStorage only (accounts come later). */
export interface Progress { version: 1; levels: Record<string, { completedStages: string[] }>; welcomed?: boolean }

export const PROGRESS_KEY = 'first-mix:progress'
const empty = (): Progress => ({ version: 1, levels: {} })

export function loadProgress(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Progress {
  try {
    const raw = storage?.getItem(PROGRESS_KEY)
    if (!raw) return empty()
    const data = JSON.parse(raw) as Partial<Progress>
    if (data.version !== 1 || typeof data.levels !== 'object' || !data.levels) return empty()
    return { version: 1, levels: data.levels, welcomed: !!data.welcomed }
  } catch { return empty() }
}

export function saveProgress(p: Progress, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try { storage?.setItem(PROGRESS_KEY, JSON.stringify(p)) } catch { /* private mode or quota: progress just isn't kept */ }
}

export function completeStage(p: Progress, levelId: string, stageId: string): Progress {
  const done = p.levels[levelId]?.completedStages ?? []
  if (done.includes(stageId)) return p
  return { ...p, levels: { ...p.levels, [levelId]: { completedStages: [...done, stageId] } } }
}

/** Replaying a stage: it no longer counts as complete until it is finished again. */
export function restartStage(p: Progress, levelId: string, stageId: string): Progress {
  const done = p.levels[levelId]?.completedStages ?? []
  if (!done.includes(stageId)) return p
  return { ...p, levels: { ...p.levels, [levelId]: { completedStages: done.filter(s => s !== stageId) } } }
}

/** Playing a finished level again from the top: clears its completed stages. */
export function resetLevel(p: Progress, levelId: string): Progress {
  if (!p.levels[levelId]?.completedStages.length) return p
  return { ...p, levels: { ...p.levels, [levelId]: { completedStages: [] } } }
}

export const completedStages = (p: Progress, levelId: string) => p.levels[levelId]?.completedStages ?? []
