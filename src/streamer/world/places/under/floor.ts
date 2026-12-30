import { kraft as card } from '../../things/packing'
import { atIn, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { at } from '../../../roll/props/kit'
import { say } from '../../ride'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Site, type State, type V3 } from '../../types'
import { slab, TOP } from '../plate/ground'
import { HOLE } from './plan'

// FLOOR: a sheet of cardboard over four metres of nothing. The first time it only sags, and creaks. The second time it folds.

const HALF = 2.5
interface FloorMe { times: number; on: boolean; since: number; sag: number; fold: number }

export function cover(site: Site, enter: (s: State) => void): void {
  const y = TOP + 0.13
  const o: V3 = [HOLE.x, y, HOLE.z]
  const f = turned(o, 0.06)
  tongue(site, y)
  const me: Actor<FloorMe> = {
    id: 'floor', at: o, wakes: 160, seen: 160,
    begin: () => ({ times: 0, on: false, since: 0, sag: 0, fold: 0 }),
    step(m, s) {
      const r = s.ride
      const [dx, dz] = [r.at[0] - o[0], r.at[2] - o[2]]
      const over = Math.max(Math.abs(dx), Math.abs(dz)) < HALF - 0.2
      const on = over && !s.fall && Math.abs(r.at[1] - (y - m.sag)) < 0.7 && !m.fold
      if (on && !m.on) {
        m.since = s.tick
        say(s, 'creak', m.times ? 3 : 2, o, m.times ? 1 : 0.5, 'floor')
      }
      if (!on && m.on && !m.fold) m.times++
      m.on = on
      const middle = Math.max(0, 1 - Math.hypot(dx, dz) / 2.6)
      m.sag += ((on ? 0.12 + 0.34 * middle : 0) - m.sag) * 0.16
      // Somebody who stands on it the first time is let off with the fright; the second time it has had enough.
      if (on && m.times > 0 && (middle > 0.4 || s.tick - m.since > 24)) {
        m.fold = s.tick
        say(s, 'fold', 4, o, 1, 'floor')
      }
      if (m.fold) {
        // Down he goes, in the middle, and everybody who sits on him after him.
        if (over && r.at[1] < y + 0.5 && r.at[1] > y - 9 && !s.held) {
          r.at = [r.at[0] - dx * 0.2, r.at[1], r.at[2] - dz * 0.2]
          r.v *= 0.7
          r.side = 0
          if (r.kind === 'wheel') {
            r.lean *= 0.8
            r.help = 20
          }
        }
        if (!s.fall && over && r.at[1] < y - 3.6 && r.at[1] > y - 40) enter(s)
        // When he is long gone somebody has laid it out again.
        if (s.tick - m.fold > 60 * 14 && Math.hypot(dx, dz) > 45) Object.assign(m, { fold: 0, times: 0, sag: 0 })
      }
    },
    body: (m) => (m.fold ? [] : [{ shape: 'box', f: { ...f, o: [o[0], y - m.sag - 0.05, o[2]] }, half: [HALF, 0.06, HALF], floor: 'card' }]) as Body[],
    draw(m, sink, s) {
      const u = m.fold ? Math.min(1, (s.tick - m.fold) / 11) : 0
      sheet(sink, o, m.sag, u * u * (3 - 2 * u))
    },
  }
  site.actor(me)
}

const edge = hex(0xb57a43)
/** In eight strips, so that it sags and folds along its middle. */
function sheet(s: Sink, o: V3, sag: number, fold: number): void {
  const n = 8
  const point = (i: number): [number, number] => {
    const u = (i / n) * 2 - 1
    if (!fold) return [u * HALF, -sag * (1 - u * u)]
    // Two halves that hang from their edges.
    const a = fold * 1.35
    const l = HALF * (1 - Math.abs(u))
    return [Math.sign(u || 1) * (HALF - l * Math.cos(a)), -l * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [point(i), i + 1 === n / 2 && fold ? [-(HALF - HALF * Math.cos(fold * 1.35)), -HALF * Math.sin(fold * 1.35)] as [number, number] : point(i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const up: V3 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0]
    const p = (q: [number, number], z: number, d: number): V3 => [o[0] + q[0] + up[0] * d, o[1] + q[1] + up[1] * d, o[2] + z]
    s.quad(p(a, HALF, 0), p(b, HALF, 0), p(b, -HALF, 0), p(a, -HALF, 0), up, card, STUFF.card)
    s.quad(p(a, -HALF, -0.1), p(b, -HALF, -0.1), p(b, HALF, -0.1), p(a, HALF, -0.1), [-up[0], -up[1], 0], edge, STUFF.card)
    for (const z of [-1, 1]) s.quad(p(a, z * HALF, -0.1), p(b, z * HALF, -0.1), p(b, z * HALF, 0), p(a, z * HALF, 0), [0, 0, z], edge, 0)
  }
  // What it says is what it is, or so somebody hoped. It is read by whoever comes from the road.
  ;[...'FLOOR'].forEach((c, i) => {
    const u = 0.68 - i * 0.34
    const k = ((u + 1) / 2) * n
    const [a, b] = [point(Math.floor(k)), point(Math.ceil(k + 0.001))]
    const v = k - Math.floor(k)
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const x: V3 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, 0]
    write(s, { o: [o[0] + a[0] + (b[0] - a[0]) * v, o[1] + a[1] + (b[1] - a[1]) * v + 0.02, o[2]], x: [-x[0], -x[1], 0], y: [0, 0, 1], z: [-x[1], x[0], 0] }, c, { high: 1.4, fat: 0.66, seed: 5 + i })
  })
}

/** A tongue of the grey plate, twelve by twelve, with the hole in its middle. */
function tongue(site: Site, y: number): void {
  const f = turned([HOLE.x, y - 0.05, HOLE.z], 0)
  for (const [x, z, w, d] of [[-4, 0, 2, 6], [4, 0, 2, 6], [0, -4, 2, 2], [0, 4, 2, 2]] as const) slab(site, { x0: HOLE.x + x - w, x1: HOLE.x + x + w, z0: HOLE.z + z - d, z1: HOLE.z + z + d }, y - 0.06)
  site.draw((s) => {
    // Its edge below is dark: one looks down into nothing.
    for (const [x, z, a] of [[-1.93, 0, 0], [1.93, 0, Math.PI], [0, -1.93, -Math.PI / 2], [0, 1.93, Math.PI / 2]] as const) {
      const g = at(f, [x, -1.7, z], a)
      s.quad(atIn(g, [0, -1.7, -2]), atIn(g, [0, -1.7, 2]), atIn(g, [0, 1.7, 2]), atIn(g, [0, 1.7, -2]), g.x, hex(0x07070c), STUFF.flat)
    }
    // It ends a hand above the sea, which would show down there.
    s.quad(atIn(f, [-2, -3.4, 2]), atIn(f, [2, -3.4, 2]), atIn(f, [2, -3.4, -2]), atIn(f, [-2, -3.4, -2]), f.y, hex(0x020204), STUFF.flat)
  }, { seen: 120 })
}
