import { kraft as card } from '../../things/packing'
import { add, atIn, clamp, cross, hex, mul, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { at } from '../../../roll/props/kit'
import { say } from '../../ride'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type RGB, type Site, type State, type V3 } from '../../types'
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
      if (!m.fold) below(sink, [o[0], o[1] - m.sag, o[2] + GRIP.z], s)
    },
  }
  site.actor(me)
}

/** What one sees through the hole for a hand: a green light that comes and goes as somebody breathes, and once in a while whoever that is. */
function below(s: Sink, o: V3, st: State): void {
  const t = st.tick / 60, breath = 0.5 + 0.5 * Math.sin(t * 1.35), long = HALF / 2, k = 0.1 + 0.75 * breath ** 1.6
  // It comes from deep down: brightest at the rim, where it falls on the paper's edge.
  for (const [z, y, w] of [[-1, -0.1, 0.06], [-1, -0.42, 0.32], [1, -0.1, 0.05]] as const) {
    const [z0, c] = [o[2] + z * GRIP.half, mul(green, k * (w > 0.2 ? 0.4 : 1.25))]
    s.quad([o[0] - long, o[1] + y - w, z0], [o[0] + long, o[1] + y - w, z0], [o[0] + long, o[1] + y, z0], [o[0] - long, o[1] + y, z0], [0, 0, -z], c, STUFF.glow)
  }
  const every = 8.5, since = t % every, open = Math.min(clamp((since - 1) / 0.35), clamp((4.2 - since) / 0.2)) * (Math.abs(since - 2.9) < 0.11 ? 0.08 : 1)
  if (open <= 0.02) return
  // It looks up at him, and he is mostly on the road.
  const him = st.fall?.him.at ?? st.ride.at, to = clamp((him[0] - o[0]) / 14, -1, 1), up: V3 = unit([0, 1, 0.75]), high = cross([1, 0, 0], up)
  const disc = (at: V3, w: number, h: number, c: RGB, out: number): void => {
    const p = (a: number): V3 => add(add(add(at, [1, 0, 0], Math.cos(a) * w), high, -Math.sin(a) * h), up, out)
    for (let i = 0; i < 16; i += 2) { const [a, b, d] = [i, i + 1, i + 2].map((j) => p((j / 16) * 2 * Math.PI)); s.quad(add(at, up, out), a!, b!, d!, up, c, STUFF.glow) }
  }
  for (const x of [-0.56, 0.56]) {
    const at: V3 = [o[0] + x, o[1] - 0.17, o[2] - 0.05], eye = add(at, [1, 0, 0], 0.13 * to)
    disc(at, 0.45, 0.33 * open, [0.42, 0.95, 0.12], 0)
    disc(at, 0.36, 0.26 * open, [0.9, 1, 0.16], 0.006)
    disc(eye, 0.13, 0.25 * open, [0, 0, 0], 0.012)
    disc(add(eye, [-0.09, 0, 0], 1), 0.05, 0.05 * open, [1, 1, 1], 0.018)
  }
}
const green: RGB = [0.12, 1, 0.4]

const edge = hex(0xb57a43)
/** The hole for a hand in it: from which of its strips to which, and how wide, on the side of the road. */
const GRIP = { from: 2, to: 6, z: 1.62, half: 0.42 } as const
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
    // Where one put one's hand through when it was still a box there is nothing.
    const held = i >= GRIP.from && i < GRIP.to
    for (const [z0, z1] of held ? [[-HALF, GRIP.z - GRIP.half], [GRIP.z + GRIP.half, HALF]] as const : [[-HALF, HALF]] as const) {
      s.quad(p(a, z1, 0), p(b, z1, 0), p(b, z0, 0), p(a, z0, 0), up, card, STUFF.card)
      s.quad(p(a, z0, -0.1), p(b, z0, -0.1), p(b, z1, -0.1), p(a, z1, -0.1), [-up[0], -up[1], 0], edge, STUFF.card)
    }
    if (held) for (const k of [-1, 1]) s.quad(p(a, GRIP.z + k * GRIP.half, -0.1), p(b, GRIP.z + k * GRIP.half, -0.1), p(b, GRIP.z + k * GRIP.half, 0), p(a, GRIP.z + k * GRIP.half, 0), [0, 0, -k], edge, STUFF.edge)
    // Its ends are round.
    for (const [on, q, side] of [[i === GRIP.from, a, 1], [i === GRIP.to - 1, b, -1]] as const) if (on) for (const k of [-1, 1]) {
      const c = (x: number, z: number): V3 => { const u = p(q, GRIP.z + k * z, 0.004); return [u[0] + side * x * (up[1] || 1), u[1] - side * x * up[0], u[2]] }
      for (let j = 0; j < 4; j++) { const [e, f] = [(j / 4) * (Math.PI / 2), ((j + 1) / 4) * (Math.PI / 2)], r = GRIP.half; s.quad(c(0, r), c(r * (1 - Math.cos(e)), r * Math.sin(e)), c(r * (1 - Math.cos(f)), r * Math.sin(f)), c(0, r), up, card, STUFF.card) }
    }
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

const manila = hex(0xe0bd72)
/** A tongue of the grey plate, twelve by twelve, with the hole in its middle. */
function tongue(site: Site, y: number): void {
  const f = turned([HOLE.x, y - 0.05, HOLE.z], 0)
  for (const [x, z, w, d] of [[-4, 0, 2, 6], [4, 0, 2, 6], [0, -4, 2, 2], [0, 4, 2, 2]] as const) slab(site, { x0: HOLE.x + x - w, x1: HOLE.x + x + w, z0: HOLE.z + z - d, z1: HOLE.z + z + d }, y - 0.06)
  site.draw((s) => {
    // It lies in a folder that somebody has let into the ground.
    const flat = (x0: number, x1: number, z0: number, z1: number, y0: number, c: RGB): void => {
      const q = (x: number, z: number, d = 0): V3 => [HOLE.x + x, y0 + d, HOLE.z + z]
      s.quad(q(x0, z1), q(x1, z1), q(x1, z0), q(x0, z0), [0, 1, 0], c, STUFF.folder)
      for (const z of [z0, z1]) s.quad(q(x0, z, -0.08), q(x1, z, -0.08), q(x1, z), q(x0, z), [0, 0, z === z0 ? -1 : 1], mul(c, 0.7), STUFF.edge)
      for (const x of [x0, x1]) s.quad(q(x, z0, -0.08), q(x, z1, -0.08), q(x, z1), q(x, z0), [x === x0 ? -1 : 1, 0, 0], mul(c, 0.7), STUFF.edge)
    }
    const top = y - 0.015
    for (const [x0, x1, z0, z1] of [[-3.3, 3.3, 2, 3.1], [-3.3, 3.3, -3.1, -2], [-3.3, -2, -2, 2], [2, 3.3, -2, 2]] as const) flat(x0, x1, z0, z1, top, manila)
    flat(-3, 1.5, 3.1, 4.15, top + 0.004, manila)
    write(s, { o: [HOLE.x - 0.75, top + 0.03, HOLE.z + 3.62], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }, 'New Folder', { high: 0.62, fat: 0.5, seed: 9, middle: true })
  }, { seen: 160 })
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
