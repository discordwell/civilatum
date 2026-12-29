import { at, block, box, gold, halfPi, hex, ink, lathe, line, piece, pink, puff, sides, violet, white, type Frame, type Sink } from './paint'
import { chair, hammer, knitting, ring, sign } from './beach'
import { doll, type FamilyPose } from './doll'

const silver = hex(0xcfd5f1)
const bag = piece((s, f) => {
  const leather = hex(0xae2052)
  for (const k of sides) line(s, f, [0, 0, 0], [0.255 * k, -0.39, 0], 0.054, leather)
  block(s, at(f, [0, -0.649, 0]), [0.489, 0.32, 0.196], leather, 0.166)
  box(s, at(f, [0, -0.376, 0]), [0.392, 0.056, 0.174], gold)
  for (const k of sides) puff(s, at(f, [0, -0.479, k * 0.185]), [0.112, 0.091, 0.054], gold)
})
export interface GrandmaPose extends FamilyPose {
  swing?: number
  chair?: number
  ring?: number
  hammer?: number
  backwards?: number
}
export function grandma(s: Sink, f: Frame, p: GrandmaPose = {}) {
  let base = f
  let pose = { ...p }
  if (p.backwards) {
    base = at(f, [0, 0, 0], Math.PI)
    pose.sit = 1
  }
  if (p.chair) {
    chair(s, f)
    base = at(f, [0.14, 0.723, 0])
    pose = { ...pose, sit: 1, sleep: p.sleep ?? 1, recline: 0.588 }
  }
  if (p.swing != null) pose = { ...pose, point: 0.65 + 0.413 * p.swing, reach: -1.072 }
  if (p.hammer != null) pose = { ...pose, point: 1.284 - p.hammer * 0.534 }
  const dollPose = doll(s, base, pose, violet, silver)
  const { chest, head, right } = dollPose
  if (p.ring) ring(s, at(chest, [0, 0.101, 0]), p.ring)
  if (p.knit != null) knitting(s, chest, p.knit)
  if (p.hammer != null) {
    sign(s, at(f, [1.742, -0.059 * p.hammer, 0.567], -0.417))
    hammer(s, at({ ...f, o: right.o }, [0, 0, 0], 0, 0, 0.636 - 1.784 * p.hammer))
  }
  const handbag = at({ ...chest, o: right.o }, [0, 0, 0], -0.688, -0.378, (p.swing ?? 0) * 2.137)
  if (p.swing != null) bag(s, handbag)
  puff(s, at(head, [-0.276, 0.727, 0]), [0.319, 0.299, 0.333], silver, p.far ? 5 : 9)
  if (!p.far) {
    lathe(s, at(head, [-0.276, 0.587, 0]), [[0, 0.326], [0.094, 0.323]], pink, 10)
    for (const k of sides) {
      const frames = at(head, [0.534, -0.012 - 0.089 * (p.talk ?? 0), k * 0.239], -0.387 * k, 0, -halfPi)
      lathe(s, frames, [[0, 0.239], [0.074, 0.239], [0.074, 0.188], [0, 0.188]], ink, 11, 0, 'loop')
      puff(s, at(head, [0.054, -0.253, k * 0.59]), [0.076, 0.11, 0.084], gold, 6, 1)
    }
    for (let j = -2; j <= 2; j++)
      puff(s, at(chest, [0.39 - j * j * 0.029, 0.37 + j * j * 0.033, j * 0.118]),
        [0.075, 0.071, 0.072], white, 5)
  }
  return { ...dollPose, crown: at(head, [-0.186, 0.953, 0]), handbag }
}
