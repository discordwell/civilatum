import { botInput } from './bot'
import { NO_INPUT, type DriveInput, type DriveState, type PackCommand } from './types'

// A person on the keyboard, for the check scripts and tests. It plays only by pressing and releasing the keys the Roblox
// window reads, through the same mapping (keysInput), so what it does a player can do: no analog value ever leaves it.
// It wants what the bot wants (bot.ts steers by an analog value), sees the game about 200 ms late, holds a key for at
// least a short press, and now and then presses late or presses the wrong key. The gap between it and the bot is what
// the keyboard costs a player.

/** The keys the game reads while driving. W and the up arrow are `up`, and so on. */
export interface Keys {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
  horn: boolean
}

export const NO_KEYS: Keys = { up: false, down: false, left: false, right: false, horn: false }

/** What held keys send the engine: the up key drives and, in the air, flips; left and right steer and spin. */
export function keysInput(k: Keys): DriveInput {
  const throttle = (k.up ? 1 : 0) - (k.down ? 1 : 0)
  const steer = (k.right ? 1 : 0) - (k.left ? 1 : 0)
  return { ...NO_INPUT, throttle, steer, pitch: throttle, spin: steer, horn: k.horn }
}

export interface KeyDriverOptions {
  /** The person's own dice: when they are late, and which wrong key they hit. Not the drive's dice. */
  seed: number
  /** How late they see the game, in seconds (each look is jittered by a quarter of it). */
  react?: number
  /** The share of key changes that come late, by another 0.15 to 0.35 s. */
  late?: number
  /** The share of steering presses that hit the wrong key first, for 0.1 to 0.2 s. */
  wrong?: number
}

/** A person's shortest key press and shortest gap between two presses of one key, in ticks (67 ms and 50 ms). */
const MIN_PRESS = 4
const MIN_GAP = 3
/** How fast a person reads a card and presses 1, and presses a packing key, in seconds. */
const CARD_READ = [1.2, 2.5] as const
const PACK_PRESS = [0.18, 0.32] as const

type Axis = 'drive' | 'steer'

/**
 * A driver that plays a playtest on keys. Call the returned function once per tick, as testkit's play() does; it keeps
 * its own memory of what it saw and what it holds, so make one per playtest.
 */
export function keyDriver(opts: KeyDriverOptions): (s: DriveState) => DriveInput {
  const react = opts.react ?? 0.2
  const late = opts.late ?? 0.05
  const wrong = opts.wrong ?? 0.03
  const dice = { rng: opts.seed ^ 0x5eed }
  const rand = () => {
    dice.rng = (dice.rng + 0x6d2b79f5) | 0
    let t = dice.rng
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const between = (a: number, b: number) => a + (b - a) * rand()

  /** What the bot wanted on each tick, and whether the car was in the air: what the person sees, later. */
  const wishes: { w: DriveInput; air: boolean; card: boolean; phase: DriveState['phase'] }[] = []
  const keys: Keys = { ...NO_KEYS }
  /** The tick each key last went down or up. */
  const changed: Record<keyof Keys, number> = { up: -99, down: -99, left: -99, right: -99, horn: -99 }
  /** A key change decided but not yet made (a late press), per axis. */
  const pending: Partial<Record<Axis, { at: number; want: -1 | 0 | 1 }>> = {}
  /** A wrong steering key being held by mistake until this tick. */
  let mistake: { until: number; dir: -1 | 1 } | null = null
  /** The up key was held when the car left the ground: it must come up before it flips anything. */
  let heldOff = false
  let nextPress = 0
  /** When the person will press Enter on the title, or 1 on the open card. */
  let startAt: number | null = null
  let answerAt: number | null = null
  /** How late this person sees the game just now, in ticks; it wanders a little every half second. */
  let delay = Math.round(react * 60)
  let tick = 0

  const set = (k: keyof Keys, down: boolean) => {
    if (keys[k] === down) return
    const since = tick - changed[k]
    if (since < (down ? MIN_GAP : MIN_PRESS)) return
    keys[k] = down
    changed[k] = tick
  }
  const pair = (a: Axis): [keyof Keys, keyof Keys] => (a === 'drive' ? ['down', 'up'] : ['left', 'right'])
  /** Press one key of an axis (-1, 0 or 1), letting go of the other first: a person does not hold both. */
  const axis = (a: Axis, want: -1 | 0 | 1) => {
    const [neg, pos] = pair(a)
    set(want > 0 ? neg : pos, false)
    if (want === 0) set(neg, false)
    else if (!keys[want > 0 ? neg : pos]) set(want > 0 ? pos : neg, true)
  }
  /** What the axis sends now: both keys held cancel out, as in keysInput. */
  const current = (a: Axis): -1 | 0 | 1 => {
    const [neg, pos] = pair(a)
    return ((keys[pos] ? 1 : 0) - (keys[neg] ? 1 : 0)) as -1 | 0 | 1
  }
  /** Change an axis to `want`, now or, on a late press, a moment later. */
  const decide = (a: Axis, want: -1 | 0 | 1) => {
    const p = pending[a]
    if (p && p.want === want) {
      if (tick >= p.at) {
        axis(a, want)
        if (current(a) === want) delete pending[a]
      }
      return
    }
    if (want === current(a)) {
      delete pending[a]
      return
    }
    const slow = rand() < late ? Math.round(between(0.15, 0.35) * 60) : 0
    pending[a] = { at: tick + slow, want }
    if (slow === 0) {
      axis(a, want)
      if (current(a) === want) delete pending[a]
    }
  }

  return (s: DriveState): DriveInput => {
    tick++
    wishes.push({ w: botInput(s), air: !s.car.grounded, card: s.card !== null, phase: s.phase })
    if (wishes.length > 120) wishes.shift()
    if (tick % 30 === 0) delay = Math.round(react * 60 * between(0.75, 1.25))
    const seen = wishes[Math.max(0, wishes.length - 1 - delay)]!
    const before = wishes[Math.max(0, wishes.length - 1 - delay - 6)]!
    const out = (extra: Partial<DriveInput> = {}): DriveInput => ({ ...keysInput(keys), ...extra })

    if (s.phase === 'title') {
      startAt ??= tick + Math.round(between(0.8, 1.5) * 60)
      return out({ start: tick >= startAt })
    }
    if (s.phase === 'pack') {
      // One packing key per press, as fast as a person reads the grid and hits the next arrow.
      if (tick < nextPress) return out()
      nextPress = tick + Math.round(between(...PACK_PRESS) * 60)
      const cmd: PackCommand | null = botInput(s).pack
      return out({ pack: cmd })
    }
    if (s.card) {
      // Let go of everything, read the card, press 1.
      for (const k of ['up', 'down', 'left', 'right'] as const) set(k, false)
      answerAt ??= tick + Math.round(between(...CARD_READ) * 60)
      return out({ choice: tick >= answerAt ? 0 : null })
    }
    answerAt = null

    // Steering: the wish as seen late, led by how fast it was changing (a person sees the car swing and lets go early),
    // pressed past a threshold and let go below a smaller one.
    const lead = seen.w.steer + (seen.w.steer - before.w.steer) * 2
    const held = current('steer')
    let steer: -1 | 0 | 1 = held
    if (held === 0) steer = lead > 0.5 ? 1 : lead < -0.5 ? -1 : 0
    else if (held * lead < 0.15) steer = lead > 0.5 ? 1 : lead < -0.5 ? -1 : 0
    if (mistake && tick >= mistake.until) mistake = null
    if (steer !== 0 && held === 0 && !mistake && rand() < wrong) mistake = { until: tick + Math.round(between(0.1, 0.2) * 60), dir: steer === 1 ? -1 : 1 }
    decide('steer', mistake ? mistake.dir : steer)

    // The up and down keys: the throttle on the ground. In the air they flip, and a key held since the ground flips
    // nothing until it comes up and goes down again, which is how a person flips on purpose.
    if (!s.car.grounded && seen.air) {
      const pitch = seen.w.pitch > 0.5 ? 1 : seen.w.pitch < -0.5 ? -1 : 0
      if (pitch === 1 && heldOff) set('up', false)
      else decide('drive', pitch)
    } else decide('drive', seen.w.throttle > 0.5 ? 1 : seen.w.throttle < -0.3 ? -1 : 0)
    // The engine takes the keys down on the car's last tick on its wheels as held from the ground (engine.ts).
    heldOff = s.car.grounded ? keys.up : heldOff && keys.up
    return out()
  }
}
