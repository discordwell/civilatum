import { mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Skin } from '../craft/figure'

// What floats in the river (places/trail/logs.ts): a trunk with its bark on, sawn off at both ends and hewn flat along the top by somebody who wanted a boat and has given it up; and a raft of six thin ones.
// Both lie along x, their tops at y = 0.

const PAINTS = { bark: 0x86502f, cut: 0xe9b872, moss: 0x8a9a3c } as const
/** How far the furrows of the bark go in, `n` of them round a trunk whose middle is (y, z): along it they wander, and end; and where it was `cut` there are none. */
const furrows = (n: number, deep: number, y: number, z: number, cut: (p: V3) => number) => (p: V3): number => {
  const whole = Math.min(1, Math.max(0, -cut(p) / 0.15))
  if (!whole) return 0
  const a = Math.atan2(p[2] - z, p[1] - y), u = Math.abs(Math.sin((a * n) / 2 + 0.5 * Math.sin(p[0] * 1.1 + 2 * Math.sin(a * 2)) + p[0] * 0.12))
  return whole * deep * ((1 - u) ** 3 - 0.25 + 0.5 * Math.sin(p[0] * 2.7 + a * 3) * Math.sin(p[0] * 0.9 - a * 2) * 0.5)
}
/** Of the thick one: half its length, how thick it is, and its middle under the flat top. */
const LOG = { half: 4.6, r: 1.02, down: 0.92 } as const
const ends = (half: number) => ([x]: V3): number => Math.abs(x) - half
const STUBS = [{ x: 1.9, side: 1 }, { x: -2.3, side: -1 }] as const
const hewn = (p: V3): number => p[1] + 0.02 * Math.sin(p[0] * 3.1) + 0.012 * Math.sin(p[0] * 7.3 + p[2] * 5)
const sawn = (p: V3): number => Math.max(ends(LOG.half)(p), hewn(p), Math.abs(p[2]) - 1.33)
const TRUNK = figure({
  id: 'riverlog', cell: 0.13, reach: 5, bones: { log: [0, 0, 0] }, paints: PAINTS,
  skins: [{
    stuff: 'wood', paint: ['bark', 'cut', 'moss'], bone: 'log', worn: 1, up: [1, 0, 0], round: [0, -LOG.down, 0], soft: 0.12,
    lumps: [
      { at: [-LOG.half - 1, -LOG.down, 0], to: [LOG.half + 1, -LOG.down, 0], r: LOG.r, thin: LOG.r * 0.96 },
      ...STUBS.map(({ x, side }) => ({ at: [x, -0.7, 0.6 * side] as V3, to: [x + 0.35, -0.42, 1.36 * side] as V3, r: 0.24, thin: 0.17 })),
    ],
    rough: furrows(15, 0.085, -LOG.down, 0, sawn), carve: sawn,
    // Pale is where the saw and the axe have been, and where the bark has come off.
    patch: (p) => Math.min(LOG.half - 0.03 - Math.abs(p[0]), -hewn(p) - 0.05, 1.3 - Math.abs(p[2]), 0.12 + 0.3 * Math.sin(p[0] * 0.8 + 1) * Math.sin(p[2] * 2 + p[0] * 0.4) + 0.12 * Math.sin(p[0] * 3)),
    // And it has lain there for years: moss on its shoulders.
    band: (p) => (p[1] > -0.5 ? 0.16 : 0.5) - 0.35 * Math.max(0, Math.sin(p[0] * 0.75 + (p[2] > 0 ? 2 : 0))) * Math.min(1, Math.abs(p[2]) * 1.6),
  }],
})
export const riverLog = (s: Sink, f: Frame, half: number): void => show(s, TRUNK, { log: { ...f, x: mul(f.x, half / LOG.half) } })

const RAFT = { half: 3.4, r: 0.44, n: 6, wide: 2.7 } as const
const rows = Array.from({ length: RAFT.n }, (_, i) => ({ z: -RAFT.wide + ((i + 0.5) * 2 * RAFT.wide) / RAFT.n, half: RAFT.half + 0.18 * Math.sin(i * 7), y: -RAFT.r + 0.02 * Math.sin(i * 3) }))
type RaftPaint = 'bark' | 'cut' | 'moss' | 'rope'
export const FLOE = figure({
  id: 'raft', cell: 0.15, reach: 4.6, bones: { raft: [0, 0, 0] }, paints: { ...PAINTS, rope: 0xe8d2a0 },
  skins: [
    ...rows.map(({ z, half, y }, i): Skin<'raft', RaftPaint> => ({
      stuff: 'wood', paint: ['bark', 'cut'], bone: 'raft', worn: 1, up: [1, 0, 0], round: [0, y, z], cell: 0.8,
      lumps: [{ at: [-half - 0.5, y, z], to: [half + 0.5, y, z], r: RAFT.r * (i % 2 ? 1 : 0.95), thin: RAFT.r }],
      rough: furrows(9, 0.04, y, z, ends(half)), carve: ends(half), patch: (p) => Math.min(half - 0.03 - Math.abs(p[0]), 0.1 + 0.25 * Math.sin(p[0] * 1.3 + i * 2) + 0.1 * Math.sin(p[2] * 8 + i)),
    })),
    // Lashed together at both ends, twice round each.
    ...[-2.75, -2.6, 2.6, 2.75].map((x, k): Skin<'raft', RaftPaint> => ({
      stuff: 'yarn', paint: 'rope', bone: 'raft', gauge: 0.035,
      line: { path: (t) => { const z = -RAFT.wide - 0.05 + t * (2 * RAFT.wide + 0.1); return [x + 0.03 * Math.sin(t * 9 + k), 0.035 - 0.13 * (0.5 - 0.5 * Math.cos((t * RAFT.n + 0.5) * Math.PI * 2 - Math.PI)) - 0.32 * Math.max(0, Math.abs(t - 0.5) * 2 - 0.93) / 0.07, z] }, r: 0.055, steps: 48, sides: 7 },
    })),
  ],
})
export const raftOf = (s: Sink, f: Frame): void => show(s, FLOE, { raft: f })
