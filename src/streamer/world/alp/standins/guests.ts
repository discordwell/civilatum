import { ball, tube, turned, type Frame, type RGB, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { LiftPose } from '../../isle/pose'
import type { Site } from '../../types'
import { guest, type Guest } from '../guest'
import { ALP } from '../stuff'

// STAND-INS (job bells) for the small ones, whom `folk2` makes: a snail, a frog, a dormouse, as large as they will be and with what they want round their necks, so that one can take somebody home. Each goes as soon as there is a real one of the same name.

const at = (o: V3): Frame => turned(o, 0)
const eye = (s: Sink, o: V3, r: number): void => { ball(s, at(o), [r, r, r], [0.05, 0.04, 0.04], ALP.eye, 10); ball(s, at([o[0] + r * 0.6, o[1] + r * 0.5, o[2]]), [r * 0.3, r * 0.3, r * 0.3], [0.8, 0.8, 0.8], ALP.eye, 6) }
const roll = (points: readonly V3[], r: readonly number[]): Ring[] => points.map((o, i) => ({ o, x: [0, 1, 0], z: [0, 0, 1], rx: r[i]!, rz: r[i]! }))

const SLUG: RGB = [0.58, 0.46, 0.33], SHELL: RGB = [0.62, 0.38, 0.2]
function snail(s: Sink, p: LiftPose): void {
  const glad = p.does === 'rides' ? Math.min(1, Math.abs(p.v) / 8) : 0
  tube(s, roll([[-1, 0.1, 0], [-0.5, 0.2, 0], [0.2, 0.24, 0], [0.62, 0.5, 0], [0.85, 0.86, 0], [1.02, 0.98, 0]], [0.04, 0.2, 0.26, 0.23, 0.2, 0.08]), { c: SLUG, stuff: ALP.skin, segs: 14 })
  for (let i = 0; i < 26; i++) { const a = i * 0.52, k = Math.exp(-i * 0.075) * 0.52, r = 0.36 * Math.exp(-i * 0.075); for (const z of [-1, 1]) ball(s, at([-0.16 - Math.cos(a) * k * 0.62, 0.84 + Math.sin(a) * k * 0.62, z * (0.1 + (1 - k) * 0.12)]), [r, r, r * 0.7], [SHELL[0] * (0.8 + 0.2 * (i % 2)), SHELL[1] * (0.8 + 0.2 * (i % 2)), SHELL[2]], ALP.shell, 8) }
  for (const z of [-1, 1]) { const tip: V3 = [1.05 - glad * 0.7, 1.48 - glad * 0.32 + 0.05 * Math.sin(p.now * 2 + z), z * (0.2 + 0.06 * Math.sin(p.now * 1.3 + z))]; tube(s, roll([[0.92, 0.98, z * 0.08], tip], [0.05, 0.035]), { c: SLUG, stuff: ALP.skin, segs: 7 }); eye(s, tip, 0.1) }
}
const GREEN: RGB = [0.36, 0.5, 0.14]
function frog(s: Sink, p: LiftPose): void {
  const breath = 0.03 * Math.sin(p.now * 5)
  ball(s, turned([-0.1, 0.55, 0], 0, 0, 0.45), [0.78, 0.46, 0.55], GREEN, ALP.skin, 16); ball(s, at([0.42, 0.84, 0]), [0.46, 0.32, 0.46], GREEN, ALP.skin, 16); ball(s, at([0.5, 0.6 - breath, 0]), [0.34, 0.24 + breath, 0.36], [0.66, 0.66, 0.42], ALP.skin, 12)
  for (const z of [-1, 1]) { ball(s, at([0.42, 1.14, z * 0.27]), [0.17, 0.17, 0.15], GREEN, ALP.skin, 10); ball(s, at([0.47, 1.17, z * 0.32]), [0.125, 0.125, 0.12], [0.75, 0.56, 0.1], ALP.eye, 10); eye(s, [0.55, 1.18, z * 0.35], 0.065); ball(s, turned([-0.42, 0.34, z * 0.5], z * 0.3, 0, 0.5), [0.5, 0.2, 0.17], GREEN, ALP.skin, 10); tube(s, roll([[0.32, 0.45, z * 0.4], [0.44, 0.2, z * 0.5], [0.62, 0.05, z * 0.52]], [0.12, 0.08, 0.07]), { c: GREEN, stuff: ALP.skin, segs: 8 }) }
}
const FUR: RGB = [0.5, 0.39, 0.29]
function dormouse(s: Sink, p: LiftPose): void {
  const b = 0.03 * Math.sin(p.now * 1.6), hangs = p.lean * 0.6
  ball(s, turned([0, 0.72, 0], 0, 0, 0.1), [0.86, 0.68 + b, 0.7], FUR, ALP.fur, 18); ball(s, turned([0.66, 0.72 - Math.abs(hangs) * 0.2, hangs], 0, 0, -0.3), [0.46, 0.4, 0.42], FUR, ALP.fur, 14); ball(s, at([1.06, 0.6, hangs]), [0.09, 0.08, 0.09], [0.4, 0.2, 0.2], ALP.eye, 8)
  for (const z of [-1, 1]) { ball(s, at([0.6, 1.1, hangs + z * 0.3]), [0.06, 0.18, 0.17], FUR, ALP.fur, 10); ball(s, turned([0.94, 0.78, hangs + z * 0.27], z * -0.5), [0.02, 0.03, 0.11], [0.12, 0.08, 0.06], ALP.fur, 6) }
  tube(s, roll([[-0.8, 0.5, 0], [-0.75, 0.28, 0.6], [-0.1, 0.2, 0.95], [0.6, 0.26, 0.85]], [0.14, 0.19, 0.2, 0.08]), { c: [0.44, 0.34, 0.26], stuff: ALP.fur, segs: 10 })
}

type Rough = Omit<Guest, 'at' | 'to'>
const THEM: readonly (Rough & { at: readonly [number, number, number]; to: readonly [number, number] })[] = [
  { id: 'snail', wants: 'lettuce', tall: 1.55, weight: 1, neck: [0.86, 0.72, 0.2], draw: snail, at: [60, 111, 2.6], to: [150, 118] },
  { id: 'frog', wants: 'pond', tall: 1.35, weight: 1, neck: [0.66, 0.66, 0.36], slice: 0.36, draw: frog, at: [146, -150, 0.6], to: [196, -48] },
  { id: 'dormouse', wants: 'hollow', tall: 1.4, weight: 1.4, neck: [0.9, 0.5, 0.36], draw: dormouse, at: [-116, -168, 0], to: [-206, -40] },
]
/** Where they wait and where they want to be. */
export const LIVE: readonly (readonly [x: number, z: number])[] = THEM.flatMap((g) => [[g.at[0], g.at[1]], g.to] as const)
export function guests(site: Site): void {
  for (const g of THEM) {
    const [x, z] = g.to
    try { site.actor(guest({ ...g, to: [x, site.land(x, z), z] })) } catch { /* The real one is there already. */ }
  }
}
