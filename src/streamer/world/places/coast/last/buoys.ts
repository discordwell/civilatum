import { add, cross, hex, mix3, mul, smooth, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { regard } from '../../../ride/regard'
import { STUFF, type Actor, type Site, type State } from '../../../types'

// Whoever comes down the lifeguard's own slide is somebody the lifeguard has to save, wherever he is: a lifebuoy flies after him and hangs round his neck. The second time he takes no chances.

const ID = 'coast.chute.last', AIR = 30, WORN = 116, LETS = 22, FIRST = 8, NEXT = 15
interface Saved extends Beat { from: V3 }
const theirs = (s: State): Saved | undefined => s.cast[ID] as Saved | undefined
const many = (m: Saved): number => (which(m, 2) === 0 ? 1 : 4)
const RED = hex(0xe8402f), WHITE = hex(0xfff8ea)

/** `stand`: the deck of the lifeguard's stand. */
export function buoys(site: Site, id: string, stand: V3): void {
  const me: Actor<Saved> = {
    id: ID, at: stand, wakes: 90, seen: 1,
    begin: () => ({ ...quiet(), from: stand }),
    step(m, s) {
      const r = s.ride, t = s.tick - m.tick
      if (r.kind === 'wheel' && !s.fall && s.moments.some((o) => o.tick === s.tick && o.kind === 'off' && o.what === id)) {
        if (!beats(m, s)) return
        say(s, 'peep', 3, stand, 1)
      }
      if (m.n < 1 || t > 240 || s.fall || r.kind !== 'wheel') return
      for (let i = 0; i < many(m); i++) if (t === FIRST + i * NEXT + AIR) say(s, 'plonk', i ? 1 : 2, r.at, 0.8)
      if (t === FIRST + (many(m) - 1) * NEXT + AIR + 14) regard(r)
    },
    draw() {},
  }
  site.actor(me)
}
/** How far up on him each comes to lie, in his head's measure: round his neck, before his mouth, before his eyes, and on top of that. */
const HIGH = [-0.72, -0.32, 0.06, 0.44] as const
wears(ID, {
  pose(p, s) {
    const m = theirs(s), t = m && m.n > 0 && !s.fall ? s.tick - m.tick : -1
    if (!m || t < FIRST + AIR || t > WORN + 60) return
    const last = t - FIRST - AIR
    p.nod -= 0.22 * Math.exp(-(last % NEXT) / 5) * (last < many(m) * NEXT ? 1 : 0)
    Object.assign(p, many(m) > 1 || t < WORN ? FACES.unsure : {})
  },
  draw(sink, s, { head, body }) {
    const m = theirs(s), t = m && m.n > 0 && !s.fall ? s.tick - m.tick : -1
    if (!m || t < 0) return
    const { at, yaw } = s.ride, ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n = many(m), up = unit(body.y)
    for (let i = 0; i < n; i++) {
      const begins = FIRST + i * NEXT, u = (t - begins) / AIR, out = (t - WORN - 30 * (n > 1 ? 1 : 0) - (n - 1 - i) * 9) / LETS
      if (u < 0 || out > 1) continue
      const lies = add(mix3(body.o, head.o, 0.92), head.y, HIGH[i]! + 0.05), r = 0.74 + 0.02 * i
      if (u < 1) {
        // It turns over once, and comes down on him from above.
        const from = add(add(at, ahead, -5.5), [0, 1, 0], 5.6), p = add(mix3(from, add(lies, [0, 1, 0], 1.5 * (1 - u)), smooth(u)), [0, 1, 0], 5 * u * (1 - u)), a = (1 - smooth(u)) * 5
        torus(sink, tilted(p, up, ahead, a), r, 0.2)
        continue
      }
      const after = t - begins - AIR, wag = 0.3 * Math.exp(-after / 9) * Math.sin(after * 0.62) - 0.14, goes = Math.max(0, out)
      torus(sink, tilted(add(add(lies, [0, 1, 0], 2.6 * goes - 5 * goes * goes), ahead, -4.6 * goes * goes), up, ahead, wag + 0.05 * i - 3 * goes), r, 0.2)
    }
  },
})
const tilted = (o: V3, up: V3, ahead: V3, a: number): Frame => {
  const right = unit(cross(ahead, up)), x = unit(cross(up, right)), y = add(mul(up, Math.cos(a)), x, Math.sin(a))
  return { o, x: cross(y, right), y, z: right }
}
/** Red and white. */
function torus(s: Sink, f: Frame, big: number, small: number): void {
  const n = 24, k = 8, at = (i: number, j: number, r = small): { p: V3; n: V3 } => {
    const [a, b] = [(i / n) * 6.28318, (j / k) * 6.28318], out = add(mul(f.x, Math.cos(a)), f.z, Math.sin(a)), nn = add(mul(out, Math.cos(b)), f.y, Math.sin(b))
    return { p: add(add(f.o, out, big), nn, r), n: nn }
  }
  s.room(n * k * 2)
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const c: RGB = i % 6 < 3 ? RED : WHITE
    for (const q of [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j)]) s.corner(q.p[0], q.p[1], q.p[2], q.n[0], q.n[1], q.n[2], c, STUFF.gloss)
  }
}
