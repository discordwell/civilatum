import { add, dot, mul } from '../../../deadwatch/ending/mesh'
import { local } from '../../../roll/head'
import { ground } from '../../hero/frame'
import { turnSeen } from '../../hero/rolls'
import { shedSince, snowOn, standsIn, type Shed } from '../../hero/snowed'
import { leanOf } from '../../ride/body'
import type { State, World } from '../../types'
import { CHUNKS, falls, lump, type Thrown } from './thrown'
import { under, type Step } from './way'

// The snow comes off his wheel (hero/snowed.ts), a lobe at a time and each in one piece: it lets go of the rind behind him, goes along with the wheel for a third of a second and ever less, falls, and lies there until it has thawed, and whoever looks back can say where on the wheel it was. With it
// go a few round grains, and no more (two art directors, 2027-01-01: what fell off him had been tiles and ice cubes).

/** Seconds a piece lies there, and a grain. */
const LIES = { piece: [9, 5], grain: [5, 5] } as const
/** What the turning of the wheel gives it along, and what he himself; metres a second it leaps off outwards, and more so where he has fallen. */
const GIVES = { turning: 0.34, going: 0.55, off: 0.55, bursts: 1.9 } as const
/** Grains with each piece, and how large they are, in metres: from a hundredth of the wheel to a thirtieth. */
const GRAINS = { least: 3, more: 3.99, small: 0.03, large: 0.075 } as const

export function sheds(t: Thrown, w: World, s: State, p: Step, since: number, next: () => number): void {
  for (const it of shedSince(s, since)) breaks(t, w, s, p, it, next)
}
function breaks(t: Thrown, w: World, s: State, p: Step, { from, to, thick, row, tick }: Shed, next: () => number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const rolls = s.fall?.thing, hard = rolls || !r.snow ? 1 : 0, lean = leanOf(r), turn = turnSeen(r), [c, n] = [Math.cos(turn), Math.sin(turn)]
  // The frame it is drawn in (hero/wheel.ts). In a fall the ride knows of no speed any more, and the cheese goes its own way: left where they were, the pieces hung in the air as a necklace (a stranger, 2027-01-01).
  const coat = snowOn(s), rind = r.radius - (r.snow ?? 0), road = ground(r.at, r.yaw, r.up), f = local(road, [0, (coat ? standsIn(coat, r, rind, lean).ground : rind) * 0.98, 0], 0, lean)
  const hub = rolls?.at ?? f.o, goes = rolls?.v ?? mul(p.ahead, p.v), spin = p.v / r.radius, [x, y, z] = [add(mul(f.x, c), f.y, -n), add(mul(f.y, c), f.x, n), f.z]
  const half = (to - from) / 2, middle = from + half, far = (1 + thick * 0.5) * (Math.sin(half) / (half || 1)), mid = [Math.sin(middle) * far, -Math.cos(middle) * far, 0] as const
  const arm = add(mul(x, mid[0]), y, mid[1]), out = mul(arm, 1 / far), along = add(mul(x, Math.cos(middle)), y, Math.sin(middle)), at = add(hub, arm)
  // What turns away from the ground behind him goes up and then on.
  const v = add(add(add(mul(goes, GIVES.going), along, -GIVES.turning * spin * far), out, GIVES.off + hard * GIVES.bursts * (0.5 + next())), z, (next() - 0.5) * (1 + 2 * hard))
  // How high its middle is over what it lies on: on its ends, or on its back.
  const turns = spin * (0.25 + 0.35 * next()), up = p.up, settles = 0.16
  const soon = falls(Math.max(at[1] - under(w, p, at[0], at[2]) - settles, 0), v[1]), down = falls(Math.max(at[1] - under(w, p, at[0] + v[0] * soon, at[2] + v[2] * soon) - settles, 0), v[1])
  t.chunks.push({ tick, row, from, to, hub, x, y, z, rolls: goes, spin, mid, v, down, turns, rests: dot(up, up) ? up : [0, 1, 0], lives: down + LIES.piece[0] + LIES.piece[1] * next() })
  while (t.chunks.length > CHUNKS) t.chunks.shift()
  for (let i = Math.floor(GRAINS.least + GRAINS.more * next()); i > 0; i--) {
    const o = add(add(at, along, (next() - 0.5) * 2 * half), z, (next() - 0.5) * 0.9), u = add(v, [(next() - 0.5) * 1.6, 1.2 * next(), (next() - 0.5) * 1.6]), size = GRAINS.small + (GRAINS.large - GRAINS.small) * next() ** 1.6
    lump(t, tick, o, u, falls(Math.max(o[1] - under(w, p, o[0] + u[0] * down, o[2] + u[2] * down) - size * 0.4, 0), u[1]), LIES.grain[0] + LIES.grain[1] * next(), size, 0.72 + 0.2 * next(), next())
  }
}
