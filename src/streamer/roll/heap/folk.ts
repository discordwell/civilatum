import { atIn, dot, sub, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { blink, breath, regard, squashed, type Live } from '../../world/cast/craft/alive'
import { knitted } from '../../world/cast/figures/granny'
import { pup } from '../../world/cast/figures/pup'
import { referee } from '../../world/cast/jury'
import { ox as plush } from '../../world/cast/ox'
import { sized } from '../../world/cast/paint'
import { along } from '../arcs'
import { courseOf } from '../course'
import { point, spotAt } from '../model'
import { at } from '../toys'
import type { State } from '../types'

// Who lives in the basket is who lives on the island: its own Grandma, ducks and ox (world/cast), in the poses of the climb.

/** They see him, blink and breathe. `seed`: which of them it is. */
export function sees(s: State, seed: number): Live {
  const p = s.fall && along(s.fall.mouse, s.fall.time)
  return { now: s.tick / 60, seed, him: p ? spotAt([p.turn, p.out, p.up + 0.6]) : point(courseOf(s), s.x, s.height + 2.7, s.z), me: s }
}

export function ox(m: Sink, f: Frame, chew: number, live: Live, toss = 0): void {
  plush(m, f, { chew, toss, live })
}

/** At the wheel, both paws on it. `back`: how far round he looks at who comes over his seats. */
export function dog(m: Sink, f: Frame, back: number, live: Live): void {
  const body = at(f, [0, 0.05, 0])
  const fore = (k: number) => ({ f: at(f, [0.24, 0.65, 0.3 * k], -0.14 * k, 0, 0.05), long: 0.83 })
  pup(m, {
    body, head: at(f, [0.1, 1.4, 0], -0.47 - 1.3 * back, 0.2 * back), fore: [fore(1), fore(-1)], feet: [[0.133, 0.076, 0.259], [0.133, 0.076, -0.259]],
    tail: at(body, [-0.485, 0.411, 0.219], -0.74 + 0.4 * Math.sin(live.now * 9), 0, -0.641), talk: 0.3 + 0.12 * Math.sin(live.now * 11), live,
  })
}

/** One of the jury in his seat, a little smaller than on the island. `up`: how far his paddle is. */
export function duck(m: Sink, seat: Frame, i: number, up: number, live: Live): void {
  const body = at(sized(seat, 0.74), [0, 0, 0], -0.77)
  const head = at(body, [0.365, 1.26, 0], 0, 0.11 * (i - 1), -0.085 + 0.14 * up)
  const { turn, nod, gaze } = regard(live, head, 1.3)
  referee(m, squashed(body, 0.012 * breath(live.now, live.seed)), at(head, [0, 0, 0], turn, 0, nod * 0.5), i, { wings: [0.85 * up, 0.1], mien: { shut: blink(live.now, live.seed), gaze } })
}

/** Whoever is made there looks along x, whoever sits here along z. */
const turned = ({ o, x, y, z }: Frame): Frame => ({ o, x: z, y, z: [-x[0], -x[1], -x[2]] })
/** How far apart her shoulders are, from the middle. */
const SHOULDER = 0.42

export interface Hers {
  /** She waves with this hand, 0 to 1; her feet go up; and both her hands from her lap to over her head. */
  wave: number
  lift: number
  toss: number
  /** Her arms are out to the sides, and `clap` 1 has them shut before her. */
  reach?: number
  clap?: number
}
/** Her seat is 0.9 over the frame, and her knees hang over its edge. */
export function grandma(m: Sink, f: Frame, { wave, lift, toss, reach = 0, clap = 0 }: Hers, live: Live): void {
  const g = at(f, [0, 0.9, 0], 0.25)
  const body = at(g, [0, 0.25, 0], 0, 0.16 - 0.47 * toss - 0.18 * lift)
  const swing = (0.35 + 1.6 * clap) * reach
  const hand = (side: number): V3 => {
    const low = (side < 0 ? 2.34 - 1.87 * wave : 2.48) * (1 - toss) + 0.31 * toss
    const o = atIn(at(body, [side * 0.36, 0.655, 0], 0, 0.37 + 0.81 * Math.sin(toss * Math.PI), -side * low), [0, 1.06 + 0.57 * toss, 0.32])
    const p = sub(o, f.o), x = dot(p, f.x), far = Math.abs(x) - SHOULDER
    if (!swing || far < 0) return o
    const [across, out] = [Math.sign(x) * far * (Math.cos(swing) - 1), far * Math.sin(swing)]
    return [0, 1, 2].map((k) => o[k]! + f.x[k]! * across + f.z[k]! * out) as unknown as V3
  }
  const knee = (side: number) => at(g, [side * 0.271, 0.137, 0.5], side * 0.14, -lift * 2)
  // Her right is on our left.
  knitted(m, {
    body: turned(body), head: turned(at(body, [0, 1.55, 0.03], 0, -0.08, 0.094)), hands: [hand(-1), hand(1)],
    hips: [atIn(g, [-0.24, 0.12, 0.08]), atIn(g, [0.24, 0.12, 0.08])], knees: [knee(-1).o, knee(1).o],
    feet: [turned(at(knee(-1), [0, -0.78, 0.03])), turned(at(knee(1), [0, -0.78, 0.03]))],
    mien: { smile: 1, open: 0.7 * reach, brow: 0.3 + 0.7 * reach }, live,
  })
}
