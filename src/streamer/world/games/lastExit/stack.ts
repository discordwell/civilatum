// The tower as one sees it: each thing on the one below, all of them bent like a reed, the straps, and what has come loose.
import { along, atIn, hex, stamp, tube, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, metal, red, wheat } from '../../../roll/props/kit'
import { thing, THINGS, type ThingId } from '../../places/exit/luggage'
import { TOWER, type Tower } from './tower'

const deg = Math.PI / 180
const strap = hex(0xf2c14e)
/** None of it stands quite straight: a little to one side, a little turned. */
const crooked = (i: number, id: string) => ({ x: Math.sin(i * 7.3 + id.length) * 0.16, z: Math.cos(i * 5.1 + id.length) * 0.14, yaw: Math.sin(i * 3.7) * 0.16 - (LONG.has(id) ? 0 : Math.PI / 2) })
/** These lie along the car. All others show whoever drives behind them their better side. */
const LONG = new Set(['mattress', 'tent'])

/** How each thing of the tower lies, from the bottom to the top. */
export function stood(t: Tower, roof: Frame): Frame[] {
  const n = t.up.length
  let o: V3 = [0, 0, 0]
  return t.up.map(({ id, tall }, i) => {
    const u = n > 1 ? i / (n - 1) : 0
    // The top bends the furthest, and swings after the rest.
    const lean = (t.lean * (0.62 + 0.62 * u) - t.leanV * 0.028 * u) * deg
    const nod = t.nod * (0.6 + 0.8 * u) * deg
    const { x, z, yaw } = crooked(i, id)
    const f = at(roof, o, 0, lean, -nod)
    const g = at(f, [x, t.apart * (0.25 + 0.75 * i) * 0.55, z], yaw, t.apart * Math.sin(i * 4.1 + 1) * 0.2, t.apart * Math.cos(i * 2.7) * 0.16)
    const up = at(roof, [0, 0, 0], 0, lean, -nod)
    const y: V3 = [0, 1, 2].map((k) => up.y[k]! * tall) as unknown as V3
    // In the axes of the roof again.
    const local = (v: V3): V3 => [v[0] * roof.x[0] + v[1] * roof.x[1] + v[2] * roof.x[2], v[0] * roof.y[0] + v[1] * roof.y[1] + v[2] * roof.y[2],
      v[0] * roof.z[0] + v[1] * roof.z[1] + v[2] * roof.z[2]]
    const step = local(y)
    o = [o[0] + step[0], o[1] + step[1], o[2] + step[2]]
    return g
  })
}

export function stack(s: Sink, t: Tower, roof: Frame, tick: number, up: { tick: number; id: string } | null = null) {
  const all = stood(t, roof)
  all.forEach((g, i) => {
    const { id } = t.up[i]!
    // The newest comes down onto the others, and gives.
    const fell = up && id === up.id && i >= t.up.length - 2 ? (tick - up.tick) / 60 : 9
    const f = fell < 0.5 ? at(g, [0, fell < 0.14 ? 1.1 * (1 - (fell / 0.14) ** 2) : 0.06 * Math.sin((fell - 0.14) * 30) * Math.exp(-(fell - 0.14) * 9), 0]) : g
    stamp(s, thing(id as ThingId, id === 'lamp' ? 1 : undefined), f)
  })
  straps(s, t, roof, all, tick)
}

/** Two straps over the lowest things. They let go when it goes over, and flap. */
function straps(s: Sink, t: Tower, roof: Frame, all: Frame[], tick: number) {
  if (!all.length) return
  const top = Math.min(all.length - 1, 1), over = all[top]!, high = t.up[top]!.tall, half = THINGS[t.up[top]!.id as ThingId].size[2] / 2 + 0.1
  const loose = Math.max(0, Math.min(1, (Math.abs(t.lean) - TOWER.slips + 5) / 7))
  for (const x of [-0.55, 0.5]) {
    const c = x < 0 ? strap : red
    const rack = (k: number): V3 => atIn(roof, [x, 0.02, 1.42 * k])
    const edge = (k: number): V3 => atIn(over, [x, high + 0.03, half * k])
    if (loose < 0.5) {
      tube(s, along([rack(-1), edge(-1), edge(1), rack(1)], () => 0.05, roof.x, 0.5), { c, segs: 5 })
      continue
    }
    for (const k of [-1, 1]) {
      const wave = (n: number): V3 => atIn(roof, [x - n * 0.42, 0.1 + n * 0.32 + Math.sin(tick * 0.6 + n * 1.7 + x) * 0.16 * n, k * (1.42 + n * 0.16 + Math.sin(tick * 0.45 + n) * 0.1 * n)])
      tube(s, along([wave(0), wave(1), wave(2), wave(3)], (u) => 0.05 + u * 0.012, roof.x, 0.5), { c: k > 0 ? c : wheat, segs: 5 })
      void metal
    }
  }
}
