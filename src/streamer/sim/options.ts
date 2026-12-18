// What each way of running the agents buys over a stream: points a second and dollars a point, one terminal kept busy
// for a whole stream by a player's own hands, money no object. The options are a spell's preset harness (raw is the
// bare prompt) in Regular mode or fast mode. scripts/balance/streamer-options.ts prints them all; the agents' intent
// test holds the spend ladder to its rule: every step up in price buys speed.
import { botActions, makeBot } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch, step } from './core'
import { grant } from './systems/agents'
import type { UnlockId } from './systems/agents'
import type { SpellWord } from './systems/agents/types'
import { buildTo } from './systems/build'
import type { UpgradeId } from './systems/upgrades/types'
import { TICK_SEC } from './types'

export type OptionSpell = 'raw' | SpellWord

export interface Option {
  spell: OptionSpell
  fast: boolean
}

export interface OptionMeasure {
  option: string // 'SWARM IT fast'
  perSec: number // build points a second of stream
  perPoint: number // dollars of tokens a build point
}

/** The worker cap's rungs a player owns at each cap. */
const RUNGS: Record<number, UpgradeId[]> = {
  4: [],
  8: ['workers8'],
  16: ['workers8', 'workers16'],
  32: ['workers8', 'workers16', 'workers32'],
}

/** The cards and straps of a run in the long middle: a Swarm, a Planner and a Tester, four sleeves. */
const OWNED: UnlockId[] = ['planner', 'tester', 'swarm', 'climbing', 'chestRig', 'harness2', 'harness3']

export const optionName = (o: Option): string => `${o.spell}${o.fast ? ' fast' : ''}`

/** Points made and dollars spent by one stream of one option, from a new run's bench with the build at Flip Lot. */
function playOption(player: BotProfile, o: Option, cap: number, seed: number): { points: number; cost: number; sec: number } {
  if (!player.code) throw new Error(`${player.name} does not code`)
  const s = createGame(seed)
  buildTo(s, 3_500)
  for (const id of OWNED) grant(s, id)
  s.mods.owned.push(...(RUNGS[cap] ?? []))
  if (o.spell !== 'raw') dispatch(s, { type: 'agents/spell', harness: 1, spell: o.spell, preset: true })
  s.money.balance = 1e9 // money never stops it: this measures what the money buys
  // Its own hands, held to the option: one terminal, fast mode or not whatever the money says, no playtests.
  const code = {
    ...player.code,
    ...{ terminals: 1, fast: o.fast, thrift: undefined, big: false, conduct: false, careful: false },
    ...{ playtest: false, publish: false, spells: o.spell },
  }
  const profile: BotProfile = { ...player, code, shop: undefined, mail: undefined, bets: undefined }
  dispatch(s, { type: 'stream/senses', mic: profile.mic, camera: profile.camera })
  const bot = makeBot(profile, seed)
  for (const a of botActions(s, bot)) dispatch(s, a)
  const points = s.build.points
  const tokens = s.money.tokens
  dispatch(s, { type: 'clock/goLive' })
  while (s.clock.phase === 'live') {
    for (const a of botActions(s, bot)) dispatch(s, a)
    step(s, TICK_SEC)
    s.outbox.length = 0
  }
  return { points: s.build.points - points, cost: s.money.tokens - tokens, sec: s.clock.sec }
}

/** An option's points a second and dollars a point over the seeds together. */
export function measureOption(player: BotProfile, o: Option, cap: number, seeds: readonly number[]): OptionMeasure {
  const runs = seeds.map((seed) => playOption(player, o, cap, seed))
  const points = runs.reduce((a, r) => a + r.points, 0)
  const cost = runs.reduce((a, r) => a + r.cost, 0)
  const sec = runs.reduce((a, r) => a + r.sec, 0)
  return { option: optionName(o), perSec: points / sec, perPoint: cost / Math.max(points, 1e-9) }
}

/** Each option another beats on both counts, at most as dear and at least as fast, with who beats it. */
export function beaten(rows: readonly OptionMeasure[]): { option: string; by: string }[] {
  return rows.flatMap((r) =>
    rows.filter((o) => o !== r && o.perPoint <= r.perPoint && o.perSec >= r.perSec).map((o) => ({ option: r.option, by: o.option })),
  )
}
