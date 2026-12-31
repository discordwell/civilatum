import { clamp, hex, mix3, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink } from '../craft/alive'
import type { Lump } from '../craft/clay'
import { figure, show, type Skin } from '../craft/figure'
import { aim } from '../pose'
import { at } from '../paint'

// What is left of the storm: cotton wool somebody has pulled apart by hand, in three shades, with the battery of a torch in it, and one sees the bulb through it. Its bolt is
// of yellow felt and is its tail. It looks along +x and is 3 m long, its middle in the origin.

/** Loose wool: no two hands' breadths of it are equally thick. */
export const fluff = (k: number, by: number) => ([x, y, z]: V3): number =>
  by * (Math.sin(x * 3.1 * k + 1.3 * Math.sin(z * 2.3 * k)) * Math.sin(y * 3.4 * k + 0.7) * Math.sin(z * 2.9 * k + 1.1 * Math.sin(y * 2.1 * k)) + 0.45 * Math.sin(x * 7.3 * k + 2) * Math.sin(y * 6.7 * k + z * 3.1 * k) * Math.sin(z * 7.9 * k))
/**
 * The same wool a few times more, each time further out and thinner: loose ends stand off it. Only in the finest net, for that one throws no shadow. Each of them is drawn over
 * all it covers: `FEW` for whatever can fill the picture.
 */
export const FEW = [0.3, 1] as const
export const loose = <B extends string, P extends string>(s: Skin<B, P>, out = 0.09, skins: readonly number[] = [0.22, 0.55, 1]): Skin<B, P>[] => [s, ...skins.map((k): Skin<B, P> => (
  { ...s, aside: true, near: 2, cell: (s.cell ?? 1) * 1.9, band: () => k, rough: (p) => (s.rough?.(p) ?? 0) - out * k }))]
/** How near the bulb is there: `far` metres away one hardly sees it. */
export const bulb = (o: V3, far: number) => (p: V3): number => Math.exp(-(((p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 + (p[2] - o[2]) ** 2) / far ** 2))

/** Lumps in three shades that run into one another: the wool, and how far it is to the second shade and to the third. */
export function shaded<B extends string>(all: readonly { lump: Lump<B>; shade: 0 | 1 | 2 }[]) {
  const away = (shade: number) => {
    const own = all.filter((l) => l.shade === shade).map(({ lump: { at, r } }) => ({ at, r: typeof r === 'number' ? [r, r, r] as const : r }))
    return ([x, y, z]: V3): number => Math.min(9, ...own.map(({ at, r }) => (Math.hypot((x - at[0]) / r[0], (y - at[1]) / r[1], (z - at[2]) / r[2]) - 1) * Math.min(...r)))
  }
  const [first, second, third] = [away(0), away(1), away(2)]
  return { lumps: all.map((l) => l.lump), patch: (p: V3) => second(p) - Math.min(first(p), third(p)), seam: (p: V3) => third(p) - Math.min(first(p), second(p)) }
}

const HEAD: V3 = [0.42, 0.18, 0], TAIL: V3 = [-1.2, 0.75, 0], MOUTH: V3 = [1.32, -0.02, 0]
const on = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, z]
const near = bulb([0.15, -0.25, 0], 1.15)
type Bone = 'body' | 'head' | 'earR' | 'earL' | 'foreR' | 'foreL' | 'hindR' | 'hindL' | 'browR' | 'browL' | 'mouth' | 'tongue' | 'tail'
type Paint = 'wool' | 'light' | 'dark' | 'ink' | 'blush' | 'tongue' | 'bolt'
const wool = { stuff: 'cotton', worn: near } as const
/** Where its lumps are, how large, and 0 its own colour, 1 lighter, 2 darker. */
const LUMPS: readonly (readonly [x: number, y: number, z: number, r: number, c: 0 | 1 | 2])[] = [
  [-0.85, 0.5, 0.42, 0.62, 0], [-0.78, 0.42, -0.5, 0.6, 2], [-0.1, 0.82, 0, 0.66, 1], [-0.35, 0.62, 0.72, 0.46, 1], [-0.3, 0.6, -0.76, 0.46, 0],
  [-1.32, 0.06, 0.1, 0.52, 2], [-0.95, -0.06, 0.82, 0.44, 0], [-0.95, -0.06, -0.82, 0.44, 2], [0.12, 0.1, 0.98, 0.42, 0], [0.12, 0.1, -0.98, 0.42, 0], [0.5, 0.66, 0.36, 0.42, 1], [0.5, 0.66, -0.36, 0.42, 1],
]
/** Where its mouth is the wool is pressed in, or it hangs into the mouth from above and below and of the mouth there are only splinters left (an art director, 2026-12-31). */
const pressed = (p: V3): number => (p[0] < 0.9 ? 0 : 0.115 * Math.exp(-((((p[1] - MOUTH[1]) / 0.29) ** 2 + (p[2] / 0.42) ** 2) ** 2)))
const woolly = fluff(1, 0.045)
const skins: readonly Skin<Bone, Paint>[] = [
  ...loose<Bone, Paint>({
    ...wool, paint: ['wool', 'light', 'dark'], bone: 'body', soft: 0.035, rough: (p) => woolly(p) + pressed(p),
    ...shaded<Bone>([
      { lump: { at: [0, 0.1, 0], r: [1.16, 0.84, 0.98] }, shade: 0 },
      // Below it is flat and dark, for that is where the rain is.
      { lump: { at: [-0.1, -0.36, 0], r: [1.34, 0.34, 1.12] }, shade: 2 },
      ...LUMPS.map(([x, y, z, r, shade]) => ({ lump: { at: [x, y, z] as const, r: [r, r * 0.92, r] as const }, shade })),
      // Its face goes where it looks, and the wool with it.
      { lump: { at: on(0.24, 0.06, 0), r: [0.64, 0.62, 0.78], bone: 'head', soft: 0.2 }, shade: 0 },
    ]),
  }, 0.06),
  ...loose<Bone, Paint>({ ...wool, paint: 'light', bone: 'earR', pair: true, aside: true, rough: fluff(1.7, 0.03), lumps: [{ at: [0.24, 0.96, 0.62], r: [0.25, 0.36, 0.24] }] }, 0.05),
  ...loose<Bone, Paint>({ ...wool, paint: 'light', bone: 'foreR', pair: true, aside: true, rough: fluff(1.7, 0.02), lumps: [{ at: [0.62, -0.66, 0.52], r: [0.34, 0.27, 0.27] }] }, 0.05),
  ...loose<Bone, Paint>({ ...wool, paint: 'dark', bone: 'hindR', pair: true, aside: true, rough: fluff(1.7, 0.02), lumps: [{ at: [-0.66, -0.64, 0.5], r: [0.32, 0.26, 0.27] }] }, 0.05),
  // Two buttons of glass, a nose, and a mouth that is open more often than not.
  { stuff: 'eye', paint: 'wool', bone: 'head', pair: true, bead: { at: on(0.83, 0.28, 0.37), r: [0.27, 0.33, 0.17], out: [Math.cos(0.24), 0.03, Math.sin(0.24)] } },
  { stuff: 'felt', paint: 'ink', bone: 'browR', pair: true, line: { path: (t) => on(0.97 - 0.06 * t, 0.62 - 0.07 * t * t + 0.03 * Math.sin(t * 3.1), 0.17 + 0.38 * t), r: (t) => 0.062 - 0.026 * t, steps: 9 } },
  { stuff: 'felt', paint: 'blush', bone: 'head', pair: true, near: 1, sheet: { at: on(0.64, -0.1, 0.62), out: [0.66, -0.2, 0.72], outline: Array.from({ length: 14 }, (_, i) => [0.17 * Math.cos((i / 14) * 6.283), 0.105 * Math.sin((i / 14) * 6.283)] as const), thick: 0.03, bulge: 0.03 } },
  { stuff: 'hard', paint: 'ink', bone: 'head', cell: 0.55, soft: 0.05, lumps: [{ at: on(1, 0.08, 0), r: [0.12, 0.085, 0.135] }] },
  { stuff: 'dark', paint: 'ink', bone: 'mouth', aside: true, bead: { at: MOUTH, r: [0.3, 0.2, 0.09], out: [1, 0, 0] } },
  { stuff: 'felt', paint: 'tongue', bone: 'tongue', aside: true, cell: 0.6, lumps: [{ at: [0, 0, 0], r: [0.07, 0.16, 0.16] }] },
  ...([
    [[0.1, -0.16], [0.16, 0.02], [0.1, 0.2], [-0.32, 0.33], [-0.72, 0.42], [-0.67, 0.22], [-0.62, 0.02], [-0.26, -0.08]],
    [[-0.34, 0.08], [-0.37, 0.34], [-0.42, 0.62], [-0.98, 0.83], [-1.5, 1.02], [-0.94, 0.56]],
  ] as const).map((o, i): Skin<Bone, Paint> => {
    const [x, y] = [0, 1].map((k) => o.reduce((sum, p) => sum + p[k]!, 0) / o.length) as [number, number]
    return { stuff: 'felt', paint: 'bolt', bone: 'tail', aside: true, sheet: { at: [TAIL[0] + x, TAIL[1] + y, 0.02 * i], out: [0, 0, 1], outline: o.map((p) => [p[0]! - x, p[1]! - y] as const), thick: 0.17, bulge: 0.03 } }
  }),
]
const mirrored = ([x, y, z]: V3): V3 => [x, y, -z]
const EAR: V3 = [0.24, 0.8, 0.6], BROW = on(0.93, 0.6, 0.36), FORE: V3 = [0.62, -0.5, 0.5], HIND: V3 = [-0.66, -0.5, 0.5]
export const SMALL_STORM = figure({
  id: 'smallstorm', cell: 0.1, reach: 3.3, skins,
  bones: { body: [0, 0, 0], head: HEAD, earR: EAR, earL: mirrored(EAR), foreR: FORE, foreL: mirrored(FORE), hindR: HIND, hindL: mirrored(HIND), browR: BROW, browL: mirrored(BROW), mouth: MOUTH, tongue: [0, 0, 0], tail: TAIL },
  paints: { wool: 0x746cba, light: 0x9e97de, dark: 0x4e4890, ink: 0x302035, blush: 0xe58ac0, tongue: 0xff6882, bolt: 0xffbd17 },
})

const hot = hex(0xffedab), [woolen, pale, deep, , , , bolt] = Object.values(SMALL_STORM.paints).map((c) => hex(c)) as RGB[]
export interface SmallStorm {
  /** Seconds. */
  t: number
  /** What it looks at. */
  target?: V3
  /** 0 it sits there and hopes, 1 somebody has come. */
  glad: number
  /** It thunders a little, for joy: 1 to 0. */
  flash?: number
  /** Nobody comes: it sleeps. */
  sleeps?: number
  /** It is going to sneeze, 0 to 1; and it has, 1 to 0. */
  ah?: number
  choo?: number
}
/** Its battery has a loose contact: it flickers, now and then, and burns on. Only it does that. */
const flickers = (t: number): number => { const u = (t / 5.3) % 1; return u > 0.9 ? 0.25 + 0.75 * Math.abs(Math.sin(u * 190)) : 1 }
export function smallStorm(s: Sink, f: Frame, { t, target, glad, flash = 0, sleeps = 0, ah = 0, choo = 0 }: SmallStorm): void {
  const bob = Math.sin(t * (5 + 5 * glad)) * (0.05 + 0.09 * glad)
  const g = at(f, [0, bob, 0], 0, 0, 0.06 * Math.sin(t * 9) * glad * (1 - ah) - 0.1 * sleeps + 0.5 * ah - 0.55 * choo)
  const look = target ? aim(at(g, [0.8, 0.3, 0]), { target }) : { yaw: 0, pitch: 0 }
  const [yaw, pitch] = [clamp(look.yaw, -0.7, 0.7) * 0.8, clamp(look.pitch, -0.6, 0.5) * 0.7]
  const head = at(g, HEAD, yaw, 0, pitch), of = (o: V3, x = 0, y = 0, z = 0): V3 => [o[0] - HEAD[0] + x, o[1] - HEAD[1] + y, o[2] + z]
  const breath = 1 + 0.018 * Math.sin(t * 2.1), step = Math.sin(t * 13) * glad, wag = Math.sin(t * (4 + 15 * glad)) * (0.2 + 0.75 * glad)
  const open = Math.max(glad * (0.75 + 0.25 * Math.sin(t * 13)) * (1 - sleeps) * (1 - ah), 0.9 * ah, 2.1 * choo)
  const mouth = at(head, of(MOUTH, 0.03 - 0.02 * open, -0.02 * open)), brow = (k: number) => at(head, of(BROW, 0.01 * glad, 0.045 * glad, k < 0 ? -2 * BROW[2] : 0), 0, k * 0.16 * glad)
  const ear = (k: number) => at(g, [EAR[0], EAR[1] + 0.2 * glad, EAR[2] * k], 0, 0.5 * k + 0.1 * Math.sin(t * 13 + k) * glad)
  const paw = (o: V3, k: number, by: number) => at(g, [o[0], o[1] + by, o[2] * k])
  show(s, SMALL_STORM, {
    body: { ...g, x: mul(g.x, breath), y: mul(g.y, breath), z: mul(g.z, breath) }, head, earR: ear(1), earL: ear(-1),
    // It pants, and with each breath two paws come out under it.
    foreR: paw(FORE, 1, 0.1 * step), foreL: paw(FORE, -1, -0.1 * step), hindR: paw(HIND, 1, -0.1 * step), hindL: paw(HIND, -1, 0.1 * step),
    browR: brow(1), browL: brow(-1), mouth: { ...mouth, y: mul(mouth.y, 0.25 + 0.8 * open) },
    ...(open > 0.2 && !ah && !choo && { tongue: ((q) => ({ ...q, y: mul(q.y, open) }))(at(mouth, [0.07, -0.1 - 0.05 * open, 0], 0, 0, -0.25)) }),
    tail: at(g, TAIL, wag, 0.5 * wag, -0.75),
  }, {
    shut: Math.max(sleeps, clamp(ah * 1.6 - 0.5), choo > 0.1 ? 1 : 0, blink(t, 4)), wide: 0.5 * glad, gaze: target ? [clamp((look.yaw - yaw) * 1.6, -1, 1), clamp((look.pitch - pitch) * 1.6, -1, 1)] : [0.3 * Math.sin(t * 0.7), 0.4],
    lit: (0.34 + 0.22 * glad) * flickers(t) * (1 - 0.6 * sleeps) + 1.6 * flash + 0.5 * ah,
    paints: flash > 0 ? [mix3(woolen, hot, flash * 0.6), mix3(pale, hot, flash * 0.6), mix3(deep, hot, flash * 0.4), undefined, undefined, undefined, mul(bolt, 1 + flash)] : undefined,
  })
}
