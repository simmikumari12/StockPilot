export function mulberry32(seed: number) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(value: string) {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export type Rng = ReturnType<typeof mulberry32>

export const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min)
export const intBetween = (rng: Rng, min: number, max: number) => Math.floor(between(rng, min, max + 1))
export const pick = <T,>(rng: Rng, list: readonly T[]) => list[Math.floor(rng() * list.length)]

export function shuffle<T>(rng: Rng, list: readonly T[]) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Deterministic noise in [-1, 1] keyed by arbitrary parts. */
export function noise(...parts: (string | number)[]) {
  const r = mulberry32(hashString(parts.join('|')))
  return r() * 2 - 1
}
