import { atIn } from '../../../deadwatch/ending/mesh'
import { frameOf } from '../../ride/cars'
import type { Car, Shot, State, V3 } from '../../types'
import { land, SHEDS } from './course'
import type { Run } from './run'

// The first two seconds: the picture is drawn, as such a computer did it. White lines on black, one after the other; then the
// areas fill with colour, each with a blip. He can drive through all of it already.

/** Ticks: the lines, the sky, the ground, and at last the wagon and whoever is on it. */
export const LOADS = { lines: 48, sky: 60, ground: 84, wagon: 112 }

type P = readonly [x: number, y: number]

const box = (x: number, z: number, wide: number, long: number, high: number, top: number): V3[][] => {
  const y = land(x, z)
  const p = (a: number, b: number, h: number): V3 => [x + a * long, y + h, z + b * wide]
  return [[p(1, -1, 0), p(1, -1, high), p(1, 0, top), p(1, 1, high), p(1, 1, 0)], [p(1, 0, top), p(-1, 0, top)], [p(1, 1, high), p(-1, 1, high), p(-1, 1, 0)]]
}

/** The strokes of the picture, in the order in which it draws them: points in the world. */
function strokes(s: State): V3[][] {
  const f = frameOf(s.ride as Car)
  const on = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  const far = Array.from({ length: 9 }, (_, i): V3 => [-20, 4.5, -260 + i * 65])
  // The stools on the horizon, as town.ts has them.
  const hills = [[150, -190, 34, 32], [20, -230, 46, 40]].map(([x, z, w, h]): V3[] => [[x!, 4, z! - w!], [x!, h! * 0.7, z! - w! * 0.7], [x!, h!, z! - w! * 0.62], [x!, h!, z! + w! * 0.62], [x!, h! * 0.7, z! + w! * 0.7], [x!, 4, z! + w!]])
  const trail: V3[][] = [-3.5, 3.5].map((k) => [0, 8, 16, 26, 36].map((d) => { const x = f.o[0] + 12 - d; const z = 12.6 + k - d * 0.2; return [x, land(x, z) + 0.1, z] }))
  const wheel = (x: number): V3[] => Array.from({ length: 11 }, (_, i) => on(x + 1.2 * Math.cos((i / 10) * 2 * Math.PI), 1.2 + 1.2 * Math.sin((i / 10) * 2 * Math.PI), -2.2))
  const arch = (x: number): V3[] => Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 3; return on(x, 2.6 + 2.45 * Math.cos(a) ** 0.8, 2.2 * Math.sin(a)) })
  const ox: V3[] = [[5.2, 0], [5.2, 2.7], [8.6, 2.7], [9.2, 3.4], [10.2, 3], [10, 2.1], [8.6, 1.5], [8.6, 0]].map(([x, y]) => on(x!, y!, 0))
  return [far, ...hills, ...trail, ...SHEDS.z.flatMap((z) => box(SHEDS.x, z, 4.7, 5.2, 7, 10.4)), arch(-5), arch(2.75), [on(-5, 5.05, 0), on(2.75, 5.05, 0)], [on(-4.4, 1.4, -1.9), on(4.2, 1.4, -1.9), on(4.2, 2.6, -1.9), on(-4.4, 2.6, -1.9), on(-4.4, 1.4, -1.9)], wheel(-2.88), wheel(2.88), ox]
}

export function loading(r: Run, s: State, shot: Shot, wide: number, high: number, dot: (x: number, y: number, colour: number) => void, white: number, black: number): void {
  const t = s.tick
  if (t >= LOADS.wagon || r.now !== 'road') return
  const see = (p: V3): P | null => {
    const q = shot.see(p)
    return q && [(q.x / shot.w) * wide, (q.y / shot.h) * high]
  }
  const all = strokes(s).map((l) => l.map(see).filter((p): p is P => !!p))
  const level = Math.round(all[0]![0]?.[1] ?? high / 2)
  // Round the wagon it stays black longest: everything within its outline.
  const his = all.slice(-7).flat()
  const [x0, x1, y0, y1] = [Math.min(...his.map((p) => p[0])) - 3, Math.max(...his.map((p) => p[0])) + 3, Math.min(...his.map((p) => p[1])) - 16, Math.max(...his.map((p) => p[1])) + 4]
  // An area fills in blocks of eight, from left to right.
  const open = (x: number, y: number, from: number): boolean => t >= from + (x >> 3) * 0.55 + ((y >> 3) % 3) * 2
  for (let y = 11; y < high; y++) for (let x = 0; x < wide; x++) {
    const mine = x > x0 && x < x1 && y > y0 && y < y1
    if (!open(x, y, mine ? LOADS.ground + 12 : y < level ? LOADS.lines + 4 : LOADS.sky + 8)) dot(x, y, black)
  }
  const n = all.reduce((sum, l) => sum + Math.max(0, l.length - 1), 0)
  let left = Math.min(1, t / LOADS.lines) * n
  for (const l of all) for (let i = 1; i < l.length; i++) {
    if (left <= 0) return
    const part = Math.min(1, left--)
    const [a, b] = [l[i - 1]!, l[i]!]
    const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))
    if (steps > 600) continue
    for (let k = 0; k <= steps * part; k++) {
      const [x, y] = [Math.round(a[0] + ((b[0] - a[0]) * k) / (steps || 1)), Math.round(a[1] + ((b[1] - a[1]) * k) / (steps || 1))]
      if (y > 11 && !open(x, y, LOADS.ground + 8)) dot(x, y, white)
    }
  }
}
