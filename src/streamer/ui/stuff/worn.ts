// What is on him now, as the drawing of his face takes it (senses/stuff/Wearing.tsx), and what it does to him.
import { GOODS } from '../../content/stuff'
import { ballAt, ballPath, Y_FLOOR } from '../../gacha/board'
import { ease, ring } from '../../senses/stuff/motion'
import type { Act, StuffId } from '../../senses/stuff/types'
import type { Worn } from '../../senses/stuff/Wearing'
import { bills, worn } from '../../sim/systems/stuff'
import { shownOn } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { faceBig, faceSide } from '../desk/stream'
import { getState } from '../store'
import { signNow } from './sign'

/** What he bought for himself on a day, as the till prints it. */
export const boughtOn = (s: GameState, day: number): { label: string; amount: number }[] =>
  bills(s).filter((x) => x.day === day).map((x) => ({ label: GOODS[x.id].name, amount: -x.price }))

/** What he wears, one list for as long as it stays the same, so that nothing is drawn again. */
let last: readonly StuffId[] = []
export function wears(s: GameState): readonly StuffId[] {
  const now = worn(s)
  if (now.join() !== last.join()) last = now
  return last
}

/** The stream's clock ticks ten times a second; an act goes on in between, and stands still when the stream does. */
const begun = new Map<StuffId, { key: string; from: number }>()
export function actNow(s: GameState, id: StuffId): Act | null {
  const a = s.stuff.acts[id]
  if (!a) return null
  const now = performance.now() / 1000
  const key = `${s.clock.day} ${a.kind} ${a.at}`
  let b = begun.get(id)
  const age = s.clock.sec - a.at
  if (b?.key !== key) begun.set(id, (b = { key, from: now - Math.max(0, age) }))
  return { kind: a.kind, power: a.power, age: Math.min(now - b.from, age + 0.2) }
}

/** As far as there is more of him to be seen from below (the VTubers' shoulders are drawn to 400). */
const UP = 53

/** How far his hat lifts him, in units: up in a second and a bit, a little about up there, and down at once. */
function lifted(a: Act | null): number {
  if (a?.kind === 'lift') return a.power * (UP * ease(0.15, 1.5, a.age) + 6 * Math.sin(a.age * 2.3) * ease(1, 2, a.age))
  if (a?.kind === 'drop') return UP * (1 - ease(0, 0.16, a.age)) - 9 * Math.max(0, ring(a.age - 0.16, 2.4, 0.7))
  return 0
}

/** 0 to 1: a light wants his face, which is large then, and its word hangs right over his head: the hat has no room to go up. */
let low = 0
let lowAt = 0
function ducks(s: GameState): number {
  const now = performance.now() / 1000
  low += ((faceBig(s) ? 1 : 0) - low) * Math.min(1, (now - lowAt) * 9)
  lowAt = now
  return low
}

/** What moves on the stream now, as his eyes would go to it: -1 to 1, right and up. */
function looks(s: GameState): [number, number] {
  const side = faceSide(s) === 'left' ? -1 : 1
  const now = performance.now() / 1000
  // Everything on him looks at the lamp when it glows.
  if (s.stuff.acts.lamp?.kind === 'glow') return [side, 0.5]
  const shown = shownOn(s.desk)
  if (shown.length === 0 || shown.includes('facecam')) return [Math.sin(now * 0.5) * 0.3, 0.1]
  if (shown.includes('gacha')) {
    const t = s.clock.sec
    const ball = s.gacha.machine.balls.find((b) => b.releaseAt <= t && b.landsAt > t)
    if (ball) {
      const p = ballAt(ballPath(ball), t - ball.releaseAt)
      return [side * (-0.55 + p.x * 0.1 * side), 0.9 - (p.y / Y_FLOOR) * 1.7]
    }
  }
  const drives = shown.includes('roblox')
  const wide = drives ? 0.5 : 0.22
  return [side * (-0.5 + Math.sin(now * (drives ? 1.3 : 0.7)) * wide), 0.25 + Math.sin(now * 0.53) * 0.25]
}

/** So long into it the fog has begun to fall off his mouth (senses/stuff/fog.tsx). */
const FOG_FALLS_SEC = 2.7

export function wornNow(): Worn {
  const s = getState()
  const acts: Worn['acts'] = {}
  for (const id of worn(s)) acts[id] = actNow(s, id)
  // A light wants to see his face: the fog falls off it at once.
  if (s.lights.on && acts.fog?.kind === 'blow') acts.fog = { ...acts.fog, age: Math.max(acts.fog.age, FOG_FALLS_SEC + s.clock.sec - s.lights.on.at) }
  const gong = acts.gong?.kind === 'hit' ? acts.gong : null
  return {
    acts,
    interest: s.audience.interest / 100,
    talking: s.senses.talking ? 1 : 0,
    look: looks(s),
    words: acts.sign || s.stuff.owned.length > 0 || s.stuff.trial ? signNow(s) : '',
    lift: lifted(acts.hat ?? null) * (1 - ducks(s)),
    jolt: gong ? ring(gong.age - 0.22, 11, 0.5 + gong.power) * 13 * gong.power : 0,
  }
}
