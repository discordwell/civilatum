import type { Game, MapDef, World } from '../world/types'
import type { BuildId } from './types'
import type { Loaded } from './worldGame'

// Fetches a game of the open world and builds its map. The engine, the games and their pictures are a part of the page of
// their own: nobody waits for them who does not play them.

/** Each build's game. ENGINE in ladder.ts says which of them are played. */
const GAMES: Partial<Record<BuildId, () => Promise<{ game: Game<any> }>>> = {
  coneRally: () => import('./standin/game'),
}

const engine = () => import('./worldEngine')

/** The map built last. The three cheeses share one, and between playtests the autopilot rolls over the same. */
let built: { map: MapDef; world: Promise<World> } | null = null
const ready = new Map<BuildId, Loaded>()

/** The game, if it is there already: then nothing has to wait for it, not even a picture. */
export const loaded = (build: BuildId): Loaded | null => ready.get(build) ?? null

/** `rest` is waited for after every slice of a few milliseconds, so that the desk goes on meanwhile. */
export async function load(build: BuildId, rest?: () => Promise<void>): Promise<Loaded> {
  const get = GAMES[build]
  if (!get) throw new Error(`the open world has no game for ${build}`)
  const [{ game }, { buildWorld, create, step }] = await Promise.all([get(), engine()])
  if (built?.map !== game.map) {
    ready.clear()
    built = { map: game.map, world: inSlices(buildWorld(game.map), rest) }
  }
  const mine = built
  try {
    const g: Loaded = { game, w: await mine.world, create, step }
    if (built === mine) ready.set(build, g)
    return g
  } catch (e) {
    if (built === mine) built = null
    throw e
  }
}

async function inSlices(work: Generator<void, World, void>, rest?: () => Promise<void>): Promise<World> {
  for (;;) {
    const slice = work.next()
    if (slice.done) return slice.value
    await rest?.()
  }
}
