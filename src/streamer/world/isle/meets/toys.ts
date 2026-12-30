import { along as rings, atIn, bend, hex, mix3, tube, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, ink, line, puff, red, white } from '../../../roll/props/kit'
import { headway } from '../../ride/splat'
import { STUFF, type Fall, type State } from '../../types'
import { from, ramp, sides, SITS, type MeetsMe } from '.'

const [sky, yellow]: RGB[] = [hex(0x3f7fe0), hex(0xffc93c)] as [RGB, RGB]
const string = (m: Sink, a: V3, b: V3, sags: number): void => {
  const mid = mix3(a, b, 0.5)
  tube(m, rings(bend(a, [mid[0], mid[1] - sags, mid[2]], b, 8, 1), () => 0.022, [1, 0, 0], 0.3), { c: ink, segs: 4, caps: false })
}

/** A red one, from below. It takes him, it is quite soft, it holds. It does not hold. */
export function balloon(m: Sink, s: State, me: MeetsMe, f: Fall): void {
  const { a, b } = sides(f, me.side)
  const met = me.met < 1e8, t = met ? s.tick - me.met : 0
  const him = f.him.at
  if (t >= SITS) {
    // What is left of it goes its own way.
    const u = (t - SITS) / 60
    for (let i = 0; i < 9; i++) {
      const w = i * 2.4, far = 1 + 9 * u, o = from(him, a, Math.cos(w) * far, b, Math.sin(w) * far, -0.6 + 17 * u + 2 * Math.sin(i * 4) * u)
      if (u < 0.7) puff(m, turned(o, w + u * 9, u * 7 + i), [0.34 * (1 - u), 0.05, 0.2 * (1 - u)], red, 5)
    }
    return
  }
  const sinks = met ? ramp(t, 0, 7) : 0, shakes = t > 16 ? 0.06 * Math.sin(t * 2.4) : 0
  const o: V3 = met ? from(him, a, shakes, b, 0, -1.55 + 0.4 * sinks) : [him[0], me.at[1] - 1.2 + 0.1 * Math.sin(s.tick * 0.1), him[2]]
  const wide = 1.35 * (1 + 0.42 * sinks), high = 1.6 * (1 - 0.42 * sinks)
  puff(m, turned(o, 0), [wide, high, wide], red, 20)
  puff(m, turned([o[0] + wide * 0.42, o[1] + high * 0.5, o[2] + wide * 0.3], 0), [0.2, 0.26, 0.12], white, 8)
  puff(m, turned([o[0], o[1] - high - 0.06, o[2]], 0), [0.15, 0.13, 0.15], red, 7)
  string(m, [o[0], o[1] - high - 0.1, o[2]], [o[0] + 0.3 * Math.sin(s.tick * 0.09), o[1] - high - 2.6, o[2] + 0.2], 0)
}

function diamond(m: Sink, f: Frame, tick: number): void {
  const [top, left, low, right]: V3[] = [[0, 1.25, 0], [0, 0.35, -0.95], [0, -1.35, 0], [0, 0.35, 0.95]] as [V3, V3, V3, V3]
  const mid: V3 = [-0.18, 0.3, 0]
  for (const [p, q, c] of [[top, left, red], [left, low, yellow], [low, right, sky], [right, top, gold]] as const) for (const flip of [false, true]) {
    const [x, y, z] = [atIn(f, mid!), atIn(f, flip ? q! : p!), atIn(f, flip ? p! : q!)]
    const n: V3 = flip ? f.x : [-f.x[0], -f.x[1], -f.x[2]]
    m.room(3)
    for (const v of [x, y, z]) m.corner(v[0], v[1], v[2], n[0], n[1], n[2], c, STUFF.cloth)
  }
  line(m, f, top!, low!, 0.05, ink, 5)
  line(m, f, left!, right!, 0.05, ink, 5)
  // Bows down its tail.
  let at = atIn(f, low!)
  for (let i = 1; i <= 5; i++) {
    const next: V3 = atIn(f, [-0.1 * i, -1.35 - 0.52 * i, 0.32 * Math.sin(tick * 0.22 - i * 0.9)])
    line(m, turned([0, 0, 0], 0), at, next, 0.025, ink, 4)
    puff(m, turned(next, 0, i + tick * 0.1), [0.2, 0.09, 0.07], i % 2 ? red : yellow, 5)
    at = next
  }
}
/** Where it is while he drags it along, `t` ticks after it has caught him. */
export function dragged(me: MeetsMe, f: Fall, t: number): V3 {
  const { a, b } = sides(f, me.side), u = ramp(t, 0, 22)
  return from(f.him.at, a, 0.9 * u, b, 2.5 + 0.3 * Math.sin(t * 0.19), 2.1 * u + 0.2 * Math.sin(t * 0.31))
}
/** He falls past it, its string has his foot, and it comes along. There it lies then. */
export function kite(m: Sink, s: State, me: MeetsMe, f: Fall | null): void {
  const met = me.met < 1e8, t = s.tick - me.met
  const lands = f?.hit?.tick ?? (f && f.still < 1e8 ? f.still : -1)
  if (!f && !met) return
  if (f && lands < 0) {
    const { a, b } = sides(f, me.side), yaw = headway(f)
    if (!met) return diamond(m, turned([f.him.at[0] + b[0] * 2.6, me.at[1] + 0.3 * Math.sin(s.tick * 0.08), f.him.at[2] + b[2] * 2.6], yaw + 0.5, 0.2 * Math.sin(s.tick * 0.07), 0.3), s.tick)
    const u = ramp(t, 0, 22), sways = 0.3 * Math.sin(t * 0.19)
    const o = dragged(me, f, t)
    string(m, from(f.him.at, a, -0.95, b, 0.25, 0.5), o, 0.5 * (1 - u))
    return diamond(m, turned(o, yaw + 0.4 + sways, sways * 1.2, 0.75), s.tick)
  }
  // It comes down after him, and lies beside him.
  const since = f ? s.tick - lands : 200, u = ramp(since, 0, 70)
  if (s.tick - me.since > 60 * 8) return
  const o: V3 = [me.at[0], me.at[1] + (me.floor + 0.12 - me.at[1]) * u, me.at[2]]
  diamond(m, turned(o, 0.7 + (1 - u) * Math.sin(since * 0.1), 0, 0.75 + (Math.PI / 2 - 0.75) * u), u < 1 ? s.tick : 0)
}
