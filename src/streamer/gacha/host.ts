// Gamblor in his machine: the big win's face (bigwinFace.ts) is its chute. The balls come out of his mouth, his eyes go
// after the lowest one, and he takes every landing personally. The view tells him what happens (feel, spit); what he
// looks like follows from that and the second, on the simulation's clock, so a pause holds his face still too.
import { INK, body, brow, dot, drawFace, eye, teeth, tongue } from './bigwinFace'
import { hash } from './bigwinCoins'
import { TALL, fromBehind, overFace, wearGuise } from './duel/dress'
import type { Dress } from './duel/dress'
import type { Shown } from './duel/tell'
import type { Slot } from './types'

export type Feel =
  | 'rest' | 'fair' | 'wince' | 'hold' | 'perk' | 'stare' | 'tongue' | 'start' | 'yawn' | 'knock' | 'bored' | 'sleep'
  // Somebody calls the balls (duel/): he waits for the call, looks where the next one goes, or lies; and what a call does to him.
  | 'poker' | 'glance' | 'bluff' | 'dread' | 'dart' | 'ouch' | 'sore' | 'wipe' | 'laugh' | 'gape' | 'rage'

/** What a landing does to him, for how long, and which of two at once he shows: the higher one. */
const MOVED: Partial<Record<Feel, { sec: number; rank: number }>> = {
  fair: { sec: 0.6, rank: 1 },
  wince: { sec: 0.8, rank: 2 },
  start: { sec: 0.35, rank: 3 },
  perk: { sec: 1.5, rank: 4 },
  stare: { sec: 2.6, rank: 5 },
  tongue: { sec: 2.6, rank: 6 },
  // A call: right hurts him, wrong delights him, more than whatever the ball paid.
  ouch: { sec: 0.55, rank: 5 },
  sore: { sec: 0.75, rank: 5 },
  wipe: { sec: 0.95, rank: 5 },
  laugh: { sec: 0.95, rank: 5 },
  gape: { sec: 0.7, rank: 5 },
  rage: { sec: 2, rank: 7 }, // till the shutter is down
}
const ON_LANDING: Record<Slot, Feel> = { common: 'wince', rare: 'fair', epic: 'perk', legendary: 'tongue', jackpot: 'tongue' }
/** So many of the cheapest slot in a row, and he looks at you. */
const POOR = 10

/** Seconds without a ball: he yawns, then he knocks on the glass, then he gives up and sleeps. */
const YAWN_AT = 5
const KNOCK_AT = 6.9
const BORED_AT = 8.7
export const SLEEP_AT = 20
/** His knuckles meet the glass at these seconds without a ball. */
const KNOCKS: readonly number[] = [7.35, 7.6, 7.85]
/** The last knock by `still` seconds without a ball, or 0. */
export const knockBy = (still: number): number => Math.max(0, ...KNOCKS.filter((x) => still >= x))

/** A face as numbers, so that one can turn into the next. */
interface Look {
  eye: number // their size, 1 at rest
  pupil: number
  lidL: number // how far each is shut, 0 to 1
  lidR: number
  squeeze: number // shut so tight they are two arrows
  lift: number // the brows: how high, and their inner ends up (worried) or down (cross)
  tilt: number
  wide: number // the mouth: half its width, how far open, its corners up or down, and how round it is
  open: number
  smile: number
  round: number
  teeth: number // the upper row, and both rows shut
  clench: number
  lick: number
  puff: number
  lean: number
  aside: number // the mouth, off to a side
  merry: number // eyes shut with laughing
}

const REST: Look = {
  eye: 1, pupil: 0.52, lidL: 0.2, lidR: 0.2, squeeze: 0, lift: 0.1, tilt: 0,
  wide: 0.56, open: 0.4, smile: 1, round: 0, teeth: 1, clench: 1, lick: 0, puff: 0, lean: 0, aside: 0, merry: 0,
}
const face = (x: Partial<Look>): Look => ({ ...REST, ...x })

const LOOKS: Record<Feel, Look> = {
  rest: face({ lidL: 0.14, lidR: 0.14, wide: 0.42, open: 0.02, smile: 0.95 }),
  fair: face({ lidL: 0, lidR: 0, lift: 0.22, wide: 0.44, open: 0.02, smile: 0.9 }),
  wince: face({ squeeze: 1, lift: -0.02, tilt: -0.1, wide: 0.5, open: 0.3, smile: -1 }),
  hold: face({ eye: 1.18, pupil: 0.3, lidL: 0, lidR: 0, lift: 0.24, tilt: 0.09, wide: 0.12, open: 0.12, smile: 0, round: 1, teeth: 0, clench: 0, puff: 1 }),
  perk: face({ eye: 1.26, pupil: 0.62, lidL: 0, lidR: 0, lift: 0.34, wide: 0.64, open: 0.72, smile: 1.1, clench: 0, lick: 1 }),
  stare: face({ pupil: 0.36, lidL: 0.42, lidR: 0.42, lift: -0.1, wide: 0.3, open: 0, smile: 0 }),
  tongue: face({ eye: 1.26, lidL: 0, lidR: 0, lift: 0.3, wide: 0.6, open: 0.66, clench: 0, lick: 1 }),
  start: face({ eye: 1.3, pupil: 0.22, lidL: 0, lidR: 0, lift: 0.36, wide: 0.24, open: 0.4, smile: 0, round: 1, teeth: 0, clench: 0 }),
  yawn: face({ lidL: 1, lidR: 1, lift: 0.26, tilt: 0.14, wide: 0.42, open: 0.86, smile: 0, round: 0.9, teeth: 0.8, clench: 0, lick: 1, lean: -0.1 }),
  knock: face({ eye: 1.06, pupil: 0.46, lidL: 0, lidR: 0.1, lift: 0.26, wide: 0.24, open: 0, smile: -0.5 }),
  bored: face({ lidL: 0.5, lidR: 0.5, lift: -0.04, wide: 0.28, open: 0, smile: -0.35 }),
  sleep: face({ lidL: 1, lidR: 1, lift: 0, wide: 0.17, open: 0.22, smile: 0, round: 1, teeth: 0, clench: 0, lean: 0.13 }),
  poker: face({ pupil: 0.46, lidL: 0.16, lidR: 0.16, lift: 0.1, wide: 0.26, open: 0, smile: 0.12 }),
  glance: face({ eye: 1.14, pupil: 0.46, lidL: 0, lidR: 0, lift: 0.34, tilt: 0.05, wide: 0.1, open: 0.1, smile: 0, round: 1, teeth: 0, clench: 0 }),
  bluff: face({ eye: 1.14, pupil: 0.46, lidL: 0, lidR: 0, lift: 0.36, wide: 0.66, open: 0.5, smile: 1.2 }),
  dread: face({ eye: 1.12, pupil: 0.34, lidL: 0, lidR: 0, lift: 0.26, tilt: 0.13, wide: 0.34, open: 0.12, smile: -0.5, teeth: 0, clench: 0 }),
  dart: face({ eye: 1.2, pupil: 0.4, lidL: 0, lidR: 0, lift: 0.3, tilt: 0.13, wide: 0.24, open: 0, smile: -0.7 }),
  ouch: face({ squeeze: 1, lift: -0.04, tilt: -0.12, wide: 0.4, open: 0.24, smile: -1 }),
  sore: face({ pupil: 0.36, lidL: 0.46, lidR: 0.46, lift: -0.14, tilt: -0.1, wide: 0.3, open: 0, smile: -0.7 }),
  wipe: face({ pupil: 0.36, lidL: 0.1, lidR: 0.5, lift: 0.2, tilt: 0.12, wide: 0.3, open: 0.12, smile: -0.8, clench: 1 }),
  gape: face({ eye: 1.34, pupil: 0.24, lidL: 0, lidR: 0, lift: 0.38, tilt: 0.08, wide: 0.2, open: 0.42, smile: 0, round: 1, teeth: 0, clench: 0 }),
  rage: face({ eye: 1.24, pupil: 0.3, lidL: 0, lidR: 0, lift: -0.24, tilt: -0.17, wide: 0.5, open: 0.4, smile: -1, puff: 1 }),
  laugh: face({ merry: 1, lift: 0.3, wide: 0.66, open: 0.74, smile: 1.1, clench: 0, lick: 1 }),
}
/** Letting a ball go, over whatever he feels: his lips round it and out. */
const SPIT: Partial<Look> = { wide: 0.27, open: 0.46, smile: 0, round: 1, teeth: 0, clench: 0, lick: 0, lidL: 0, lidR: 0, squeeze: 0 }
const SPIT_SEC = 0.16

export interface Host {
  /** What moved him last, how long that lasts, and what his face shows now. */
  feel: Feel
  until: number
  /** What comes over him after that. */
  then: Feel | null
  shown: Feel
  /** The cheapest slot, this many times in a row. */
  poor: number
  spatAt: number
  /** When the board last held a ball. */
  busyAt: number
  /** His face as last drawn, easing to what he feels, and where his eyes are. */
  look: Look
  gaze: { x: number; y: number }
  hop: { y: number; v: number }
  seen: number
}

/** Him with a feeling, still: for a sheet of pictures. */
export const posed = (feel: Feel, gaze: { x: number; y: number }, more: Partial<Look> = {}): Host => ({ ...newHost(0), feel, shown: feel, look: { ...LOOKS[feel], ...more }, gaze })

export const newHost = (now: number): Host => ({
  feel: 'rest', until: 0, then: null, shown: 'rest', poor: 0, spatAt: -9, busyAt: now, look: REST, gaze: { x: 0, y: 0 }, hop: { y: 0, v: 0 }, seen: now,
})

/** A ball is down in `slot`: he shows it, unless something bigger is still on his face. */
export function landed(h: Host, slot: Slot, now: number): void {
  h.poor = slot === 'common' ? h.poor + 1 : 0
  let next = ON_LANDING[slot]
  if (h.poor === POOR) {
    h.poor = 0
    next = 'stare'
  }
  const m = MOVED[next]!
  if (now < h.until && m.rank < (MOVED[h.feel]?.rank ?? 0)) return
  Object.assign(h, { feel: next, until: now + m.sec, then: null })
  if (next === 'perk') h.hop.v = -7
  if (next === 'tongue') h.hop.v = -10
  if (next === 'wince') h.hop.v = 2.4
}

/**
 * A called ball is down, `run` right in a row now. He takes a right call harder the more of them there are; a wrong one is
 * his joy, and if it went against what his own face had said (`read`), nobody is more surprised than he is.
 */
export function answered(h: Host, o: { right: boolean; read: boolean; run: number }, now: number): void {
  if (now < h.until && h.feel === 'tongue') return
  const next: Feel = !o.right ? (o.read ? 'gape' : 'laugh') : o.run >= 10 ? 'rage' : o.run < 3 ? 'ouch' : o.run % 2 ? 'sore' : 'wipe'
  Object.assign(h, { feel: next, until: now + MOVED[next]!.sec, then: next === 'gape' ? 'laugh' : null })
  h.hop.v = o.right ? 3 + o.run * 0.4 : -8
}

/** A ball leaves his mouth. Asleep, it wakes him first. */
export function spat(h: Host, now: number): void {
  if (now - h.busyAt >= SLEEP_AT) {
    h.feel = 'start'
    h.until = now + MOVED.start!.sec
    h.hop.v = -9
  }
  h.spatAt = now
}

export interface Watched {
  /** The lowest ball, in his own units from his middle; null with an empty board. */
  ball: { x: number; y: number } | null
  /** It is over the Jackpot with nothing left to turn it but the last pegs. */
  near: boolean
  /** Claude on his first day at the lever: he has eyes for nothing else, and `liked` once the hat comes off. */
  claude: { x: number; y: number; liked: boolean } | null
  /** The board is empty and he waits for a call, or for Claude's next pull: what he lets slip now (duel/tell.ts). */
  shown: Shown | null
  /** So many are right in a row against him: he is in no mood to yawn. And then so many that he sweats. */
  tense: boolean
  sweats: boolean
}

/** What he feels at `now`. */
function feeling(h: Host, w: Watched, now: number): Feel {
  if (w.claude) return w.claude.liked ? 'perk' : 'start'
  // A look he cannot help comes even over the grief of a cheap ball.
  const small = h.feel === 'wince' || h.feel === 'fair'
  if (now < h.until && !(small && w.shown?.way)) return h.feel
  if (w.near) return 'hold'
  const still = w.tense ? 0 : now - h.busyAt
  // He cannot help it, bored or not. Asleep he does it with one eye (stepHost).
  const slips = w.shown?.way ? (w.shown.lies ? 'bluff' : w.sweats ? 'dart' : 'glance') : null
  if (still < YAWN_AT) return slips ?? (w.sweats ? 'dread' : w.shown ? 'poker' : 'rest')
  if (slips && still >= BORED_AT && still < SLEEP_AT) return slips
  return still < KNOCK_AT ? 'yawn' : still < BORED_AT ? 'knock' : still < SLEEP_AT ? 'bored' : 'sleep'
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** Moves his face on to `now`: once a frame, before he is drawn. */
export function stepHost(h: Host, w: Watched, now: number): void {
  const dt = clamp(now - h.seen, 0, 0.1)
  h.seen = now
  if (w.ball) h.busyAt = now
  if (h.then && now >= h.until) Object.assign(h, { feel: h.then, until: now + MOVED[h.then]!.sec, then: null })
  const feel = feeling(h, w, now)
  h.shown = feel
  const spitting = now - h.spatAt < SPIT_SEC && feel !== 'tongue'
  const way = w.shown?.way ?? 0
  const peeks: Partial<Look> = feel === 'sleep' && way ? { [way < 0 ? 'lidL' : 'lidR']: 0.3, ...(w.shown!.lies && { wide: 0.6, open: 0.4, smile: 1.1, round: 0, teeth: 1, clench: 1 }) } : {}
  const to = spitting ? { ...LOOKS[feel], ...SPIT } : { ...LOOKS[feel], ...peeks, aside: feel === 'glance' ? -way * 0.07 : 0 }
  const slow = feel === 'yawn' || (feel === 'sleep' && !way) || feel === 'bored'
  const k = 1 - Math.exp(-dt * (spitting ? 60 : slow ? 7 : 24))
  h.look = Object.fromEntries((Object.keys(to) as (keyof Look)[]).map((x) => [x, mix(h.look[x], to[x], k)])) as unknown as Look
  // His eyes: on the ball, straight at you, or up and down: a look to the side gives a ball away, and he never means it.
  const idle = { x: 0, y: (hash(4, Math.floor(now / 1.9)) - 0.4) * 0.6 }
  const front = feel === 'stare' || feel === 'knock' || feel === 'poker' || (feel === 'dread' && !w.ball) || feel === 'sore' || feel === 'laugh'
  const at = w.claude ? w.claude : feel === 'gape' ? { x: 0, y: 2 } : way && !spitting ? { x: way * 2, y: 0.1 } : front ? { x: 0, y: 0.02 } : w.ball && !spitting ? w.ball : spitting ? { x: 0, y: 1.2 } : idle
  const g = 1 - Math.exp(-dt * (way ? 60 : w.ball ? 30 : 12))
  h.gaze = { x: mix(h.gaze.x, at.x, g), y: mix(h.gaze.y, at.y, g) }
  // He sits on a spring.
  for (let left = dt; left > 1e-6; left -= 0.02) {
    const s = Math.min(0.02, left)
    h.hop.v += (-h.hop.y * 420 - h.hop.v * 15) * s
    h.hop.y += h.hop.v * s
  }
}

const TAU = Math.PI * 2

/** Draws him at x, y, `r` large, with what he has on over it; `still` for less motion. */
export function drawHost(
  c: CanvasRenderingContext2D,
  h: Host,
  at: { x: number; y: number; r: number },
  now: number,
  still: boolean,
  dress?: Dress,
  shown: Shown | null = null,
): void {
  const feel = h.shown
  const k = h.look
  const kick = Math.max(0, 1 - (now - h.spatAt) / 0.16)
  const breath = feel === 'sleep' ? Math.sin((now - h.busyAt) * 1.7) : 0
  // The stream ends right above him: with something on his head he ducks, his mouth where it was.
  const tall = dress ? TALL[dress.guise] : 1
  const ducks = tall > 1 ? Math.min(1, (at.y / at.r + MOUTH) / (tall + 0.06 + MOUTH)) : 1
  if (ducks < 1) at = { x: at.x, y: at.y + MOUTH * at.r * (1 - ducks), r: at.r * ducks }
  // He jumps no higher than the top of the machine; with his eyes out on stalks that is lower.
  const y = Math.max(at.r * (feel === 'tongue' ? 1.14 : tall + 0.06), at.y + (still ? 0 : h.hop.y * at.r + breath * at.r * 0.02))
  if (feel === 'tongue') return drawFace(c, { x: at.x, y, r: at.r * 0.97, mood: 'tongue', t: still ? 0 : now, squash: Math.sin(now * 14) * 0.5, crown: false, wears: dress && ((c) => wearGuise(c, dress.guise, 0, still ? 0 : now)) })

  c.save()
  // He shakes with it.
  c.translate(at.x + (feel === 'rage' && !still ? Math.sin(now * 61) * at.r * 0.035 : 0), y)
  c.rotate(k.lean + (still || feel !== 'rest' ? 0 : Math.sin(now * 1.3) * 0.02))
  const flat = still ? 0 : clamp(h.hop.v * 0.022, -0.09, 0.09) + kick * 0.05
  c.scale(at.r * (1 + flat + k.puff * 0.06), at.r * (1 - flat - k.puff * 0.03 + breath * 0.012))
  c.lineJoin = 'round'
  c.lineCap = 'round'
  // Turning round, his face slides off to the side of the ball, and his back comes in from the other.
  const turned = dress ? dress.turn * Math.PI : 0
  const over = { shown, hop: clamp(h.hop.v * 0.12, -1, 1), now, t: still ? 0 : now }
  body(c, k.puff, k.squeeze < 0.5 && turned === 0)
  if (turned > 0 && turned < Math.PI) {
    c.beginPath()
    c.arc(0, 0, 0.97, 0, TAU)
    c.clip()
    c.translate(Math.sin(turned) * (turned < Math.PI / 2 ? 0.9 : -0.9), 0)
    c.scale(Math.max(0.05, Math.abs(Math.cos(turned))), 1)
  }
  if (turned < Math.PI / 2) {
    eyes(c, h, now, feel)
    c.save()
    lips(c, k, feel, breath)
    c.restore()
    if (k.puff > 0.3 && feel !== 'rage') held(c, k.puff)
    if (dress) overFace(c, dress, over)
  } else fromBehind(c, dress!, over)
  c.restore()

  if (feel === 'sleep') snore(c, at, y, now - h.busyAt - SLEEP_AT, still)
  if (feel === 'knock' || feel === 'bored') fist(c, at, now - h.busyAt)
}

function eyes(c: CanvasRenderingContext2D, h: Host, now: number, feel: Feel): void {
  const k = h.look
  // A blink every few seconds, never on a ball that matters.
  const beat = now % 3.7
  const blink = now - h.spatAt > 0.4 && (feel === 'rest' || feel === 'bored' || feel === 'stare') && beat < 0.13 ? 1 : 0
  for (const s of [-1, 1]) {
    const x = s * 0.33
    const y = -0.22
    const r = 0.235 * k.eye
    const lid = Math.max(blink, s < 0 ? k.lidL : k.lidR)
    c.strokeStyle = INK
    if (k.merry > 0.5) {
      c.lineWidth = 0.09
      c.beginPath()
      c.arc(x, y + 0.1, 0.19, Math.PI + 0.25, -0.25)
      c.stroke()
    } else if (k.squeeze > 0.5) {
      c.lineWidth = 0.1
      c.beginPath()
      c.moveTo(x + s * 0.17, y - 0.15)
      c.lineTo(x - s * 0.13, y)
      c.lineTo(x + s * 0.17, y + 0.15)
      c.stroke()
    } else if (lid > 0.9) {
      c.lineWidth = 0.08
      c.beginPath()
      c.arc(x, y - 0.03, 0.2, 0.35, Math.PI - 0.35)
      c.stroke()
    } else {
      const dx = h.gaze.x - x
      const dy = h.gaze.y - y
      const far = Math.hypot(dx, dy)
      const reach = far < 1e-3 ? 0 : Math.min(1, far * 0.9) / far
      eye(c, x, y, r, { lx: dx * reach, ly: dy * reach, pupil: k.pupil, lid: lid > 0.03 ? lid * 0.8 : 0 })
    }
    // One brow knows something the other does not.
    const sly = feel === 'rest' ? s * 0.05 : 0
    brow(c, x + s * 0.02, y - 0.3 - k.lift * 0.55 - (k.eye - 1) * 0.2 - sly, 0.2, 0.08 + sly, -s * k.tilt)
  }
}

/** His mouth, middle on the chute: a line, a grin, or as round as the ball that comes out of it. */
export const MOUTH = 0.46
function lips(c: CanvasRenderingContext2D, k: Look, feel: Feel, breath: number): void {
  const open = k.open * (feel === 'sleep' ? 1 + breath * 0.35 : 1)
  if (k.aside) c.translate(k.aside, 0)
  const top = MOUTH - open / 2
  const up = k.smile * 0.12
  const side = mix(top - up, MOUTH, k.round)
  const roof = mix(top + up + 0.03, MOUTH - open, k.round)
  c.strokeStyle = INK
  if (open < 0.07) {
    c.lineWidth = 0.08
    c.beginPath()
    c.moveTo(-k.wide, side)
    c.quadraticCurveTo(0, roof + up * 0.6, k.wide, side)
    c.stroke()
    return
  }
  const p = new Path2D()
  const foot = top + open
  p.moveTo(-k.wide, side)
  p.quadraticCurveTo(0, roof, k.wide, side)
  p.bezierCurveTo(k.wide * 1.04, mix(foot, side, 0.3), k.wide * 0.55, foot, 0, foot)
  p.bezierCurveTo(-k.wide * 0.55, foot, -k.wide * 1.04, mix(foot, side, 0.3), -k.wide, side)
  p.closePath()
  c.save()
  c.fillStyle = '#3a0620'
  c.fill(p)
  c.clip(p)
  if (k.lick > 0.4) tongue(c, foot - 0.02, k.wide * 0.6, open * 0.34)
  if (k.teeth > 0.5) {
    const lip = Math.min(side, top) - 0.04
    if (k.clench > 0.5) {
      const mid = MOUTH + 0.01
      teeth(c, lip, k.wide, mid - lip, 8, 0)
      teeth(c, mid + 0.04, k.wide, foot - mid + 0.1, 8, 0)
      c.strokeStyle = INK
      c.lineWidth = 0.035
      c.beginPath()
      c.moveTo(-k.wide, mid - up * 0.7)
      c.quadraticCurveTo(0, mid + up * 0.7, k.wide, mid - up * 0.7)
      c.stroke()
    } else teeth(c, lip, k.wide, open * 0.28 + 0.06, 7, 0.05)
  }
  c.restore()
  c.strokeStyle = INK
  c.lineWidth = 0.075
  c.stroke(p)
}

/** Cheeks full of breath: the shine on them, and his lips pressed round it. */
function held(c: CanvasRenderingContext2D, puff: number): void {
  c.globalAlpha *= puff
  c.strokeStyle = 'rgba(255, 240, 200, 0.75)'
  c.lineWidth = 0.05
  for (const s of [-1, 1]) {
    c.beginPath()
    c.arc(s * 0.72, 0.24, 0.27, s < 0 ? Math.PI * 1.05 : -Math.PI * 0.45, s < 0 ? Math.PI * 1.45 : -Math.PI * 0.05)
    c.stroke()
  }
  c.strokeStyle = INK
  c.lineWidth = 0.04
  for (const x of [-0.21, 0.21])
    for (const y of [-0.06, 0.06]) {
      c.beginPath()
      c.moveTo(x, MOUTH + y)
      c.lineTo(x * 1.45, MOUTH + y * 1.8)
      c.stroke()
    }
}

/** A bubble at his nose that comes and goes with his breath, and three Zs. */
function snore(c: CanvasRenderingContext2D, at: { x: number; y: number; r: number }, y: number, t: number, still: boolean): void {
  if (t < 1) return
  const s = still ? 0.6 : 0.5 + 0.5 * Math.sin((t - 1) * 1.7)
  const b = at.r * (0.06 + 0.2 * s)
  const bx = at.x + at.r * 0.2 + b * 0.8
  const by = y + at.r * 0.2 - b * 0.3
  c.fillStyle = 'rgba(190, 235, 255, 0.4)'
  c.strokeStyle = 'rgba(235, 250, 255, 0.9)'
  c.lineWidth = Math.max(1, at.r * 0.025)
  dot(c, bx, by, b)
  c.fill()
  c.stroke()
  c.fillStyle = '#ffffff'
  dot(c, bx - b * 0.35, by - b * 0.4, b * 0.2, b * 0.14)
  c.fill()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i < 3; i++) {
    const u = still ? (i + 1) / 4 : (t * 0.3 + i / 3) % 1
    c.globalAlpha = Math.sin(u * Math.PI) * 0.95
    c.fillStyle = '#ffe3f7'
    c.font = `italic 900 ${Math.round(at.r * (0.2 + 0.3 * u))}px "Archivo Variable", "Archivo", system-ui, sans-serif`
    c.fillText('Z', at.x + at.r * (0.95 + 0.5 * u + Math.sin(u * 7) * 0.08), y - at.r * (0.2 + 0.75 * u))
  }
  c.globalAlpha = 1
}

/** His knuckles on your side of the glass: up, three knocks, and gone. */
function fist(c: CanvasRenderingContext2D, at: { x: number; y: number; r: number }, still: number): void {
  const t = still - KNOCK_AT
  const up = clamp(t / 0.25) * (1 - clamp((t - 1.25) / 0.3))
  if (up <= 0) return
  const last = knockBy(still)
  const since = last ? still - last : 9
  const hit = Math.max(0, 1 - since / 0.14)
  const size = at.r * 0.36 * (0.92 + 0.26 * hit) * (0.4 + 0.6 * up)
  const x = at.x - at.r * 1.28
  const y = at.y + at.r * (0.75 - 0.5 * up)
  // The glass rings.
  if (since < 0.3) {
    c.strokeStyle = '#ffffff'
    c.lineCap = 'round'
    c.lineWidth = Math.max(1.5, at.r * 0.045)
    c.globalAlpha = 1 - since / 0.3
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.4
      const from = size * (1.25 + since * 2)
      c.beginPath()
      c.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from)
      c.lineTo(x + Math.cos(a) * (from + size * 0.35), y + Math.sin(a) * (from + size * 0.35))
      c.stroke()
    }
    c.globalAlpha = 1
  }
  c.save()
  c.globalAlpha = clamp(up * 2)
  c.translate(x, y)
  c.rotate(-0.16 + hit * 0.1)
  c.scale(size, size)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.strokeStyle = INK
  c.lineWidth = 0.11
  // The cuff, the glove, four fingers folded and the thumb across them.
  c.fillStyle = '#ff6bc8'
  c.beginPath()
  c.roundRect(-0.62, 0.72, 1.24, 0.5, 0.2)
  c.fill()
  c.stroke()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.roundRect(-0.92, -0.5, 1.84, 1.36, 0.5)
  c.fill()
  c.stroke()
  c.fillStyle = '#ffe3f1'
  c.beginPath()
  c.ellipse(0, 0.62, 0.62, 0.14, 0, 0, TAU)
  c.fill()
  c.fillStyle = '#ffffff'
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.roundRect(-1.0 + i * 0.5, i === 0 || i === 3 ? -0.8 : -0.9, 0.5, 0.98, 0.24)
    c.fill()
    c.stroke()
  }
  c.beginPath()
  c.ellipse(0.22, 0.24, 0.66, 0.23, -0.14, 0, TAU)
  c.fill()
  c.stroke()
  c.restore()
}
