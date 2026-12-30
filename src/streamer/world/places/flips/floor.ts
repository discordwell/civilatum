import { add, atIn, dice, hex, mix3, mul, rod, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blots, clamp, mix, rise } from '../../land/noise'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { stripe } from './marks'
import { CANNON, CANVAS, DOWN, edge, F, LIP, LOOP, PINS, PIPE, RAMP } from './plan'
import { C } from './shapes'

// The floor has had a life: it was a car park, then a stunt park, then nobody's. Asphalt of several summers, seams of tar, what burnt on it, what leaked on it, what somebody wrote on it and
// somebody else crossed out. The sand comes in over the rim and stays in the corners.

type Four = readonly [number, number, number, number]
type Five = readonly [number, number, number, number, number]
const UP: V3 = [0, 1, 0]
const plum: RGB = [0.47, 0.36, 0.58], night: RGB = [0.31, 0.235, 0.42], warm: RGB = [0.66, 0.5, 0.6], sandy: RGB = [0.79, 0.6, 0.5], soot: RGB = [0.2, 0.15, 0.27]

/** Where wheels go: they have polished it pale. */
const WORN: readonly (readonly [ax: number, az: number, bx: number, bz: number, wide: number])[] = [
  [158, -150, 182, -150, 5], [209, -150, 230, -150, 5], [150, -140.5, 236, -140.5, 3.4], [146, -114, 163, -134, 5], [163, -134, 176, -140, 4.5], [158, LOOP.z0, 188, LOOP.z0, 3.4], [204, LOOP.z1, 228, LOOP.z1, 3.4],
  [219, -148, 219, -162, 3.6], [219, -162, 196, -174, 3.6], [180, -183, 176, -154, 3.6],
]
const toLine = (x: number, z: number, [ax, az, bx, bz]: readonly number[]): number => {
  const [u, v] = [bx! - ax!, bz! - az!], t = clamp(((x - ax!) * u + (z - az!) * v) / (u * u + v * v))
  return Math.hypot(x - ax! - u * t, z - az! - v * t)
}
/** The asphalt's colour. */
export function asphalt(x: number, z: number): RGB {
  // Laid in lanes, one each summer; and mottled.
  const lane = Math.floor((x * 0.96 + z * 0.28) / 13), old = dice(lane * 17 + 3)
  let c = mix3(plum, night, clamp(0.12 + 0.5 * old + 0.42 * blots(x / 23, z / 23, 4)))
  c = mix3(c, warm, 0.62 * WORN.reduce((most, w) => Math.max(most, 1 - rise(w[4] * 0.45, w[4] * 1.25, toLine(x, z, w))), 0))
  c = mix3(c, soot, 0.8 * (1 - rise(5.4, 10, Math.hypot(x - CANNON.x, z - CANNON.z) + 1.6 * blots(x / 5, z / 5, 8))))
  // Out of the corner the wind has not got it.
  const e = edge(x, z), corner = Math.max(0, Math.hypot((x - 194) / 60, (z + 152) / 54) - 0.72) / 0.28
  c = mix3(c, sandy, clamp(rise(-13, 1, e + 5 * blots(x / 9, z / 9, 9)) * (0.25 + 0.75 * clamp(corner))) * 0.85)
  return e > LIP - 1 ? night : c
}

/** Flat on the floor, to be read by whoever looks that way: x to his right, y away from him. */
const flat = (x: number, z: number, looks: number, high: number): Frame =>
  ({ o: [x, F + high, z], x: [Math.sin(looks), 0, Math.cos(looks)], y: [Math.cos(looks), 0, -Math.sin(looks)], z: UP })

/** Cut out of the floor and filled again: darker, with a seam of tar round it. */
function mended(s: Sink, x: number, z: number, wide: number, deep: number, yaw: number, seed: number): void {
  const f = flat(x, z, yaw, 0.012)
  const p = (k: number, by: number, high: number): V3 => {
    const [u, v] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]!
    return add(atIn(f, [u! * (wide / 2 + by) + 0.34 * (dice(seed + k % 4) - 0.5), v! * (deep / 2 + by) + 0.34 * (dice(seed + 9 + k % 4) - 0.5), 0]), UP, high)
  }
  const fresh = mix3(asphalt(x, z), soot, 0.24 + 0.3 * dice(seed + 20))
  s.quad(p(0, 0, 0), p(1, 0, 0), p(2, 0, 0), p(3, 0, 0), UP, fresh, STUFF.road)
  for (let k = 0; k < 4; k++) s.quad(p(k, 0.05, 0.008), p(k + 1, 0.05, 0.008), p(k + 1, -0.05, 0.008), p(k, -0.05, 0.008), UP, mix3(soot, night, 0.35), STUFF.gloss)
}
/** A seam of tar that wanders from there to there. */
function seam(s: Sink, ax: number, az: number, bx: number, bz: number, seed: number): void {
  const n = Math.max(3, Math.round(Math.hypot(bx - ax, bz - az) / 1.5)), [u, v] = [bx - ax, bz - az], l = Math.hypot(u, v)
  const p = (i: number): readonly [number, number] => { const k = i === 0 || i === n ? 0 : (dice(seed + i) - 0.5) * 0.7; return [ax + (u * i) / n - (v / l) * k, az + (v * i) / n + (u / l) * k] }
  for (let i = 0; i < n; i++) stripe(s, ...p(i), ...p(i + 1), 0.06 + 0.06 * dice(seed + i * 3), mix3(soot, night, 0.4), F + 0.02)
}

/** What two tyres have burnt into it: broad and black where they bit, in shreds where they let go. */
function rubber(s: Sink, x: number, z: number, r: number, from: number, long: number, seed: number, apart = 1.6): void {
  const n = Math.max(6, Math.round(Math.abs(long) * r / 0.9))
  for (const k of [-apart, apart]) for (let i = 0; i < n; i++) {
    const u = i / n, bites = Math.sin(Math.PI * Math.min(1, u * 1.3 + 0.08)), wide = (0.2 + 0.46 * bites) * (0.94 + 0.1 * Math.sin(i * 0.9 + seed))
    if (bites < 0.4 && dice(seed + i * 7) < 0.35) continue
    const p = (j: number, off: number): V3 => { const a = from + (long * j) / n, q = r + k + off + 0.09 * Math.sin(a * 9 + seed); return [x + Math.cos(a) * q, F + 0.026, z + Math.sin(a) * q] }
    const c = mix3(asphalt(x + Math.cos(from + long * u) * (r + k), z + Math.sin(from + long * u) * (r + k)), [0.13, 0.1, 0.18], 0.18 + 0.5 * bites)
    s.quad(p(i, -wide / 2), p(i + 1.04, -wide / 2), p(i + 1.04, wide / 2), p(i, wide / 2), UP, c, STUFF.road)
    // The grooves of the tread.
    if (bites > 0.75) for (const g of [-0.2, 0.02, 0.23]) s.quad(p(i, wide * g), p(i + 1, wide * g), p(i + 1, wide * g + 0.035), p(i, wide * g + 0.035), UP, mix3(c, plum, 0.55), STUFF.road)
  }
}

/** A duck, seen from the side: what has leaked out of the red car is of that shape, and nobody has been told. */
const DUCK: readonly (readonly [number, number])[] = [[-1.5, 0.35], [-1.2, 0.1], [-0.95, -0.32], [-0.35, -0.62], [0.4, -0.62], [0.95, -0.36], [1.16, 0.06], [1.02, 0.45], [1.12, 0.62], [1.62, 0.7], [1.66, 0.86], [1.2, 1], [1.05, 1.26], [0.72, 1.4], [0.36, 1.3], [0.17, 1.02],
  [0.22, 0.66], [0.1, 0.42], [-0.35, 0.3], [-0.85, 0.36], [-1.2, 0.62], [-1.52, 0.72]]
/** Its corners cut twice: a leak has none. */
const LEAK = [0, 1].reduce<readonly (readonly [number, number])[]>((line) => line.flatMap(([x, y], i) => { const [u, v] = line[(i + 1) % line.length]!; return [[x + (u - x) * 0.25, y + (v - y) * 0.25], [x + (u - x) * 0.75, y + (v - y) * 0.75]] as const }), DUCK)
function duck(s: Sink, x: number, z: number, looks: number, size: number): void {
  const lies = flat(x, z, looks, 0.016), f = { ...lies, y: mul(lies.y, 1.9) }
  const mid = [0.1, 0.05] as const
  // Oil on asphalt: a dark pool, and round it thin rings of colour.
  for (const [k, high, c, stuff] of [[0.1, 0, [0.4, 0.29, 0.5], STUFF.road], [0.062, 0.003, [0.36, 0.44, 0.58], STUFF.gloss], [0.036, 0.006, [0.55, 0.36, 0.55], STUFF.gloss], [0, 0.009, [0.17, 0.125, 0.235], STUFF.gloss]] as const) {
    const n = LEAK.length, at = (i: number): V3 => {
      const a = LEAK[(i + n - 1) % n]!, b = LEAK[i % n]!, d = LEAK[(i + 1) % n]!, [u, v] = [d[0] - a[0], d[1] - a[1]], l = Math.hypot(u, v)
      return atIn(f, [(b[0] + (v / l) * k) * size, (b[1] - (u / l) * k) * size, high])
    }
    // From the middle of its body, and what is its head from the middle of that.
    const m: V3 = atIn(f, [0.1 * size, -0.1 * size, high]), head: V3 = atIn(f, [0.72 * size, 0.88 * size, high])
    const up = (i: number): boolean => LEAK[i % n]![1] > 0.52 && LEAK[i % n]![0] > 0
    const three = (a: V3, b: V3, q: V3): void => { s.room(3); for (const r of [a, b, q]) s.corner(r[0], r[1], r[2], 0, 1, 0, c as RGB, stuff) }
    for (let i = 0; i < n; i++) {
      const [a, b] = [up(i), up(i + 1)]
      three(a && b ? head : m, at(i + 1), at(i))
      // Its neck: from the one middle to the other.
      if (a !== b) a ? three(m, head, at(i)) : three(m, at(i + 1), head)
    }
  }
  // Its eye is a leaf that fell in.
  const e = atIn(f, [0.8 * size, 1.02 * size, 0.02])
  for (let i = 0; i < 8; i++) { s.room(3); for (const a of [null, i + 1, i]) s.corner(e[0] + (a === null ? 0 : Math.cos(a * 0.785) * 0.09 * size), e[1], e[2] + (a === null ? 0 : Math.sin(a * 0.785) * 0.09 * size), 0, 1, 0, C.yellow, STUFF.paper) }
}

/** A cross of tape: something was meant to come down here. */
function cross(s: Sink, x: number, z: number, yaw: number, c: RGB, half = 0.75): void {
  for (const k of [0.785, -0.785]) {
    const f = flat(x, z, yaw + k, k > 0 ? 0.03 : 0.036)
    const p = (u: number, v: number): V3 => atIn(f, [u, v, 0])
    s.quad(p(-half, -0.13), p(half + 0.05, -0.13), p(half - 0.03, 0.13), p(-half - 0.04, 0.13), UP, c, STUFF.tape)
  }
}

const chalk: RGB = [0.95, 0.9, 0.93], paint: RGB = [0.86, 0.79, 0.82], faded: RGB = [0.66, 0.55, 0.69]

/** How the car should have come down, if it had: drawn round with chalk, the wheels up. */
function outline(s: Sink, x: number, z: number, looks: number): void {
  const f = flat(x, z, looks, 0.03)
  const body = [[-3, -1.1], [-2.7, 0], [-1.6, 0.25], [-0.9, 1.15], [0.9, 1.2], [1.6, 0.3], [2.9, 0.1], [3.05, -1], [2.6, -1.15], [2.4, -1.75], [1.4, -1.8], [1.1, -1.15], [-1.1, -1.2], [-1.4, -1.85], [-2.4, -1.75], [-2.6, -1.15], [-3, -1.1]] as const
  for (let i = 1; i < body.length; i++) for (let j = 0; j < 4; j++) {
    if (dice(i * 9 + j) < 0.16) continue
    const p = (u: number): V3 => atIn(f, [mix(body[i - 1]![0], body[i]![0], u), -mix(body[i - 1]![1], body[i]![1], u) * 1.15, 0])
    const [a, b] = [p(j / 4), p((j + 0.93) / 4)]
    stripe(s, a[0], a[2], b[0], b[2], 0.11 + 0.05 * dice(i + j * 5), chalk, F + 0.03)
  }
  write(s, flat(x + Math.cos(looks) * -3.1, z + Math.sin(looks) * 3.1, looks, 0.03), 'any minute now', { high: 0.72, colour: chalk, middle: true, fat: 0.8 })
  // Evenings, five to a bundle: somebody has kept count until there was no more room.
  for (let i = 0; i < 33; i++) {
    const row = Math.floor(i / 15), n = i % 15, g = flat(x, z, looks, 0.03)
    const at = (u: number, v: number): V3 => atIn(g, [3.9 + u, 1.1 - row * 1.15 + v, 0])
    const [a, b] = n % 5 === 4 ? [at(n * 0.3 - 1.36, 0.1), at(n * 0.3 - 0.1, 0.62)] : [at(n * 0.3, 0), at(n * 0.3 + 0.05, 0.75)]
    stripe(s, a[0], a[2], b[0], b[2], 0.075, chalk, F + 0.03)
  }
}

/** Painted letters as on a road, worn by whoever drove over them. */
const words = (s: Sink, x: number, z: number, looks: number, text: string, high: number, c: RGB, tall = 2.1): void => {
  // Drawn out as on every road: whoever reads it stands low.
  const f = flat(x, z, looks, 0.024)
  write(s, { ...f, y: mul(f.y, tall) }, text, { high, colour: c, middle: true, fat: 0.66, wobble: 0.3, stuff: STUFF.road })
}
const crossed = (s: Sink, x: number, z: number, looks: number, half: number, c: RGB): void => {
  const f = flat(x, z, looks, 0.04)
  for (const [a, b] of [[-0.35, 0.4], [0.3, -0.3]] as const) { const [p, q] = [atIn(f, [-half, a, 0]), atIn(f, [half, b, 0])]; stripe(s, p[0], p[2], q[0], q[2], 0.26, c, F + 0.045) }
}

/** A cable over the floor from one point to the next, and tape over it where feet are. */
function cable(s: Sink, points: readonly (readonly [number, number])[]): void {
  const line: V3[] = points.flatMap(([x, z], i): V3[] => {
    const next = points[i + 1]
    if (!next) return [[x, F + 0.05, z]]
    const n = Math.max(1, Math.round(Math.hypot(next[0] - x, next[1] - z) / 3.2)), l = Math.hypot(next[0] - x, next[1] - z)
    return Array.from({ length: n }, (_, k): V3 => { const w = k ? (dice(i * 31 + k) - 0.5) * 0.9 : 0; return [mix(x, next[0], k / n) - ((next[1] - z) / l) * w, F + 0.05, mix(z, next[1], k / n) + ((next[0] - x) / l) * w] })
  })
  for (let i = 1; i < line.length; i++) {
    rod(s, line[i - 1]!, line[i]!, 0.06, [0.09, 0.07, 0.13], STUFF.rubber)
    if (i % 3 !== 1) continue
    const [a, b] = [line[i - 1]!, line[i]!], m = mix3(a, b, 0.5), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
    const f = turned([m[0], F + 0.02, m[2]], yaw), p = (u: number, v: number, h: number): V3 => atIn(f, [u, h, v])
    for (const [u, v, h, k] of [[-0.62, -0.13, 0, 0.1], [-0.13, 0.13, 0.1, 0.1], [0.13, 0.62, 0.1, 0]] as const) s.quad(p(-0.24, u, h), p(0.24, u, h), p(0.24, v, k), p(-0.24, v, k), UP, C.yellow, STUFF.tape)
  }
}

export function setFloor(site: Site): void {
  site.draw((s) => {
    for (const [i, [x, z, w, d, yaw]] of ([[171, -127, 6, 4.4, 0.1], [186, -141.8, 9, 2.6, 0], [205, -167, 5, 7, 0.28], [223, -142, 4, 5, -0.12], [160, -176, 7, 5, 0.05], [182, -196, 11, 2.4, 0], [243, -188, 5, 5.5, 0.4],
      [238, -118, 6, 4, -0.3], [152, -131, 3.4, 5.6, 0.2], [174, -160, 4.4, 4.4, 0.62], [212, -199, 4, 4, 0.1], [246, -152, 4, 8, 0.02]] as const).entries()) mended(s, x, z, w, d, yaw, i * 41 + 5)
    for (const [i, line] of ([[134, -160, 178, -157], [150, -104, 157, -140], [178, -157, 181, -204], [219, -100, 222, -141], [222, -165, 219, -205], [181, -141, 219, -138.4], [226, -190, 252, -181], [157, -140, 171, -169], [236, -172, 252, -128]] as readonly Four[]).entries()) seam(s, ...line, i * 29 + 2)
  }, { seen: 240, flat: true })
  site.draw((s) => {
    for (const [i, m] of ([[172, -161, 9, 0.2, 2.1], [216, -141, 13, 3.6, 1.3], [160, -132, 7, 4.4, 2.6], [236, -168, 8, 0.4, 5.6], [152, -122, 11, 5.4, 1.1], [184, -186, 16, 0.9, 0.7], [228, -188, 8, 2.6, 2.2], [206, -160, 22, 4.9, 0.6],
      [246, -140, 9, 2.2, 1.5], [168, -112, 5.4, 0, 5.2], [240, -176, 6.4, 2, 4.4]] as readonly Five[]).entries()) rubber(s, ...m, i * 53 + 1)
    // Down off the ramps they have braked in a hurry.
    for (const [x, z, long] of [[DOWN.x1, LOOP.z0, 17], [CANVAS.x + 17.6, PINS.z, 12]] as const) for (const k of [-1.5, 1.5]) for (let i = 0; i < long; i += 1.2)
      if (dice(i + z) > 0.12) stripe(s, x + i, z + k + 0.05 * i, x + i + 1.05, z + k + 0.05 * (i + 1), 0.5 * (1 - i / long / 1.4), mix3([0.13, 0.1, 0.18], plum, i / long), F + 0.026)
  }, { seen: 260, flat: true })
  site.draw((s) => {
    // Read from the gate, and from the deck.
    words(s, 164.4, -128.6, 0.66, 'NO BOUNCING', 1.9, paint)
    words(s, 174, -150, 0, 'SLOW', 2.2, faded)
    words(s, 174.6, -145.6, 0, 'FAST', 1, C.orange)
    crossed(s, 174, -150, 0, 2.2, C.orange)
    words(s, 212, -152.2, 0, 'land here', 1.15, faded)
    crossed(s, 212, -152, 0, 2.6, chalk)
    words(s, 220.4, -146, 0, 'or here', 0.9, faded)
    for (const [x, z, a, c] of [[171, -143.4, 0.3, C.orange], [208.8, -142.2, 0.1, C.yellow], [203, -170, 0.7, C.orange], [190, -181, 0.2, C.white], [224, -177.6, 0.5, C.yellow], [166, -158, 0.9, C.white], [240, -146, 0.4, C.orange], [154, -140, 0, C.yellow]] as const) cross(s, x, z, a, c)
    for (const [x, z, t] of [[171, -141.9, 'car?'], [203, -168.6, 'too far'], [240, -144.6, 'who?'], [190, -179.6, '9.2 m']] as const) write(s, flat(x, z, 0.4, 0.03), t, { high: 0.6, colour: chalk, middle: true })
    duck(s, 177.4, -140.4, 0.62, 1.35)
  }, { seen: 200, flat: true })
  site.draw((s) => {
    cable(s, [[199, -160.4], [203, -163.6], [206.4, -172], [209.6, -174]])
    cable(s, [[186, -175.4], [189, -179], [191, -186]])
    cable(s, [[PIPE.x0 - 1, -127], [173, -131.5], [172.5, -139.4], [181, -144.4]])
  }, { seen: 90, flat: true })
  // What the wind has brought lies in tongues along the rim.
  site.draw((s) => {
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + 0.2 * dice(i), corner = Math.abs(Math.sin(2 * a))
      if (corner < 0.35 || dice(i * 3) < 0.25) continue
      let far = 40
      while (edge(194 + Math.cos(a) * far, -152 + Math.sin(a) * far) < -0.4) far += 0.5
      const o: V3 = [194 + Math.cos(a) * far, F + 0.03, -152 + Math.sin(a) * far], long = 1.6 + 4.4 * dice(i * 5) * corner, wide = 1.1 + 2 * dice(i * 7)
      const c = mul(hex(0xe0ac83), 0.8 + 0.25 * dice(i * 11)), n = 7
      const p = (k: number, side: number, h: number): V3 => {
        const u = k / n, w = wide * Math.sqrt(Math.max(0, 1 - u ** 1.7)) * side * (0.85 + 0.3 * dice(i + k * 3)), bend = 0.7 * Math.sin(u * 3 + i)
        return [o[0] - Math.cos(a) * long * u - Math.sin(a) * (w + bend), o[1] + h * (1 - u) ** 1.5, o[2] - Math.sin(a) * long * u + Math.cos(a) * (w + bend)]
      }
      for (let k = 0; k < n; k++) for (const side of [-1, 1]) s.quad(p(k, side, 0), p(k + 1, side, 0), p(k + 1, 0, 0.16), p(k, 0, 0.16), [0, 1, 0], c, STUFF.sand)
    }
  }, { seen: 130, flat: true })
}
/** Years later: where it was to come down. */
export const setChalk = (site: Site): void => site.draw((s) => outline(s, 185, -164.5, 0.62), { seen: 150, flat: true })
/** For whoever lays something down: is there nothing on the floor there? */
export function free(x: number, z: number, room = 0.6): boolean {
  if (edge(x, z) > -room) return false
  const boxes = [[DOWN.x0 - 9, -196, DOWN.x1, -186], [130, -196, 143, -112], [DOWN.x0, RAMP.z - 4, RAMP.x1, RAMP.z + 4], [CANVAS.x - 17, CANVAS.z - 6.2, CANVAS.x + 17, CANVAS.z + 6.2], [LOOP.x - 10, LOOP.z0 - 2.5, LOOP.x + 10, LOOP.z1 + 2.5],
    [PIPE.x0, PIPE.z - 13, PIPE.x1, PIPE.z + 16], [179, -137.4, 233, -134.6], [184, -175.4, 188, -172.6]] as const
  return !boxes.some(([x0, z0, x1, z1]) => x > x0 - room && x < x1 + room && z > z0 - room && z < z1 + room) && Math.hypot(x - CANNON.x, z - CANNON.z) > 5 + room
}
