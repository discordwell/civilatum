import { box, tube, turned, type RGB, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { hills } from '../../land/noise'
import { lineOf, onLine } from '../../ride/rails'
import type { Actor, Rail, Site } from '../../types'
import { bell, GREAT } from '../bells'
import { wireFree } from '../now'
import { ALP } from '../stuff'

// STAND-IN (job bells) for what the place `rocks` makes: the little cableway, its wire, the needle in the clouds with its chapel, and the great bell. As large as it will be, and one gets over; it goes as soon as `rocks` has hung the great bell.

const NEEDLE = [352, -196] as const, FRAME = [262, -240] as const, TOP = 72
const BEAM: RGB = [0.44, 0.36, 0.28], ROCK: RGB = [0.5, 0.48, 0.46], LIME: RGB = [0.72, 0.7, 0.65]
const lamp = (s: { game: unknown; tick: number }): number => { const e = (s.game as { eve?: { is: string; shown: number } | null } | null)?.eve; return !e ? 0 : e.is !== 'calls' ? 1 : e.shown ? Math.max(0, Math.min(1, (s.tick - e.shown - 70) / 40)) : 0 }

export function needle(site: Site): void {
  const [nx, nz] = NEEDLE, crown: V3 = [nx + 1.8, TOP + 7.6, nz]
  if (!bell(site, { id: GREAT, at: crown, note: 0, size: 5, yaw: Math.PI / 2 }, true)) return
  // The needle: rock that gets thinner, and flat on top.
  const ring = (y: number, r: number, c?: RGB): Ring => ({ o: [nx + hills(y / 30, 1, 3) * 4 * Math.min(1, (TOP - y) / 30), y, nz + hills(y / 26, 5, 4) * 4 * Math.min(1, (TOP - y) / 30)], x: [1, 0, 0], z: [0, 0, 1], rx: r, rz: r * 0.92, c })
  site.draw((s) => tube(s, [[-60, 34], [-20, 27], [10, 20], [34, 15.5], [52, 13], [TOP - 7, 10.6], [TOP - 1.4, 9.4], [TOP, 8.6]].map(([y, r]) => ring(y!, r!)), { c: ROCK, stuff: ALP.rock, segs: 26, wave: (a, i) => 0.11 * Math.sin(a * 3 + i * 1.3) + 0.07 * Math.sin(a * 7 + i * 2.1) + (i > 6 ? -0.05 : 0) }), { solid: true, floor: 'stone', seen: 900 })
  // The cap of a tube carries nobody: slabs lie on it.
  site.draw((s) => { for (let i = 0; i < 4; i++) box(s, turned([nx, TOP - 0.7 + i * 0.004, nz], (i * Math.PI) / 4), [7.9, 0.7, 3.4], ROCK, ALP.rock) }, { solid: true, floor: 'stone', seen: 900 })
  // Its chapel: four white piers, an arch over each side, a roof of shingles, a cross.
  site.draw((s) => {
    for (const x of [-5, 5]) for (const z of [-4.6, 4.6]) box(s, turned([crown[0] + x, TOP + 3.9, nz + z], 0), [0.55, 4.1, 0.55], LIME, ALP.wall)
    for (const z of [-4.6, 4.6]) box(s, turned([crown[0], TOP + 8.3, nz + z], 0), [5.55, 0.5, 0.5], LIME, ALP.wall)
    for (const x of [-5, 5]) box(s, turned([crown[0] + x, TOP + 8.3, nz], 0), [0.5, 0.5, 5.1], BEAM, ALP.beam)
    // On these two its yoke lies.
    for (const z of [-3.6, 3.6]) box(s, turned([crown[0], crown[1] + 0.1, nz + z], 0), [5.4, 0.36, 0.3], BEAM, ALP.beam)
  }, { solid: true, floor: 'stone', seen: 900 })
  site.draw((s) => {
    const eave = TOP + 8.9, ridge = TOP + 13.4, [x, z] = [crown[0], nz], n = 0.62
    for (const k of [-1, 1]) for (const [dy, dir] of [[0.24, 1], [0, -1]] as const) {
      const a: V3 = [x + k * 6.1, eave - 0.6 + dy, z - 5.8], b: V3 = [x + k * 6.1, eave - 0.6 + dy, z + 5.8], c: V3 = [x, ridge + dy, z + 5.8], d: V3 = [x, ridge + dy, z - 5.8], nrm: V3 = [k * 0.72 * dir, 0.69 * dir, 0]
      if ((k > 0) === (dir > 0)) s.quad(a, d, c, b, nrm, [0.34, 0.3, 0.27], ALP.shingle); else s.quad(a, b, c, d, nrm, [0.34, 0.3, 0.27], ALP.shingle)
    }
    box(s, turned([x, ridge + 1.6, z], 0), [0.09, 1.5, 0.09], BEAM, ALP.iron); box(s, turned([x, ridge + 2.2, z], 0), [0.09, 0.09, n], BEAM, ALP.iron)
  }, { seen: 900 })
  // The frame it begins at, and the wire between the two, that hangs in a curve.
  const [fx, fz] = FRAME, y0 = site.land(fx, fz) + 0.9, a: V3 = [fx, y0, fz], b: V3 = [nx - 7.6, TOP + 0.05, nz - 3.4], long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = 14
  const rail: Rail = { id: 'rocks.wire', kind: 'wire', reach: 2.6, keen: 0.3, both: true, points: Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 5.4 * 4 * u * (1 - u) * 0.5, a[2] + (b[2] - a[2]) * u] as V3 }) }
  site.rail(rail)
  const go = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
  site.draw((s) => {
    const l = lineOf(rail), at = Array.from({ length: 61 }, (_, i) => onLine(l, (i / 60) * l.long))
    tube(s, at.map(({ at: o, up, go: g }): Ring => ({ o: [o[0], o[1] - 0.14, o[2]], x: [-g[2], 0, g[0]], z: up, rx: 0.13, rz: 0.13 })), { c: [0.3, 0.3, 0.32], stuff: ALP.iron, segs: 8 })
    for (const k of [-1, 1]) for (const d of [-1.5, 3]) tube(s, [0, 1].map((u): Ring => ({ o: [a[0] + Math.cos(go) * d + Math.sin(go) * k * (3.4 - 1.4 * u), y0 - 1.6 + u * 12, a[2] - Math.sin(go) * d + Math.cos(go) * k * (3.4 - 1.4 * u)], x: [1, 0, 0], z: [0, 0, 1], rx: 0.5, rz: 0.5 })), { c: BEAM, stuff: ALP.beam, segs: 10, square: 4 })
    box(s, { ...turned([a[0], y0 + 10.2, a[2]], go), o: [a[0] + Math.cos(go) * 0.7, y0 + 10.2, a[2] - Math.sin(go) * 0.7] }, [3, 0.45, 2.6], BEAM, ALP.beam)
  }, { solid: true, floor: 'metal', seen: 700 })
  site.draw((s) => box(s, { ...turned([0, 0, 0], go), o: [a[0] - Math.cos(go) * 6.6, y0 - 0.42, a[2] + Math.sin(go) * 6.6] }, [7, 0.3, 2.2], BEAM, ALP.board), { solid: true, floor: 'wood' })
  site.spot('wire', a[0] - Math.cos(go) * 12, a[2] + Math.sin(go) * 12, go, y0)
  site.spot('needle', nx - 3, nz - 2, Math.PI, TOP)
  site.way({ id: 'wire', points: [[a[0] - Math.cos(go) * 13, y0, a[2] + Math.sin(go) * 13], a], pull: 4.4 })
  // As long as it is day the crate stands across it.
  const crate: Actor<{ aside: number }> = {
    id: 'standin.crate', at: a, wakes: 1e4, seen: 300,
    begin: () => ({ aside: 0 }),
    step(me, s) { me.aside += ((wireFree(s) ? 1 : 0) - me.aside) * 0.03 },
    draw(me, sink) { const f = crateAt(me.aside); for (const y of [-1.5, -0.5, 0.5, 1.5]) for (const k of [-1, 1]) box(sink, { ...f, o: [f.o[0] + f.x[0] * k * 1.9, f.o[1] + y, f.o[2] + f.x[2] * k * 1.9] }, [0.12, 0.42, 2.2], BEAM, ALP.board); box(sink, { ...f, o: [f.o[0], f.o[1] - 1.9, f.o[2]] }, [2, 0.12, 2.2], BEAM, ALP.board) },
    body: (me) => [{ shape: 'box', f: crateAt(me.aside), half: [2, 2.1, 2.2], floor: 'wood' }],
  }
  const crateAt = (aside: number) => { const f = turned([0, 0, 0], go); return { ...f, o: [a[0] - Math.cos(go) * 1.2 + Math.sin(go) * aside * 6.5, y0 + 2.1 + aside * 0.3, a[2] + Math.sin(go) * 1.2 + Math.cos(go) * aside * 6.5] as V3 } }
  site.actor(crate)
  // The lamp in the chapel.
  site.actor({
    id: 'standin.lamp', at: crown, wakes: 1e4, seen: 1e4, roams: true, begin: () => ({}), step() {},
    lights: (_me, s) => { const k = lamp(s); return k > 0.02 ? [{ at: [crown[0], TOP, nz], r: 9, high: 8, hue: [2.4 * k, 1.4 * k, 0.6 * k], air: 0.1 }] : [] },
    draw(_me, sink, s, shot) { const k = lamp(s), far = Math.hypot(crown[0] - shot.at[0], crown[2] - shot.at[2]); if (k > 0.02) glow(sink, [crown[0] - 4.7, TOP + 5.6, nz + 3.8], 0.4 + far * 0.0045, k) },
  })
}
const glow = (sink: Sink, o: V3, r: number, k: number): void => tube(sink, [-1, -0.7, 0, 0.7, 1].map((u): Ring => ({ o: [o[0], o[1] + u * r, o[2]], x: [1, 0, 0], z: [0, 0, 1], rx: r * Math.sqrt(1 - u * u) + 0.001, rz: r * Math.sqrt(1 - u * u) + 0.001 })), { c: [5 * k, 3.2 * k, 1.3 * k], stuff: ALP.glow, segs: 10 })
