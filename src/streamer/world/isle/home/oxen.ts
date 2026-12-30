import { turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { OX, ox } from '../../places/trail/oxen'
import { gangway } from '../../places/trail/river'
import { say } from '../../ride/moments'
import type { Actor, Body, Site, State, World } from '../../types'
import type { LiftMe, LiftPose } from '../lift'
import { homeOf, outNow } from './out'
import { clamp, smooth, wrap } from './sums'

// The oxen who wanted to the daisies. By day they lie there side by side like loaves, from the hill towards the trough, and he rolls down from the daisies over their backs: soft, and one longer
// with everyone he brings. At night they lie in a heap, and the heap breathes.

const Z = 112, FROM = -234, PITCH = 2.22, SOUTH = -Math.PI / 2
/** The heap: three, two and one, those above across those below. */
const HEAP: readonly (readonly [x: number, up: number, z: number, yaw: number])[] = [[-228, 0, 122.4, 0.1], [-228.3, 0, 124.7, -0.06], [-227.8, 0, 127, 0.16], [-229, 1.42, 124.6, 1.7], [-226.8, 1.42, 124.9, 1.42], [-227.9, 2.86, 124.8, 0.5]]
const WALKS = 3 / 60

interface Own { /** How deep it has pressed him in, and how fast. */ sink: number; sinkV: number; hill?: number }
const own = (me: LiftMe): Own => (me.own ??= { sink: 0, sinkV: 0 } satisfies Own) as Own

/** The how-manieth of them he is who are home: by day in the row, and at night in the heap, where the one who is at the table is missing. */
function placeOf(s: State, id: string): number {
  return homeOf(s)?.who.filter((o) => /^ox\d/.test(o)).indexOf(id) ?? -1
}

export function lies(id: string): (me: LiftMe, s: State, w: World) => boolean {
  return (me, s, w) => {
    const all = homeOf(s)?.who.filter((o) => /^ox\d/.test(o)) ?? [], k = all.indexOf(id), o = own(me)
    if (k < 0) return true
    const night = (s.night ?? 0) > 0.5, heaped = night && all.length > 2
    const inHeap = all.filter((q) => !outNow(s, q)).indexOf(id)
    const [x, up, z, yaw] = heaped && inHeap >= 0 && inHeap < HEAP.length ? HEAP[inHeap]! : [FROM + k * PITCH, 0, Z, SOUTH]
    const [dx, dz] = [x - me.at[0], z - me.at[2]], d = Math.hypot(dx, dz), far = Math.hypot(s.ride.at[0] - x, s.ride.at[2] - z)
    const ground = w.solid.under(x, 14, z)?.y ?? me.at[1]
    me.dark = heaped && inHeap > 0
    if (d > 0.02 && (far > 85 || s.tick < 40)) Object.assign(me, { at: [x, ground + up, z], yaw, v: [0, 0, 0] })
    else if (d > 0.05) {
      // He gets up for it, and walks there.
      const v = Math.min(WALKS, d), at: V3 = [me.at[0] + (dx / d) * v, me.at[1], me.at[2] + (dz / d) * v], y = w.solid.under(at[0], me.at[1] + 1.4, at[2])?.y ?? me.at[1]
      Object.assign(me, { at: [at[0], me.at[1] + clamp(y - me.at[1], -0.15, 0.15), at[2]], yaw: me.yaw + wrap(Math.atan2(-dz, dx) - me.yaw) * 0.12, v: [(dx / d) * v * 60, 0, (dz / d) * v * 60] })
    } else Object.assign(me, { at: [x, me.at[1] + clamp(ground + up - me.at[1], -0.04, 0.06), z], yaw: me.yaw + wrap(yaw - me.yaw) * 0.1, v: [0, 0, 0] })
    // Whoever stands on him presses him down a little, and he says so.
    const r = s.ride, high = r.at[1] - me.at[1] - OX.loaf, on = !s.fall && r.air === 0 && Math.abs(r.at[0] - me.at[0]) < PITCH / 2 && Math.abs(r.at[2] - me.at[2]) < 2 && high > -0.9 && high < 0.7
    if (on && o.sink < 0.02 && o.sinkV <= 0) say(s, 'moo', 1, me.at, 0.4 + 0.1 * k, 'back')
    o.sinkV += ((on ? 0.22 : 0) - o.sink) * 2.2 - o.sinkV * 0.24
    o.sink = clamp(o.sink + o.sinkV / 10, -0.08, 0.36)
    return true
  }
}
const rests = (me: LiftMe): boolean => Math.hypot(me.v[0], me.v[2]) < 0.05

/** One rolls over him from side to side; and the dip between two of them is no deeper than the cheese likes it. */
export function backs(me: LiftMe): readonly Body[] {
  if (!rests(me)) return []
  const f = turned(me.at, me.yaw), r = 1.7, y = OX.loaf - r - own(me).sink
  const on = (x: number, up: number): Frame => ({ ...f, o: [f.o[0] + f.x[0] * x, f.o[1] + up, f.o[2] + f.x[2] * x] })
  // From his tail to his ears one can trust him; only over his ribs he is round.
  return [{ shape: 'box', f: on(-0.2, y + r - 0.42), half: [1.8, 0.3, 1.02], floor: 'cloth' }, ...[-1.1, 0.5].map((x): Body => ({ shape: 'ball', f: on(x, y), half: [r, r, r], floor: 'cloth' })),
    // Before his head and before his tail it is over: there he gives, and pushes back.
    ...[-2.15, 1.75].map((x): Body => ({ shape: 'box', f: on(x, OX.loaf + 0.35), half: [0.14, 0.6, 1.12], floor: 'cloth', gives: true }))]
}

/** How he is drawn once he is there; in the origin, looking along +x. */
export function loaf(sink: Sink, f: Frame, p: LiftPose, i: number, plain: boolean): void {
  const { sink: deep = 0 } = (p.own ?? {}) as Partial<Own>, breath = 0.5 + 0.5 * Math.sin(p.now * (p.asleep ? 1.1 : 1.7) + i * 0.4), more = { coat: i, scarf: i === 0 }
  if (p.v > 0.05) return ox(sink, f, { ...more, daisy: true, step: p.now * 8, stride: 1, lids: 0.35, nod: -0.05 }, plain)
  const up = (p.now + i * 3.1) % 11 < 3 || deep > 0.05 ? 1 : 0
  ox(sink, f, { ...more, daisy: !p.asleep, sit: 1, fat: 1 + breath * (p.asleep ? 0.1 : 0.035) - deep * 0.25, lids: p.asleep ? 1 : deep > 0.05 ? 0.1 : 0.5, nod: p.asleep ? -0.42 : up ? 0.12 : -0.08, look: up && !p.asleep ? Math.sin(i * 5) * 0.7 : 0,
    chew: p.asleep ? 0 : 0.5 - 0.5 * Math.cos(p.now * 4 + i), ears: p.asleep ? -1 : 0, tail: Math.sin(p.now * 1.3 + i) * 0.4 }, plain)
}

/** From the slope with the daisies onto the first of them: the board they know from the trough. */
export function board(site: Site): void {
  const from: V3 = [FROM - 5.1, site.land(FROM - 5.1, Z) + 0.1, Z], to: V3 = [FROM - 0.7, site.land(FROM, Z) + OX.loaf - 0.03, Z], flat = to[0] - from[0], long = Math.hypot(flat, to[1] - from[1])
  const f = turned(from, 0, 0, Math.atan2(to[1] - from[1], flat)), mid: Body = { shape: 'box', f: { ...f, o: [from[0] + flat / 2, (from[1] + to[1]) / 2 - 0.08, Z] }, half: [long / 2 + 0.1, 0.08, 1.2], floor: 'wood' }
  site.actor({
    id: 'trail.board', at: from, wakes: 120, seen: 190, begin: () => ({ up: 0 }),
    step(me, s) {
      // It is only there while somebody lies at the end of it.
      const there = placeOf(s, homeOf(s)?.who.find((o) => /^ox\d/.test(o)) ?? '') === 0 && (s.night ?? 0) < 0.5
      me.up = clamp(me.up + (there ? 1 : -1) / 30)
    },
    body: (me) => (me.up > 0.95 ? [mid] : []),
    draw(me, sink) { if (me.up) gangway(sink, turned(from, 0, 0, Math.atan2(to[1] - from[1], flat) * smooth(me.up)), long * smooth(me.up), 2.4) },
  } satisfies Actor<{ up: number }>)
}
