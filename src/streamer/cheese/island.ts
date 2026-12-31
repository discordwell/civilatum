import { buildWorld, grown } from '../world/land/build'
import { FIRST } from '../world/places/first'
import type { MapDef, Place, World } from '../world/types'
import { fetchBig } from './big'
import { cheese } from './game'

// The island in two parts. Whoever comes by a link waits for the ground of all of it and for what stands where he begins, and rolls. What stands in the other places, more than
// half of the game, is fetched and set down meanwhile, and the rules of the game come with it (big.ts). Whoever comes back goes on wherever he was, and waits for all of it: it is in
// his browser.
// In the build `../places` is places/first.ts for the map (vite.config.ts `placesLater`), and here the whole. Without a build it is the whole everywhere, and nothing is left to do.

/** So long at once it builds: whoever waits for the first picture has no use for a page that answers meanwhile, and what moves until then needs none of it. And so long in each picture
 * while he plays. */
const SLICE = 40, SPARE = 5
const mapOf = (level: number, places?: readonly Place[]): MapDef => {
  const map = cheese.maps!(level)
  return { ...map, first: FIRST, ...(places && { places }) }
}
const everything = async (): Promise<readonly Place[]> => (await Promise.all([import('../world/places'), fetchBig()]))[0].PLACES
const lacks = (w: World): boolean => w.map.places.some((p) => p.later)

/** Lets the browser draw, and what waits have its turn: a timer would wait four milliseconds each time. */
const rest = (): Promise<void> => new Promise((go) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => go()
  port2.postMessage(0)
})
const picture = (): Promise<void> => new Promise((go) => requestAnimationFrame(() => go()))
async function done(work: Generator<string, World, void>, slice: () => number, pause: () => Promise<void>): Promise<World> {
  for (;;) {
    const until = performance.now() + slice()
    while (performance.now() < until) {
      const next = work.next()
      if (next.done) return next.value
    }
    await pause()
  }
}

let kept: { id: string; w: Promise<World> } | null = null
/** The island of a round. `all`: with everything on it, or else what there is by now. */
export function islandOf(level: number, all: boolean): Promise<World> {
  return (all ? everything() : Promise.resolve(undefined)).then((places) => {
    const map = mapOf(level, places)
    if (kept?.id !== map.id) kept = { id: map.id, w: done(buildWorld(map), () => SLICE, rest) }
    return kept.w
  })
}
/** The same one with all that was missing on it; null if nothing was. `waits`: nothing moves until it is there. On a train the line breaks now and then: it is asked for again. And where the line is there and
 * this is not, a newer version has taken it away. */
export async function restOf(w: World, waits: () => boolean): Promise<World | null> {
  if (!lacks(w)) return null
  let places: readonly Place[] | null = null
  for (let n = 1; !places; n++) places = await everything().catch(() => new Promise<null>((go) => setTimeout(() => {
    if (n > 2) anew(() => {})
    go(null)
  }, 3000)))
  const whole = await done(grown(w, places), () => (waits() ? SLICE : SPARE), () => (waits() ? rest() : picture()))
  if (kept?.id === w.map.id) kept.w = Promise.resolve(whole)
  return whole
}
