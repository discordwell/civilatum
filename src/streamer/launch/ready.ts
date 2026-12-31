import { drawsGl } from '../builds/drawsGl'
import type { Loaded } from '../builds/worldGame'
import { load, loadedAny } from '../builds/worldLoad'
import type { World } from '../world/types'
import type { SlopSet } from './steam/slop/set'

// Three of the show's pictures are of whole worlds: the button on top of his island, that island with everything on it loose, and the finished game. All of it is got ready while he still looks at Publish, so
// that nothing has to be waited for afterwards. Where it is not there, cannot be drawn, or less motion is asked for, the drawn pictures run (steam/Drawn.tsx).

export interface Ready { g: Loaded; Live: typeof import('./steam/Live').Live; slop: (hats: readonly string[]) => SlopSet; alp: World | null }
let ready: Ready | null = null
let getting: Promise<void> | null = null

const rest = (): Promise<void> => new Promise((go) => setTimeout(go))
/** Bit by bit, never longer than a few milliseconds at a time: the game in the window goes on meanwhile. */
async function bits<T>(work: Generator<unknown, T, void>): Promise<T> {
  for (let since = performance.now(); ;) {
    const x = work.next()
    if (x.done) return x.value
    if (performance.now() - since < 6) continue
    await rest()
    since = performance.now()
  }
}

async function get(level: number): Promise<void> {
  const [{ Live }, { slopSet }, g] = await Promise.all([import('./steam/Live'), import('./steam/slop/set'), load('bigCheese', level, rest)])
  const slop = await bits(slopSet(g))
  ready = { g, Live, slop, alp: null }
  const [{ REVEALS }, { buildWorld }] = await Promise.all([import('./steam/Reveal'), import('../builds/worldEngine')])
  ready.alp = await bits(buildWorld(await REVEALS.map()))
}
/** To be called before he can publish: then the show goes on in the picture in which he does. `level`: the round of it he plays. */
export const prepareShow = (level = 0): Promise<void> => (getting ??= drawsGl() && !isReady()?.alp ? get(level).finally(() => (getting = null)) : Promise.resolve().finally(() => (getting = null)))

/** What is there of it now. The island in the window is another one as soon as he has played another round. */
export const isReady = (): Ready | null => (ready && loadedAny('bigCheese') === ready.g ? ready : null)
