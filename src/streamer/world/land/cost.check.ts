// tsx src/streamer/world/land/cost.check.ts [spot,spot...] [rows]: how many triangles a picture has at each spot, and what they are.
// The eye is his, `=` after a spot is the eye standing in the spot itself; `x:z:degrees` is anywhere. Counted as the painter does (draw/), without a graphics card.
import { add, FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { Distant } from '../../roll/props/kit'
import { fromSun, planes, sees, seesBox, shotOf, viewOf, type Planes } from '../draw/eye'
import { BIT, TINY } from '../draw/kit'
import { PLAIN, SEEN, SHADE } from '../draw/still'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import type { Eye, Prop } from '../types'
import { buildNow } from './build'
import { live } from './stage'
import { spotEye } from './eyes'

const w = buildNow(MAPS.island)
const names = (process.argv[2] || 'start,plate.view,trail.gate,trail.view,exit.gate,exit.view,coast.gate,coast.view,flips.gate,flips.view,rally.gate,rally.view,heap.view,heap.terrace,heap.top').split(',')
const rows = Number(process.argv[3] ?? 6)

interface Kind { id: string; near: number; far: number; r: number; middle: number; seen: number; plain: number; at: ArrayLike<number>; n: number; place: ArrayLike<number> }
const weigh = (prop: Pick<Prop, 'id' | 'draw' | 'far' | 'seen'>, at: ArrayLike<number>, n: number, place: ArrayLike<number>): Kind => {
  const [a, b] = [new Sink(), new Distant()]
  prop.draw(a)
  ;(prop.far ?? prop.draw)(b)
  let [reach, low, high] = [0, Infinity, -Infinity]
  for (let i = 0; i < a.n; i += FLOATS) {
    low = Math.min(low, a.data[i + 1]!)
    high = Math.max(high, a.data[i + 1]!)
    reach = Math.max(reach, a.data[i]! ** 2 + a.data[i + 2]! ** 2)
  }
  const three = FLOATS * 3
  return { id: prop.id, near: a.n / three, far: b.n / three, r: a.n ? Math.sqrt(reach + ((high - low) / 2) ** 2) : 0, middle: a.n ? (low + high) / 2 : 0,
    seen: prop.seen ?? 0, plain: a.n - b.n > a.n * 0.15 ? PLAIN : Infinity, at, n, place }
}
const kinds = w.copies.map((c) => weigh(c.prop, c.at, c.n, c.place))
const byKind = new Map<string, number[]>()
w.loose.forEach(({ kind }, i) => byKind.set(kind.id, [...(byKind.get(kind.id) ?? []), i]))
for (const who of byKind.values()) kinds.push(weigh(w.loose[who[0]!]!.kind, who.flatMap((i) => [...w.loose[i]!.at, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1]), who.length, who.map(() => 255)))

const placeOf = (i: number): string => w.map.places[i]?.id ?? 'loose'
const PASSES = ['picture', 'wide shadow', 'sharp shadow'] as const
for (const asked of names) {
  const [spot, own] = [asked.replace('=', ''), asked.endsWith('=')]
  const [x, z, turned] = spot.split(':').map(Number)
  const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[spot] ?? (turned === undefined ? w.spots.start! : { at: [x!, w.solid.under(x!, 90, z!)?.y ?? 0, z!], yaw: (turned * Math.PI) / 180 }) })
  for (let i = 0; i < 90; i++) step(w, s, {})
  const eye: Eye = own ? spotEye(w, w.spots[spot]!) : eyeOf(w, s, 1054 / 593)
  const view = viewOf(eye, 1054 / 593)
  const shot = shotOf(eye, view, 1054, 593)
  const all = new Map<string, number[]>()
  const put = (id: string, pass: number, n: number): void => {
    const e = all.get(id) ?? [0, 0, 0]
    e[pass] += n
    all.set(id, e)
  }
  const l = Math.hypot(view.ahead[0], view.ahead[2]) || 1
  const ahead: V3 = [view.ahead[0] / l, 0, view.ahead[2] / l]
  const sun = w.map.weather.sun
  // Crowds. Whoever comes out of the workshop (Actor.draw, Actor.herds) is not in this list: `world.cost()` on the page counts them.
  const crowds = w.actors.flatMap((a) => (s.cast[a.id] === undefined ? [] : (a.copies?.(s.cast[a.id]) ?? []).map((c) => {
    const at = Array.from({ length: c.n }, (_, i) => [...c.at.subarray(i * 12, i * 12 + 12), 1, 1, 1]).flat()
    return { ...weigh(c.prop, at, c.n, new Array(c.n).fill(255)), id: `${a.id} ${c.prop.id}` }
  })))
  const passes: [vp: Float32Array, near: number][] = [[view.vp, 1], [fromSun(sun, add([view.at[0], s.ride.at[1], view.at[2]], ahead, 88), 128, 280, 2048), 0.12],
    [fromSun(sun, add(s.ride.at, ahead, 6), 21, 90, 2048), 1]]
  passes.forEach(([vp, near], pass) => {
    const see: Planes = planes(vp)
    const k = near < 1 ? SHADE : 1
    for (const b of w.blocks) {
      if (b.flat && pass) continue
      const dx = Math.max(b.low[0] - eye.at[0], 0, eye.at[0] - b.high[0]), dz = Math.max(b.low[2] - eye.at[2], 0, eye.at[2] - b.high[2])
      if (dx * dx + dz * dz <= (b.seen * k) ** 2 && seesBox(see, b.low, b.high)) put(`${placeOf(b.place)}: still`, pass, b.data.length / FLOATS / 3)
    }
    for (const c of pass === 1 ? kinds : [...kinds, ...crowds]) for (let i = 0; i < c.n; i++) {
      const f = i * 15, size = Math.hypot(c.at[f + 6]!, c.at[f + 7]!, c.at[f + 8]!), r = c.r * size
      const [x, y, z] = [0, 1, 2].map((q) => c.at[f + q]! + c.at[f + 6 + q]! * c.middle)
      const far = Math.hypot(x! - eye.at[0], y! - eye.at[1], z! - eye.at[2])
      if (far > (c.seen || c.r * SEEN * size) * k + r || !sees(see, x!, y!, z!, r)) continue
      const plain = far > c.plain * r * near
      put(`${placeOf(c.place[i]!)}: ${c.id}${plain ? ' (far)' : ''}`, pass, plain ? c.far : c.near)
    }
  })
  /** What moves is drawn bit by bit, where a pass sees it. */
  const bits = (q: Sink, from: number, to: number, tell: (pass: number, n: number) => void): void => {
    const some = BIT * FLOATS
    for (let i = from; i < to; i += some) {
      const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]
      const end = Math.min(to, i + some)
      for (let k = i; k < end; k += FLOATS) for (let a = 0; a < 3; a++) [low[a], high[a]] = [Math.min(low[a]!, q.data[k + a]!), Math.max(high[a]!, q.data[k + a]!)]
      const size = Math.hypot(...low.map((v, a) => high[a]! - v)) / 2, away = Math.hypot(...low.map((v, a) => (v + high[a]!) / 2 - eye.at[a]!))
      passes.forEach(([vp], pass) => {
        if (away < size * ([TINY.seen, TINY.shade, Infinity][pass]! + 1) && seesBox(planes(vp), low as unknown as V3, high as unknown as V3)) tell(pass, (end - i) / FLOATS / 3)
      })
    }
  }
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me === undefined || Math.hypot(a.at[0] - eye.at[0], a.at[2] - eye.at[2]) > (a.seen ?? a.wakes ?? 120) + 60) continue
    const q = new Sink()
    a.draw(me, q, s, shot, w)
    bits(q, 0, q.n, (pass, n) => put(`actor ${a.id}`, pass, n))
  }
  const sink = new Sink()
  const from = live(sink, w, s, shot)
  for (const pass of [0, 2]) put('he', pass, (sink.n - from * FLOATS) / FLOATS / 3)
  const sum = PASSES.map((_, i) => [...all.values()].reduce((n, e) => n + e[i]!, 0))
  const thousand = (n: number): string => (n / 1000).toFixed(1).padStart(7)
  console.log(`\n${asked}: ${(sum.reduce((a, b) => a + b, 0) / 1000).toFixed(0)} thousand, ${PASSES.map((p, i) => `${p} ${(sum[i]! / 1000).toFixed(0)}`).join(', ')}, and the land, the grass and the water`)
  for (const [id, e] of [...all].sort((a, b) => b[1].reduce((q, v) => q + v) - a[1].reduce((q, v) => q + v)).slice(0, rows)) console.log(`  ${id.padEnd(40)}${e.map(thousand).join('')}`)
}
