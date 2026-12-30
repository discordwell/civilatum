import { add, atIn, box, dice, hex, turned, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { cheese, spin } from '../../../roll/cheese'
import { block, lathe, line, sides, white } from '../../../roll/props/kit'
import { bit, type Lying } from '../../isle/bits'
import { INK, write } from '../../signs'
import { smalls } from '../../things/small'
import { screw } from '../../things/wear'
import { STUFF, type Prop, type Site } from '../../types'
import { JIB, NOTE } from './crew'

// What stands round the box: a shoe box for a garage, a ruler for a crane, two heaps of wheels that nobody but the crew can tell apart, and what is painted on the ground.

const CARD: RGB = [0.8, 0.58, 0.36], RULER: RGB = [0.95, 0.76, 0.36], YELLOW: RGB = [0.98, 0.78, 0.14], PENCIL: RGB = [0.16, 0.46, 0.78]
/** The shoe box: its middle on the ground, ahead and to the right; half its width, its height, half its depth. Its open side looks at the lane. */
const SHOES = { x: 13.4, z: 11, wide: 4.3, high: 4.4, deep: 2.5 } as const

/** A wheel nobody has rolled on yet. It has the same piece missing. */
const spare: Prop = {
  id: 'rally.spare', seen: 150, plain: 33,
  draw: (s) => cheese(s, spin(1.1)),
  far(s) {
    const n = 14, p = (i: number, r: number, z: number): V3 => { const a = 0.55 + (i / n) * 5.2; return [Math.cos(a) * r, Math.sin(a) * r, z] }
    for (let i = 0; i < n; i++) {
      const m = 0.55 + ((i + 0.5) / n) * 5.2, out: V3 = [Math.cos(m), Math.sin(m), 0]
      for (const z of [-0.48, 0.48]) {
        s.quad(p(i, 0.9, z), p(i + 1, 0.9, z), [0, 0, z], [0, 0, z], [0, 0, Math.sign(z)], [1, 0.72, 0.12], STUFF.matt)
        s.quad(p(i, 1, z), p(i + 1, 1, z), p(i + 1, 0.9, z), p(i, 0.9, z), [0, 0, Math.sign(z)], [0.82, 0.1, 0.1], STUFF.gloss)
      }
      s.quad(p(i, 1, -0.48), p(i + 1, 1, -0.48), p(i + 1, 1, 0.48), p(i, 1, 0.48), out, [1, 0.72, 0.12], STUFF.matt)
    }
  },
}

export function garage(site: Site, f: Frame): void {
  const on = (x: number, z: number, up = 0): V3 => { const [a, , b] = atIn(f, [x, 0, z]); return [a, site.land(a, b) + up, b] }
  paintBox(site, f)
  site.draw((s) => {
    const { x, z, wide, high, deep } = SHOES, floor = on(x, z)[1] - f.o[1] - 0.25
    const g = within(f, turned([x, floor, z], Math.PI / 2 + 0.55))
    // Three walls, a floor and a lid that has come open: it stands on its side, so the lid is a roof over the box. The frame's x looks at the lane.
    const wall = (o: V3, r: V3, c = CARD): void => block(s, within(g, turned(o, 0)), r, c, 0.03, STUFF.card)
    wall([-deep, high / 2, 0], [0.09, high / 2, wide], [0.72, 0.5, 0.3])
    for (const k of sides) wall([0, high / 2, k * wide], [deep, high / 2, 0.09])
    wall([0, 0.12, 0], [deep, 0.1, wide], [0.74, 0.53, 0.32])
    wall([0, high, 0], [deep, 0.09, wide + 0.1])
    block(s, within(g, turned([deep + 0.85, high + 0.24, 0], 0, 0, 0.27)), [0.95, 0.07, wide + 0.12], CARD, 0.03, STUFF.card)
    for (const [k, tilt] of [[-1, 0.9], [1, 1.15]] as const) block(s, within(within(g, turned([deep, high / 2 + 0.05, k * wide], -k * tilt)), turned([0.8, 0, 0], 0)), [0.8, high / 2 - 0.1, 0.07], CARD, 0.03, STUFF.card)
    // Its label, over the way in; and whose shoes they were.
    const sign = within(g, turned([deep + 0.9, high + 1.05, 0], 0, 0, 0.1))
    block(s, sign, [0.07, 0.95, 2.5], white, 0.04, STUFF.card)
    for (const k of sides) box(s, within(sign, turned([-0.12, -0.55, k * 1.8], 0)), [0.06, 0.95, 0.09], [0.6, 0.38, 0.22], STUFF.wood)
    write(s, face(sign, 0.09, 0.14), 'PIT', { high: 1.25, fat: 0.66, seed: 3, colour: hex(0xff6018) })
    write(s, face(within(g, turned([0, high / 2, wide + 0.1], -Math.PI / 2)), 0, 0.5), 'SHOES (left)', { high: 0.55, seed: 8, colour: INK })
    // A shelf at the back with what one needs: tins, a roll, a box.
    wall([-deep + 0.75, 2.1, 0], [0.7, 0.07, wide - 0.2], [0.87, 0.6, 0.32])
    for (const [i, k] of [-3.2, -2.2, 1.6, 2.7].entries()) lathe(s, within(g, turned([-deep + 0.8, 2.18, k], 0)), [[0, 0.42], [0.9 + i * 0.07, 0.42], [0.95 + i * 0.07, 0.36]], [hex(0x2374de), hex(0xef273a), hex(0x1dc471), hex(0xffbd17)][i]!, 14, STUFF.metal, 'top')
  }, { solid: true, floor: 'card', seen: 300 })
  {
    const { x, z } = SHOES, foot = on(x, z)[1] - f.o[1] - 0.25, g = within(f, turned([x, foot, z], Math.PI / 2 + 0.55))
    for (const [k, lean] of [[-1.5, 0.2], [-0.55, 0.24], [0.4, 0.28]] as const) {
      const w = within(g, turned([-0.3, 1.2, k], -Math.PI / 2 + 0.25, lean))
      site.put(spare, w.o[0], w.o[2], { y: w.o[1], abs: true, yaw: Math.atan2(-w.x[2], w.x[0]) })
    }
  }
  const label = (x: number, z: number, yaw: number, text: string, c: RGB): void => {
    const [a, y, b] = on(x, z)
    const g = within({ ...f, o: [a, y, b] }, turned([0, 0, 0], yaw))
    site.draw((s) => {
      box(s, within(g, turned([-0.07, 0.75, 0], 0)), [0.05, 0.85, 0.07], [0.62, 0.4, 0.24], STUFF.wood)
      block(s, within(g, turned([0, 1.5, 0], 0, 0, 0.12)), [0.05, 0.42, 1.05], white, 0.03, STUFF.card)
      write(s, face(within(g, turned([0, 1.5, 0], 0, 0, 0.12)), 0.06, 0), text, { high: 0.52, colour: c, seed: x })
    }, { seen: 160 })
  }
  label(-2.6, 7.2, 1.9, 'NEW', hex(0x1d9a58))
  label(10.2, -5.6, 2.4, 'USED', hex(0xd8202f))
  crane(site, f, on)
  // Something to drink, stacked.
  for (const [x, z, up, yaw] of [[5.2, 8.6, 0, 0.4], [6.4, 9, 0, 1.9], [5.8, 8.8, 2.16, 1.1]] as const) { const [a, y, b] = on(x, z); site.put(smalls.can!, a, b, { y: y + up, abs: true, yaw }) }
  // The pad on which they write how long it took.
  const [a, y, b] = on(-5.4, 7.3)
  site.draw((s) => {
    const n = within(f, NOTE)
    for (let i = 0; i < 5; i++) block(s, within(n, turned([-0.09 - i * 0.05, dice(i) * 0.04, dice(i + 3) * 0.05], 0)), [0.022, 1.25, 1.35], i ? [0.97, 0.83, 0.25] : [1, 0.9, 0.36], 0.01, STUFF.paper)
    for (const k of sides) line(s, { ...f, o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [a + f.z[0] * k * 0.4 + f.x[0] * k, y - 0.1, b + f.z[2] * k * 0.4 + f.x[2] * k], atIn(n, [-0.35, 1, k * 0.8]), 0.075, k > 0 ? PENCIL : YELLOW, 6, STUFF.wood)
  }, { seen: 160 })
  const heap: readonly Lying[] = [['screw', 0, 0], ['screw', 0.8, 0.5], ['nut' as never, 0.3, 1], ['ringPull', -0.7, 0.8], ['elasticBand', 1.6, 1.2]]
  for (const [name, dx, dz] of heap) if (name !== ('nut' as never)) { const p = on(3.1 + dx, 6 + dz); bit(site, name, p[0], p[2]) }
  for (const [name, x, z] of [['match', 6.8, 4.6], ['penLid', -6.4, 4.7], ['noteWhy', -7.6, 6.2], ['crushedCan', 8.6, 5.6], ['cheeseCrumb', 7.4, -4.5], ['cheeseCrumb', 9.6, -4.9]] as const) { const p = on(x, z); bit(site, name, p[0], p[2]) }
}
/** To write on: the face of something that looks along its x. */
const face = (g: Frame, out: number, up: number): Frame => ({ o: atIn(g, [out + 0.012, up, 0]), x: [-g.z[0], -g.z[1], -g.z[2]], y: g.y, z: g.x })

/** A ruler, held between two pencils by what there was: an elastic band, a peg, tape. */
function crane(site: Site, f: Frame, on: (x: number, z: number, up?: number) => V3): void {
  const foot = on(-4.5, 5.1), base: V3 = [-4.5, foot[1] - f.o[1], 5.1]
  site.draw((s) => {
    for (const k of sides) {
      const from: V3 = [base[0] + k * 0.75, base[1] - 0.2, base[2] - k * 0.75], to: V3 = [base[0] - k * 0.12, 7.35, base[2] + k * 0.12]
      line(s, f, from, to, 0.13, k > 0 ? PENCIL : hex(0xd8432f), 6, STUFF.wood)
      line(s, f, to, [to[0] - k * 0.05, 7.72, to[2] + k * 0.05], 0.13, [0.93, 0.74, 0.5], 6, STUFF.wood)
    }
    const d: V3 = [JIB[0] - base[0], JIB[1] - 6.75, JIB[2] - base[2]], long = Math.hypot(...d), yaw = Math.atan2(-d[2], d[0]), rise = Math.asin(d[1] / long)
    const g = within(f, turned([base[0], 6.75, base[2]], yaw, 0, rise))
    block(s, within(g, turned([long / 2 - 0.7, 0.16, 0], 0)), [long / 2 + 0.95, 0.045, 0.42], RULER, 0.02, STUFF.wood)
    // Its lines, a centimetre apart, and every fifth one longer.
    for (let i = 0; i * 0.167 < long + 1.4; i++) box(s, within(g, turned([-1.4 + i * 0.167, 0.112, i % 5 ? -0.32 : -0.26], 0)), [0.009, 0.004, i % 5 ? 0.09 : 0.15], INK, STUFF.flat)
    for (const k of [0.1, 0.32, -0.12]) block(s, within(g, turned([k * 0.7, 0.16, 0], 0.2 * k)), [0.055, 0.09, 0.5], hex(0xe85a9c), 0.03, STUFF.rubber)
    lathe(s, within(g, turned([long - 0.05, 0.02, 0], 0, Math.PI / 2)), [[-0.12, 0.16], [0.12, 0.16]], hex(0xef273a), 14, STUFF.gloss, 'both')
    screw(s, within(g, turned([long - 0.05, 0.03, 0], 0)), 0, 0, 0.05)
  }, { solid: true, floor: 'wood', seen: 260 })
}

/** On the ground: the box itself, hatched at its edges, PIT, and the black lines everybody has left who was thrown out of it. */
function paintBox(site: Site, f: Frame): void {
  site.draw((s) => {
    const quad = (pts: readonly (readonly [number, number])[], c: RGB, up: number, stuff: number = STUFF.matt): void => {
      const p = pts.map(([x, z]): V3 => { const [a, , b] = atIn(f, [x, 0, z]); return [a, site.land(a, b) + up, b] })
      s.quad(p[0]!, p[1]!, p[2]!, p[3]!, [0, 1, 0], c, stuff)
    }
    const strip = (x0: number, z0: number, x1: number, z1: number, wide: number, c: RGB, up = 0.055): void => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1)), l = Math.hypot(x1 - x0, z1 - z0), [ax, az] = [(-(z1 - z0) / l) * wide, ((x1 - x0) / l) * wide]
      for (let i = 0; i < n; i++) {
        const [u, v] = [i / n, (i + 1) / n], a = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u] as const, b = [x0 + (x1 - x0) * v, z0 + (z1 - z0) * v] as const
        quad([[a[0] - ax, a[1] - az], [a[0] + ax, a[1] + az], [b[0] + ax, b[1] + az], [b[0] - ax, b[1] - az]], c, up)
      }
    }
    const [L, W] = [3, 2.35]
    for (const z of [-W, W]) strip(-L, z, L, z, 0.11, YELLOW)
    strip(L, -W, L, W, 0.11, YELLOW)
    strip(-L, -W, -L, W, 0.11, YELLOW)
    strip(0, -1.1, 0, 1.1, 0.07, white)
    for (let i = 0; i < 6; i++) strip(-L + i * 1.02, W + 0.15, -L + i * 1.02 + 0.8, W + 1.0, 0.1, YELLOW)
    // Rubber and cheese: how they have left.
    for (const [z, x1, c, k] of [[0.18, 9.5, [0.11, 0.1, 0.14], 0.17], [-0.24, 7.2, [0.13, 0.12, 0.16], 0.14], [0.04, 12, [0.5, 0.34, 0.12], 0.08]] as const) strip(0.4, z, x1, z * 2.6, k, c, 0.048)
    for (const [x, text, high] of [[-5.6, 'PIT', 1.9], [-9.2, 'SLOW', 1.3]] as const) {
      const [a, , b] = atIn(f, [x, 0, 0]), y = site.land(a, b)
      write(s, { o: [a, y + 0.09, b], x: f.z, y: f.x, z: [0, 1, 0] }, text, { high, colour: white, fat: 0.6, wobble: 0.5, seed: x })
    }
  }, { seen: 220, flat: true })
}
void add
export type { Sink }
