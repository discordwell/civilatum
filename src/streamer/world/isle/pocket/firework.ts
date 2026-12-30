import { add, atIn, hex, mix3, mul, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, lathe, line, puff, tau, tri, white } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { STUFF, type Shot, type Sink, type State } from '../../types'
import { bang } from './bangs'
import { ways, type Kind } from './kind'

// Five rockets in one bundle, tied round. One goes off each time the gap is at the bottom, and pushes; with the last the rest of it
// is out of there and up, and goes off over him.

export const PUSHES = 5
/** What each gives him, in metres a second, and how fast he may get by it. */
const PUSH = 4.2, FAST = 1.45
/** Ticks a flame is there. */
const BURNS = 16

const paints: readonly RGB[] = [hex(0xe8233b), hex(0x1f6fe0), hex(0xf7b500), hex(0x18a35b), hex(0x8b43c9)]
/** Where each lies in the bundle: out of the gap, and along the axle. */
const LIES = [[0.94, -0.33], [0.94, 0], [0.94, 0.33], [0.68, -0.17], [0.68, 0.17]] as const

export const firework: Kind = {
  id: 'firework', says: 'fizz', foot: 0.52, mid: 0.85,
  rim: [[-0.62, 1.04], [0.62, 1.04]],
  comes(g, s, _w, r) {
    g.n = 0
    say(s, 'fuse', 2, r.at)
  },
  rides(_g, _s, _w, _r, c) {
    c.fast = FAST
  },
  round(g, s, w, r) {
    g.n++
    g.tick = s.tick
    const { ahead } = ways(r)
    r.v += PUSH * Math.sign(r.v || 1) * clamp(1.5 - Math.abs(r.v) / 26, 0.35, 1)
    // In the air it pushes from below: he goes up on it.
    if (r.air) r.vy = Math.max(r.vy, 0) * 0.5 + 5.5
    say(s, g.n < PUSHES ? 'rocket' : 'rocketLast', g.n < PUSHES ? 2 : 4, r.at, g.n / PUSHES)
    if (g.n < PUSHES) return
    bang(s, w, add(add(r.at, ahead, -4), [0, 13, 0]), r.at)
    s.gifts!.in = null
    s.gifts!.away[g.home] = s.tick + 1500
  },
  draw(sink, f, m) {
    const used = m.g.kind === 'firework' && m.stuck ? m.g.n : 0
    LIES.forEach(([y, z], i) => {
      if (m.stuck && i < used - 1) return
      const g = at(f, [0, y, z], 0, 0, Math.PI / 2)
      if (i !== used - 1) rocket(sink, g, paints[i]!)
    })
    strap(sink, f)
    // The one that has just gone off burns to where he comes from.
    const age = m.s.tick - m.g.tick
    if (m.stuck && used && age < BURNS) flame(sink, at(f, [0.5, 0.86, 0], 0, 0, -Math.PI / 2 - 0.25), 1 - age / BURNS, m.t, m.shot)
    sparks(sink, atIn(f, [0.62, 1.0, 0.1]), m)
  },
  lies(sink, f, m) {
    // Its five sticks in the ground, and they point at the sky.
    const lean = 0.09 * Math.sin(m.t * 2) + 0.12 * m.glad * Math.sin(m.t * 23)
    const g = at(f, [0, 0.1, 0], 0, 0, lean)
    for (let i = 0; i < 5; i++) {
      const a = (i / 4) * tau
      const r = at(g, i === 4 ? [0, 0.98, 0] : [Math.cos(a) * 0.29, 0.86, Math.sin(a) * 0.29], 0, 0, 0)
      rocket(sink, r, paints[i]!)
      line(sink, r, [0.1, -0.5, 0], [0.1, -0.95, 0], 0.03, wood, 5)
    }
    for (const y of [0.62, 1.1]) lathe(sink, at(g, [0, y, 0]), [[-0.05, 0.44], [0.05, 0.44]], tape, 18, 0, 'none')
    sparks(sink, atIn(g, [0.42, 0.24, 0.2]), m)
  },
}
const wood = hex(0xd8a46a), tape = hex(0xf4ead2)

/** One rocket along y, its nose up. */
function rocket(s: Sink, f: Frame, c: RGB): void {
  lathe(s, f, [[-0.46, 0.07, wood], [-0.44, 0.135, c], [-0.2, 0.14, white], [-0.14, 0.14, c], [0.2, 0.14, white], [0.25, 0.14, c], [0.32, 0.2, c], [0.66, 0.001]], c, 14, 1, 'none')
  lathe(s, f, [[-0.46, 0.001], [-0.46, 0.09]], hex(0x2b2433), 10, 0, 'none')
}
function strap(s: Sink, f: Frame): void {
  for (const x of [-0.2, 0.2]) {
    const g = at(f, [x, 0.83, 0], 0, 0, Math.PI / 2)
    lathe(s, { ...g, z: mul(g.z, 1.62) }, [[-0.05, 0.3], [0.05, 0.3]], tape, 20, 0, 'none')
  }
}

/** Fire out of it along y. */
export function flame(s: Sink, f: Frame, u: number, t: number, _shot?: Shot): void {
  const long = (1.5 + 0.35 * Math.sin(t * 71)) * (0.35 + 0.65 * u), wide = 0.24 + 0.24 * u
  for (const [k, c] of [[1, hex(0xff6a1c)], [0.72, hex(0xffb52b)], [0.42, hex(0xfff3b8)]] as const)
    lathe(s, f, [[0, wide * 0.5 * k], [long * 0.22 * k, wide * k], [long * 0.6 * k, wide * 0.62 * k], [long * k, 0.001]], c, 10, STUFF.glow, 'none')
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + t * 9, d = 0.35 + ((i * 0.37 + t * 3.1) % 1) * long * 1.1
    puff(s, at(f, [Math.cos(a) * wide * 1.1, d, Math.sin(a) * wide * 1.1]), [0.05, 0.05, 0.05], i % 2 ? gold : white, 5, STUFF.glow)
  }
}

/** A fuse that spits: short lines of light, new ones all the time. */
function sparks(s: Sink, o: V3, m: { t: number; s: State; glad: number }): void {
  const beat = Math.floor(m.t * 30)
  for (let i = 0; i < 9; i++) {
    const r = (k: number): number => { const v = Math.sin(i * 91.7 + k * 47.3 + beat * 13.1) * 43758.5; return v - Math.floor(v) }
    const d: V3 = [r(1) - 0.5, r(2) - 0.3, r(3) - 0.5]
    const l = (0.35 + 0.5 * r(4)) / (Math.hypot(...d) || 1)
    const a = add(o, d, l * 0.25), b = add(o, d, l)
    const side: V3 = [d[1] * 0.06, -d[0] * 0.06, d[2] * 0.06]
    tri(s, add(a, side), add(a, side, -1), b, [0, 1, 0], mix3(gold, white, r(5)), STUFF.glow)
    tri(s, add(a, [0, 0.02, 0.02]), add(a, [0, -0.02, -0.02]), b, [0, 1, 0], white, STUFF.glow)
  }
  puff(s, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.07, 0.07, 0.07], white, 6, STUFF.glow)
}
