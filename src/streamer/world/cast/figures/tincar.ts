import { clamp, mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, regard, type Live } from '../craft/alive'
import { figure, show, type Skin } from '../craft/figure'
import { at, sized } from '../paint'
import { edges } from './jack'
import { both } from './ox'

// The old red car: a toy of printed tin, pressed out of two halves whose tabs one sees below, with its windows only printed on, a key in its back, and forty years of scratches down
// to the metal. It has a face: two lamps with lids of tin and a mouth. It looks along +x, 5.8 m long, its wheels on y 0.

type Bone = 'body' | 'roof' | 'lampR' | 'lampL' | 'mouth' | 'bulb' | 'horn' | 'key'
type Paint = 'red' | 'glass' | 'shine' | 'white' | 'gold' | 'ink' | 'steel' | 'orange' | 'brass'
const BODY: V3 = [0, 1.06, 0], HALF: V3 = [2.89, 0.6, 1.49], LAMP: V3 = [2.85, 1.205, 0.995], MOUTH: V3 = [2.9, 1.13, 0], HORN: V3 = [0.72, 1.54, 1.6], KEY: V3 = [-2.86, 1.12, 0], ROOF = 2.78
/** Metres to the side of a shape with straight sides, less than nothing in it: `all` go round it against the clock. */
const inside = (x: number, y: number, all: readonly (readonly [number, number])[]): number => Math.max(...all.map(([ax, ay], i) => {
  const [bx, by] = all[(i + 1) % all.length]!, l = Math.hypot(bx - ax, by - ay)
  return ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l
}))
const PANES = [[[-1.74, 1.72], [-0.62, 1.72], [-0.62, 2.6], [-1.54, 2.6]], [[-0.42, 1.72], [1.14, 1.72], [0.74, 2.6], [-0.42, 2.6]]] as const
/** Its windows: two on each side, one before and one behind. */
const pane = (p: V3): number => (Math.abs(p[2]) > 1.2 ? Math.min(...PANES.map((w) => inside(p[0], p[1], w))) : Math.max(Math.abs(p[2]) - 1.05, 1.74 - p[1], p[1] - 2.58))
/** And what mirrors in them: two slanting stripes. */
const mirror = (p: V3): number => { const u = (Math.abs(p[2]) > 1.2 ? p[0] : p[2]) - (p[1] - 2) * 0.52; return Math.max(Math.min(Math.abs(u - 0.02) - 0.1, Math.abs(u - 0.38) - 0.06), pane(p) + 0.09) }
/** Pressed into its side: a door in front and one behind, and the edge of the wing over each wheel. */
const pressed = (p: V3): number => {
  const door = (a: number, b: number) => Math.max(a - p[0], p[0] - b, 0.6 - p[1], p[1] - 1.72), arch = (x: number) => Math.hypot(p[0] - x, p[1] - 0.67) - 0.98
  return [door(-0.52, 1), door(-1.02, -0.52), arch(1.83), arch(-1.83)].reduce(both) * (Math.abs(p[2]) > 1.3 ? 1 : 1 + 60 * (1.3 - Math.abs(p[2])))
}
const chrome = (o: V3, half: V3): Skin<Bone, Paint> => ({ stuff: 'tinplate', paint: 'white', bone: 'body', worn: (p) => 0.66 * edges(p, o, half, 0.12), lumps: [{ at: o, r: half, box: 0.1 }], cell: 0.8 })
const loop = (k: number) => (t: number): V3 => { const a = t * Math.PI * 2; return [KEY[0] - 0.62 + 0.26 * Math.cos(a), KEY[1] + 0.03 * Math.sin(a), k * 0.27 + 0.27 * Math.sin(a) * (1 - 0.25 * Math.cos(a))] }
const CAR = figure({
  id: 'tincar', cell: 0.14, reach: 4,
  bones: { body: [0, 0, 0], roof: [-0.34, ROOF, 0], lampR: LAMP, lampL: [LAMP[0], LAMP[1], -LAMP[2]], mouth: MOUTH, bulb: HORN, horn: HORN, key: KEY },
  paints: { red: 0xe0202f, glass: 0x244769, shine: 0x7fb2cf, white: 0xfff5d7, gold: 0xffbd17, ink: 0x302035, steel: 0xb9c2cc, orange: 0xff6018, brass: 0xd9a23a },
  skins: [
    {
      stuff: 'tinplate', paint: ['red', 'white'], bone: 'body', soft: 0.12, seam: pressed, patch: (p) => Math.abs(p[1] - 1.45) - 0.058 + 9 * Math.max(0, Math.abs(p[0]) - 2.74),
      worn: (p) => 0.46 * edges(p, BODY, HALF, 0.1) + 0.36 * clamp((0.93 - Math.min(Math.hypot(p[0] - 1.83, p[1] - 0.67), Math.hypot(p[0] + 1.83, p[1] - 0.67))) / 0.12),
      lumps: [
        { at: BODY, r: HALF, box: 0.17 }, { at: [1.95, 1.6, 0], r: [0.9, 0.1, 1.05] }, { at: [-2.3, 1.6, 0], r: [0.45, 0.07, 1] },
        ...[1.83, -1.83].flatMap((x) => [1, -1].map((k) => ({ at: [x, 0.67, 1.12 * k] as const, to: [x, 0.67, 1.7 * k] as const, r: 0.8, thin: 0.8, cut: true, soft: 0.03 }))),
      ],
    },
    // Over each wheel the edge of the sheet is rolled round a wire.
    ...[1.83, -1.83].map((x): Skin<Bone, Paint> => ({ stuff: 'tinplate', paint: 'red', bone: 'body', pair: true, worn: 0.34, line: { path: (t) => { const a = -0.12 + t * (Math.PI + 0.24); return [x + 0.815 * Math.cos(a), 0.67 + 0.815 * Math.sin(a), 1.475] }, r: 0.05, steps: 24, sides: 8 } })),
    // What holds its two halves together.
    ...[-0.9, -0.3, 0.3, 0.9].map((x): Skin<Bone, Paint> => ({ stuff: 'tinplate', paint: 'red', bone: 'body', pair: true, near: 2, worn: 0.7, cell: 0.5, lumps: [{ at: [x, 0.47, 1.47], r: [0.09, 0.075, 0.02], box: 0.015, turn: [0, 0.35] }] })),
    // The cabin sinks into its knees when somebody lands on the roof.
    {
      stuff: 'tinplate', paint: ['red', 'glass', 'shine'], bone: 'body', soft: 0.03, cell: 0.62, patch: pane, band: mirror, hold: (p) => ['body', 'roof', clamp((p[1] - 1.55) / 1.1)],
      // Its two ends lean, the one before more than the one behind.
      lumps: [{ at: [-0.22, 2.15, 0], r: [1.74, 0.62, 1.35], box: 0.09 }, { at: [2.143, 2.619, 0], r: [1, 3, 3], box: 0.01, turn: [0, 0, 0.443], cut: true, soft: 0.07 }, { at: [-2.8, 2.413, 0], r: [1, 3, 3], box: 0.01, turn: [0, 0, -0.225], cut: true, soft: 0.07 }],
    },
    { stuff: 'tinplate', paint: 'red', bone: 'roof', seam: (p) => Math.abs(p[2]) - 1.05 + 20 * Math.max(0, Math.abs(p[0] + 0.34) - 1.2), worn: (p) => 0.5 * edges(p, [-0.36, ROOF - 0.04, 0], [1.38, 0.09, 1.385], 0.07), lumps: [{ at: [-0.36, ROOF - 0.04, 0], r: [1.38, 0.09, 1.385], box: 0.09 }, { at: [-0.36, ROOF + 0.03, 0], r: [1.2, 0.12, 1.2], soft: 0.12 }, { at: [-0.36, ROOF - 0.12, 0], r: [1.33, 0.1, 1.34], box: 0.05, soft: 0.06 }] },
    chrome([2.8, 0.688, 0], [0.2, 0.15, 1.52]), chrome([-2.8, 0.688, 0], [0.2, 0.15, 1.52]),
    { stuff: 'hard', paint: 'orange', bone: 'body', pair: true, cell: 0.7, lumps: [{ at: [-2.89, 1.19, 1.1], r: [0.05, 0.21, 0.19], box: 0.05 }] },
    { stuff: 'wire', paint: 'steel', bone: 'body', pair: true, near: 1, line: { path: (t) => [-0.42 + 0.4 * t, 1.24, 1.49 + 0.06 * Math.sin(Math.PI * t)], r: 0.032, steps: 8, sides: 8 } },
    // Its lamps look about: the lids are of the same tin as the rest of it.
    { stuff: 'tinplate', paint: 'gold', bone: 'lampR', pair: true, aside: true, worn: (p) => 0.6 * clamp((p[0] - LAMP[0] - 0.1) / 0.03), lathe: { at: LAMP, axis: [1, 0, 0], rows: [[-0.1, 0.335], [0.06, 0.35], [0.12, 0.34], [0.135, 0.3], [0.08, 0.28]], sides: 30 } },
    { stuff: 'eye', paint: 'red', bone: 'lampR', pair: true, bead: { at: [LAMP[0] + 0.03, LAMP[1], LAMP[2]], r: [0.29, 0.29, 0.15], out: [1, 0, 0] } },
    { stuff: 'dark', paint: 'ink', bone: 'mouth', aside: true, bead: { at: MOUTH, r: [0.53, 0.12, 0.06], out: [1, 0, 0] } },
    { stuff: 'felt', paint: 'orange', bone: 'mouth', aside: true, cell: 0.6, lumps: [{ at: [MOUTH[0] + 0.045, MOUTH[1] - 0.05, 0], r: [0.03, 0.045, 0.27] }] },
    // A rubber bulb one presses, and a trumpet that comes out of itself.
    { stuff: 'rubber', paint: 'ink', bone: 'bulb', aside: true, lumps: [{ at: HORN, r: [0.3, 0.211, 0.2] }], cell: 0.7 },
    { stuff: 'wire', paint: 'brass', bone: 'horn', aside: true, lathe: { at: HORN, axis: [1, 0, 0], rows: [[0.1, 0.078], [0.4, 0.085], [0.55, 0.13], [0.67, 0.27], [0.72, 0.31], [0.715, 0.27], [0.6, 0.12]], sides: 22 } },
    { stuff: 'wire', paint: 'steel', bone: 'key', aside: true, line: { path: (t) => [KEY[0] + 0.1 - 0.5 * t, KEY[1], 0], r: 0.062, steps: 2, sides: 10 } },
    ...[1, -1].map((k): Skin<Bone, Paint> => ({ stuff: 'wire', paint: 'steel', bone: 'key', aside: true, line: { path: loop(k), r: 0.055, steps: 26, sides: 8, closed: true } })),
  ],
})
const WHEEL = figure({
  id: 'tinwheel', cell: 0.09, reach: 0.72, bones: { hub: [0, 0, 0] }, paints: { tyre: 0x25283e, white: 0xfff0cc, steel: 0x8fa3ba, gold: 0xffbd17, ink: 0x302035 },
  skins: [
    { stuff: 'rubber', paint: ['tyre', 'white'], patch: (p) => Math.max(0.23 - p[2], Math.hypot(p[0], p[1]) - 0.6), worn: (p) => 0.35 * clamp((Math.hypot(p[0], p[1]) - 0.655) / 0.02), lathe: { at: [0, 0, 0], axis: [0, 0, 1], rows: [[-0.25, 0.42], [-0.25, 0.61], [-0.2, 0.66], [-0.1, 0.672], [0.1, 0.672], [0.18, 0.655], [0.228, 0.61], [0.24, 0.56], [0.24, 0.442], [0.2, 0.42]], sides: 36 } },
    // A cap of tin, with spokes pressed into it and a point of gold, by which one sees how fast it goes round.
    { stuff: 'tinplate', paint: ['steel', 'gold'], patch: (p) => Math.hypot(p[0] + 0.3, p[1]) - 0.055, seam: (p) => { const a = ((Math.atan2(p[1], p[0]) / (Math.PI * 2)) * 6 + 6.5) % 1; return (Math.abs(a - 0.5) * Math.hypot(p[0], p[1])) + 9 * Math.max(0, Math.hypot(p[0], p[1]) - 0.38) }, worn: 0.12, lathe: { at: [0, 0, 0], axis: [0, 0, 1], rows: [[0.2, 0.44], [0.25, 0.43], [0.262, 0.37], [0.25, 0.28], [0.3, 0.2], [0.33, 0.1], [0.335, 0.001]], sides: 30 } },
  ],
})
const DOOR = figure({
  id: 'tindoor', cell: 0.085, reach: 1.7, bones: { hinge: [0, 0, 0] }, paints: { red: 0xe0202f, white: 0xfff5d7, steel: 0xb9c2cc },
  skins: [
    { stuff: 'tinplate', paint: ['red', 'white'], patch: (p) => Math.abs(p[1] - 0.83) - 0.05, worn: (p) => 0.62 * edges(p, [-0.75, 0.42, 0], [0.72, 0.42, 0.05], 0.08), lumps: [{ at: [-0.75, 0.42, 0], r: [0.72, 0.4, 0.05], box: 0.04 }] },
    { stuff: 'wire', paint: 'steel', pair: true, line: { path: (t) => [-1.33 + 0.26 * t, 0.6, 0.05 + 0.045 * Math.sin(Math.PI * t)], r: 0.024, steps: 7, sides: 7 } },
  ],
})
/** Its door, its hinge in `f`. */
export const tinDoor = (s: Sink, f: Frame): void => show(s, DOOR, { hinge: f })

export interface TinCar {
  /** How far its wheels have gone round, in radians, and how they are turned to the left; how it honks and how hard it was hit, 0 to 1. */
  turn?: number; steer?: number; honk?: number; hit?: number
  /** How far its lids are down when nothing is the matter: it has seen it all. */
  tired?: number
  /** How far its key has gone round, if not as its wheels say, and how large it is. */
  key?: readonly [turned: number, size: number]
  /** Its roof is so much further ahead than it was made, and so many times as long: for whoever rolls over it (roll/heap/road.ts). */
  roof?: readonly [ahead: number, long: number]
  live?: Live
}
export function tinCar(s: Sink, f: Frame, { turn = 0, steer = 0, honk = 0, hit = 0, tired = 0.3, key: [wound, large] = [turn * 0.35, 1], roof: [ahead, long] = [0, 1], live }: TinCar = {}): void {
  // Its engine runs, a little unevenly, as clockwork does: nobody else rattles like that.
  const run = live ? 0.012 * Math.sin(live.now * 38) * (0.6 + 0.4 * Math.sin(live.now * 2.3)) : 0
  const g = at(f, [0, -hit * 0.19 + run, 0], 0, run * 0.4), sees = live && regard(live, at(g, [2.9, 1.2, 0]), 0.0001, 26)
  const lamp = (k: number): Frame => { const l = at(g, [LAMP[0] + 0.16 * honk, LAMP[1], LAMP[2] * k]); return { ...l, x: mul(l.x, 1 + honk * 1.1), y: mul(l.y, 1 + 0.1 * honk), z: mul(l.z, 1 + 0.1 * honk) } }
  const mouth = at(g, [MOUTH[0], MOUTH[1] - 0.03 * honk, 0]), bulb = at(g, HORN, 0, 0, 0.22 + 0.32 * honk)
  show(s, CAR, {
    body: g, roof: sized(at(g, [ahead - 0.34, ROOF - 0.56 * hit, 0], 0, 0.04 * hit), [long, 1, 1]), lampR: lamp(1), lampL: lamp(-1), mouth: { ...mouth, y: mul(mouth.y, 0.7 + 2 * honk), z: mul(mouth.z, 1 - 0.18 * honk) },
    bulb: { ...bulb, x: mul(bulb.x, 1 - 0.5 * honk) }, horn: { ...bulb, x: mul(bulb.x, 1 + 0.45 * honk) }, key: sized(at(g, KEY, 0, wound), large),
  }, { shut: Math.max(tired * (1 - honk) * (1 - hit), hit > 0.6 ? 1 : 0, live ? blink(live.now, live.seed + 7) : 0), wide: honk, gaze: sees?.gaze ?? [0, -0.1], seed: 2 })
  for (const x of [1.83, -1.83]) for (const k of [1, -1]) {
    const w = at(f, [x, 0.67, 1.4 * k], (x > 0 ? steer : 0) + (k < 0 ? Math.PI : 0), 0, -turn * k)
    show(s, WHEEL, { hub: w }, { seed: x * k })
  }
}
