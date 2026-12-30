import { clamp, hex, lerp, mix3, Sink, smooth, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { blot, drawnAlong, lamina, moved, net, paint, placed, printed, ring, scribbled, rounded, smoothLine, TAU, turnedOn, worn, type P2 } from './form'
import { boxes, laid, small } from './made'

// The only one on the island. It lies on its back.

const shell = hex(0xb9b3a5), belly = hex(0x8f8a80)
const HALF = 0.95
/** Half its width at x, from its tail end (-1) to where the buttons are (1): a waist where the thumb was. */
const wide = (u: number): number => 0.52 * (1 - Math.abs(u) ** 3.4) ** (1 / 2.6) * (1 - 0.07 * Math.exp(-(((u - 0.15) / 0.4) ** 2)))
const high = (u: number): number => 0.6 * (1 - Math.abs(u * 0.985) ** 2.6) ** 0.62 * (1 - 0.2 * smooth((u + 0.1) / 1.1))
/** Built as it stands on a desk, its foot at 0; then it is turned over. */
function build(s: Sink, far: boolean): void {
  const nu = far ? 10 : 24, nv = far ? 7 : 14
  const old = worn(shell, { under: hex(0xd6cfbd), dirt: hex(0x4f4335), dirty: 0.9, blots: 0.09, size: 0.35, dust: 0.03 })
  const split = 0.018, at = (u: number, v: number): V3 => {
    // From tip to tip, closer together where it turns; and from one foot over the back to the other.
    const x = -Math.cos(u * Math.PI), a = v * Math.PI, w = wide(x), h = high(x)
    const flat = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72, up = Math.sin(a) ** 0.72
    return [x * HALF, 0.05 + h * up, w * flat]
  }
  const back = net(nu, nv, at)
  // The groove between its buttons, and the one across behind them.
  const paintShell = (p: V3, n: V3, deep: number): RGB => {
    let c = old(p, n, deep)
    const x = p[0], seam = Math.max(x > 0.02 ? 1 - Math.abs(p[2]) / split : 0, 1 - Math.abs(x - 0.02 + p[2] * p[2] * 0.3) / split)
    if (p[1] > 0.2 && seam > 0) c = mix3(c, hex(0x2b2620), 0.85)
    // Where the palm lay it shines and is a little yellow.
    return mix3(c, hex(0xc9ad74), 0.22 * smooth((0.35 - Math.abs(x + 0.35)) / 0.35) * clamp(n[1]))
  }
  paint(s, back, paintShell, { stuff: STUFF.gloss, soft: 70 })
  if (!far) {
    // Wheel, half in its slot.
    const wheel = drawnAlong([[0.52, 0.42, -0.045], [0.52, 0.42, 0.045]], Array.from({ length: 22 }, (_, i): P2 => [Math.cos(i / 22 * TAU) * (i % 2 ? 0.14 : 0.152), Math.sin(i / 22 * TAU) * (i % 2 ? 0.14 : 0.152)]))
    paint(s, wheel, worn(hex(0x3b3a3d), { under: hex(0x6b6660) }), { soft: 30 })
  }
  // What one never sees: the plate below, let in by a hair, with a soft edge.
  const line: P2[] = Array.from({ length: far ? 16 : 32 }, (_, i) => {
    const a = i / (far ? 16 : 32) * TAU, x = Math.cos(a)
    return [x * (HALF - 0.022), Math.sign(Math.sin(a)) * Math.max(0, wide(clamp(x, -0.9999, 0.9999)) - 0.012)] as const
  }).filter(([, z], i, all) => i === 0 || Math.abs(z - all[i - 1]![1]) + Math.abs(all[i]![0] - all[i - 1]![0]) > 0.004)
  const under = worn(belly, { under: hex(0xaaa394), rubbed: 0.5, dirt: hex(0x4b4034), dirty: 0.2, blots: 0.12, size: 0.3, dust: 0 })
  const eye: P2[] = rounded(0.075, 0.055, 0.03, 3).map(([x, y]) => [x + 0.1, y] as const)
  paint(s, moved(lamina(line, { thick: 0.09, soft: far ? 0 : 0.03, steps: 2, holes: far ? [] : [eye] }), ([x, y, z]) => [x, y + 0.045, z]), under, { stuff: STUFF.gloss, soft: 45 })
  if (far) {
    for (const [x, wide_, long, c] of [[0.72, 0.07, 0.26, 0x35322f], [-0.74, 0.07, 0.24, 0x35322f], [-0.4, 0.17, 0.29, 0xc9c2ae], [0.1, 0.07, 0.05, 0x241d1c]] as const) paint(s, moved(lamina([[-wide_, -long], [wide_, -long], [wide_, long], [-wide_, long]], { thick: 0.01 }), ([a, b, z]) => [a + x, b - 0.012, z]), hex(c))
    const below = (x: number, y: number) => ({ o: [-0.4 - y, -0.022, x] as V3, x: [0, 0, 1] as V3, y: [-1, 0, 0] as V3, z: [0, -1, 0] as V3 })
    printed(s, (x, y) => below(x, y - 0.085), 'MOUSE', { high: 0.085, fat: 0.7, wobble: 0.15, lift: 0.006, colour: hex(0x3b352f), seed: 2, far: 1 })
    scribbled(s, (x, y) => below(x, y + 0.05), 'made on earth\nthis side down', { high: 0.042, colour: hex(0x7a7264) })
    return
  }
  // Its feet: worn through on the side it was pushed.
  for (const [x, turn, seed] of [[0.7, 0, 1], [-0.72, Math.PI, 2]] as const) {
    const bow: P2[] = [...Array.from({ length: 9 }, (_, i): P2 => [0.09 * Math.cos((i / 8 - 0.5) * 2.4) - 0.02, 0.3 * Math.sin((i / 8 - 0.5) * 2.4)]), ...Array.from({ length: 9 }, (_, i): P2 => [0.09 * Math.cos((0.5 - i / 8) * 2.4) - 0.1, 0.27 * Math.sin((0.5 - i / 8) * 2.4)])]
    paint(s, placed(lamina(bow, { thick: 0.024, soft: 0.01, steps: 1 }), { ...turned([x, -0.006, 0], turn) }), (p, n, deep) => mix3(worn(hex(0x35322f), { under: hex(0x8f887c), rubbed: 1.4, seed })(p, n, deep), hex(0xa39a88), 0.7 * smooth((blot(p, 0.11, seed) - 0.5) / 0.2)), { stuff: STUFF.cloth, soft: 40 })
  }
  // The dead lamp, down in its hole behind a lens.
  paint(s, turnedDown(turnedOn([[0, 0], [0, 0.11], [0.012, 0.1]], 14), [0.1, 0.082, 0]), hex(0x241d1c))
  paint(s, turnedDown(turnedOn([[0, 0.04], [0.018, 0.034], [0.03, 0.02], [0.034, 0]], 12), [0.13, 0.08, 0]), hex(0x7d2a26), { stuff: STUFF.glass, soft: 70 })
  // A screw, and its label.
  paint(s, turnedDown(turnedOn([[0, 0.055], [0.006, 0.05], [0.002, 0.012], [0, 0]], 12), [-0.12, 0.002, 0]), worn(hex(0x5f625f)), { stuff: STUFF.metal, soft: 40 })
  const tag = lamina(rounded(0.17, 0.29, 0.03, 3), { thick: 0.008, fine: 0.16 })
  paint(s, placed(moved(tag, ([x, y, z]) => [x, y + (x > 0.1 && z > 0.18 ? 0.06 * smooth((x + z - 0.3) / 0.16) : 0), z]), turned([-0.4, -0.004, 0], 0, 0, Math.PI)), worn(hex(0xc9c2ae), { dirt: hex(0x6a5a44), blots: 0.16, size: 0.15 }), { stuff: STUFF.paper })
  const page = (x: number, y: number) => ({ o: [-0.4 - y, -0.009, x] as V3, x: [0, 0, 1] as V3, y: [-1, 0, 0] as V3, z: [0, -1, 0] as V3 })
  const ink = hex(0x3b352f)
  printed(s, (x, y) => page(x, y - 0.085), 'MOUSE', { high: 0.085, fat: 0.7, wobble: 0.15, lift: 0.004, colour: ink, seed: 2 })
  printed(s, (x, y) => page(x, y + 0.05), 'made on earth\nthis side down', { high: 0.042, fat: 0.55, wobble: 0.15, lift: 0.004, colour: ink, seed: 5, far: 1 })
}
const turnedDown = (f: ReturnType<typeof turnedOn>, at: V3) => placed(f, turned(at, 0, 0, Math.PI))
function drawMouse(s: Sink, far: boolean): void {
  const part = new Sink()
  build(part, far)
  // It rolls on its round back and has come to rest to one side.
  const f = turned([0, 0, 0], 0, 0.17, Math.PI + 0.05), up = new Sink()
  laid(up, part, f)
  laid(s, up, turned([0, 0, 0], 0))
  // The cable leaves it where its nose is, lies down, and curls like a tail.
  const nose: V3 = [-0.93, 0.43, 0.02]
  const line = smoothLine([nose, [-1.05, 0.4, 0.03], [-1.24, 0.2, 0.06], [-1.45, 0.047, 0.1], [-1.75, 0.034, 0.02], [-2.05, 0.034, -0.22], [-2.2, 0.034, -0.6], [-2.02, 0.034, -0.96], [-1.66, 0.034, -1.02], [-1.42, 0.034, -0.8], [-1.5, 0.036, -0.54], [-1.72, 0.05, -0.56]], far ? 16 : 36)
  const grey = worn(hex(0x837d74), { under: hex(0xa8a091), blots: 0.12 })
  paint(s, drawnAlong(line, ring(1, far ? 3 : 5), { size: (u) => (u < 0.06 ? lerp(0.066, 0.034, u / 0.06) : 0.034) }), grey, { stuff: STUFF.gloss, soft: 70 })
  if (!far) {
    // It was cut off. Nobody asks.
    const end = line.at(-1)!, last = line.at(-3)!
    for (const [i, c] of [hex(0x8c3f33), hex(0x5d7a4c), hex(0xb59a58)].entries()) paint(s, drawnAlong(smoothLine([last, end, [end[0] - 0.05, end[1] + 0.02 * i, end[2] + 0.03 * (i - 1)], [end[0] - 0.12, end[1] - 0.012 + 0.03 * i, end[2] + 0.06 * (i - 1)]], 5), ring(0.0105, 3)), c)
  }
}
export const computerMouse = small('computerMouse', [3.1, 0.68, 1.65], drawMouse, { floor: 'wood', solid: boxes([[0, 0.3, 0], [0.8, 0.3, 0.42]]) })
