import { atIn, cross, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, Distant, lathe, puff } from '../../../roll/props/kit'
import { diceOf } from '../../land/noise'
import { write } from '../../signs'
import { STUFF, type Actor, type Many, type Prop, type Site } from '../../types'
import { free } from './floor'
import { F } from './plan'
import { beatOf, hopAt, type Beat } from './quake'
import { patch } from './shapes'
import { SPOT } from './sky-car'

// Somebody has dropped a carton of popcorn here, years ago. Since then the floor has been shaken every five and a half seconds, and what is shaken on a plate comes to lie where the plate
// is still: in rings round the canvas. When the car lands they get up, one ring after the other, and lie down again where they lay.

/** How far from the middle the rings lie, and how many leaves each has. */
const RINGS = [[18.5, 6], [25.5, 8], [33, 8], [41, 10], [49, 10], [57.5, 12]] as const
const MANY = 470
/** Nothing lies on what is painted there, nor where the road comes down to the floor. */
const PAINTED: readonly (readonly [x: number, z: number, far: number])[] = [[164.4, -128.6, 5.5], [159.5, -132.5, 4], [169, -124.5, 4], [185, -164.5, 4.6], [178, -140, 4], [146, -114, 15]]
/** Where he rolls they make way: so near his wheel. */
const NEAR = 0.95

const cream: RGB = [1, 0.94, 0.78], butter: RGB = [1, 0.82, 0.42], hull: RGB = [0.62, 0.3, 0.12]
/** Ten triangles that take the light as a ball does. */
function lump(s: Sink, [x, y, z]: V3, [a, b, c]: V3, tint: RGB): void {
  const n = 5, on = (i: number): V3 => [Math.cos((i / n) * Math.PI * 2), 0, Math.sin((i / n) * Math.PI * 2)]
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    s.room(3)
    for (const v of [on(i), on(i + 1), [0, k, 0] as V3]) s.corner(x + v[0] * a, y + v[1] * b, z + v[2] * c, v[0], v[1] || k * 0.35, v[2], tint, STUFF.paper)
  }
}
const blown = (seed: number): Prop => ({
  id: `popcorn-${seed}`, seen: 130, plain: 9,
  draw(s: Sink) {
    const lobes: readonly (readonly [V3, number, RGB])[] = seed % 2 ? [[[0, 0.02, 0], 0.13, butter], [[0.12, 0.04, 0.03], 0.12, cream], [[-0.09, 0.06, 0.08], 0.115, cream], [[-0.03, 0.05, -0.12], 0.12, cream], [[0.02, 0.14, 0.01], 0.1, cream]]
      : [[[0, 0, 0], 0.14, cream], [[0.13, 0.03, -0.06], 0.1, cream], [[-0.1, 0.02, -0.08], 0.13, cream], [[0.02, 0.1, 0.1], 0.12, butter]]
    if (s instanceof Distant) {
      // From afar it is two soft lumps.
      lump(s, [0.05, 0.03, 0], [0.21, 0.18, 0.18], cream)
      return lump(s, [-0.13, 0.06, 0.05], [0.14, 0.14, 0.15], seed % 2 ? butter : cream)
    }
    for (const [o, r, c] of lobes) puff(s, turned(o, seed + r * 40), [r, r * 0.92, r * 1.04], c, 8, STUFF.paper, 4)
    puff(s, turned([0.02, -0.07, 0.02], 0), [0.09, 0.05, 0.08], hull, 5, STUFF.gloss, 3)
  },
})
const KINDS = [blown(1), blown(2)] as const

interface Piece { x: number; z: number; yaw: number; size: number; light: number; late: number; spin: number; tilt: number }
let lie: readonly (readonly Piece[])[] | null = null
/** Each has found its place long ago. */
function pieces(): readonly (readonly Piece[])[] {
  if (lie) return lie
  const roll = diceOf('popcorn'), all: Piece[] = [], sum = RINGS.reduce((n, [r]) => n + r, 0)
  for (const [r, leaves] of RINGS) for (let i = 0, n = Math.round((MANY * 1.75 * r) / sum); i < n; i++) {
    const a = ((i + roll()) / n) * Math.PI * 2, thick = (roll() + roll() - 1) * 0.42, out = r + 1.5 * Math.cos(a * leaves) + thick
    const [x, z] = [SPOT[0] + Math.cos(a) * out, SPOT[1] + Math.sin(a) * out]
    if (!free(x, z, 0.5) || PAINTED.some(([px, pz, far]) => Math.hypot(x - px, z - pz) < far) || roll() < 0.06) continue
    all.push({ x, z, yaw: roll() * 6.28, size: 1.05 + 0.75 * roll(), light: 0.75 + 0.75 * roll(), late: roll() * 0.07, spin: 0.6 + roll() * 1.6, tilt: (roll() - 0.5) * 1.9 })
  }
  return (lie = [all.filter((_, i) => i % 2), all.filter((_, i) => !(i % 2))])
}

interface Popcorn { beat: Beat | null; him: V3; on: boolean }
const frames = new Map<number, { at: Float32Array; moved: Set<number> }>()

export const popcorn: Actor<Popcorn> = {
  id: 'flips.popcorn', at: [SPOT[0], F, SPOT[1]], wakes: 190,
  begin: () => ({ beat: null, him: [0, 0, 0], on: false }),
  step(me, s) {
    me.beat = beatOf(s)
    me.him = s.fall?.him.at ?? s.ride.at
    me.on = !s.held && me.him[1] < F + 1.4
  },
  draw() {},
  copies({ beat, him, on }): readonly Many[] {
    return pieces().map((all, k) => {
      let it = frames.get(k)
      if (!it) frames.set(k, (it = { at: new Float32Array(all.length * 12), moved: new Set(all.keys()) }))
      const { at: out, moved } = it
      all.forEach((p, i) => {
        const hop = hopAt(beat, p.x, p.z, p.light, p.late), dx = p.x - him[0], dz = p.z - him[2], d2 = dx * dx + dz * dz, near = on && d2 < NEAR * NEAR
        if (!hop.up && !near && !moved.has(i)) return
        if (hop.up || near) moved.add(i)
        else moved.delete(i)
        const d = Math.sqrt(d2) || 1, by = near ? NEAR / d - 1 : 0
        const tip = hop.u > 0 && hop.u < 1 ? hop.u * Math.PI * 2 * Math.round(p.spin) : near ? (NEAR - d) * 2 : 0
        const f = turned([p.x + dx * by, F + 0.12 * p.size + hop.up + (near ? (NEAR - d) * 0.22 : 0), p.z + dz * by], p.yaw, p.tilt + tip, p.tilt * 0.6 + tip * 0.4)
        const o = i * 12
        for (let a = 0; a < 3; a++) {
          out[o + a] = f.o[a]!
          out[o + 3 + a] = f.x[a]! * p.size
          out[o + 6 + a] = f.y[a]! * p.size
          out[o + 9 + a] = f.z[a]! * p.size
        }
      })
      return { prop: KINDS[k]!, at: out, n: all.length }
    })
  },
}

/** The carton it was in: on its side, and empty but for the last ones. */
const CARTON: Prop = {
  id: 'flips.carton', solid: true, floor: 'card', seen: 120, plain: 34,
  draw(s) {
    const f = turned([0, 0.92, 0], 0, 0, Math.PI / 2 - 0.1), red: RGB = [0.92, 0.16, 0.2], pale: RGB = [1, 0.95, 0.84], n = s instanceof Distant ? 16 : 32
    // Striped, wider at its mouth, with waves cut into its rim.
    const way = (i: number): V3 => { const a = (i / n) * Math.PI * 2; return [0, 1, 2].map((q) => f.x[q]! * Math.cos(a) + f.z[q]! * Math.sin(a)) as unknown as V3 }
    const p = (i: number, h: number, inner = 0): V3 => { const a = (i / n) * Math.PI * 2, r = 0.72 + 0.3 * h - inner, up = h * 2.5 + (h === 1 ? 0.13 * Math.cos(a * 8) : 0); return atIn(f, [Math.cos(a) * r, up - 1.25, Math.sin(a) * r]) }
    for (let i = 0; i < n; i++) {
      const [a, b] = [way(i), way(i + 1)], c = Math.floor((i * 16) / n) % 2 ? red : pale
      patch(s, [p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)], [a, b, b, a], c, STUFF.paper)
      patch(s, [p(i, 0.02, 0.03), p(i + 1, 0.02, 0.03), p(i + 1, 1, 0.03), p(i, 1, 0.03)], [mul(a, -1), mul(b, -1), mul(b, -1), mul(a, -1)], mul(c, 0.62), STUFF.paper)
    }
    if (s instanceof Distant) return
    // Its bottom has a rim and a star; on either side and on top a label.
    lathe(s, f, [[-1.27, 0.72], [-1.27, 0.64], [-1.2, 0.62], [-1.2, 0.01]], pale, n, STUFF.paper, 'none')
    const label = (g: Frame, r: number, text: string | null): void => {
      lathe(s, { ...g, y: g.z, z: g.y }, [[0, r], [0.012, 0.01]], text ? pale : red, 24, STUFF.paper, 'none')
      if (text) write(s, at(g, [0, 0, 0.03]), text, { high: r * 0.95, middle: true, fat: 0.8, colour: red })
    }
    label({ o: atIn(f, [0, -1.19, 0]), x: f.z, y: f.x, z: mul(f.y, -1) }, 0.4, null)
    for (const out of [f.x, f.z, mul(f.z, -1)]) {
      const lean = 0.12, z: V3 = [0, 1, 2].map((q) => out[q]! * Math.cos(lean) - f.y[q]! * Math.sin(lean)) as unknown as V3, x: V3 = [0, 1, 2].map((q) => -(f.y[q]! * Math.cos(lean) + out[q]! * Math.sin(lean))) as unknown as V3
      label({ o: [0, 1, 2].map((q) => out[q]! * 0.905).map((v, q) => v + f.o[q]!) as unknown as V3, x, y: cross(z, x), z }, 0.56, 'POP')
    }
  },
}
export function setPopcorn(site: Site): void {
  pieces()
  site.actor(popcorn)
  // Where it has been dropped: what fell out last still lies before it.
  for (const [x, z, yaw] of [[170.4, -122.6, 2.5], [221.5, -195, 0.7]] as const) {
    site.put(CARTON, x, z, { yaw, abs: true, y: F })
    const roll = diceOf(`carton ${x}`)
    for (let i = 0; i < 15; i++) {
      const out = 1.2 + 2.4 * roll() ** 1.6, side = (roll() - 0.5) * (0.5 + out * 0.9)
      site.put(KINDS[i % 2]!, x - Math.cos(yaw) * out + Math.sin(yaw) * side, z + Math.sin(yaw) * out + Math.cos(yaw) * side, { abs: true, y: F + 0.1 + 0.2 * Math.max(0, 0.6 - (out - 1.2)) * roll(), yaw: roll() * 6, size: 0.8 + 0.5 * roll() })
    }
  }
}
