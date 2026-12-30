import { clamp, smooth, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { scale as SEWN } from '../../hats/millinery'
import { at, sized } from '../paint'
import { both } from './ox'

// Jack in his box: both of printed tin, his spring of wire, his nose of rubber. He has been wound up and has jumped out so often that the paint is off wherever the lid has hit it.
// The size and the shape of the hat of that name (hats/toys.ts), and as there his front is along +z.

type Bone = 'box' | 'lid' | 'crank' | 'head'
type Paint = 'blue' | 'star' | 'red' | 'gold' | 'inside' | 'face' | 'hair' | 'nose' | 'steel' | 'ink'
/** Metres to the edge of a star of five, less than nothing in it. */
const star = (x: number, y: number, r: number): number => {
  // The nearest of its five points lies on y; from there a straight side goes to the corner between two.
  const a = Math.abs((((Math.atan2(x, y) / (Math.PI * 2)) * 5 + 50.5) % 1) - 0.5) * (Math.PI * 2) / 5, l = Math.hypot(x, y), [u, v] = [l * Math.sin(a), l * Math.cos(a)]
  const [bx, by] = [0.45 * r * Math.sin(Math.PI / 5), 0.45 * r * Math.cos(Math.PI / 5) - r], k = Math.hypot(bx, by)
  return (u * -by + (v - r) * bx) / k
}
/** How near a point of a box is to one of its edges: 1 on it. */
export const edges = (p: V3, o: V3, half: V3, wide: number): number => {
  const [, b] = [0, 1, 2].map((i) => half[i]! - Math.abs(p[i]! - o[i]!)).sort((u, v) => u - v)
  return clamp(1 - b! / wide)
}
const BOX: V3 = [0, 0.32, 0], HALF: V3 = [0.48, 0.265, 0.44], LID: V3 = [0, 0.63, -0.44], CRANK: V3 = [-0.48, 0.306, 0], HEAD: V3 = [0, 1.05, 0.27]
/** From the middle of whichever side of the box a point is on, to one hand. */
const across = (p: V3): number => (Math.abs(p[0]) / HALF[0] > Math.abs(p[2]) / HALF[2] ? p[2] : p[0])
const RIM = (o: V3, half: V3, paint: Paint): Skin<Bone, Paint> => ({ stuff: 'tinplate', paint, bone: 'box', seam: (p) => p[1] - o[1], worn: (p) => 0.42 * edges(p, o, half, 0.04), soft: 0.02, lumps: [{ at: o, r: half, box: 0.016 }], cell: 0.75 })
const JACK = figure({
  id: 'jack', cell: 0.056, reach: 1.9, bones: { box: [0, 0, 0], lid: LID, crank: CRANK, head: HEAD },
  paints: { blue: 0x2374de, star: 0xffe04a, red: 0xef273a, gold: 0xffbd17, inside: 0x232a55, face: 0xfff5d7, hair: 0xff6882, nose: 0xef273a, steel: 0xb9c2cc, ink: 0x302035 },
  skins: [
    // A star on every side, and corners from which it has come off. It is not hollow: walls as thin as tin are thinner than any net, and black is as deep as one likes.
    { stuff: 'tinplate', paint: ['blue', 'star'], bone: 'box', cell: 0.8, soft: 0.02, worn: (p) => 0.55 * edges(p, BOX, HALF, 0.06),
      // Printed on it, and pressed: the star stands out, and round it a frame, as tin has it that is thin and must not bend.
      patch: (p) => star(across(p), p[1] - 0.336, 0.225), seam: (p) => both(star(across(p), p[1] - 0.336, 0.225), Math.max(Math.abs(across(p)) - 0.36, Math.abs(p[1] - 0.336) - 0.185)),
      lumps: [{ at: BOX, r: HALF, box: 0.018 }] },
    RIM([0, 0.063, 0], [0.524, 0.063, 0.488], 'red'),
    { ...RIM([0, 0.596, 0], [0.518, 0.05, 0.473], 'gold'), lumps: [{ at: [0, 0.596, 0], r: [0.518, 0.05, 0.473], box: 0.016 }, { at: [0, 0.6, 0], r: [0.405, 0.2, 0.365], box: 0.016, cut: true }] },
    { stuff: 'dark', paint: 'inside', bone: 'box', sheet: { at: [0, 0.592, 0], out: [0, 1, 0], up: [0, 0, -1], outline: [[-0.42, -0.38], [0.42, -0.38], [0.42, 0.38], [-0.42, 0.38]], thick: 0.012 } },
    // The lid leans forward over the spring.
    { stuff: 'tinplate', paint: 'red', bone: 'lid', aside: true, soft: 0.02, seam: (p) => Math.max(Math.abs(p[0]) - 0.4, Math.abs(p[1] - 1.05) - 0.33), worn: (p) => 0.6 * edges(p, [0, 1.05, -0.44], [0.5, 0.44, 0.055], 0.05), lumps: [{ at: [0, 1.05, -0.44], r: [0.5, 0.44, 0.045], box: 0.018 }] },
    { stuff: 'tinplate', paint: 'gold', bone: 'lid', aside: true, soft: 0.02, worn: (p) => 0.6 * edges(p, [0, 1.48, -0.44], [0.5, 0.05, 0.07], 0.04), lumps: [{ at: [0, 1.48, -0.44], r: [0.51, 0.042, 0.072], box: 0.03 }] },
    { stuff: 'wire', paint: 'steel', bone: 'box', near: 1, line: { path: (t) => [-0.4 + 0.8 * t, 0.645, -0.47], r: 0.026, steps: 2, sides: 8 } },
    // The spring: it goes from the bottom of the box to his neck, wherever that is.
    { stuff: 'wire', paint: 'steel', aside: true, hold: (p) => ['box', 'head', clamp((p[1] - 0.45) / 0.5)], line: { path: (t) => [0.13 * Math.sin(t * 40), 0.45 + 0.5 * t, 0.16 * t + 0.1 + 0.13 * Math.cos(t * 40)], r: 0.021, steps: 90, sides: 7 } },
    // His head is pressed out of two halves, and one sees where they meet.
    { stuff: 'tinplate', paint: 'face', bone: 'head', aside: true, soft: 0.05, cell: 0.75, seam: (p) => p[2] - HEAD[2] + 0.03, worn: (p) => 0.5 * clamp((p[1] - HEAD[1] - 0.17) / 0.06) + 0.32 * clamp((-0.1 - p[1] + HEAD[1]) / 0.1), lumps: [{ at: HEAD, r: [0.258, 0.242, 0.222] }] },
    ...[-1, 1].map((k): Skin<Bone, Paint> => ({ stuff: 'felt', paint: 'hair', bone: 'head', aside: true, soft: 0.03, cell: 0.7, rough: ([x, y, z]) => 0.012 * Math.sin(x * 50) * Math.sin(y * 47) * Math.sin(z * 53), lumps: [{ at: [HEAD[0] + 0.236 * k, HEAD[1] + 0.089, HEAD[2]], r: [0.104, 0.107, 0.101] }, { at: [HEAD[0] + 0.25 * k, HEAD[1] + 0.0, HEAD[2] - 0.03], r: 0.07 }] })),
    { stuff: 'rubber', paint: 'nose', bone: 'head', aside: true, lumps: [{ at: [HEAD[0], HEAD[1] - 0.004, HEAD[2] + 0.23], r: 0.095 }], cell: 0.7 },
    ...[-1, 1].map((k): Skin<Bone, Paint> => ({ stuff: 'eye', paint: 'face', bone: 'head', bead: { at: [HEAD[0] + 0.105 * k, HEAD[1] + 0.075, HEAD[2] + 0.165], r: [0.056, 0.066, 0.04], out: [0.32 * k, 0.05, 0.94] } })),
    { stuff: 'dark', paint: 'ink', bone: 'head', near: 1, line: { path: (t) => { const a = (t - 0.5) * 2.1; return [HEAD[0] + 0.155 * Math.sin(a), HEAD[1] - 0.075 - 0.065 * Math.cos(a), HEAD[2] + 0.208 * Math.cos(a * 0.72)] }, r: (t) => 0.016 * Math.sin(Math.PI * (0.12 + 0.76 * t)), steps: 12, sides: 6 } },
    { stuff: 'wire', paint: 'steel', bone: 'crank', aside: true, line: { path: (t) => (t < 0.45 ? [CRANK[0] - 0.22 * (t / 0.45), CRANK[1], 0] : [CRANK[0] - 0.22, CRANK[1] + 0.2 * ((t - 0.45) / 0.55), 0]), r: 0.03, steps: 14, sides: 8 } },
    { stuff: 'hard', paint: 'red', bone: 'crank', aside: true, cell: 0.7, soft: 0.02, worn: (p) => 0.7 * clamp((-0.8 - p[0]) / 0.05), lumps: [{ at: [CRANK[0] - 0.2, CRANK[1] + 0.2, 0], to: [CRANK[0] - 0.36, CRANK[1] + 0.2, 0], r: 0.055, thin: 0.066 }] },
  ],
})
/** How far he is out of his box at that moment, 0 to 1, when nobody says anything else: he jumps out, looks about, and is gone. */
const jumps = (a: number): number => smooth(a / 0.204) * smooth((1.87 - a) / 0.629)
/** `out`: how far he is out of it, 0 to 1; as the hat does it when left out. `turn`: how often his crank has been turned. */
export function jack(s: Sink, frame: Frame, t: number, { out, mien, look = 0 }: { out?: number; mien?: Mien; look?: number } = {}): void {
  // Every hat is sewn larger than it is worn (hats/millinery.ts).
  const f = sized(frame, SEWN), a = out === undefined ? (t + 0.26) % 2.6 : 0.9, up = out ?? jumps(a), y = 0.253 + up * (0.8 + 0.063 * Math.sin(16 * a))
  // Clear the lip before leaning forward so his nose never sticks through the side. He overshoots, as whatever hangs on a spring does.
  const over = out === undefined ? up * 0.16 * Math.exp(-a * 3.2) * Math.cos(a * 21) : 0, lean = 0.058 + smooth((y - 0.669) / 0.35) * 0.216
  const head = at(f, [0.07 * Math.sin(t * 9) * up, y + over, lean], look * up, 0.10 * Math.sin(t * 9 + 1) * up, 0.2 * Math.cos(t * 14) * up)
  // The lid is thrown back each time, and nods.
  const lid = at(f, LID, 0, 0.47 - 0.14 * Math.exp(-a * 4) * Math.abs(Math.sin(a * 12)))
  show(s, JACK, { box: f, lid, crank: at(f, CRANK, 0, t * 4), head }, mien)
}
