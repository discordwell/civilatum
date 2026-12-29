import type { Wave } from './dsp'

// Every wave that has been worked out, by its name. A sound is made when it is first wanted; so that nobody waits for it, a
// worker beside the page (kitchen.worker.ts) makes them beforehand and puts them here.

const shelf = new Map<string, Wave>()
/** What has been made here since somebody last asked: the kitchen carries it over. */
let fresh: string[] = []

export function kept(name: string, make: () => Wave): Wave {
  let w = shelf.get(name)
  if (!w) {
    shelf.set(name, (w = make()))
    fresh.push(name)
  }
  return w
}
export function put(name: string, w: Wave): void {
  if (!shelf.has(name)) shelf.set(name, w)
}
export function taken(): { name: string; w: Wave }[] {
  const out = fresh.map((name) => ({ name, w: shelf.get(name)! }))
  fresh = []
  return out
}
/** Seconds of sound on it, for whoever wants to know what it weighs. */
export const weight = (): { waves: number; megabytes: number } => ({ waves: shelf.size, megabytes: [...shelf.values()].reduce((n, w) => n + w.length * 4, 0) / 1e6 })
