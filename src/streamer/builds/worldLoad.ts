import type { Game, MapDef, World } from '../world/types'
import type { BuildId } from './types'
import type { Loaded } from './worldGame'

// Fetches a game of the open world and builds its map. The engine, the games and their pictures are a part of the page of
// their own: nobody waits for them who does not play them.

/** Each build's game. ENGINE in ladder.ts says which of them are played. */
const GAMES: Partial<Record<BuildId, () => Promise<{ game: Game<any> }>>> = {
  trailWest: () => import('../world/games/trailWest'),
  coneRally: () => import('../world/games/coneRally').then((m) => ({ game: m.coneRally })),
}

const engine = () => import('./worldEngine')

/** The map built last. The cheeses share one, and between playtests the autopilot plays the round he will play. */
let built: { id: string; world: Promise<World> } | null = null
let ready: { build: BuildId; g: Loaded } | null = null

const mapOf = (game: Game<any>, level: number): MapDef => game.maps?.(level) ?? game.map

/** The game, if this round of it is there already: then nothing has to wait for it, not even a picture. */
export const loaded = (build: BuildId, level = 0): Loaded | null =>
  ready?.build === build && ready.g.w.map.id === mapOf(ready.g.game, level).id ? ready.g : null

/** `rest` is waited for after every slice of a few milliseconds, so that the desk goes on meanwhile. */
export async function load(build: BuildId, level = 0, rest?: () => Promise<void>): Promise<Loaded> {
  const get = GAMES[build]
  if (!get) throw new Error(`the open world has no game for ${build}`)
  const [{ game }, { buildWorld, create, step }] = await Promise.all([get(), engine()])
  const map = mapOf(game, level)
  if (built?.id !== map.id) {
    ready = null
    built = { id: map.id, world: inSlices(buildWorld(map), rest) }
  }
  const mine = built
  try {
    const g: Loaded = { game, w: await mine.world, create, step }
    if (built === mine) ready = { build, g }
    return g
  } catch (e) {
    if (built === mine) built = null
    throw e
  }
}

async function inSlices(work: Generator<unknown, World, void>, rest?: () => Promise<void>): Promise<World> {
  for (;;) {
    const slice = work.next()
    if (slice.done) return slice.value
    await rest?.()
  }
}
