import { hex, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, line, red, white } from '../../../roll/props/kit'
import { sea } from '../../ride/sea'
import { board, write } from '../../signs'
import { PAINTS } from '../../cast/figures/flamingo'
import { STUFF, type Actor, type Lens, type Prop, type Site } from '../../types'

// Where the sea stops. It is a slab, 40 m thick, cut off straight like the edge of a table: sand, then dirt, then more dirt. Along
// the edge floats a buoy every 96 m. And where everybody comes by, behind the giant, float the flamingos nobody has finished.

const HALF = 384
const LAYERS: readonly (readonly [from: number, to: number, colour: V3, name: string])[] = [
  [-0.3, -6, hex(0x2aa6c4), ''], [-6, -13, hex(0xf0cf90), 'sand'], [-13, -25, hex(0xb07a4c), 'dirt'], [-25, -40, hex(0x8a5a3c), 'more dirt'],
]
const SIDES = [{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }] as const

/** What is written on them, as large as he is and more. It stands wherever he goes over the edge, beside him. */
const WORDS: readonly Prop[] = LAYERS.slice(1).map(([, , , name], n) => ({ id: `coast-layer-${n}`, seen: 200,
  draw: (s: Sink) => write(s, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, name, { high: 2.9, colour: n === 0 ? hex(0x6b4a2f) : hex(0xffe9c4), middle: true, stuff: STUFF.flat }) }))

/** Fewer and fewer polygons, then no colour, then only what it is going to be. */
const GREY = hex(0xf2f5fb), LINES = hex(0xb4c1da)
const crate = (s: Sink, at: V3, half: V3, c: V3): void => block(s, turned(at, 0), half, c, 0.03, STUFF.matt)
function rough(s: Sink, body: V3, beak: V3): void {
  crate(s, [0, 0.35, 0], [1.15, 0.62, 0.7], body)
  crate(s, [0.95, 1.5, 0], [0.22, 0.95, 0.22], body)
  crate(s, [1.2, 2.5, 0], [0.48, 0.36, 0.36], body)
  crate(s, [1.85, 2.38, 0], [0.24, 0.16, 0.2], beak)
  crate(s, [-1.25, 0.7, 0], [0.3, 0.22, 0.4], body)
}
const LATER: readonly { prop: Prop; x: number; z: number; yaw: number }[] = [
  { x: 16, z: -366.5, yaw: -2.2, prop: { id: 'coast-later-0', seen: 420, draw: (s) => rough(s, hex(PAINTS.pink), hex(PAINTS.beak)) } },
  { x: 4.5, z: -370.5, yaw: -0.8, prop: { id: 'coast-later-1', seen: 420, draw: (s) => rough(s, GREY, LINES) } },
  { x: 16.5, z: -374.5, yaw: -1.9, prop: { id: 'coast-later-2', seen: 420, draw(s) {
    crate(s, [0, 0.6, 0], [1.3, 1.1, 1.3], GREY)
    write(s, { o: [1.33, 0.75, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, 'flamingo', { high: 0.5, wide: 2.3, middle: true })
  } } },
  { x: 4, z: -378.5, yaw: -1.25, prop: { ...board('flamingo', 'paper', { post: 1.2, wide: 3.4, high: 0.62 }), id: 'coast-later-3' } },
]

const BUOY: Prop = { id: 'coast-buoy', seen: 420, draw(s: Sink) {
  const f = turned([0, 0, 0], 0)
  for (const [y0, y1, r0, r1, c] of [[-0.7, 0.1, 0.5, 1.15, red], [0.1, 0.5, 1.15, 1.0, white], [0.5, 1.6, 0.8, 0.4, red], [1.6, 2.6, 0.4, 0.22, white]] as const) for (let k = 0; k < 9; k++) {
    const [a, b] = [(k / 9) * Math.PI * 2, ((k + 1) / 9) * Math.PI * 2]
    const p = (q: number, y: number, r: number): V3 => [Math.cos(q) * r, y, Math.sin(q) * r]
    s.quad(p(b, y0, r0), p(a, y0, r0), p(a, y1, r1), p(b, y1, r1), [Math.cos((a + b) / 2), 0.2, Math.sin((a + b) / 2)], c, STUFF.gloss)
  }
  line(s, f, [0, 2.5, 0], [0, 4.6, 0], 0.06, white, 5)
} }

export function edge(site: Site): void {
  for (const { x, z } of SIDES) {
    const along: V3 = [-z, 0, x]
    const p = (d: number, y: number, out = 0): V3 => [x * (HALF + out) + along[0] * d, y, z * (HALF + out) + along[2] * d]
    site.draw((s) => {
      LAYERS.forEach(([from, to, c], n) => {
        // Cut with a knife that was not quite sharp.
        for (let k = 0; k < 32; k++) {
          const [a, b] = [-HALF + k * 24, -HALF + k * 24 + 24]
          const wave = (d: number, m: number): number => (m === 0 ? 0 : Math.sin(d * 0.05 + m * 2) * 0.7 + Math.sin(d * 0.13 + m) * 0.4)
          s.quad(p(a, to + wave(a, n + 1)), p(b, to + wave(b, n + 1)), p(b, from + wave(b, n)), p(a, from + wave(a, n)), [x, 0, z], c, STUFF.flat)
        }
      })
    }, { seen: 900 })
  }
  // The buoys, and what somebody has written on them.
  const sign = board('rest of sea: later', 'card', { post: 0, wide: 3.2 })
  const spots = SIDES.flatMap(({ x, z }) => Array.from({ length: 8 }, (_, k) => {
    // One of those in the north where everybody comes by.
    const d = -HALF + 48 + k * 96 - (z < 0 ? 28 : 0)
    return { x: x * (HALF - 5) - z * d, z: z * (HALF - 5) + x * d, yaw: Math.atan2(z, -x) }
  }))
  const actor: Actor<{ tick: number }> = {
    id: 'coast.buoys', at: [0, 0, 0], wakes: 1200, seen: 1200,
    begin: () => ({ tick: 0 }),
    step(me, s) { me.tick = s.tick },
    draw() {},
    copies(me) {
      const [a, b] = [new Float32Array(spots.length * 12), new Float32Array(spots.length * 12)]
      spots.forEach((q, i) => {
        const w = sea(me.tick / 60, q.x, q.z, 6)
        const f = turned([q.x, w.y, q.z], q.yaw, w.dz * 1.6, -w.dx * 1.6)
        a.set([...f.o, ...f.x, ...f.y, ...f.z], i * 12)
        b.set([f.o[0] + f.y[0] * 3.9 + f.x[0] * 0.1, f.o[1] + f.y[1] * 3.9, f.o[2] + f.y[2] * 3.9 + f.x[2] * 0.1, ...f.x, ...f.y, ...f.z], i * 12)
      })
      const later = LATER.map(({ prop, x, z, yaw }) => {
        const w = sea(me.tick / 60, x, z, 6)
        const f = turned([x, w.y, z], yaw, w.dz * 1.4, -w.dx * 1.4)
        return { prop, at: Float32Array.from([...f.o, ...f.x, ...f.y, ...f.z]), n: 1 }
      })
      return [{ prop: BUOY, at: a, n: spots.length }, { prop: sign, at: b, n: spots.length }, ...later]
    },
  }
  site.actor(actor)
  site.actor(words)
  site.lens(OVER)
}

/** Which side somebody is out on. */
const sideOf = ([px, , pz]: V3): number => SIDES.findIndex(({ x, z }) => (Math.abs(px) > Math.abs(pz) ? x === Math.sign(px) : z === Math.sign(pz)))
const outOf = ([px, , pz]: V3): number => Math.max(Math.abs(px), Math.abs(pz)) - HALF

/** Over the edge it cuts, once: from out there one sees him go down past all that the island stands on. */
const OVER: Lens = {
  id: 'coast.over', at: [0, -22, 0], half: [470, 26, 470], blend: 0,
  eye(s) {
    const p = s.fall ? s.fall.him.at : s.ride.at
    if (outOf(p) < 0.5 || p[1] > -0.9) return null
    const { x, z } = SIDES[sideOf(p)]!
    const go = (out: number, right: number, up: number): V3 => [p[0] + x * out + z * right, p[1] + up, p[2] + z * out - x * right]
    return { at: go(12, 3, 3.4), aim: go(-6, 6, 0.4), up: [0, 1, 0], wide: 0.95 }
  },
}

interface Words { /** Which side he went over, and how far along it. */ side: number; d: number; on: boolean; /** He waves, since that tick. */ waves: number }
const words: Actor<Words> = {
  id: 'coast.words', at: [0, 0, 0], wakes: 1200, seen: 1200,
  begin: () => ({ side: 0, d: 0, on: false, waves: 0 }),
  step(me, s) {
    const [px, py, pz] = s.ride.at
    const out = outOf(s.ride.at)
    me.on = out > -3 && out < 60 && py < 6 && py > -60
    // Down past all of it he waves at whoever looks on, as one does who goes by in a lift.
    if (me.on && py < -4 && !me.waves && !s.act && !s.fall && !s.held) s.act = { kind: 'look', what: 'hi', tick: (me.waves = s.tick) }
    if (me.waves && (!me.on || s.held)) {
      if (s.act?.tick === me.waves) s.act = null
      me.waves = 0
    }
    if (!me.on || py < -4) return
    me.side = sideOf(s.ride.at)
    const { x, z } = SIDES[me.side]!
    // To the right of him, for whoever looks at the slab.
    me.d = -z * px + x * pz - 9
  },
  draw() {},
  copies(me) {
    if (!me.on) return []
    const { x, z } = SIDES[me.side]!
    return WORDS.map((prop, n) => {
      const [from, to] = LAYERS[n + 1]!
      const f: Frame = { o: [x * (HALF + 0.35) - z * me.d, (from + to) / 2, z * (HALF + 0.35) + x * me.d], x: [z, 0, -x], y: [0, 1, 0], z: [x, 0, z] }
      return { prop, at: Float32Array.from([...f.o, ...f.x, ...f.y, ...f.z]), n: 1 }
    })
  },
}
