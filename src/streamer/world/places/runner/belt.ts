import { add, box, cross, hex, mul, tube, unit } from '../../../deadwatch/ending/mesh'
import { block } from '../../../roll/props/kit'
import { lineOf, onLine, type Line } from '../../ride/rails'
import { write } from '../../signs'
import { STUFF, type Actor, type Frame, type Rail, type RGB, type Sink, type Site, type V3 } from '../../types'
import { meOf } from './rival/state'
import { patch } from './skin'

// The belt of a till, forty centimetres wide as they all are, and still running. It takes him up the hill as if he were the shopping.

export const SPEED = 10.5
const HALF = 3.35
const RUBBER = hex(0x5d5c63), SEAM = hex(0x8d8a8c), STEEL = hex(0xc3c9d2), DARK = hex(0x6d7684), RED = hex(0xd8362b), CREAM = hex(0xf6ead0), BARS = [0xffc531, 0x2f8dee, 0xef4a3a].map(hex)
/** A cleat every so many metres, and a bar that says whose shopping ends here. */
const CLEATS = 2.1, BAR = 21

const frameAt = (l: Line, d: number, up = 0): Frame => {
  const { at, go, up: u } = onLine(l, d), z = cross(go, u)
  return { o: add(at, u, up), x: go, y: u, z }
}
const side = (f: Frame, u: number, up: number): V3 => add(add(f.o, f.z, u), f.y, up)

function still(s: Sink, l: Line, land: (x: number, z: number) => number): void {
  const n = Math.ceil(l.long / 1.6)
  const f = Array.from({ length: n + 1 }, (_, i) => frameAt(l, (i / n) * l.long))
  for (let i = 1; i <= n; i++) {
    const [a, b] = [f[i - 1]!, f[i]!]
    const strip = (u0: number, v0: number, u1: number, v1: number, c: RGB, stuff: number, flip = 1): void => {
      const n0 = (g: Frame): V3 => unit(add(mul(g.y, (u1 - u0) * flip), g.z, (v0 - v1) * flip))
      patch(s, [side(a, u0, v0), side(a, u1, v1), side(b, u1, v1), side(b, u0, v0)], [n0(a), n0(a), n0(b), n0(b)], c, stuff)
    }
    // The belt, the trough it runs in, and what comes back below.
    strip(-HALF, -0.06, HALF, -0.06, RUBBER, STUFF.matt)
    strip(-HALF, -0.75, HALF, -0.75, SEAM, STUFF.matt, -1)
    for (const k of [-1, 1]) {
      strip(k * HALF, -0.06, k * HALF, 0.42, STEEL, STUFF.metal, k)
      strip(k * (HALF + 0.34), 0.42, k * HALF, 0.42, STEEL, STUFF.metal, -k)
      // As red as the light over it, with a cream line: one sees from the ring that this is for somebody.
      for (const [low, high, c] of [[-0.9, -0.3, RED], [-0.3, -0.12, CREAM], [-0.12, 0.42, RED]] as const) strip(k * (HALF + 0.34), low, k * (HALF + 0.34), high, c, STUFF.gloss, -k)
    }
  }
  // Its legs, in pairs, down to the ground.
  for (let d = 5; d < l.long - 2; d += 9.5) {
    const g = frameAt(l, d)
    for (const k of [-1, 1]) {
      const top = side(g, k * (HALF + 0.12), -0.85), y = land(top[0], top[2])
      if (y < top[1] - 0.4) tube(s, [{ o: [top[0], y - 0.6, top[2]], x: [1, 0, 0], z: [0, 0, 1], rx: 0.2, rz: 0.2 }, { o: top, x: [1, 0, 0], z: [0, 0, 1], rx: 0.2, rz: 0.2 }], { c: DARK, stuff: STUFF.metal, segs: 8, caps: false })
    }
    const low = side(g, 0, -1)
    if (low[1] - land(low[0], low[2]) > 2.4) box(s, { ...g, x: [g.x[0], 0, g.x[2]], y: [0, 1, 0], o: [low[0], low[1] - 0.9, low[2]] }, [0.12, 0.14, HALF], DARK, STUFF.metal)
  }
  // A roller at either end, and the plate one comes over.
  for (const d of [0.15, l.long - 0.1]) {
    const g = frameAt(l, d, -0.42)
    tube(s, [{ o: side(g, -HALF, 0), x: g.x, z: g.y, rx: 0.4, rz: 0.4 }, { o: side(g, HALF, 0), x: g.x, z: g.y, rx: 0.4, rz: 0.4 }], { c: STEEL, stuff: STUFF.metal, segs: 14 })
  }
}

/** The post beside its foot with the light every till has, and its number: dull, for as red as the belt it was what one saw first of whoever stood before it. */
function till(s: Sink, f: Frame): void {
  const post: Frame = { ...f, o: side(f, -(HALF + 1), 0) }
  block(s, { ...post, o: add(post.o, [0, 1, 0], 2.4) }, [0.16, 3, 0.16], STEEL, 0.06, STUFF.metal)
  const head: Frame = { ...post, o: add(post.o, [0, 1, 0], 5.9) }
  block(s, head, [0.5, 0.85, 0.85], mul(RED, 0.62), 0.16, STUFF.matt)
  for (const k of [-1, 1]) write(s, { o: add(head.o, f.x, k * 0.53), x: mul(f.z, -k), y: head.y, z: mul(f.x, k) }, '3', { high: 1.1, colour: hex(0xd9c6a2), middle: true, fat: 1, seed: 3 })
}

export function belt(site: Site, rail: Rail): void {
  const l = lineOf(rail), mid = onLine(l, l.long / 2).at
  site.draw((s) => still(s, l, site.land), { solid: true, floor: 'rubber', seen: 420 })
  const foot = frameAt(l, 0.5)
  site.draw((s) => till(s, { o: foot.o, x: unit([foot.x[0], 0, foot.x[2]]), y: [0, 1, 0], z: unit([foot.z[0], 0, foot.z[2]]) }), { solid: true, floor: 'metal', seen: 300 })
  site.actor({
    id: 'runner.belt', at: mid, wakes: 130, seen: 170,
    begin: () => 0, step() {},
    draw(_me, sink, s, shot) {
      // It waits for whoever stands on it beside somebody of cardboard.
      const run = meOf(s)?.other?.does === 'meets' ? 0 : (s.tick / 60) * SPEED, near = Math.hypot(mid[0] - shot.at[0], mid[2] - shot.at[2]) < 90
      for (let d = run % CLEATS; d < l.long - 0.3; d += CLEATS) {
        const g = frameAt(l, d, -0.05)
        box(sink, g, [0.13, 0.05, HALF - 0.04], SEAM, STUFF.matt)
      }
      if (!near) return
      for (let d = run % BAR, k = 0; d < l.long - 0.4; d += BAR, k++) {
        const g = frameAt(l, d, 0.16)
        const c = BARS[(Math.floor(run / BAR) - k + 300) % 3]!
        // Three sides, as they all have, and he rolls beside it.
        block(sink, { ...g, o: side(g, HALF - 1.05, 0) }, [0.22, 0.2, 0.95], c, 0.1, STUFF.gloss)
      }
    },
  } satisfies Actor<number>)
}
