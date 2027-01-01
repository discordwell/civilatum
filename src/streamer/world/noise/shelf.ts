import type { Wave } from './dsp'
import { housed } from './mixer'

// Every wave that has been worked out, by its name. A sound is made when it is first wanted; so that nobody waits for it, a
// worker beside the page (kitchen.worker.ts) makes them beforehand and puts them here.

/** A wave at rest: sixteen bits a number, each a part of its own loudest one. What gets lost lies 96 dB below that. Of the 300 to 500 waves of a world a few dozen are to be heard in any minute, and all of them had
 * lain there ready for the loudspeakers: 90 to 128 MB (2027-01-01). */
export interface Resting { small: Int16Array; most: number }
export function rests(w: Wave): Resting {
  let most = 0
  for (let i = 0; i < w.length; i++) most = Math.max(most, Math.abs(w[i]!))
  const small = new Int16Array(w.length), k = most ? 32767 / most : 0
  for (let i = 0; i < w.length; i++) small[i] = Math.round(w[i]! * k)
  return { small, most }
}
export function wakes({ small, most }: Resting): Wave {
  const w: Wave = new Float32Array(small.length), k = most / 32767
  for (let i = 0; i < w.length; i++) w[i] = small[i]! * k
  return w
}

/** `w`: as the loudspeakers want it, while somebody has asked for it lately; and when that was. */
interface Take { small: Resting; w: Wave | null; at: number }
const shelf = new Map<string, Take>()
/** Those that are awake, and for how many milliseconds after somebody has asked. */
const awake = new Set<Take>(), LATELY = 20_000
/** What has been made here since somebody last asked: the kitchen carries it over. */
let fresh: string[] = []

/** Kitchens that are at work. */
let cooks = 0
/** What the band plays with takes long to make: whoever is not there yet when they begin comes in later, and no picture waits for him. */
const LATE = /^(note\.(?!whistle)|kit\.|strum\.|chuck\.|chord\.|skin\.|radio\.|alp\.)/
export const NOTHING: Wave = new Float32Array(1)

export function kept(name: string, make: () => Wave): Wave {
  const now = performance.now()
  let take = shelf.get(name)
  if (!take) {
    if (cooks && LATE.test(name)) return NOTHING
    const w = make()
    shelf.set(name, (take = { small: rests(w), w: housed(w), at: now }))
    awake.add(take)
    fresh.push(name)
  }
  if (!take.w) {
    for (const t of awake) if (now - t.at > LATELY) {
      t.w = null
      awake.delete(t)
    }
    take.w = housed(wakes(take.small))
    awake.add(take)
  }
  take.at = now
  return take.w
}
export function put(name: string, small: Resting): void {
  if (!shelf.has(name)) shelf.set(name, { small, w: null, at: 0 })
}
export const cooking = (more: 1 | -1): void => void (cooks += more)
export function taken(): { name: string; small: Resting }[] {
  const out = fresh.map((name) => ({ name, small: shelf.get(name)!.small }))
  fresh = []
  return out
}
/** What lies on it, for whoever wants to know what it weighs. */
export const weight = (): { waves: number; megabytes: number } => ({ waves: shelf.size, megabytes: [...shelf.values()].reduce((n, { small, w }) => n + small.small.length * (w ? 6 : 2), 0) / 1e6 })
