import type { Go } from './go'

// What the third of the jury would like to see. It is drawn on the back of his paddle: with a marker pen, by a duck.

export type Wish = 'fly' | 'bucket' | 'pins' | 'moon' | 'jury'
export const WISHES: readonly Wish[] = ['fly', 'bucket', 'pins', 'moon', 'jury']

/** How far, or how many, the first evening, the second, and from then on. */
const FLY = [26, 18, 12], PINS = [10, 6, 4]
const easier = (list: readonly number[], round: number) => list[Math.min(round, list.length - 1)]!
/** Whether a go had it in it. */
export function granted(wish: Wish, g: Go, round: number): boolean {
  if (wish === 'fly') return g.far >= easier(FLY, round)
  if (wish === 'pins') return (g.n.pin ?? 0) >= easier(PINS, round)
  return !!g.n[wish]
}

/** Lines of a pen in a square from -1 to 1, y up. `red`: the other pen. */
export interface Line { p: readonly (readonly [number, number])[]; red?: boolean }
const round = (x: number, y: number, a: number, b = a, from = 0, to = 1, n = 12): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = (from + ((to - from) * i) / n) * Math.PI * 2
    return [x + Math.cos(t) * a, y + Math.sin(t) * b]
  })
const line = (...p: [number, number][]): Line => ({ p })
const red = (...p: [number, number][]): Line => ({ p, red: true })

const pin = (x: number, y: number, k: number): Line[] => {
  // It lies down: its foot at (x, y), its head to the side `k`.
  const q = (u: number, v: number): [number, number] => [x + u * k, y + v]
  return [line(q(0, -0.12), q(0, 0.12), q(0.3, 0.2), q(0.62, 0.08), q(0.78, 0.15), q(0.94, 0), q(0.78, -0.15), q(0.62, -0.08), q(0.3, -0.2), q(0, -0.12)), red(q(0.62, -0.08), q(0.62, 0.08))]
}
export const DRAWN: Record<Wish, readonly Line[]> = {
  // Him with his arms out, and no car.
  fly: [
    { p: round(0.42, 0.12, 0.27, 0.24) }, { p: round(0.3, 0.44, 0.13) }, { p: round(0.56, 0.43, 0.12) }, line([0.52, 0.14], [0.53, 0.14]),
    { p: [...round(-0.08, 0, 0.36, 0.2, 0.08, 0.92)] },
    line([0.05, 0.16], [0.12, 0.8]), line([0.05, -0.18], [0.14, -0.78]), line([-0.42, 0.06], [-0.74, 0.2]), line([-0.42, -0.06], [-0.74, -0.14]),
    red([-0.95, 0.52], [-0.45, 0.52]), red([-0.98, -0.5], [-0.4, -0.5]),
  ],
  // The bucket, and two ears.
  bucket: [
    line([-0.62, 0.12], [-0.44, -0.8], [0.44, -0.8], [0.62, 0.12], [-0.62, 0.12]), { p: round(-0.24, 0.44, 0.2, 0.24, -0.1, 0.62) }, { p: round(0.24, 0.44, 0.2, 0.24, -0.1, 0.62) },
    red([0, 0.98], [0, 0.72]), red([-0.13, 0.84], [0, 0.7], [0.13, 0.84]),
  ],
  pins: [...pin(-0.7, 0.5, 1), ...pin(0.75, -0.02, -1), ...pin(-0.75, -0.54, 1), red([0.42, 0.72], [0.62, 0.92]), red([0.56, 0.5], [0.84, 0.54])],
  moon: [
    { p: [...round(0, -0.06, 0.62, 0.62, 0.17, 0.83, 14), ...round(0.3, -0.06, 0.6, 0.56, 0.7, 0.3, 10)].concat([[-0.02 + 0.62 * Math.cos(0.17 * 2 * Math.PI) + 0.02, -0.06 + 0.62 * Math.sin(0.17 * 2 * Math.PI)]]) },
    line([-0.42, 0.06], [-0.41, 0.06]), red([0, 0.98], [0, 0.58]),
  ],
  // Himself, lying on his back.
  jury: [
    { p: round(-0.32, -0.3, 0.4, 0.34) }, { p: round(0.36, -0.36, 0.28) }, line([0.62, -0.28], [0.9, -0.2], [0.62, -0.44]),
    line([0.3, -0.36], [0.42, -0.24]), line([0.42, -0.36], [0.3, -0.24]), line([-0.5, 0.02], [-0.56, 0.3], [-0.72, 0.34]), line([-0.24, 0.03], [-0.2, 0.32], [-0.04, 0.38]),
    red([0.1, 0.5], [0.2, 0.74]), red([0.38, 0.42], [0.58, 0.62]), red([-0.2, 0.6], [-0.2, 0.84]),
  ],
}
