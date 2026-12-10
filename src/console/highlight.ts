import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue'

const highlightKey: InjectionKey<ComputedRef<Set<string>>> = Symbol('console-highlight')

/** Called by the surface: controls whose controlId is in `ids()` glow. */
export function provideHighlight(ids: () => readonly string[] | undefined) {
  provide(highlightKey, computed(() => new Set(ids() ?? [])))
}

/** Returns a test for whether a control id should glow. */
export function useHighlight() {
  const set = inject(highlightKey, computed(() => new Set<string>()))
  return (id: string | undefined) => !!id && set.value.has(id)
}
