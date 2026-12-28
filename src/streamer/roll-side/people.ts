// Two people on the keys, modelled for the check: they see the wheel late, hold a key a little too long, and guess how
// long to crouch. Made of the same wishes as the bot; the difference is a pair of hands.
import { HOP, against, keyFor, nextLeap, wish, type Leap, type Seen, type Style } from './bot'
import { rand } from './state'
import { JUMP, LEAN, TICK } from './tuning'
import type { RollInput, RollState } from './types'

export interface Person {
  /** Seconds between what happens and the key that answers it. */
  react: number
  /** Extra seconds a key against a wobble stays down. */
  over: number
  /** How wrong the crouch is held, as a share, and how wrong its end is timed, in seconds. */
  guess: number
  late: number
  /** How often it goes for the wrong key first when the mouse slips; it learns, a quarter less each time. */
  muddle: number
  style: Style
}
export const PEOPLE: Record<'beginner' | 'average', Person> = {
  beginner: {
    react: 0.35,
    over: 0.16,
    guess: 0.4,
    late: 0.14,
    muddle: 0.5,
    style: { cruise: 9, turn: 9, care: 0.5, feel: 0.05 },
  },
  average: {
    react: 0.22,
    over: 0.06,
    guess: 0.22,
    late: 0.08,
    muddle: 0.1,
    style: { cruise: 5.4, turn: 4.4, care: 0.42, feel: 0.14 },
  },
}

const glance = (s: RollState): Seen => ({
  s: s.s,
  u: s.u,
  vy: s.vy,
  lean: s.lean,
  leanV: s.leanV,
  worst: s.worst,
  ground: s.ground,
  phase: s.phase,
  fall: s.fall,
  turn: s.turn,
  breaks: s.breaks,
})

export function person(who: Person, seed: number): (s: RollState) => RollInput {
  const dice = { rng: seed ^ 0x3ee5 }
  const spread = (k: number): number => (rand(dice) + rand(dice) + rand(dice) - 1.5) * k * 1.3
  const memory: Seen[] = []
  let key = 0
  let since = 0
  let stay = 0
  let plan: { leap: Leap; from: number; hold: number } | null = null
  let holding = 0
  let hop = 0
  let burnt = 0
  let muddle = who.muddle
  let wrong = 0
  let slipping = false
  return (s) => {
    memory.push(glance(s))
    if (memory.length > who.react / TICK) memory.shift()
    const v = memory[0]!
    since += TICK
    stay = Math.max(0, stay - TICK)
    // Whoever has just fallen takes it slower for a while.
    burnt = Math.max(0, burnt - TICK)
    const style =
      burnt > 0
        ? { ...who.style, cruise: Math.min(3.9, who.style.cruise), turn: Math.min(3.3, who.style.turn) }
        : who.style
    if (v.phase !== 'ride' || s.phase !== 'ride') {
      burnt = 14
      key = 0
      plan = null
      holding = 0
      return { move: 0, jump: false }
    }
    const slips = Math.abs(v.lean) > LEAN.edge
    if (slips && !slipping) {
      if (rand(dice) < muddle) wrong = 0.4
      muddle *= 0.75
    }
    slipping = slips
    wrong = Math.max(0, wrong - TICK)
    const want = wrong > 0 ? -Math.sign(v.lean) : wish(v, style)
    if (want !== key && stay === 0 && since > 0.09) {
      // A key for the mouse, and not for the way, stays down too long.
      if (Math.abs(v.lean) > who.style.care) stay = who.over * (0.5 + rand(dice))
      key = want
      since = 0
    }
    // The next jump is planned as it comes near, once, with this person's own mistakes in it.
    const leap = nextLeap(s.s)
    if (leap && plan?.leap !== leap) plan = { leap, from: leap.at + spread(who.late) * Math.max(1, s.u), hold: 0 }
    if (plan && plan.hold === 0) plan.hold = Math.max(0.05, plan.leap.power * JUMP.charge * (1 + spread(who.guess)))
    let jump = false
    // Against a wall it takes whoever plays a moment to think of Space.
    if (holding === 0) hop = against(s) ? hop + TICK : 0
    if (hop > 2 * who.react) {
      jump = hop < 2 * who.react + HOP
      if (!jump) hop = 0
      return { move: keyFor(s, key), jump }
    }
    if (holding > 0) {
      // A full crouch is simply held to the edge; a smaller one is a guess at its length.
      jump = plan!.leap.power === 1 ? s.s < plan!.from && s.ground : holding < plan!.hold
      holding = jump ? holding + TICK : 0
      if (!jump) plan = null
    } else if (plan && s.ground && s.u > 0.7 && (plan.from - s.s) / s.u < plan.hold && s.s < plan.leap.at + 0.4) {
      holding = TICK
      jump = true
    }
    return { move: keyFor(s, key), jump }
  }
}
