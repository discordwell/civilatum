import { add, atIn, dice, hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { screen as set } from '../../../roll/props'
import { clamp } from '../../../roll/math'
import { inHisWay } from '../../draw/way'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Prop, type Site, type State } from '../../types'
import { bear } from './shape'

// Old screens, half sunk in the mountain. Nobody has switched them off: what he deleted goes on running in them.

const SIZE = 2.5
/** Half of the glass, and how far before the case it is. */
const [W, H, OUT] = [0.955, 0.665, 1.052]
/** Bearing, metres from the axis, which way it is turned from straight out, how it leans, and what is on it. */
const SETS = [[31, 72.5, 0.55, 0.12, 'car'], [63, 57, 0.7, -0.14, 'over'], [83, 52.5, 0.8, 0.1, 'west'], [96, 51.5, 0.7, -0.08, 'eyes'], [122, 44, 0.6, 0.1, 'bars'], [150, 36.5, 0.5, 0, 'snow'], [177, 33.6, 0.6, -0.1, 'glass'],
  [226, 58, 0, 0.16, 'eyes'], [306, 52, 0, -0.1, 'logo'], [333, 47, 0.1, 0.12, 'snow'], [319, 44.5, 0, -0.06, 'blue'], [128, 71, -0.1, 0.14, 'logo']] as const
type Shows = (typeof SETS)[number][4]

const case_: Prop = { id: 'heap.screen', draw: (s) => set(s), seen: 420, plain: 70 }
const [night, ink, cream, red, green, yellow, sky] = [0x16203c, 0x1c1826, 0xefe6cf, 0xe2443c, 0x3fbf74, 0xf0b92e, 0x4a78e0].map(hex) as [RGB, RGB, RGB, RGB, RGB, RGB, RGB]

/** A rectangle on the glass, from -1 to 1 both ways. */
type Paint = (x: number, y: number, w: number, h: number, c: RGB, lift?: number) => void
const PICTURES: Record<Shows, (put: Paint, t: number, k: number, words: (text: string, high: number, y: number, c: RGB) => void, him: readonly [number, number]) => void> = {
  // The first of them all: it drives past, again and again.
  car(put, t) {
    put(0, 0, 1, 1, cream)
    put(0, -0.55, 1, 0.03, ink)
    const x = ((t * 0.5) % 3) - 1.5
    for (const [a, b, w, h, c] of [[0, -0.28, 0.42, 0.14, red], [-0.05, -0.06, 0.22, 0.12, red], [-0.24, -0.45, 0.1, 0.12, ink], [0.24, -0.45, 0.1, 0.12, ink]] as const) if (Math.abs(x + a) < 1 - w) put(x + a, b, w, h, c, 1)
  },
  over(put, t, _k, words) {
    put(0, 0, 1, 1, ink)
    words('GAME OVER', 0.3, 0.26, red)
    if (t % 1.2 < 0.8) words('again?', 0.16, -0.76, cream)
  },
  west(put, t) {
    put(0, 0.25, 1, 0.75, hex(0x4f62d0))
    put(0, -0.62, 1, 0.38, hex(0xc79a3a))
    // It moves one step at a time.
    const sun = (Math.floor(t / 1.5) % 7) - 3
    put(sun * 0.28, 0.6 - Math.abs(sun) * 0.12, 0.13, 0.17, yellow, 1)
    for (const x of [-0.7, 0.1, 0.62]) put(x, -0.12, 0.05, 0.2, green, 1)
    put(-0.2 + 0.1 * (Math.floor(t * 2) % 2), -0.35, 0.2, 0.1, cream, 2)
  },
  eyes(put, t, k, _words, [hx, hy]) {
    put(0, 0, 1, 1, night)
    const shut = (t + k * 1.7) % 4.3 < 0.13 ? 0.08 : 1
    for (const x of [-0.42, 0.42]) {
      put(x, 0, 0.3, 0.5 * shut, cream, 1)
      if (shut === 1) put(x + hx * 0.14, hy * 0.24, 0.12, 0.2, ink, 2)
    }
  },
  bars(put, t) {
    ;[cream, yellow, hex(0x4fc4c9), green, hex(0xc65fc0), red, sky].forEach((c, i) => put(-0.857 + i * 0.2857, 0.2, 0.143, 0.8, c))
    put(0, -0.8, 1, 0.2, ink)
    put(((t * 0.3) % 2) - 1, -0.8, 0.06, 0.12, cream, 1)
  },
  snow(put, t, k) {
    const n = Math.floor(t * 12)
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) put(-0.875 + i * 0.25, -0.833 + j * 0.333, 0.125, 0.167, mul([0.86, 0.9, 1], 0.15 + 0.75 * dice(n * 53 + i * 7 + j * 31 + k)))
  },
  glass(put, t) {
    put(0, 0, 1, 1, sky)
    // The hourglass turns over, and begins again.
    const u = (t % 3) / 3
    for (const v of [-0.62, 0.62]) put(0, v, 0.34, 0.07, cream, 1)
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) put(0, k * (0.1 + i * 0.1), 0.05 + i * 0.055, 0.05, (k > 0 ? i / 5 < 1 - u : i / 5 > 1 - u) ? yellow : hex(0xb9c8ee), 1)
  },
  // Everybody waits for it to hit the corner.
  logo(put, t, k) {
    put(0, 0, 1, 1, ink)
    const saw = (v: number): number => Math.abs((((v % 2) + 2) % 2) - 1) * 2 - 1, [x, y] = [saw(t * 0.23 + k * 0.3) * 0.68, saw(t * 0.31 + k * 0.17) * 0.66]
    const c = [yellow, red, green, sky][Math.floor(t * 0.31 + k) % 4]!
    put(x, y, 0.32, 0.18, c, 1)
    put(x + 0.2, y + 0.07, 0.13, 0.12, ink, 2)
    for (const [a, b] of [[-0.18, 0.06], [-0.05, -0.08], [0.12, -0.1]] as const) put(x + a, y + b, 0.045, 0.045, mul(c, 0.55), 2)
  },
  blue(put, t, _k, words) {
    put(0, 0, 1, 1, hex(0x2a55c4))
    words(':(', 0.42, 0.3, cream)
    words('it was fine yesterday', 0.13, -0.42, cream)
    if (t % 1 < 0.5) put(0.8, -0.8, 0.05, 0.02, cream, 1)
  },
}

/** Sets them down, and says where: x, z, and how much room each takes. */
export function screens(site: Site): [number, number, number][] {
  const all = SETS.map(([b, r, turn, lean, shows]) => {
    const [x, , z] = bear(b, r, 0), f = site.put(case_, x, z, { size: SIZE, yaw: (b * Math.PI) / 180 + turn - (b < 260 && turn > 0.3 ? 1.5 : 0), tilt: [-0.16, lean], y: -0.7 })
    return { f, shows, glass: atIn(f, [0, 1.32 * SIZE, OUT * SIZE]) }
  })
  const cases = all.map(({ f }): Body => ({ shape: 'box', f: { ...f, o: atIn(f, [0, 1.12 * SIZE, -0.1 * SIZE]) }, half: [1.2 * SIZE, 1.1 * SIZE, 1.1 * SIZE], floor: 'card' }))
  const actor: Actor<0> = {
    id: 'heap.screens', at: [0, 24, 0], wakes: 340, seen: 280, roams: true, begin: () => 0, step() {},
    // Nobody bumps into them, but the eye does not look through one: he had been a ghost behind "it was fine yesterday" for three seconds (2026-12-31).
    hides: () => cases,
    draw(_me, sink, s, shot) {
      all.forEach(({ f, shows, glass }, k) => {
        const to: V3 = [shot.at[0] - glass[0], shot.at[1] - glass[1], shot.at[2] - glass[2]]
        // Nobody sees it from behind.
        if (to[0] * f.z[0] + to[1] * f.z[1] + to[2] * f.z[2] < 0 || Math.hypot(...to) > 300 || inHisWay(cases[k]!.f, [0, 0, 0], cases[k]!.half, shot)) return
        picture(sink, f, glass, shows, s, k)
      })
    },
  }
  site.actor(actor)
  return all.map(({ f }): [number, number, number] => [f.o[0], f.o[2], 4])
}
function picture(sink: Sink, f: Frame, glass: V3, shows: Shows, s: State, k: number): void {
  const p = (x: number, y: number, lift: number): V3 => add(add(add(glass, f.x, x * W * SIZE), f.y, y * H * SIZE), f.z, lift * 0.012)
  const put: Paint = (x, y, w, h, c, lift = 0) => {
    // What reaches over the edge of the glass is cut off there.
    const [a, b, d, e] = [clamp(x - w, -1, 1), clamp(x + w, -1, 1), clamp(y - h, -1, 1), clamp(y + h, -1, 1)]
    if (b > a && e > d) sink.quad(p(a, d, lift), p(b, d, lift), p(b, e, lift), p(a, e, lift), f.z, c, STUFF.screen)
  }
  const words = (text: string, high: number, y: number, c: RGB): void => void write(sink, { o: p(0, y, 2), x: f.x, y: f.y, z: f.z }, text, { high: high * 2 * H * SIZE, wide: 1.75 * W * SIZE, lines: 2, colour: c, far: 1, stuff: STUFF.screen, seed: k })
  const { at } = s.ride, d: V3 = [at[0] - glass[0], at[1] + 2 - glass[1], at[2] - glass[2]], l = Math.hypot(...d) || 1
  PICTURES[shows](put, s.tick / 60, k, words, [(d[0] * f.x[0] + d[1] * f.x[1] + d[2] * f.x[2]) / l, (d[0] * f.y[0] + d[1] * f.y[1] + d[2] * f.y[2]) / l])
}
