import { add, mul } from '../../../deadwatch/ending/mesh'
import { local } from '../../../roll/head'
import { ground } from '../../hero/frame'
import { shedSince, type Shed } from '../../hero/snowed'
import { leanOf } from '../../ride/body'
import type { State, World } from '../../types'
import { falls, lump, type Thrown } from './thrown'
import { under, type Step } from './way'

// The snow comes off his wheel (hero/snowed.ts) in the first turn on dry ground: thin flakes that let go of the wax behind him, fall, and lie there until they have thawed, and with them a few crumbs. (It had been lobes as long as a sixth of the wheel, each in one piece: a white sole lay on the path.)

/** So many of the places where it lets go give a flake one sees, and so many crumbs; when all of it goes at once, in a fall, fewer: there are a whole wheel's. */
const GIVES = { flake: 0.5, crumb: 0.45, bursts: 0.35 } as const
/** How large they are, half across, in metres: a flake is 0.03 to 0.1 of the wheel, and a third to six tenths as thick as that. */
const SIZE = { flake: [0.03, 0.1], thick: [0.32, 0.6], crumb: [0.014, 0.032] } as const
/** Seconds they lie there. */
const LIES = { flake: [4, 4], crumb: [3, 3] } as const
/** What the turning of the wheel gives them along, and he himself; metres a second they leap off outwards, and more so where he has fallen. */
const FLIES = { turning: 0.42, going: 0.6, off: 0.5, bursts: 1.6 } as const

export function sheds(t: Thrown, w: World, s: State, p: Step, since: number, next: () => number): void {
  for (const it of shedSince(s, since)) breaks(t, w, s, p, it, next)
}
function breaks(t: Thrown, w: World, s: State, p: Step, { tick, at, bursts }: Shed, next: () => number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  // The frame it is drawn in (hero/wheel.ts). In a fall the ride knows of no speed any more, and the cheese goes its own way.
  const rolls = s.fall?.thing, f = local(ground(r.at, r.yaw, r.up), [0, r.radius * 0.98, 0], 0, leanOf(r)), hub = rolls?.at ?? f.o, goes = rolls?.v ?? mul(p.ahead, p.v), spin = p.v / r.radius, far = r.radius * 1.01
  const a = at - r.turn, [c, n] = [Math.cos(a), Math.sin(a)], out = add(mul(f.x, n), f.y, -c), along = add(mul(f.x, c), f.y, n)
  const throws = (wide: number, size: number, flat: number, lies: readonly [number, number]): void => {
    const o = add(add(hub, out, far), f.z, wide), v = add(add(add(mul(goes, FLIES.going), along, -FLIES.turning * spin * far), out, FLIES.off * (0.4 + next()) + (bursts ? FLIES.bursts * next() : 0)), f.z, (next() - 0.5) * (bursts ? 2.4 : 0.9))
    const lands = (y: number): number => falls(Math.max(o[1] - y - size * flat, 0), v[1]), first = lands(under(w, p, o[0], o[2]))
    // (On the stone that lies there, too, and not in it.)
    const [x, z] = [o[0] + v[0] * first, o[2] + v[2] * first]
    lump(t, tick, o, v, lands(Math.max(under(w, p, x, z), w.solid.under(x, o[1], z)?.y ?? -Infinity)), lies[0] + lies[1] * next(), size, flat, next())
  }
  const between = ([a, b]: readonly [number, number], u: number): number => a + (b - a) * u, much = bursts ? GIVES.bursts : 1
  if (next() < GIVES.flake * much) throws((next() - 0.5) * 0.72, between(SIZE.flake, next() ** 1.5), between(SIZE.thick, next()), LIES.flake)
  if (next() < GIVES.crumb * much) throws((next() - 0.5) * 0.8, between(SIZE.crumb, next()), 0.8, LIES.crumb)
}
