import { FLOATS } from '../../deadwatch/ending/mesh'
import { PEN } from './hand'

// Which words those are, from their corners alone: once they lie in the world nobody knows any more what they say. No letter comes out twice the same, so how far a few corners of a text are from one
// another, measured by the farthest, is its name, wherever it lies and however large. Only for the page that checks the signs (scripts/signs.mjs).

const AT = [0, 13, 31, 58, 92, 140] as const
interface Name { text: string; far: number[]; corners: number }
const names = new Map<string, Name[]>()

function gaps(n: number, at: (corner: number, axis: number) => number): number[] {
  const some = AT.filter((c) => c < n), far: number[] = []
  for (let i = 0; i < some.length; i++) for (let j = i + 1; j < some.length; j++) far.push(Math.hypot(...[0, 1, 2].map((a) => at(some[i]!, a) - at(some[j]!, a))))
  const most = Math.max(...far, 1e-9)
  return far.map((v) => v / most)
}

/** From now on it is written down who writes what. */
export function listens(): void {
  PEN.hears = (text, at, long) => {
    const corners = at.length / 3, far = gaps(corners, (c, a) => (a === 2 ? 0 : at[c * 3 + a]! * (a ? long : 1))), key = String(far.length), all = names.get(key) ?? []
    if (!all.length) names.set(key, all)
    if (!all.some((n) => n.text === text && near(n.far, far) < 0.004)) all.push({ text, far, corners })
  }
}
const near = (a: readonly number[], b: readonly number[]): number => a.reduce((most, v, i) => Math.max(most, Math.abs(v - b[i]!)), 0)

/** What is written from number `i` of a sink on, as far as it goes on for `n` corners; if nobody knows it, how many those are. */
export function saysAt(d: Float32Array, i: number, n: number): string | undefined {
  if (!PEN.hears) return undefined
  let best: Name | undefined, least = 0.03
  for (let count = AT.filter((c) => c < n).length; count > 2 && !best; count--) {
    const far = gaps(AT[count - 1]! + 1, (c, a) => d[i + c * FLOATS + a]!)
    for (const name of names.get(String(far.length)) ?? []) {
      const k = name.corners > n ? Infinity : near(name.far, far)
      if (k < least) [best, least] = [name, k]
    }
  }
  return best?.text ?? `?${n}`
}
