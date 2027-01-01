import { buildWorld, grown } from '../world/land/build'
import type { MapDef, Place, World } from '../world/types'

// A world in two parts. Whoever comes by a link waits for the ground of all of it and for what stands where he begins. What stands in the other places, more than half of the game, is fetched and set down meanwhile. Whoever
// comes back goes on wherever he was, and waits for all of it: it is in his browser. What the two parts are, island.ts says for the island and alp/world.ts for the alp.

/** So long at once it builds: whoever waits for the first picture has no use for a page that answers meanwhile, and what moves until then needs none of it. And so long in each picture while he plays, in milliseconds: at
 * least, at most, and in between that share of the time a picture takes. All of it in one go, for whoever waits for his card gets one turn a picture, however many he asks for: with five milliseconds each time the rest of
 * the alp had not come after nine minutes, where a picture takes half a second (2027-01-01). */
const SLICE = 40, SPARE = { ms: 5, share: 0.3 } as const, MOST = 120

export interface Parts {
  /** The map of a round, with these places on it; or else with those of the first part. */
  mapOf(level: number, places?: readonly Place[]): MapDef
  /** All of its places; whatever else has to be there with them comes too. */
  everything(): Promise<readonly Place[]>
  /** The same as long as whoever plays only looks on. */
  looked?: { ms: number; share: number }
}
/** Lets the browser draw, and what waits have its turn: a timer would wait four milliseconds each time. */
const rest = (): Promise<void> => new Promise((go) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => go()
  port2.postMessage(0)
})
/** One turn in each picture, and how long it may take. */
function turns() {
  let [last, long] = [0, 16]
  return {
    ms: ({ ms, share }: { ms: number; share: number }): number => Math.max(ms, Math.min(MOST, long * share)),
    next: () => new Promise<void>((go) => requestAnimationFrame((now) => {
      ;[long, last] = [last ? now - last : 16, now]
      // After what is drawn in it.
      void rest().then(go)
    })),
  }
}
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

export function inParts({ mapOf, everything, looked = SPARE }: Parts) {
  let kept: { id: string; w: Promise<World> } | null = null
  return {
    /** The world of a round. `all`: with everything on it, or else what there is by now. */
    worldOf: (level: number, all: boolean): Promise<World> => (all ? everything() : Promise.resolve(undefined)).then((places) => {
      const map = mapOf(level, places)
      if (kept?.id !== map.id) kept = { id: map.id, w: done(buildWorld(map), () => SLICE, rest) }
      return kept.w
    }),
    /** The same one with all that was missing on it; null if nothing was. `waits`: nothing moves until it is there. `looks`: nobody has touched anything yet. `naps`: and for a moment next to nothing moves. On a train the line breaks now and then: it is asked for
     * again. And where the line is there and this is not, a newer version has taken it away. */
    async restOf(w: World, waits: () => boolean, looks: () => boolean, naps: () => boolean = () => false): Promise<World | null> {
      if (!w.map.places.some((p) => p.later)) return null
      let places: readonly Place[] | null = null
      for (let n = 1; !places; n++) places = await everything().catch(() => new Promise<null>((go) => setTimeout(() => {
        if (n > 2) anew(() => {})
        go(null)
      }, 3000)))
      const turn = turns(), how = (): typeof looked => (looks() ? looked : SPARE)
      const whole = await done(grown(w, places), () => (waits() || naps() ? SLICE : turn.ms(how())), () => (waits() ? rest() : turn.next()))
      if (kept?.id === w.map.id) kept.w = Promise.resolve(whole)
      return whole
    },
  }
}
