
// Slow motion. The rules know 60 states a second and no more; a picture in between two of them has everything part of the way from the one to the other. What
// counts (ticks, numbers of things, names) stays as it is in the first.

const TURN = 2 * Math.PI
/** Farther than this in a tick it has not gone there but been put there. */
const JUMP = 2.5

function number(a: number, b: number, u: number): number {
  if (a === b || (Number.isInteger(a) && Number.isInteger(b))) return a
  let d = b - a
  if (Math.abs(d) > JUMP) {
    // Once round: an angle.
    if (Math.abs(Math.abs(d) - TURN) < 0.7) d -= Math.sign(d) * TURN
    else return a
  }
  return a + d * u
}
const quat = (a: readonly number[], b: readonly number[], u: number): number[] => {
  const k = a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]! + a[3]! * b[3]! < 0 ? -u : u
  const q = a.map((x, i) => x * (1 - u) + b[i]! * k), l = Math.hypot(...q) || 1
  return q.map((x) => x / l)
}

export function between<T>(a: T, b: T, u: number, name = ''): T {
  if (a === b || a === null || b === null) return a
  if (typeof a === 'number') return (typeof b === 'number' ? number(a, b, u) : a) as T
  if (typeof a !== 'object' || typeof b !== 'object') return a
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return a
    if (a.length === 4 && /^q/i.test(name) && typeof a[0] === 'number') return quat(a, b as number[], u) as T
    let same = true
    const out = a.map((x, i) => {
      const y = between(x, b[i], u)
      if (y !== x) same = false
      return y
    })
    return (same ? a : out) as T
  }
  let out: Record<string, unknown> | null = null
  for (const k in a) {
    const x = (a as Record<string, unknown>)[k], y = between(x, (b as Record<string, unknown>)[k], u, k)
    if (y !== x) (out ??= { ...(a as Record<string, unknown>) })[k] = y
  }
  return (out ?? a) as T
}
