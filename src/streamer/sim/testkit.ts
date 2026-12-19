// Test kit for the sim's tests: streams played through createGame / dispatch / step with a scripted player. Scripts
// dispatch actions, as a player would.
import { TIERS, buildOfTier } from '../builds'
import type { Tier } from '../builds'
import { createGame, dispatch, drainOutbox, step } from './core'
import { AUDIENCE } from './systems/audience'
import { landPoints, openFeatures } from './systems/build'
import { deskProblems } from './systems/desk'
import { UPGRADES, workerCap } from './systems/upgrades'
import type { Action, GameEvent, GameState } from './types'
import { TICK_SEC } from './types'

/** Runs before every tick. */
export type Script = (s: GameState) => void

export const newGame = (seed = 1): GameState => createGame(seed)

/** Send actions, as the player. */
export function act(s: GameState, ...actions: Action[]): void {
  for (const a of actions) dispatch(s, a)
}

export function goLive(s: GameState): void {
  dispatch(s, { type: 'clock/goLive' })
}

/** Tick until `done` holds or the stream ends, running `script` before each tick. Returns the events the UI saw. */
export function playUntil(s: GameState, done: (s: GameState) => boolean, script?: Script, maxSec = 400): GameEvent[] {
  const events = drainOutbox(s)
  for (let i = 0; i < Math.round(maxSec / TICK_SEC) && s.clock.phase === 'live' && !done(s); i++) {
    script?.(s)
    step(s, TICK_SEC)
    events.push(...drainOutbox(s))
  }
  return events
}

/** Play `sec` seconds of the stream (fewer if it ends first). */
export function playSec(s: GameState, sec: number, script?: Script): GameEvent[] {
  const until = s.clock.sec + sec - TICK_SEC / 2
  return playUntil(s, (x) => x.clock.sec >= until, script)
}

/** Go live and play the stream to its end. */
export function playStream(s: GameState, script?: Script): GameEvent[] {
  goLive(s)
  return playUntil(s, () => false, script)
}

/** From the summary to the next day's bench. */
export function nextDay(s: GameState): void {
  dispatch(s, { type: 'clock/nextDay' })
}

/** A script that keeps the player talking: the microphone hears speech every tick. */
export const talking: Script = (s) => dispatch(s, { type: 'stream/voice', speaking: true, level: 0.6, yell: false })

/** A script that drops a Gacha Gamblor ball about once a second while the machine is on stream, as a player clicks. */
export const spinning: Script = (s) => {
  const last = s.gacha.machine.lastRelease
  if (s.audience.share.gacha > 0 && (last === null || s.clock.sec - last >= 1)) dispatch(s, { type: 'gacha/spin', count: 1 })
}

/** A script that answers every ask in chat at once, with a reply key that does not misread it. */
export const replying: Script = (s) => {
  for (const ask of [...s.chat.asks])
    dispatch(s, { type: 'chat/reply', id: ask.id, option: ask.replies.findIndex((_, i) => i !== ask.wrong) })
}

/** The agents land the points that take the build to `tier` now, as work on a stream does: a new build is news. */
export function reachTier(s: GameState, tier: number): void {
  landPoints(s, openFeatures(s)[0]!, TIERS[tier]!.points - s.build.points, 0.65)
}

/** The worker cap's rungs bought in the shop on earlier days, up to `cap` agents at once (4 is where a run starts). */
export function capAt(s: GameState, cap: 4 | 8 | 16 | 32): void {
  s.mods.owned.push(...(['workers8', 'workers16', 'workers32'] as const).filter((id) => UPGRADES[id].workers! <= cap))
}

/** Run several scripts each tick. */
export const both = (...scripts: Script[]): Script => (s) => scripts.forEach((f) => f(s))

/** What is wrong with a state: numbers that are not finite or out of range, lists that grow without bound, a broken desk. */
export function stateProblems(s: GameState): string[] {
  const out: string[] = []
  const walk = (v: unknown, path: string): void => {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) out.push(`${path} is ${v}`)
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`)
  }
  walk(s, 's')
  const a = s.audience
  if (a.interest < 0 || a.interest > 100) out.push(`interest ${a.interest}`)
  if (a.viewers < 0 || a.fans < 0) out.push('negative viewers or fans')
  if (s.money.balance < 0 || s.money.credit < 0) out.push('negative money')
  const lookTop = 1 + (AUDIENCE.gameLookLaps * buildOfTier(a.tier as Tier).seconds) / AUDIENCE.gameLookWearSec
  for (const [k, n] of Object.entries(a.novelty)) {
    if (n < 0 || n > (k === 'look' ? lookTop + 1e-9 : 1)) out.push(`novelty.${k} ${n}`)
  }
  if (s.outbox.length > 300) out.push('outbox unbounded')
  if (a.moments.length > 50) out.push('moments unbounded')
  if (a.bursts.length > 20) out.push('viewer bursts unbounded')
  if (s.chat.log.length > 150 || s.chat.echoes.length > 60 || s.chat.waves.length > 4) out.push('chat unbounded')
  if (s.senses.talkLog.length > 200 || s.senses.faceLog.length > 400 || s.senses.heard.length > 100) out.push('a senses log is unbounded')
  if (s.clock.sec < 0 || s.clock.sec > 360) out.push(`clock.sec ${s.clock.sec}`)
  out.push(...deskProblems(s.desk))
  const b = s.build
  if (b.points < 0 || b.points > 10_000) out.push(`build.points ${b.points}`)
  for (const [f, x] of Object.entries(b.features))
    if (x.done < 0 || x.polishSum < 0 || x.polishSum > x.done + 1e-6) out.push(`build.features.${f}`)
  const held = s.agents.terminals.reduce((n, t) => n + (t.job?.held ?? 0), 0)
  if (held > workerCap(s)) out.push(`agents hold ${held} over the cap ${workerCap(s)}`)
  for (const t of s.agents.terminals)
    if (t.lines.length > 30 || t.prompt.at > t.prompt.text.length) out.push(`terminal ${t.id}`)
  return out
}
