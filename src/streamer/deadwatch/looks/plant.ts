// The plant in the corner of the office. It has a pot, a ticket, and it is dead as well.
import { poseOf, type Ghoul } from '../bodies'
import type { Frame } from '../look'
import {
  Y, PI, add, cos, cross, glyph, ivory, max, mix, mul, offset, rgb, sat, sin, smooth, tar, unit, v, wood, Batch, type Parts, type V,
} from './kit'

const clay = rgb(0xb8623c)
const soil = rgb(0x33241c)
const leaves = [0x8d8447, 0xa8863c, 0x6f7f45, 0x9a6b34, 0x7d8a4c].map(rgb)
const stem = rgb(0x6b5a34)
const bud = rgb(0xa98a4e)

/** It has no feet: it goes in hops, pot and all. */
export function plant(b: Parts, g: Ghoul, f: Frame) {
  const t = f.now
  const p = poseOf(g, t, f.alpha)
  const killed = g.diedAt !== null
  const awake = g.ticket!.up === null ? 0 : smooth(sat((t - g.ticket!.up - 1.3) / .3))
  const walks = g.act === 'walk' && !f.waits
  const beat = g.gait * 2.6
  const hop = walks ? Math.abs(sin(beat)) : 0
  // Before it goes it shivers, once it is certain of the number.
  const shiver = killed ? 0 : (awake < 1 ? awake : 0) + sat(1 - (t - g.hitAt) / .3)
  const side = v(cos(g.yaw), 0, sin(g.yaw))
  const fwd = v(side.z, 0, -side.x)
  const fall = killed ? smooth(p.u) : 0
  const strike = g.act === 'swing' ? smooth(sat((p.u - .55) / .45)) - .5 * smooth(sat(p.u / .5)) * (1 - smooth(sat((p.u - .5) / .2))) : g.act === 'recover' ? 1 - smooth(p.u) : 0
  const tip = -1.45 * fall + .1 * strike + shiver * .04 * sin(t * 46)
  const up = add(mul(Y, cos(tip)), fwd, sin(tip))
  const front = add(mul(fwd, cos(tip)), Y, -sin(tip))
  const squash = walks ? 1 - .13 * max(0, 1 - hop * 4) : 1
  const o = add(v(p.feet.x, p.feet.y + hop * .2 + .28 * fall, p.feet.z), side, shiver * .02 * sin(t * 53))
  const at = (x: number, y: number, z: number) => offset(o, side, up, front, x, y * squash, z)
  Batch.light = .8 + .35 * awake
  b.soft.push(mul(side, 1.2 - .5 * hop), mul(fwd, 1.2 - .5 * hop), Y, v(p.feet.x, .016, p.feet.z), [fall, 0, 0], 1)
  b.taper.limb(at(0, .56, 0), at(0, .02, 0), .66, .66, side, clay)
  b.rod.limb(at(0, .47, 0), at(0, .6, 0), .72, .72, side, clay)
  b.rod.limb(at(0, .59, 0), at(0, .615, 0), .6, .6, side, soil)
  // The stem goes up to the bud, and the bud is where the head would be.
  const head = killed ? at(0, 1.78, .06) : p.head
  const knots: V[] = [at(0, .6, 0), at(.05, 1.02, -.05), at(-.04, 1.45, .02), head]
  for (let i = 0; i < 3; i++) b.rod.limb(knots[i], knots[i + 1], .085 - .014 * i, .085 - .014 * i, side, stem)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 + g.look * 6
    const from = i % 3 === 2 ? knots[1] : i % 3 ? knots[2] : add(knots[2], up, .2)
    const sway = .06 * sin(t * 1.3 + i) + (walks ? .22 * sin(beat * 2 + i) : 0) + shiver * .2 * sin(t * 40 + i)
    const out = add(add(mul(side, cos(a)), front, sin(a)), front, 1.1 * strike)
    const reach = .5 + .22 * ((i * .37) % 1) + .3 * max(0, strike)
    const c = leaves[i % leaves.length]
    // Up, over, and down: it has not been watered since the queue began.
    const bend = add(add(from, out, reach * .5), up, .24 + .25 * strike)
    const mid = add(add(from, out, reach * .95), up, .08 + sway + .3 * strike)
    const end = add(add(from, out, reach * 1.16), up, mix(-.34, .16, max(0, strike)) + sway)
    b.taper.limb(bend, from, .15, .03, Y, c)
    b.box.limb(bend, mid, .15, .026, Y, c)
    b.taper.limb(mid, end, .14, .026, Y, c)
  }
  const look = unit(add(v(f.eye.x - head.x, 0, f.eye.z - head.z), Y, .05))
  const across = cross(look, Y)
  const top = cross(across, look)
  const nod = add(mul(top, 1), look, awake ? .1 : .9)
  b.oval.push(mul(across, .3), mul(nod, .34), mul(look, -.28), head, bud)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 2 * PI
    const rim = add(add(head, across, .15 * cos(a)), top, .15 * sin(a) + .01)
    b.taper.limb(rim, add(add(rim, across, .1 * cos(a)), top, .1 * sin(a) - .07), .09, .03, look, leaves[i % 3])
  }
  if (awake || killed) for (const s of [-1, 1]) {
    const eye = add(add(add(head, across, s * .062), top, .035), look, .125)
    b.oval.push(mul(across, .085), mul(top, .085 * max(.1, awake)), mul(look, -.05), eye, tar, 9)
    if (!killed) b.oval.push(mul(across, .026), mul(top, .026), mul(look, -.03), add(eye, look, .026), [1.5, .85, .3], 4)
  }
  // Its ticket, on a stick in the pot.
  Batch.light = 1 + .1 * awake
  const card = at(.2, 1.02 + .1 * awake, .3)
  b.rod.limb(at(.18, .6, .2), card, .022, .022, side, wood)
  b.box.push(mul(side, .3), mul(up, .2), mul(front, .008), card, ivory)
  ;[...g.ticket!.no].forEach((ch, i) => b.card.push(mul(side, -.086), mul(up, .165), front, add(add(card, side, .088 * (1 - i)), front, .006), ivory, glyph(ch)))
  Batch.light = 1
}
