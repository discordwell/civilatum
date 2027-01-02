import { clamp, ease, mix } from '../../roll/math'
import { pair, toward, type Pose } from '../../roll/pose'
import { bodyOf as poise } from '../ride/body'
import { newMind, whereIs } from '../ride/mind'
import type { Frame, State, Muse, Wheel } from '../types'
import { LOW } from './balance'
import { chance, FACES, turnsInto } from './faces'
import { relative } from './frame'

// What one sees of what goes on in his head (ride/mind.ts says what that is): only on the alp, and only while he rides. Everything in here is eyes first, and his head a moment later.

/** His head comes so many seconds after his eyes, and takes so long. */
const HEAD = { after: 0.15, takes: 0.17 } as const
/** What he does with his face while he watches the road, each stretch of it another way: a wheel and a half before him on the ground, as one should; far ahead, chin up; down at what comes under the wheel next. In his own measure. */
const ROADS = [
  { gaze: [5.2, -1.3, 0], mouth: 0.22, smile: 0.16, nod: 0, cock: 0.03, arch: 0.15, low: 0.2 },
  { gaze: [9, 0.9, 0], mouth: 0.25, smile: 0.34, nod: 0.1, cock: -0.09, arch: 0.4, low: 0.3 },
  { gaze: [3.4, -1.9, 0], mouth: 0, smile: 0.36, nod: -0.06, cock: 0.12, arch: 0.3, low: 0.3 },
] as const
/** Ticks from one of them to the next: his eyes jump, and his head comes an eighth of a second later. */
const GOES_OVER = { eyes: 4, after: 7, head: 16 } as const
/** So much of it is over when it begins and ends. */
const between = (t: number, long: number, soft: number, after = 0): number => ease((t - after) / soft) * ease((long - t) / soft)

/** It goes well: he looks where he is going, loose ears, his mouth a little open. This comes first, and everything else lies over it. */
export function eases(p: Pose, s: State, eye: number): void {
  const t = s.tick / 60, { at, nth } = poise(s).mind ?? newMind(), of = (n: number) => ROADS[Math.floor(chance(n * 2.3 + 0.7) * ROADS.length)]!
  // The two halves of his face are never quite the same, and which is the higher one changes by and by.
  toward(p, 1, { ...FACES.eases, wry: 0.34 * Math.sin(t * 0.43 + 1) + 0.16 * Math.sin(t * 1.13), you: 0, mine: 1, ears: p.ears - 0.06, lop: 0.05 * Math.sin(t * 0.71), turn: eye * (0.5 + 0.03 * Math.sin(t * 1.1)) })
  const was = of(nth - 1), now = of(nth), looks = ease(at / GOES_OVER.eyes), much = ease((at - GOES_OVER.after) / GOES_OVER.head), base = { nod: p.nod, cock: p.cock }
  for (const [eyes, u, { gaze, nod, cock, ...face }] of [[1, 1, was], [looks, much, now]] as const) {
    toward(p, eyes, { gaze: [...gaze] })
    toward(p, u, { ...face, nod: base.nod + nod, cock: base.cock + cock })
  }
}

/** It begins to tip: his eyes are down at the low edge of the wheel before his head is, the other brow goes up, one ear back; and on the way back he holds his breath. */
export function tips(p: Pose, s: State, eye: number): void {
  if (s.held) return
  const { over, head, most } = poise(s).mind ?? newMind(), k = Math.abs(over), side = Math.sign(over) || 1, sees = ease((k - 0.1) / 0.14)
  // Lies it there for longer he has to see to the road as well, and then back to that edge: down, up, and down again.
  const t = s.tick / 60, steady = 1 - ease((Math.abs(over - head) - 0.03) / 0.06), late = Math.abs(head), much = ease((late - 0.34) / 0.3)
  // (Not when it gets serious: then there is nothing but the edge down there, and his head goes after his eyes as far as it will. Beside the other face that was tried here this one had been too calm about it; the lead, 2027-01-01.)
  const up = steady * ease(Math.sin(t * 3.4) * 2.5 - 0.6) * (1 - 0.85 * much)
  if (sees) toward(p, sees, { gaze: [mix(0.9, 6, up), mix(-1.9, 0.4, up), side * mix(1.7, 0.6, up)], you: 0, mine: 1 })
  const goes = ease((late - 0.1) / 0.16), to = Math.sign(head) || 1
  if (!goes) return
  const back = ease((most - k - 0.08) / 0.14) * ease((late - k - 0.015) / 0.05) * (1 - ease((0.1 - k) / 0.06))
  toward(p, goes, { ...turnsInto(FACES.minds, turnsInto(FACES.frets, FACES.works, 0.5 * up), much), wry: -to * 0.95, lop: to * 0.24, ears: 0.2, droop: 0, nod: p.nod - mix(0.26, 0.4, much) + 0.4 * up, cock: p.cock + mix(0.16, 0.24, much) * to * (1 - up), turn: p.turn - to * 0.2 * (1 - up) })
  toward(p, goes * back, { ...FACES.holds, wry: -to * 0.5, ears: 0.55 })
}

/** Everything else that comes to his mind. */
export function thinks(p: Pose, s: State, r: Wheel, eye: number, pitch: number, foot: Frame): void {
  const { is, at, lasts, nth, who } = poise(s).mind ?? newMind(), t = at / 60, long = lasts / 60
  // Held by somebody he does what that one wants, and his own thoughts stand still until he is let go: eyes shut as they just were they would have stayed shut.
  if (is === 'road' || s.act || s.held || r.danger) return
  const eyes = between(t, long, 0.06), head = between(t, long, HEAD.takes, HEAD.after), near = Math.sign(-eye) || 1, other = chance(nth * 4.3 + 0.2) < 0.5 ? 1 : -1
  PLAYS[is](p, { s, eye, pitch, foot, t, long, eyes, head, near, other, dice: chance(nth * 7.7 + 0.5), who })
}
interface Now { s: State; eye: number; pitch: number; foot: Frame; t: number; long: number; eyes: number; head: number; /** On which side whoever looks is, + his right. */ near: number; /** 1 or -1, this time the one and another time the other; and a number from 0 to 1 for what shall not always be the same. (Not by even and odd: between two thoughts there is always the road.) */ other: number; dice: number; who?: string }
/** His face to whoever looks, all of it. Rolling backwards he sits turned round to us as it is, and would turn away for it. */
const toUs = ({ s, eye, pitch }: Now): Partial<Pose> => ({ ...(s.input.drive >= 0 && { yaw: eye * 0.42, turn: eye * 0.5, lift: LOW }), nod: 0.06 + 0.6 * Math.max(0, pitch) })

const PLAYS: Record<Exclude<Muse, 'road'>, (p: Pose, n: Now) => void> = {
  // He finds us, and grins; or he laughs out loud; or he blows out all that air, eyes shut, and only then is glad.
  grins(p, n) {
    const blows = n.dice > 0.66, face = blows ? turnsInto(FACES.blows, FACES.grins, ease((n.t - n.long * 0.5) / 0.1)) : n.dice > 0.33 ? FACES.grins : FACES.laughs
    toward(p, n.eyes, { you: 1 })
    toward(p, between(n.t, n.long, 0.08, 0.05), { ...turnsInto(FACES.holds, face, ease((n.t - 0.08) / 0.09)), ...toUs(n), wry: 0.55 * n.other, ears: blows ? -0.25 : 0.15 + 0.35 * n.dice, lop: 0.2 * n.other, cock: (0.05 + 0.2 * n.dice) * n.other, nod: blows ? 0.16 : 0.05 })
  },
  // Again? He only lets out his breath, for himself, and an ear goes.
  sighs(p, n) {
    toward(p, between(n.t, n.long, 0.1), { ...FACES.blows, cheeks: 0.7 * (1 - ease((n.t - 0.12) / 0.2)), wry: 0.4 * n.other, lop: 0.35 * n.other * between(n.t, 0.5, 0.08, 0.1), nod: p.nod + 0.06 })
  },
  // First nothing moves; and then all of him laughs, arms wide, head back.
  // (And it goes as a laugh goes, in a third of a second: shut his eyes had been, and open in the next picture.)
  laughs(p, n) {
    const left = n.long - n.t, u = ease(n.t / 0.14) * ease(left / 0.34), out = ease((n.t - 0.2) / 0.12), beat = Math.abs(Math.sin(n.t * 13)), wide = out * ease(left / 0.46)
    toward(p, n.eyes, { you: 1 })
    toward(p, u, { ...turnsInto(FACES.holds, FACES.joy, out), ...toUs(n), ...(n.s.input.drive >= 0 && { yaw: n.eye * mix(0.4, 0.7, out), turn: n.eye * mix(0.5, 0.24, out) }), nod: 0.06 + 0.6 * Math.max(0, n.pitch) + 0.12 * out + 0.05 * beat, wry: 0.25 * n.other, ears: mix(0.7, 0.35 + 0.3 * beat, out), cock: 0.08 * n.other * Math.sin(n.t * 6.5), shell: 0.09 * beat * out, mouth: mix(0, 0.86 + 0.14 * beat, out) })
    p.up += 0.05 * beat * wide
    toward(p, wide, { hands: pair(0.36, 0.5 + 0.14 * Math.sin(n.t * 13), 1.44), arms: 1.25, splay: 1, side: 0 })
  },
  // Down again, and that was fun.
  glad(p, n) {
    toward(p, n.eyes, { you: 1 })
    toward(p, between(n.t, n.long, 0.13), { ...FACES.laughs, ...toUs(n), wry: 0.3 * n.other, ears: 0.5, cock: 0.12 * n.near, shell: 0.05 * Math.abs(Math.sin(n.t * 14)) })
  },
  // How it runs! He laughs at the road.
  whee(p, n) {
    const beat = Math.sin(n.t * 15)
    toward(p, n.eyes, { gaze: [7, 0.4, 0], you: 0, mine: 1 })
    toward(p, n.head, { ...FACES.laughs, mouth: 0.74 + 0.12 * beat, wry: 0.35 * n.other, ears: -0.45 + 0.25 * beat, turn: n.eye * 0.52, nod: 0.16 + 0.03 * beat, cock: 0.12 * n.other, lift: 0.4, wag: 0.9 })
    p.up += 0.04 * Math.abs(beat) * n.head
  },
  // Somebody is there: his eyes go along with him, and his head after them.
  sees(p, n) {
    const at = whereIs(n.s, n.who)
    if (!at) return
    const to = relative(n.foot, at), way = Math.atan2(-to[2], to[0]), high = Math.atan2(to[1] - 1.6, Math.hypot(to[0], to[2]))
    toward(p, n.eyes, { gaze: to, you: 0, mine: 1 })
    toward(p, n.head, { ...FACES.wonders, wry: 0.4 * n.other, ears: 0.75, turn: mix(n.eye * 0.5, clamp(way, -1.5, 1.5), 0.3), nod: 0.08 + clamp(high, -0.5, 0.6) * 0.6, cock: 0.16 * n.other })
  },
  // Over to the peaks.
  far(p, n) {
    toward(p, n.eyes, { gaze: [7, 3.6, -n.near * 4], you: 0, mine: 1 })
    toward(p, n.head, { ...FACES.wonders, wide: 0.1, low: 0.3, mouth: 0.26, smile: 0.4, wry: 0.3 * n.other, ears: 0.3, nod: 0.24, cock: -0.14 * n.near })
  },
  // The sun on his nose, and eyes shut.
  basks(p, n) {
    toward(p, n.eyes, { shut: 1 })
    toward(p, n.head, { ...FACES.basks, wry: 0.3 * n.other, ears: -0.3, nod: 0.36 + 0.03 * Math.sin(n.t * 9), cock: 0.16 * n.other })
  },
  // A tune, and his head goes with it.
  hums(p, n) {
    const beat = Math.sin(n.t * 11)
    toward(p, n.head, { ...FACES.whistles, shut: 0.42, low: 0.3, wry: 0.5 * n.other, cock: 0.24 * beat, nod: 0.12 + 0.05 * Math.abs(beat), ears: 0.3 * beat, gaze: [3, 3, n.near * 3], you: 0, mine: 1 })
    p.up += 0.03 * Math.abs(beat) * n.head
  },
  // It gets in his eyes.
  wind(p, n) {
    toward(p, n.eyes, { shut: 0.72, low: 0.7 })
    toward(p, n.head, { ...FACES.gusts, cheeks: 0.55 + 0.25 * Math.sin(n.t * 31), wry: 0.5 * n.other, ears: -1, droop: 0, nod: -0.02, cock: -0.12 * n.near, slip: 0.1, lift: -0.05, curl: 0.15, wag: 1 })
  },
  // A hill: cheeks full, and out it goes.
  huffs(p, n) {
    const blows = ease((n.t - n.long * 0.55) / 0.1)
    toward(p, n.eyes, { gaze: [4, 1.2, 0], you: 0, mine: 1 })
    toward(p, n.head, { ...turnsInto(FACES.huffs, FACES.blows, blows), cheeks: 1.7 * (1 - blows), wry: 0.3 * n.other, ears: -0.55, nod: 0.02 + 0.12 * blows, roll: p.roll - 0.1, cock: 0.06 * n.other })
  },
  // Is he still up there?
  rider(p, n) {
    toward(p, n.eyes, { gaze: [3, 5.5, 0], you: 0, mine: 1 })
    toward(p, n.head, { ...FACES.laughs, mouth: 0.56, arch: 0.8, wry: 0.35 * n.other, ears: 0.4, nod: 0.42, cock: 0.2 * n.other, slip: 0.08 })
  },
  // And you: one brow up.
  you(p, n) {
    toward(p, n.eyes, { you: 1 })
    toward(p, n.head, { ...(n.other > 0 ? FACES.grins : FACES.laughs), ...toUs(n), wry: 0.8 * n.other, ears: 0.3, lop: 0.16 * n.other, cock: 0.16 * n.near })
  },
}
