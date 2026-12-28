// Plays Big Cheese from its state, for the stream's autopilot and the simulation. It looks ahead along the way, leans
// towards where it wants to be, waits for the thunk before a jump, and now and then gets something wrong.
import { CUT_LINE, LEAPS, SHORT, STRIPS } from './course'
import { CUT, onWay } from './way'
import { edgeOf, toThunk, wrap } from './engine'
import { JUMP, TURN, WHEEL } from './tuning'
import { NO_INPUT } from './types'
import type { RollInput, RollState } from './types'

/** How somebody plays. */
export interface Hands {
  /** Seconds between seeing and pressing. */
  react: number
  /** How hard they correct: 1 is right. */
  gain: number
  /** Wrong by this much lean before they do anything, in radians. */
  dead: number
  /** A key pressed stays pressed this long, in seconds. */
  press: number
  /** Seconds their jump comes early or late, give or take. */
  timing: number
  /** They know the thunk and wait for it. */
  thunk: number
  /** They hold the jump as long as it needs, and not by guess. */
  judges: boolean
  /** How often they take the short-cut. */
  short: number
  /** Now and then their mind is elsewhere: chances a second. */
  drift: number
  /** And now and then they lean much too far and have to save it: chances a second. */
  dare: number
}

export const BOT: Hands = { react: 0.13, gain: 1.1, dead: 0.05, press: 0.06, timing: 0.06, thunk: 0.85, judges: true,
  short: 0.3, drift: 0.04, dare: 0.11 }

export interface Player {
  input(s: RollState): RollInput
}

interface Seen {
  lean: number
  leanV: number
  want: number
  v: number
  danger: boolean
}

/** Its line across the way: along a lane under it back up, and otherwise near the middle. */
function aim(s: RollState, ahead: number, short: boolean, wander: number): { x: number; z: number } {
  if (short && s.strip >= SHORT) {
    let best = Infinity
    let at = 0
    for (let i = 0; i < CUT_LINE.x.length; i++) {
      const q = (CUT_LINE.x[i]! - s.x) ** 2 + (CUT_LINE.z[i]! - s.z) ** 2
      if (q < best) [best, at] = [q, i]
    }
    const i = at + Math.round(ahead / CUT_LINE.ds)
    return i < CUT_LINE.x.length ? { x: CUT_LINE.x[i]!, z: CUT_LINE.z[i]! } : onWay(CUT.to + 1 +
      (i - CUT_LINE.x.length) * CUT_LINE.ds)
  }
  const st = STRIPS[s.strip]!
  const at = s.s + ahead
  if (st.name === 'lane' && at < st.s[st.n - 1]!) {
    const f = Math.min(st.n - 1, Math.max(0, Math.round((at - st.s[0]!) / 0.5)))
    return { x: st.x[f]!, z: st.z[f]! }
  }
  if (short && s.s > CUT.from - 6 && s.s < CUT.from + 4) return { x: CUT_LINE.x[Math.min(12,
    Math.max(4, Math.round((at - CUT.from + 2) / 0.5)))]!,
    z: CUT_LINE.z[Math.min(12, Math.max(4, Math.round((at - CUT.from + 2) / 0.5)))]! }
  return onWay(at, wander)
}

/** Somebody at the keys. The dice are their own: the run stays the run. */
export function createPlayer(hands: Hands, seed: number): Player {
  let rng = (seed * 7919 + 17) | 0
  const dice = (): number => {
    rng = (rng + 0x6d2b79f5) | 0
    let t = Math.imul(rng ^ (rng >>> 15), rng | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const seen: Seen[] = []
  const late = Math.max(1, Math.round(hands.react * 60))
  let key = 0
  let since = 0
  let away = 0
  let wander = 0
  let short = dice() < hands.short
  let leap: { s: number; hold: number; at: number; down: number; thunk: boolean } | null = null
  let passed = -1
  let stuck = 0
  let dare = 0

  /** The next edge it means to jump from. */
  const plan = (s: RollState): void => {
    const next = LEAPS.find((l) => l.s > s.s && l.s < s.s + 7 && l.s !== passed &&
      Boolean(l.short) === s.strip >= SHORT)
    if (!next || leap || STRIPS[s.strip]!.name === 'lane') return
    passed = next.s
    const guess = 0.15 + dice() * 0.6
    leap = { s: next.s, hold: hands.judges ? JUMP.charge * Math.min(1, next.need + 0.1) : guess, at: next.s +
      (dice() + dice() - 1) * hands.timing * s.v * 1.6,
      down: -1, thunk: dice() < hands.thunk && next.name !== 'bar' }
  }

  return {
    input(s) {
      const out: RollInput = { ...NO_INPUT }
      if (s.mode === 'fall' || s.mode === 'goal') {
        seen.length = 0
        key = 0
        leap = null
        dare = 0
        passed = -1
        if (s.mode === 'fall') short = dice() < hands.short
        return out
      }
      if (dice() < hands.drift / 60) away = 0.3 + dice() * 0.5
      if (dice() < 0.4 / 60) wander = (dice() - 0.5) * 1.6
      const near = LEAPS.some((l) => l.s > s.s && l.s < s.s + 10 && !l.short)
      const look = 3 + 0.45 * Math.abs(s.v)
      const to = aim(s, look, short, near ? 0 : wander)
      const angle = wrap(Math.atan2(to.x - s.x, -(to.z - s.z)) - s.yaw)
      // Too far over, away from the edge, where there is room for it.
      if (dare === 0 && dice() < hands.dare / 60 && s.v > 3.4 && Math.abs(angle) < 0.35 && Math.abs(s.d) < 1.6 &&
        !LEAPS.some((l) => l.s > s.s - 3 && l.s < s.s + 11)) dare = s.d > -0.7 ? -1 : 1
      if (dare !== 0 && Math.abs(s.lean) > edgeOf(s.v) * 1.12) dare = 0
      const turn = (2 * Math.max(1.5, s.v) * Math.sin(angle)) / look
      const most = edgeOf(s.v) * 0.62
      const want = Math.max(-most, Math.min(most, Math.asin(Math.max(-0.9,
        Math.min(0.9, (turn * hands.gain) / TURN.gain)))))
      seen.push({ lean: s.lean, leanV: s.leanV, want, v: s.v, danger: Math.abs(s.lean) > edgeOf(s.v) * 0.9 })
      if (seen.length > late + 1) seen.shift()
      const o = seen[0]!
      since += 1 / 60
      if (away > 0) {
        away -= 1 / 60
        key = 0
      }
      else if (since >= hands.press) {
        // What holding still would make of the lean in a moment, against the lean it wants.
        const soon = o.lean + o.leanV * 0.22
        const off = o.want - soon
        const next = o.danger &&
          Math.abs(o.lean) > 0.3 ? -Math.sign(o.lean) : Math.abs(off) > hands.dead ? Math.sign(off) : 0
        if (next !== key) {
          key = next
          since = 0
        }
      }
      const held = dare || key
      out.right = held > 0
      out.left = held < 0
      out.up = !(s.v > 5.6 && Math.abs(s.lean) > 0.3)

      plan(s)
      // Stopped in front of something: over it from where they stand.
      stuck = Math.abs(s.v) < 0.5 && s.mode === 'roll' ? stuck + 1 / 60 : 0
      if (stuck > 0.8 + hands.react && !leap) leap = { s: s.s + 0.1, hold: 0.3, at: s.s + 0.35, down: 0, thunk: false }
      if (leap) {
        const left = (leap.at - s.s) / Math.max(1, s.v)
        if (leap.down < 0 && left <= leap.hold) leap.down = 0
        if (leap.down >= 0) {
          leap.down += 1 / 60
          out.jump = true
          // Somebody who knows the thunk lets go on it, if one comes before the edge.
          const turnTime = (2 * Math.PI * WHEEL.r) / Math.max(1, s.v)
          if (stuck > 0 && leap.down > leap.hold) out.jump = false
          const wait = leap.thunk && leap.down > leap.hold * 0.6 && toThunk(s) < 0.04 && left > -0.05 &&
            left < turnTime * 0.8
          if (!out.jump || (left <= 0.02 && !stuck) || wait || s.s > leap.s + 0.4) {
            out.jump = false
            leap = null
          }
        }
      }
      return out
    },
  }
}

/** The autopilot. */
export const createBot = (seed: number): Player => createPlayer(BOT, seed)
