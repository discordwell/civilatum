import { add, box, dice, hex, mul, turned, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block } from '../../../roll/props/kit'
import { cone } from '../../../roll/props/road'
import { bathDuck, cabinetDuck, shoeDuck, tinyDuck, trolleyDuck, type RacePose } from '../../cast'
import { puff } from '../../cast/paint'
import { clamp, mix, rise } from '../../land/noise'
import { STUFF } from '../../types'

// The five ducks as one sees them race: on the road, squeezed in the tip of the giant cone, and in the air, where each is himself.

export type Who = 'one' | 'tub' | 'shoe' | 'trolley' | 'cabinet'
export const WHO: readonly Who[] = ['one', 'tub', 'shoe', 'trolley', 'cabinet']
const FIGURES: Record<Who, (s: Sink, f: Frame, p?: RacePose) => void> = { one: tinyDuck, tub: bathDuck, shoe: shoeDuck, trolley: trolleyDuck, cabinet: cabinetDuck }

export interface RacerPose extends RacePose {
  /** Seconds, for whatever flaps. */
  t: number
  /** How far through a great jump: 0 at the lip, 1 on the ground again; null on the road. */
  fly?: number | null
  /** 1 in the tip of the cone: long, narrow and high. Below 0 shorter and wider, as it comes out. */
  squeeze?: number
  /** Cones in the trolley. */
  bag?: number
  /** Out of the bathtub: how much of the water is still in it, 1 to 0.3. */
  water?: number
}

const WATER: RGB = hex(0x5ae4f1), PAPER: RGB = hex(0xfffaf0)
const soft = (u: number): number => Math.sin(Math.PI * clamp(u))
const move = (f: Frame, x: number, y: number, z: number, g: Frame = turned([0, 0, 0], 0)): Frame => within(f, { ...g, o: [x, y, z] })

export function drawRacer(s: Sink, who: Who, f0: Frame, p: RacerPose): void {
  const { t, squeeze = 0, far } = p
  // With nobody in it there is nobody to wave.
  const fly = p.part ? null : p.fly ?? null
  const k = squeeze
  const f: Frame = k ? { o: f0.o, x: mul(f0.x, 1 + 0.24 * k), y: mul(f0.y, 1 + 0.12 * k), z: mul(f0.z, 1 - 0.26 * k) } : f0
  const u = fly ?? 0, out = fly === null ? 0 : soft(u)
  if (fly === null && who !== 'trolley' && who !== 'shoe') return FIGURES[who](s, f, p)
  if (who === 'one') {
    // He waves to the stand. He does not look where he flies.
    return tinyDuck(s, f, { ...p, look: -1.25 * rise(0, 0.25, u) * (1 - rise(0.8, 1, u)), win: 0.75 * out + 0.25 * out * Math.sin(t * 14) })
  }
  if (who === 'tub') {
    // Tub, water and duck fly as three things and land as one.
    const wob = (a: number) => Math.sin(t * 9 + a) * 0.12
    bathDuck(s, move(f, 0, -0.25 * out, 0.55 * out, turned([0, 0, 0], 0, 0.75 * out, 0.2 * out)), { ...p, part: 1 })
    const w = move(f, -0.35 * out, 0.95 + 1.35 * out, -0.75 * out, turned([0, 0, 0], u * 1.4, 0, 0.12 * Math.sin(t * 5)))
    const big = p.water ?? 1
    if (out > 0.04) {
      puff(s, w, [1.45 + wob(0), (0.52 + wob(2)) * big, 0.82 + wob(4)], WATER, far ? 8 : 14, STUFF.gloss)
      puff(s, move(w, 0.85 + wob(1), 0.12, 0.2), [0.7, 0.46 * big, 0.6 + wob(5)], WATER, far ? 6 : 10, STUFF.gloss)
      puff(s, move(w, -0.9, -0.08, -0.15 + wob(3)), [0.62, 0.42 * big, 0.55], WATER, far ? 6 : 10, STUFF.gloss)
      if (!far) for (let i = 0; i < 7; i++) {
        const [a, r] = [dice(i) * 6.28 + t * 2, 0.09 + 0.1 * dice(i + 9)]
        puff(s, move(w, Math.cos(a) * (1.5 + dice(i + 3) * 0.7), -0.3 - dice(i + 5) * 1.3 * u, Math.sin(a) * 1.1), [r, r * 1.25, r], WATER, 6, STUFF.gloss)
      }
    }
    return bathDuck(s, move(w, 0, -0.98 + 0.34 * out, 0, turned([0, 0, 0], 0, 0, 0.1 * Math.sin(t * 6))), { ...p, part: 2, look: 0.5 * Math.sin(t * 2.4), quack: 0 } as RacePose)
  }
  if (who === 'shoe') {
    // It hops along; in the air it claps like a wing.
    const clap = fly === null ? 0 : Math.sin(t * 17) * 0.24 * out
    return shoeDuck(s, move(f, 0, 0, 0, turned([0, 0, 0], 0, 0, clap)), { ...p, win: fly === null ? p.win : 0.4 + 0.6 * Math.abs(Math.sin(t * 8.5)) * out })
  }
  if (who === 'trolley') {
    trolleyDuck(s, f, fly === null ? p : { ...p, eject: 0, win: 0.5 * out })
    // What it has collected rises out of the basket and hangs over it.
    const n = Math.min(9, p.bag ?? 0)
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4), a = (i / Math.max(1, n)) * 6.283 + t * 1.6
      const [x, z] = [((i % 4) - 1.5) * 0.52 + 0.4, (i & 1 ? 0.34 : -0.34) + 0.1 * row]
      const late = clamp(out * 1.25 - dice(i + 3) * 0.25)
      const g = move(f, mix(x, Math.cos(a) * 1.5, late), mix(0.95 + row * 0.42, 3.1 + dice(i + 31) * 1.4, late), mix(z, Math.sin(a) * 1.35, late),
        turned([0, 0, 0], a, (dice(i) - 0.5) * 0.4 + late * Math.sin(t * 3 + i) * 0.9, late * Math.cos(t * 2.3 + i) * 0.7))
      cone(s, g, mix(0.52, 0.66, late))
    }
    return
  }
  // The cabinet: every drawer slides open, the files trail behind.
  cabinetDuck(s, f, { ...p, lose: 0, drive: 0.02 })
  if (far) return
  for (let i = 0; i < 3; i++) drawer(s, move(f, 1.02 + 1.7 * clamp(out * 1.3 - i * 0.12), 0.721 + i * 0.625, 0), t + i)
  papers(s, f, t, out)
}
const STEEL: RGB = hex(0x9ab0c9), ENAMEL: RGB = hex(0x51b79f), INK: RGB = hex(0x302035)
/** One of its drawers, its front at the origin, with what is filed in it. */
function drawer(s: Sink, f: Frame, t: number): void {
  const long = 0.95
  box(s, move(f, -long, -0.2, 0), [long, 0.03, 0.72], STEEL, STUFF.metal)
  for (const k of [-1, 1]) box(s, move(f, -long, -0.04, k * 0.72), [long, 0.17, 0.02], STEEL, STUFF.metal)
  block(s, move(f, 0, 0, 0), [0.07, 0.29, 0.78], ENAMEL, 0.05, STUFF.gloss)
  box(s, move(f, 0.12, -0.12, 0), [0.05, 0.05, 0.28], INK)
  box(s, move(f, 0.08, 0.1, 0), [0.012, 0.08, 0.25], PAPER)
  for (let i = 0; i < 6; i++) box(s, move(f, -0.3 - i * 0.26, 0.08, 0, turned([0, 0, 0], 0, 0, 0.25 + 0.2 * Math.sin(t * 11 + i))), [0.03, 0.24, 0.62], i % 3 ? FOLDER : PAPER, STUFF.paper)
}
const FOLDER: RGB = hex(0xffbd17)
/** Sheets that flutter behind it, for as long as it flies and a little longer. */
export function papers(s: Sink, f: Frame, t: number, out: number): void {
  for (let i = 0; i < 9; i++) {
    const age = ((t * 0.9 + dice(i)) % 1)
    if (out < 0.1) return
    const sway = Math.sin(t * 6 + i * 2)
    const g = move(f, -1.2 - age * 6.5, 1.8 + dice(i + 4) * 1.2 + age * 0.9 + sway * 0.3, (dice(i + 8) - 0.5) * 2 + sway * 0.5, turned([0, 0, 0], i, t * 5 + i, sway))
    const k = 0.34 * Math.min(1, out * 2) * (1 - age * 0.4)
    const p = (a: number, b: number): V3 => add(add(g.o, g.x, a * k), g.z, b * k * 0.75)
    s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), g.y, PAPER, STUFF.paper)
  }
}
