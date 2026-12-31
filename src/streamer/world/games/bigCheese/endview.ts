import { add, box, hex, lerp, mul, Sink, smooth, stamp, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { brick } from '../../../roll/props/plate'
import { barrel, plank, wagonWheel } from '../../../roll/props/trail'
import { cone, tyre } from '../../../roll/props/road'
import { deckChair, suitcase } from '../../../roll/props/family'
import { strut } from '../../../roll/props/ramps'
import { publishButton } from '../../../roll/props/summit'
import { metal, tau } from '../../../roll/props/kit'
import { flamingo } from '../../cast'
import { hats } from '../../hats'
import { hatOf } from '../../hero/hats'
import { confetti, rays } from '../../isle/finds'
import { topOf } from '../../isle/tower'
import { towerHigh } from '../../ride/hats'
import { clamp } from '../../ride/tuning'
import type { Eye, RGB, Shot, State, V3, World } from '../../types'
import { flying, inShaft, PRESS, SHAFT, type End } from './end'

// The ending, to look at: the shaft through the six layers of the mountain, the spring under the button, and hats over all the
// island.

const R = 7.6
/** From above: what he threw away last lies on top. */
const LAYERS: readonly { paint: RGB; things: readonly ((s: Sink, f: Frame, i: number) => void)[] }[] = [
  { paint: hex(0x8e6fc4), things: [(s, f, i) => suitcase(s, f, i % 3), (s, f) => deckChair(s, f)] },
  { paint: hex(0x2f6fd6), things: [(s, f) => strut(s, f), (s, f) => tyre(s, f)] },
  { paint: hex(0xf0a7b8), things: [(s, f, i) => flamingo(s, f, { seed: i }), (s, f, i) => deckChair(s, f, i % 2)] },
  { paint: hex(0x4c5168), things: [(s, f) => cone(s, f, 1.3), (s, f) => tyre(s, f)] },
  { paint: hex(0xc98a3c), things: [(s, f) => plank(s, f), (s, f) => barrel(s, f), (s, f) => wagonWheel(s, f)] },
  { paint: hex(0x7f98b8), things: [(s, f, i) => brick(s, f, i % 5)] },
]
const DEPTH = 34 * PRESS, LAYER = DEPTH / LAYERS.length

let made: Sink | null = null
/** Rings of the mountain's own colours, and in them what he threw away, half sunk in the wall. Its upper edge is at 0. */
function shaft(): Sink {
  if (made) return made
  const s = (made = new Sink())
  const n = 36
  LAYERS.forEach(({ paint, things }, l) => {
    for (let j = 0; j < 7; j++) {
      const [y0, y1] = [-(l + j / 7) * LAYER, -(l + (j + 1) / 7) * LAYER]
      const c = mul(paint, 0.92 + 0.08 * (j % 2))
      for (let i = 0; i < n; i++) {
        const p = (k: number, y: number): V3 => {
          const r = R + 0.35 * Math.sin(k * 3.7 + y * 0.9) + 0.2 * Math.sin(k * 9 + y * 2.1)
          return [Math.cos((k / n) * tau) * r, y, Math.sin((k / n) * tau) * r]
        }
        const m = ((i + 0.5) / n) * tau
        // Open to the front, as a drawing of an anthill is: one looks in from there, however far back.
        if (Math.sin(m) > 0.42) continue
        s.quad(p(i, y0), p(i + 1, y0), p((i + 1) % n, y1), p(i, y1), [-Math.cos(m), 0, -Math.sin(m)], c, 0)
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = i * 2.399 + l
      if (Math.sin(a) > 0.3) continue
      const y = -(l + (i + 0.5) / 24) * LAYER
      const f = turned([Math.cos(a) * (R - 0.35), y, Math.sin(a) * (R - 0.35)], -a + Math.PI + 0.5 * Math.sin(i * 5), 0.5 * Math.sin(i * 7), 0.6 * Math.cos(i * 3))
      things[i % things.length](s, f, i)
    }
  })
  return s
}

const flown = new Map<string, Sink>()
const partOf = (id: string): Sink => {
  let p = flown.get(id)
  if (!p) {
    flown.set(id, (p = new Sink()))
    hatOf(id).draw(p)
  }
  return p
}

/** Everybody's hats: where they are thrown from. One from each place, and a ring of them round the mountain. */
const CROWD = Array.from({ length: 84 }, (_, i) => {
  const a = i * 2.399
  const r = 40 + 200 * Math.sqrt(i / 84)
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, hat: hats[i % hats.length].id, late: (i * 7) % 24 }
})

export function draw(e: End, s: Sink, st: State, w: World, shot: Shot): void {
  const t = st.tick - e.tick
  if (inShaft(e)) {
    stamp(s, shaft(), turned(SHAFT, 0))
    const f = turned([SHAFT[0], SHAFT[1] - e.deep - 1.1, SHAFT[2]], 0)
    publishButton(s, f, 1, 1)
    // It stands on a spring as long as the mountain is high, and one hears what that means.
    const long = DEPTH + 6 - e.deep, rings = 26
    for (let i = 0; i < rings * 10; i++) {
      const p = (k: number): V3 => [SHAFT[0] + Math.cos((k / 10) * tau) * 1.5, SHAFT[1] - e.deep - 1.3 - (k / (rings * 10)) * long, SHAFT[2] + Math.sin((k / 10) * tau) * 1.5]
      const [a, b] = [p(i), p(i + 1)]
      const g = turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], -((i + 0.5) / 10) * tau - Math.PI / 2)
      if (Math.abs(g.o[1] - shot.at[1]) < 26) box(s, g, [0.5, 0.13, 0.13], metal, 1)
    }
  }
  // They come from below, one after the other, and land on top of the others.
  for (const { hat, u, i } of flying(e, st)) {
    const to = topOf(st).o
    const a = i * 2.1
    const from: V3 = [to[0] + Math.cos(a) * 9, to[1] + (e.n ? 14 : -14), to[2] + Math.sin(a) * 9]
    const k = u * u * (3 - 2 * u)
    const o: V3 = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + 5 * Math.sin(u * Math.PI) * (1 - u * 0.4), from[2] + (to[2] - from[2]) * k]
    stamp(s, partOf(hat), turned(o, u * 13, 0, (1 - u) * 5), 1)
  }
  if (e.phase === 'hangs') {
    const o = topOf(st).o
    rays(s, add(o, [0, -1.4, 0]), shot, Math.min(0.5, t / 30), st.tick / 60, 9)
    // Off they go, to all sides.
    e.all.forEach((hat, i) => {
      if (i < st.hats.length) return
      const gone = (e.all.length - i) / (e.all.length || 1)
      const since = t - 20 - gone * 66
      if (since < 0) return
      const a = i * 2.4
      const v = since / 60
      stamp(s, partOf(hat), turned([o[0] + Math.cos(a) * 26 * v, o[1] + 9 * v - 13 * v * v, o[2] + Math.sin(a) * 26 * v], v * 11, v * 7), 1 + v)
    })
  }
  if (e.phase !== 'throws' && e.phase !== 'back') return
  // As at a graduation: over the whole island, larger than life, so that one sees them from up here.
  const age = e.phase === 'throws' ? t : 150 + t
  for (const { x, z, hat, late } of CROWD) {
    const v = (age - late) / 60
    if (v < 0) continue
    const y = (w.solid.under(x, 90, z)?.y ?? 0) + 36 * v - 13 * v * v
    if (y < 0) continue
    stamp(s, partOf(hat), turned([x, y, z], v * 5 + x, v * 6 + z, v * 3), 9)
  }
  const top = topOf(st).o
  if (e.phase === 'throws') confetti(s, add(top, [0, 1, 0]), Math.min(1, t / 130), e.began, 90)
  // And they all come to him.
  if (e.phase === 'back') e.all.forEach((hat, i) => {
    const u = (t - (i + 1) * 6 + 40) / 40
    if (u <= 0 || u >= 1) return
    const a = i * 2.1
    const from: V3 = [top[0] + Math.cos(a) * 34, top[1] - 16, top[2] + Math.sin(a) * 34]
    stamp(s, partOf(hat), turned([from[0] + (top[0] - from[0]) * u, from[1] + (top[1] - from[1]) * u + 30 * u * (1 - u) * 1.6, from[2] + (top[2] - from[2]) * u], u * 15, u * 9), 3 - 2 * u)
  })
}

/** The angle of its lens; and in a picture that is held upright it opens just so far that he is in it with both ears, as large as he can be. */
const WIDE = 1.02, EARS = 0.33
/** Held upright there is no room beside him, and he is in the middle: at the bottom of the shaft half of his face had been outside (2026-12-31). */
/** Out over the island: so far from him, and so high over his feet; and what comes before each of them. */
const OUT: Record<End['phase'], readonly [far: number, up: number]> = { hats: [10, 4.6], still: [10, 4.6], up: [14, 5], hangs: [14, 5], falls: [12, 5], throws: [9.6, 3.6], back: [9.6, 3.6], done: [9.6, 3.6] }
const BEFORE: Partial<Record<End['phase'], End['phase']>> = { falls: 'hangs', throws: 'falls' }

export function eye(e: End, s: State, shape: number): Eye {
  const t = s.tick - e.tick
  const p = s.ride.at
  const room = clamp((shape - 0.5) / 1.1), wide = 2 * Math.atan(Math.max(Math.tan(WIDE / 2), EARS / shape))
  if (inShaft(e)) {
    // Across the shaft, at his height: the layers go by behind him.
    const near = e.phase === 'still' ? 1 - 0.22 * Math.min(1, t / 40) : 1
    // The higher the tower, the farther back, through the wall if need be: from behind it is not there.
    const tall = Math.min(17, s.hats.length * 0.62)
    const far = Math.max(5.6, 3.4 + tall * 0.95) * near
    return { at: [p[0] + 1.6 * near, p[1] + 2.9 + tall * 0.42, p[2] + far], aim: [p[0] + (0.9 + tall * 0.12) * room, p[1] + 2.4 + tall * 0.42, p[2]], up: [0, 1, 0], wide }
  }
  // Out here it goes round him slowly, high over everything; and it begins where one reads what is written on the button, as over the arrow (isle/finale/eye.ts).
  const a = -Math.PI * 0.5 - 0.1 + (s.tick - e.began) * 0.0016
  // While his hats come back it goes away from him by as much as the tower grows. From one of these to the next it glides: he had been a fifth of the picture, seen from above (2026-12-31).
  const tall = e.phase === 'back' ? towerHigh(s) : 0, k = smooth(t / 45), [now, was] = [OUT[e.phase], OUT[BEFORE[e.phase] ?? e.phase]]
  const far = lerp(was[0], now[0], k) * (0.75 + 0.25 * room) + tall * 0.6, aside = -2.6 * room
  const o: V3 = [p[0] + Math.cos(a) * far, p[1] + lerp(was[1], now[1], k) + tall * 0.2, p[2] + Math.sin(a) * far]
  return { at: o, aim: [p[0] - Math.sin(a) * aside, p[1] + 0.6 + tall * 0.6, p[2] + Math.cos(a) * aside], up: [0, 1, 0], wide }
}

/** In the shaft it is dark beyond the wall, and warm inside. */
export const DUSK = { top: [0.08, 0.06, 0.13], low: [0.08, 0.06, 0.13], glow: [1.06, 1, 0.94], shade: [0.62, 0.56, 0.72], haze: [40, 90], clouds: -0.25, rain: 0, sun: [0.25, 0.75, 0.6] } as const
