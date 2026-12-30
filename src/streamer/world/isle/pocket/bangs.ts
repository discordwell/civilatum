import { add, hex, mix3, mul, unit, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { puff, tri, white } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Shot, type Sink, type State, type World } from '../../types'

// What goes off in the sky: a rocket that climbs, and a flower of light that opens, hangs, and comes down.

/** Ticks it climbs, and burns. */
const CLIMBS = 34, BURNS = 130
const COLOURS: readonly (readonly [RGB, RGB])[] = [[hex(0xff3d5a), hex(0xffd257)], [hex(0x35d0ff), hex(0xffffff)], [hex(0xffc21f), hex(0xff5a1f)], [hex(0x7dff6a), hex(0xfff27a)], [hex(0xc77bff), hex(0xff9fd2)]]

/** From `from`, where he is, up to `at`. */
export function bang(s: State, _w: World, at: V3, from: V3): void {
  const g = s.gifts!
  g.bangs = [...(g.bangs ?? []).filter((b) => s.tick - b.tick < CLIMBS + BURNS), { at, tick: s.tick, seed: (s.tick * 7) % 997 }].slice(-6)
  void from
}
/** The tick at which one opens is a moment: it is heard, and whoever listens may do something about it. */
export function stepBangs(s: State): void {
  const g = s.gifts
  if (!g?.bangs?.length) return
  for (const b of g.bangs) if (s.tick === b.tick + CLIMBS) say(s, 'crackers', 5, b.at, 1)
  if (g.bangs.every((b) => s.tick - b.tick > CLIMBS + BURNS)) g.bangs = undefined
}

const N = 74
export function drawBangs(sink: Sink, s: State, shot: Shot): void {
  for (const b of s.gifts?.bangs ?? []) {
    const age = s.tick - b.tick
    const r = (i: number, k: number): number => { const v = Math.sin(i * 91.7 + k * 47.3 + b.seed * 1.37) * 43758.5; return v - Math.floor(v) }
    if (age < CLIMBS) {
      // Up it goes, a tail of light behind it.
      for (let i = 0; i < 16; i++) {
        const u = Math.max(0, (age - i * 0.8) / CLIMBS)
        const p = add(b.at, [Math.sin(u * 17 + i) * 0.12, -13 * (1 - u) ** 1.7, Math.cos(u * 14 + i) * 0.12])
        dot(sink, p, 0.2 * (1 - i / 17), i ? mix3(white, hex(0xffa52b), i / 16) : white, shot)
      }
      continue
    }
    const t = (age - CLIMBS) / 60, u = (age - CLIMBS) / BURNS
    const [a, c] = COLOURS[b.seed % COLOURS.length]!
    const open = 1 - Math.exp(-t * 4.2)
    if (t < 0.12) dot(sink, b.at, 3.4 * (1 - t / 0.12), white, shot)
    for (let i = 0; i < N; i++) {
      // Evenly to all sides, in two shells.
      const y = 1 - (2 * (i + 0.5)) / N, l = Math.sqrt(1 - y * y), g = i * 2.39996
      const far = (i % 3 ? 7.4 : 4.4) * (0.92 + 0.16 * r(i, 1))
      const way: V3 = [Math.cos(g) * l, y, Math.sin(g) * l]
      const at = (v: number): V3 => {
        const w = 1 - Math.exp(-v * 4.2)
        return add(add(b.at, way, far * w), [0, -1, 0], 1.5 * v * v)
      }
      const p = at(t), q = at(Math.max(0, t - 0.1 - 0.1 * open))
      const dies = Math.max(0, 1 - Math.max(0, u - 0.3 - 0.4 * r(i, 2)) * 3.2)
      if (!dies) continue
      const wink = u > 0.45 ? 0.55 + 0.45 * Math.sin(s.tick * 0.9 + i) : 1
      const tint = mix3(t < 0.18 ? white : i % 3 ? a : c, white, 0.25 * wink)
      dot(sink, p, 0.17 * dies * wink, tint, shot)
      streak(sink, q, p, 0.075 * dies, tint, shot)
    }
  }
}
function dot(s: Sink, o: V3, r: number, c: RGB, _shot: Shot): void {
  if (r > 0.01) puff(s, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [r, r, r], c, r > 1 ? 12 : 5, STUFF.glow)
}
function streak(s: Sink, a: V3, b: V3, r: number, c: RGB, shot: Shot): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e: V3 = [shot.at[0] - b[0], shot.at[1] - b[1], shot.at[2] - b[2]]
  const side = mul(unit([d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]), r)
  const n = unit(e)
  tri(s, a, add(b, side), add(b, side, -1), n, c, STUFF.glow)
}
