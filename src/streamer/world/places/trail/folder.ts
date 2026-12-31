import { atIn, dice, hex, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, line, puff, sides } from '../../../roll/props/kit'
import { wagonWheel } from '../../../roll/props/trail'
import { STUFF, type Site } from '../../types'
import { at, tinted } from './bake'
import { cutout, type P2 } from '../plate/shape'
import { STREET } from './ground'
import { words } from './words'

// The place's folder is the oldest on the island (it is set up by places/ring/gates.ts), and one sees it: a corner has come off and is taped on
// again, somebody has put a mug down on it, it has been to the post twice, and what is in it looks out at the top.

/** Its own frame, and where its front sheet's face is; the door is 8 m wide and 6.7 high, the sheet 14.6 by 9. */
const FACE = 0.68, TILT = 0.075, HIGH = 9
const ink = hex(0x4a3550), stamp_ = hex(0xb0342c), tape = hex(0xf0dcae), coffee = hex(0xb9741c), bone = hex(0xfff1cd)

export function wornFolder(site: Site): void {
  const f = turned([STREET.x, site.land(STREET.x, STREET.z) || 0, STREET.z], 0.2)
  /** A point of its front, as one reads it: across to the right, and up. It leans over whoever comes. */
  const page = (x: number, y: number, turn = 0): Frame => at(at(f, [FACE + y * TILT, y, 0], Math.PI / 2, TILT), [x, 0, 0], 0, 0, turn)
  site.draw((s) => {
    const paper = (g: Frame, line_: readonly P2[], c: RGB, thick = 0.02): void => cutout(s, at(g, [0, 0, thick / 2], -Math.PI / 2), line_.map(([a, b]): P2 => [a, b]), { thick, front: c, back: c, edge: tinted(c, 0.85), stuff: STUFF.paper, side: STUFF.paper })
    const strip = (x: number, y: number, turn: number, long: number, wide = 0.42): void => paper(page(x, y, turn), [[-long / 2, -wide / 2], [long / 2, -wide / 2 + 0.03], [long / 2 - 0.09, 0], [long / 2, wide / 2], [-long / 2 + 0.05, wide / 2], [-long / 2 - 0.05, 0]], tape)
    // A torn corner, held by tape.
    strip(-6.1, 1.3, 0.7, 2.6)
    strip(-5.5, 2.3, -0.5, 1.9)
    strip(6.4, 7.2, 1.3, 2.2)
    // A round of coffee, not quite closed.
    for (let i = 0; i < 26; i++) {
      const [a, b] = [i * 0.215, (i + 1) * 0.215], w = 0.05 + 0.05 * Math.sin(i * 1.3) ** 2
      const P = (t: number, r: number): V3 => atIn(page(5.65, 2.7), [Math.cos(t) * r, Math.sin(t) * r, 0.012])
      s.quad(P(a, 1.02 - w), P(a, 1.02 + w), P(b, 1.02 + w), P(b, 1.02 - w), page(0, 0).z, tinted(coffee, 0.9 + (i % 3) * 0.08), STUFF.paper)
    }
    // Two stamps of the post, and what somebody wrote who had looked into it.
    const mark = (x: number, y: number, turn: number, text: string, wide: number, c: RGB): void => {
      const g = page(x, y, turn), h = 0.36, Q = (u: number, v: number): V3 => atIn(g, [u * wide, v * h, 0.008])
      s.quad(Q(-1, -1), Q(1, -1), Q(1, 1), Q(-1, 1), g.z, bone, STUFF.paper)
      for (const [ax, ay, w, k] of [[0, h, wide, 0.035], [0, -h, wide, 0.035], [-wide, 0, 0.035, h], [wide, 0, 0.035, h]] as const) {
        const P = (u: number, v: number): V3 => atIn(g, [ax + u * w, ay + v * k, 0.012])
        s.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), g.z, c, STUFF.paper)
      }
      words(s, at(g, [0, 0, 0.02]), text, { high: 0.46, colour: c, wide: wide * 1.8 })
    }
    mark(-5.6, 5.4, 0.16, 'RETURNED', 1.3, stamp_)
    mark(5.7, 5.3, -0.1, '1985', 0.8, ink)
    // What somebody has written is on a label of its own: ink on brown nobody could read as soon as that lay in the shade.
    const label = (g: Frame, wide: number, high: number, c: RGB): void => { const P = (u: number, v: number): V3 => atIn(g, [u * wide, v * high, -0.004]); s.quad(P(-1, -0.96), P(0.98, -1), P(1, 1), P(-0.99, 0.95), g.z, c, STUFF.paper) }
    label(page(-5.7, 3.9, 0.05), 1.5, 0.56, tape)
    words(s, page(-5.7, 3.9, 0.05), 'still smells of ox', { high: 0.34, colour: ink, wide: 2.6 })
    // And on its back, for whoever leaves: how often somebody has said so.
    const back = (x: number, y: number, turn = 0): Frame => at(at(f, [-0.735 - y * 0.02, y, 0], -Math.PI / 2, 0.02), [x, 0, 0], 0, 0, turn)
    label(back(-5.65, 5.2, 0.04), 1.6, 0.72, bone)
    label(back(5.6, 3.05, -0.05), 1.55, 0.82, tape)
    words(s, back(-5.65, 5.2, 0.04), 'leaving for good', { high: 0.46, colour: ink, wide: 2.7, lines: 2 })
    for (let k = 0; k < 14; k++) {
      const [five, one] = [Math.floor(k / 5), k % 5], x = -6.6 + five * 0.85 + one * 0.16, y = 3.7 - (five % 2) * 0.05
      const g = one === 4 ? back(-6.6 + five * 0.85 + 0.24, y, -1.15) : back(x, y, (dice(k) - 0.5) * 0.2), P = (u: number, v: number): V3 => atIn(g, [u, v, 0.012])
      s.quad(P(-0.03, -0.34), P(0.03, -0.34), P(0.03, 0.34), P(-0.03, 0.34), g.z, ink, STUFF.paper)
    }
    words(s, back(5.6, 3.05, -0.05), 'mind the ox', { high: 0.56, colour: stamp_, wide: 2.8 })
    for (const [x, y, turn, long] of [[5.9, 1.6, 0.6, 2.4], [5.3, 1.9, -0.9, 2], [-5.4, 1.5, 0.15, 2.6]] as const) {
      const g = back(x, y, turn), P = (u: number, v: number): V3 => atIn(g, [u * long / 2, v * 0.21, 0.014])
      s.quad(P(-1, -1), P(1, -0.9), P(1, 1), P(-1, 0.9), g.z, tape, STUFF.paper)
    }
    // A sticker: a daisy, half scratched off.
    for (let i = 0; i < 7; i++) paper(at(page(5.6, 0.95), [0, 0, 0.004 * i], 0, 0, i * 0.9), [[-0.13, 0.12], [0.13, 0.12], [0.17, 0.5], [0, 0.62], [-0.17, 0.5]], bone)
    lathe(s, at(page(5.6, 0.95), [0, 0, 0.03], 0, Math.PI / 2), [[0, 0.2], [0.03, 0.2]], hex(0xffbd17), 12, STUFF.paper)
  }, { seen: 130 })
  site.draw((s) => {
    // What looks out: a wheel, the horns of somebody who wanted to come along, and grass that has gone on growing.
    wagonWheel(s, at(f, [-0.1, HIGH + 0.65, -4.7], 0.1, 0.12))
    const g = at(f, [-0.15, HIGH + 0.5, 5.4], 0.25, 0, 0.1)
    for (const k of sides) {
      line(s, g, [0, 0.1, k * 0.35], [0.1, 0.5, k * 1.25], 0.17, bone, 7)
      lathe(s, at(at(g, [0.1, 0.48, k * 1.22]), [0, 0, 0], 0, k * 0.42), [[0, 0.165], [0.5, 0.12], [1.05, 0.02]], bone, 7)
    }
    puff(s, at(g, [0, 0, 0]), [0.3, 0.42, 0.55], hex(0x8a4a30), 9, STUFF.fur)
    for (let i = 0; i < 22; i++) {
      const z = 1 + ((i * 7) % 22) * 0.12, high = 0.7 + ((i * 5) % 7) * 0.13, o = atIn(f, [0.1 + (i % 3) * 0.12, HIGH - 0.5, z]), tip = atIn(f, [0.2 + (i % 4) * 0.16, HIGH - 0.4 + high, z + ((i % 5) - 2) * 0.14])
      s.quad([o[0], o[1], o[2] - 0.05], [o[0], o[1], o[2] + 0.05], tip, tip, f.x, tinted(hex(0xe9b34a), 0.8 + (i % 4) * 0.12), STUFF.leaves)
    }
  }, { seen: 320 })
}
