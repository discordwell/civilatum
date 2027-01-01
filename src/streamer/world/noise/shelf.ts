import type { Wave } from './dsp'
import { housed } from './mixer'

// Every wave that has been worked out, by its name. A sound is made when it is first wanted; so that nobody waits for it, a
// worker beside the page (kitchen.worker.ts) makes them beforehand and puts them here.

const shelf = new Map<string, Wave>()
/** What has been made here since somebody last asked: the kitchen carries it over. */
let fresh: string[] = []

/** Kitchens that are at work. */
let cooks = 0
/** What the band plays with takes long to make: whoever is not there yet when they begin comes in later, and no picture waits for him. */
const LATE = /^(note\.(?!whistle)|kit\.|strum\.|chuck\.|chord\.|skin\.|radio\.|alp\.)/
export const NOTHING: Wave = new Float32Array(1)

export function kept(name: string, make: () => Wave): Wave {
  let w = shelf.get(name)
  if (!w) {
    if (cooks && LATE.test(name)) return NOTHING
    shelf.set(name, (w = housed(make())))
    fresh.push(name)
  }
  return w
}
export function put(name: string, w: Wave): void {
  if (!shelf.has(name)) shelf.set(name, housed(w))
}
export const cooking = (more: 1 | -1): void => void (cooks += more)
export function taken(): { name: string; w: Wave }[] {
  const out = fresh.map((name) => ({ name, w: shelf.get(name)! }))
  fresh = []
  return out
}
/** Seconds of sound on it, for whoever wants to know what it weighs. */
export const weight = (): { waves: number; megabytes: number } => ({ waves: shelf.size, megabytes: [...shelf.values()].reduce((n, w) => n + w.length * 4, 0) / 1e6 })
