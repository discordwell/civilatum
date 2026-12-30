import { at, block, box, gold, hex, line, piece, puff, sides, sized, type Frame, type Sink } from './paint'
import { chair, hammer, knitting, sign } from './beach'
import type { Live } from './craft/alive'
import { poseOf, type FamilyPose } from './doll'
import { knitted } from './figures/granny'
import { swimRing } from './figures/seaside'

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
  /** She sees somebody, and blinks (craft/alive.ts). */
  live?: Live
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
  const stands = poseOf(base, pose), { chest, limbs: [left_, right_], right } = stands
  const talk = Math.max(pose.talk ?? 0, pose.scream ?? 0)
  const low = [right_!, left_!] as const
  // As the passenger, a little smaller; and her head is larger than her years would have it.
  const head = knitted(s, {
    body: sized(at(chest, [0, 0.045, 0]), 0.72), head: sized(stands.head, 0.86), thick: 0.78,
    hands: [low[0].hand.o, low[1].hand.o], hips: [low[0].thigh.o, low[1].thigh.o],
    knees: [low[0].knee.o, low[1].knee.o], feet: [at(low[0].foot, [0, 0.07, 0]), at(low[1].foot, [0, 0.07, 0])],
    mien: { shut: pose.sleep, open: talk, wide: pose.scream, smile: pose.scream ? -0.3 : 0.85, brow: pose.scream ? 1 : p.hammer != null ? -1 : 0.25 },
    live: p.live,
  })
  if (p.ring) swimRing(s, sized(at(chest, [0, 0.101, 0]), 0.9))
  if (p.knit != null) knitting(s, chest, p.knit)
  if (p.hammer != null) {
    sign(s, at(f, [1.742, -0.059 * p.hammer, 0.567], -0.417))
    hammer(s, at({ ...f, o: right.o }, [0, 0, 0], 0, 0, 0.636 - 1.784 * p.hammer))
  }
  const handbag = at({ ...chest, o: right.o }, [0, 0, 0], -0.688, -0.378, (p.swing ?? 0) * 2.137)
  if (p.swing != null) bag(s, handbag)
  return { ...stands, crown: at(sized(head, 1 / 0.86), [-0.186, 0.953, 0]), handbag }
}
