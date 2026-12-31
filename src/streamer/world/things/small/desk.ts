import { clamp, hex, lerp, mix3, Sink, smooth, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, blot, drawnAlong, moved, net, paint, printed, ring, rounded, smoothLine, TAU, tone, turnedOn, turnedOut, worn } from './form'
import { boxes, laid, small } from './made'

// What stood on his desk.

const wire = worn(hex(0x767e84), { under: hex(0xa9adab), dirt: hex(0x4d3a2c), dirty: 0.8, blots: 0.16, size: 0.1, dust: 0.06 })
/** One arch of wire after another, as a machine bends it: out, round, back inside itself. */
const clipLine = (open: number, n: number): V3[] => {
  const out: V3[] = []
  const bow = (x: number, z: number, r: number, side: number) => {
    for (let i = 0; i <= n; i++) out.push([x + side * Math.sin(i / n * Math.PI) * Math.abs(r), 0, z + Math.cos(i / n * Math.PI) * r])
  }
  out.push([-0.12, 0, 0.066])
  bow(0.205, 0, 0.066, 1)
  bow(-0.2, 0.014, -0.08, -1)
  bow(0.13, 0.04, 0.054, 1)
  out.push([-0.1, 0, -0.014])
  // Bent open: the inner arch comes up, and everything after it goes along.
  return out.map(([x, , z], i) => {
    const u = smooth((i / (n + 1) - 1.1) / 1.6) * open
    return [x * Math.cos(u) - u * 0.03, 0.013 + Math.abs(Math.sin(u)) * (x + 0.24) * 0.9 + (i > n * 2 + 3 ? 0.006 : 0), z + u * 0.05 * (x + 0.2)] as const
  })
}
const clip = (open: number) => (s: Sink, far: boolean) =>
  paint(s, drawnAlong(clipLine(open, far ? 4 : 14), ring(0.0125, far ? 3 : 7)), wire, { stuff: STUFF.metal, soft: 80 })
export const paperClip = small('paperClip', [0.55, 0.03, 0.17], clip(0), { floor: 'metal' })
export const bentClip = small('bentClip', [0.55, 0.3, 0.2], clip(0.75), { floor: 'metal' })

/** A key of a keyboard: sloping sides, a dish for the finger, hollow, with the cross it sat on. */
export const KEYS = ['W', 'A', 'S', 'D', 'Esc', 'Z', ''] as const
const plastic = hex(0xd9d0bd)
function key(s: Sink, far: boolean, letter: string, seed: number, over = false): void {
  const n = far ? 1 : 4, dish = (x: number, z: number) => -0.02 * (1 - clamp((x * x + z * z) / 0.0121))
  const side = (y: number) => lerp(0.148, 0.107, smooth(y / 0.16))
  const skin = far ? [[0, 0], [0.16, 0]] as const : [[0.006, -0.004], [0, 0], [0.06, 0], [0.145, 0], [0.155, -0.004], [0.16, -0.014]] as const
  const m = 4 * (n + 1)
  // Up the side, over the edge, and in over the dish.
  const coat = net(m, skin.length - 1 + (far ? 1 : 3), (u, v) => {
    const row = Math.round(v * (skin.length - 1 + (far ? 1 : 3))), [y, inward] = skin[Math.min(row, skin.length - 1)]!
    const w = side(y) + inward, k = row < skin.length ? 1 : (far ? [0] : [0.72, 0.38, 0])[row - skin.length]!
    const [x, z] = rounded(w, w, 0.035, n)[Math.round(u * m) % m]!
    return [x * k, k < 1 || row === skin.length - 1 ? 0.16 + dish(x * k, z * k) : y, -z * k]
  }, { round: true })
  const face = worn(tone(plastic, 1 + 0.05 * (seed % 3 - 1)), { under: hex(0xf0e8d2), dirt: hex(0x53432f), dirty: 0.9, seed, size: 0.13, dust: 0.1 })
  // Fingers have polished its middle and left their grey round it.
  const c = (p: V3, q: V3, deep: number): RGB => mix3(face(p, q, deep), hex(0x9b8a72), q[1] > 0.7 ? 0.3 * smooth((Math.hypot(p[0], p[2]) - 0.05) / 0.06) * blot(p, 0.06, seed) : 0.25 * clamp(1 - p[1] / 0.05))
  paint(s, coat, c, { stuff: STUFF.gloss, soft: 50 })
  if (!far || over) {
    const under = net(m, 2, (u, v) => {
      const row = Math.round(v * 2), w = row ? side(row === 1 ? 0.13 : 0) - 0.03 : side(0) - 0.004, [x, z] = rounded(w, w, 0.025, n)[Math.round(u * m) % m]!
      return row === 2 ? [0, 0.13, 0] : [x, row ? 0.13 : 0.006, -z]
    }, { round: true })
    paint(s, turnedOut(under), tone(plastic, 0.6), { stuff: STUFF.gloss })
    const cross = rounded(0.05, 0.05, 0.02, far ? 0 : 2)
    paint(s, drawnAlong([[0, 0.13, 0], [0, 0.015, 0]], cross), tone(plastic, 0.8), { stuff: STUFF.gloss })
    for (const yaw of [0, TAU / 4]) paint(s, drawnAlong([[0, 0.03, 0], [0, 0.0145, 0]], rounded(0.034, 0.011, 0.004, 1), { up: [Math.cos(yaw), 0, Math.sin(yaw)] }), hex(0x2b211d))
  }
  if (letter) printed(s, (x, y) => ({ o: [x, 0.16 + (far ? -0.004 : dish(x, y)), -y], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }), letter, { high: letter.length > 1 ? 0.074 : 0.115, lift: 0.004, colour: hex(0x3a3230), seed, fat: far ? 0.78 : 0.7, wobble: 0.35, fine: far ? 0 : 0.025,
    // Rubbed pale by fingers, and never through: with a piece missing an s is a 3.
    shade: far ? undefined : (p) => mix3(hex(0x3a3230), hex(0x8d8272), 0.75 * smooth((blot(p, 0.045, seed) - 0.5) / 0.35)) })
}
export const keycap = (letter: (typeof KEYS)[number]) => small(`key${letter || 'Worn'}`, [0.3, 0.16, 0.3], (s, far) => key(s, far, letter, KEYS.indexOf(letter)), { floor: 'wood' })
export const keycaps = KEYS.map(keycap)
/** One lies on its back, and shows what it sat on. */
export const keyOnBack = small('keyOnBack', [0.3, 0.2, 0.3], (s, far) => {
  const part = new Sink()
  key(part, far, '', 9, true)
  laid(s, part, turned([0, 0, 0], 0.4, Math.PI - 0.1, 0.05))
}, { floor: 'wood' })

// The mug. Outside it is glazed, its foot is bare clay; inside one sees how much tea there was.
const TALL = 1.6, WIDE = 0.68, WALL = 0.075
const mugRows = (far: boolean): [number, number][] => far
  ? [[0, 0], [0, 0.55], [0.08, 0.64], [TALL, WIDE], [TALL, WIDE - WALL], [1.41, WIDE - WALL], [1.365, WIDE - WALL], [1.31, WIDE - WALL], [0.14, 0.56], [0.14, 0]]
  : [[0.035, 0], [0.03, 0.42], [0, 0.46], [0, 0.54], [0.02, 0.58], [0.07, 0.635], [0.16, 0.662], [0.4, WIDE], [0.58, WIDE], [1.1, WIDE], [1.5, WIDE], [1.562, WIDE + 0.006], [1.59, WIDE - 0.006], [TALL, WIDE - 0.034],
    [1.59, WIDE - 0.062], [1.55, WIDE - WALL], [1.395, WIDE - WALL], [1.37, WIDE - WALL], [1.34, WIDE - WALL], [1.31, WIDE - WALL], [1.13, WIDE - WALL], [1.095, WIDE - WALL], [1.05, WIDE - WALL], [0.5, WIDE - WALL], [0.24, 0.56], [0.14, 0.4], [0.12, 0]]
const glaze = hex(0xdccfb4), clay = hex(0xb58a66), tea = hex(0x6b3c1c)
const inside = (p: V3) => Math.hypot(p[0], p[2]) < WIDE - 0.05 && p[1] > 0.05
/** The tea was never quite level when it dried. */
const slop = (a: number) => 0.016 * Math.sin(a + 2) + 0.006 * Math.sin(a * 5)
const mugPaint = (far: boolean) => {
  const base = worn(glaze, { under: hex(0xeee3cb), dirt: hex(0x7d6347), blots: 0.07, size: 0.5, rubbed: 0.5, dust: 0.1 })
  return (p: V3, n: V3, deep: number): RGB => {
    const a = Math.atan2(p[0], p[2]), chip = Math.hypot((a - 0.62) * WIDE, p[1] - TALL)
    if (!far && chip < 0.088) return tone(clay, 0.95 + 0.4 * (blot(p, 0.03) - 0.5))
    if (p[1] < 0.03) return tone(clay, 0.8)
    let c = base(p, n, deep)
    if (inside(p)) {
      // Dry rings: he let it stand, drank, let it stand. The uppermost is so near to the rim that one sees it over it.
      const y = p[1] - slop(a), high = clamp(1.3 - Math.abs(y - (far ? 1.365 : 1.355)) / 0.035), low = clamp(1.2 - Math.abs(y - 1.095) / 0.04)
      c = mix3(c, tea, clamp(Math.max(0.92 * high, 0.75 * low) * (0.75 + 0.5 * blot(p, 0.2, 9)) + (y < 1.35 ? 0.2 : 0) + (y < 1.09 ? 0.12 : 0) + 0.35 * smooth((0.5 - y) / 0.35)))
    } else {
      // And one drop went over the edge, and down.
      const run = Math.abs(a + 0.95 + 0.03 * Math.sin(p[1] * 7)) * WIDE, end = p[1] > 0.55 ? 1 : smooth((p[1] - 0.5) * 20)
      c = mix3(c, tea, 0.5 * end * clamp(1.4 - run / 0.035))
    }
    return c
  }
}
function drawMug(s: Sink, far: boolean): void {
  const n = far ? 12 : 32, cup = turnedOn(mugRows(far), n)
  const chipped = far ? cup : moved(cup, (p) => {
    const a = Math.atan2(p[0], p[2]), k = clamp(1 - Math.hypot((a - 0.62) * WIDE / 0.13, (p[1] - TALL) / 0.075))
    if (inside(p) && p[1] > 1 && p[1] < 1.45) return [p[0], p[1] + slop(a), p[2]]
    return k ? [p[0] * (1 - 0.045 * k), p[1] - 0.075 * k * (0.8 + 0.5 * blot(p, 0.05)), p[2] * (1 - 0.045 * k)] : p
  })
  paint(s, chipped, mugPaint(far), { stuff: STUFF.gloss, soft: far ? 50 : 44 })
  // The handle grows out of the wall: wide where it was pressed on, and one can put a finger through it.
  const line = smoothLine([[-0.6, 1.3, 0], [-0.74, 1.33, 0], [-0.98, 1.29, 0], [-1.13, 1.08, 0], [-1.12, 0.78, 0], [-0.96, 0.5, 0], [-0.76, 0.37, 0], [-0.6, 0.36, 0]], far ? 7 : 20)
  paint(s, drawnAlong(line, ring(1, far ? 5 : 11), { up: [0, 1, 0], open: true, size: (u) => {
    const foot = 1 + 0.75 * (1 - smooth(Math.min(u, 1 - u) / 0.16))
    return [0.105 * foot, 0.062 * foot]
  } }), mugPaint(true), { stuff: STUFF.gloss, soft: 70 })
  const page = (x: number, y: number) => {
    const a = 0.12 + x / WIDE
    return { o: [Math.sin(a) * WIDE, 0.92 + y, Math.cos(a) * WIDE] as V3, x: [Math.cos(a), 0, -Math.sin(a)] as V3, y: [0, 1, 0] as V3, z: [Math.sin(a), 0, Math.cos(a)] as V3 }
  }
  // The dishwasher has had it a hundred times, and one side was always nearer to the water: there it is a ghost of itself. It fades; where pieces of it were missing it looked like splintered glass.
  const left = (p: V3): number => smooth((p[0] * 0.95 + (p[1] - 0.92) * 0.42 + 0.31 + 0.45 * (blot(p, 0.17, 4) - 0.5) + 0.2 * (blot(p, 0.06, 7) - 0.5)) / 0.42), ink = hex(0x2b5688), ghost = mix3(glaze, ink, 0.13)
  printed(s, page, "WORLD'S\nOKAYEST\nDEV", { high: 0.2, lift: far ? 0.012 : 0.005, seed: 5, fat: 0.95, far: far ? 1 : 0, colour: ink, fine: far ? 0.2 : 0.05, shade: (p) => mix3(ghost, mix3(ink, glaze, 0.12 * blot(p, 0.05, 6)), left(p)) })
}
export const mug = small('mug', [1.85, TALL, 1.36], drawMug, { floor: 'stone', solid: boxes([[0, 0.8, 0], [0.5, 0.8, 0.66]], [[0, 0.8, 0], [0.66, 0.8, 0.5]], [[-0.92, 0.82, 0], [0.24, 0.5, 0.08]]) })
