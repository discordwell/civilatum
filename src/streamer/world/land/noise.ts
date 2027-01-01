// Dice that need no state: the same number for the same place, always.

export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
export const mix = (a: number, b: number, u: number): number => a + (b - a) * u
/** From 0 to 1 while x goes from `a` to `b`, level at both ends. */
export const rise = (a: number, b: number, x: number): number => {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}

export function hash(i: number, j: number, seed = 0): number {
  return stirred(Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed + 1, 1274126177))
}
function stirred(n: number): number {
  const h = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Soft hills between -1 and 1, one to a metre: divide x and z by how wide they should be. */
export function hills(x: number, z: number, seed = 0): number {
  // Without a little array for each pair, and with what the four corners share worked out once: a world asks for them some millions of times while it is built.
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v)
  const a = Math.imul(i, 374761393), b = Math.imul(i + 1, 374761393), c = Math.imul(j, 668265263) ^ Math.imul(seed + 1, 1274126177), d = Math.imul(j + 1, 668265263) ^ Math.imul(seed + 1, 1274126177)
  const p = stirred(a ^ c), q = stirred(b ^ c), r = stirred(a ^ d), w = stirred(b ^ d)
  const near = p + (q - p) * s, far = r + (w - r) * s
  return (near + (far - near) * t) * 2 - 1
}

/** Blots with no grain to them, between -1 and 1: for patches of colour, which one sees from above. */
export function blots(x: number, z: number, seed = 0): number {
  const [u, v] = [x + hills(x * 0.9, z * 0.9, seed + 50) * 0.7, z + hills(x * 0.9 + 7, z * 0.9, seed + 51) * 0.7]
  return hills(u * 0.8 - v * 0.6, u * 0.6 + v * 0.8, seed) * 0.75 + hills(u * 1.9 + v * 1.1, v * 1.9 - u * 1.1, seed + 52) * 0.3
}

/** Numbers given at some of the 360 degrees, soft in between, looked up quickly: every row begins with its angle. */
export function around(rows: readonly (readonly number[])[]): (angle: number, k: number) => number {
  const wide = rows[0].length - 1
  const table = new Float32Array(722 * wide)
  for (let i = 0; i < 722; i++) {
    const a = (i / 2) % 360
    let n = rows.length - 1
    while (n > 0 && rows[n][0] > a) n--
    const [p, q] = [rows[n], rows[(n + 1) % rows.length]]
    const u = rise(0, 1, (a - p[0]) / ((q[0] - p[0] + 360) % 360 || 360))
    for (let k = 0; k < wide; k++) table[i * wide + k] = mix(p[k + 1], q[k + 1], u)
  }
  return (angle, k) => {
    const x = (angle - 360 * Math.floor(angle / 360)) * 2
    const i = Math.floor(x)
    return mix(table[i * wide + k], table[(i + 1) * wide + k], x - i)
  }
}

/** Dice with a memory, seeded by a word. */
export function diceOf(word: string): () => number {
  let a = 2166136261
  for (const c of word) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
