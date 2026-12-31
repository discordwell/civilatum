import type { V3 } from '../../types'

// His best run, so small that it fits into the end of an address: where he was, how he leant, whether he lay, five times a second.
// A place is kept as how far it is from where he would be if he had gone on as he was going; mostly that is nothing. What comes
// often takes few bits (an adaptive binary coder), so that 90 seconds are about 1.2 kB of letters.

/** Ticks between two of them, metres of a step, radians of a lean. */
export const EVERY = 12
const STEP = 0.2, TILT = 0.12
/** Numbers a moment has in `LineMe.now`: x, y, z in steps, the lean in its own, and 1 while he lies, with twice the number of what carries him (0 the ground, else that piece and one): then the place is
 * in the frame of that. */
export const WIDTH = 5
/** So long a run is remembered, in moments. */
export const MOST = 5 * 150

export function note(now: number[], at: V3, lean: number, lies: boolean, on = 0): void {
  if (now.length >= MOST * WIDTH) return
  // `+ 0`: there is a zero below nothing, and it does not come back as one.
  const whole = (v: number): number => Math.round(v) + 0
  now.push(whole(at[0] / STEP), whole(at[1] / STEP), whole(at[2] / STEP), whole(Math.max(-1.3, Math.min(1.3, lean)) / TILT), (lies ? 1 : 0) + 2 * on)
}

/** `on`: what carried him, and `at` and `yaw` in the frame of that. `from` and `to`: where he came onto it and where he leaves it, if that is less than half a second away. */
export interface Seen { at: V3; lean: number; lies: boolean; yaw: number; gone: number; on: number; from: Turn | null; to: Turn | null }
/** Where he goes over from one thing to another: `at` on this one, `there` on the other; and how far off it is, 0 to 1 at half a second. */
export interface Turn { at: V3; on: number; there: V3; far: number }
const SOON = 2.5
/** Where he was `t` ticks after it began, and how far he had rolled by then. Null once it is over. */
export function seenAt(run: readonly number[], t: number): Seen | null {
  const n = run.length / WIDTH
  const u = t / EVERY
  const i = Math.floor(u)
  if (i < 0 || i >= n - 1) return null
  const on = run[i * WIDTH + 4]! >> 1
  // Of the moments next to it only those count in which the same thing carried him.
  let [first, last] = [i, i]
  while (first > 0 && run[(first - 1) * WIDTH + 4]! >> 1 === on) first--
  while (last < n - 1 && run[(last + 1) * WIDTH + 4]! >> 1 === on) last++
  const get = (j: number, k: number): number => run[Math.max(first, Math.min(last, j)) * WIDTH + k]!
  // Through the points, softly.
  const smooth = (k: number, v: number): number => {
    const [a, b, c, d] = [get(i - 1, k), get(i, k), get(i + 1, k), get(i + 2, k)]
    return b + 0.5 * v * (c - a + v * (2 * a - 5 * b + 4 * c - d + v * (3 * (b - c) + d - a)))
  }
  const v = u - i
  const at = (w: number): V3 => [smooth(0, w) * STEP, smooth(1, w) * STEP, smooth(2, w) * STEP]
  const here = at(v)
  let yaw = 0
  // The way he goes; standing, the way he went last.
  for (let j = i; j >= first; j--) {
    const [x, z] = [get(j + 2, 0) - get(j - 1, 0), get(j + 2, 2) - get(j - 1, 2)]
    if (Math.hypot(x, z) * STEP < 0.5) continue
    yaw = Math.atan2(-z, x)
    break
  }
  const place = (j: number): V3 => [run[j * WIDTH]! * STEP, run[j * WIDTH + 1]! * STEP, run[j * WIDTH + 2]! * STEP]
  const turn = (here: number, there: number, far: number): Turn | null => (there < 0 || there >= n || far >= SOON ? null : { at: place(here), on: run[there * WIDTH + 4]! >> 1, there: place(there), far: Math.max(0, far / SOON) })
  let gone = 0
  for (let j = 1; j <= i; j++) if (run[j * WIDTH + 4]! >> 1 === run[(j - 1) * WIDTH + 4]! >> 1) gone += Math.hypot(run[j * WIDTH]! - run[(j - 1) * WIDTH]!, run[j * WIDTH + 2]! - run[(j - 1) * WIDTH + 2]!) * STEP
  gone += Math.hypot(here[0] - get(i, 0) * STEP, here[2] - get(i, 2) * STEP)
  return { at: here, lean: (get(i, 3) + (get(i + 1, 3) - get(i, 3)) * v) * TILT, lies: (get(i, 4) & 1) > 0, yaw, gone, on, from: turn(first, first - 1, u - first), to: turn(last, last + 1, last - u) }
}

// ---- as letters

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
/** How likely each bit is a 1, of 4096, learnt as one goes: a table for each of the five numbers. */
const tables = (): Uint16Array[] => Array.from({ length: WIDTH }, () => new Uint16Array(64).fill(2048))
type Bit = (table: Uint16Array, i: number, bit: number) => number

/** One number, whole and of either sign, bit by bit: how long it is, its sign, and what is left of it. Written or read, the same way. */
function number(bit: Bit, table: Uint16Array, v: number): number {
  const m = Math.abs(v)
  const long = m === 0 ? 0 : 32 - Math.clz32(m)
  let n = 0
  while (n < 15 && bit(table, n, n < long ? 1 : 0)) n++
  if (!n) return 0
  let out = 1
  for (let k = n - 2; k >= 0; k--) out = out * 2 + bit(table, 20 + Math.min(n, 5) * 6 + Math.min(k, 5), (m >> k) & 1)
  return bit(table, 16, v < 0 ? 1 : 0) ? -out : out
}
/** The same way through a run for both: what each number is expected to be, and what it is instead. */
function through(n: number, put: (k: number, v: number) => number, run: number[]): void {
  for (let i = 0; i < n; i++) for (let k = 0; k < WIDTH; k++) {
    const [a, b] = [run[(i - 1) * WIDTH + k] ?? 0, run[(i - 2) * WIDTH + k]]
    const guess = k < 3 && b !== undefined ? 2 * a - b : a
    run[i * WIDTH + k] = guess + put(k, (run[i * WIDTH + k] ?? 0) - guess)
  }
}

export function pack(now: readonly number[]): string {
  let [low, high] = [0, 0xffffffff]
  const bytes: number[] = []
  const bit: Bit = (table, i, b) => {
    const mid = low + Math.floor((high - low) / 4096) * table[i]!
    if (b) high = mid
    else low = mid + 1
    table[i] = b ? table[i]! + ((4080 - table[i]!) >> 4) : table[i]! - ((table[i]! - 16) >> 4)
    while (((low ^ high) >>> 24) === 0) {
      bytes.push(high >>> 24)
      low = (low << 8) >>> 0
      high = ((high << 8) | 255) >>> 0
    }
    return b
  }
  const run = [...now], n = run.length / WIDTH, all = tables()
  number(bit, new Uint16Array(64).fill(2048), n)
  through(n, (k, v) => number(bit, all[k]!, v), run)
  for (let k = 3; k >= 0; k--) bytes.push((high >>> (8 * k)) & 255)
  let out = ''
  for (let i = 0; i < bytes.length * 8; i += 6) {
    const two = ((bytes[i >> 3]! << 8) | (bytes[(i >> 3) + 1] ?? 0)) >> (10 - (i & 7))
    out += LETTERS[two & 63]
  }
  return out
}

/** Null for whatever is none. */
export function unpack(text: string): number[] | null {
  const bytes: number[] = []
  let [held, many] = [0, 0]
  for (const c of text) {
    const v = LETTERS.indexOf(c)
    if (v < 0) return null
    held = (held << 6) | v
    many += 6
    if (many >= 8) (many -= 8), bytes.push((held >> many) & 255), (held &= (1 << many) - 1)
  }
  let [low, high, at, x] = [0, 0xffffffff, 0, 0]
  const next = (): number => bytes[at++] ?? 0
  for (let i = 0; i < 4; i++) x = ((x << 8) | next()) >>> 0
  const bit: Bit = (table, i) => {
    const mid = low + Math.floor((high - low) / 4096) * table[i]!
    const b = x <= mid ? 1 : 0
    if (b) high = mid
    else low = mid + 1
    table[i] = b ? table[i]! + ((4080 - table[i]!) >> 4) : table[i]! - ((table[i]! - 16) >> 4)
    while (((low ^ high) >>> 24) === 0) {
      low = (low << 8) >>> 0
      high = ((high << 8) | 255) >>> 0
      x = ((x << 8) | next()) >>> 0
    }
    return b
  }
  const n = number(bit, new Uint16Array(64).fill(2048), 0), all = tables()
  if (n < 2 || n > MOST) return null
  const run: number[] = []
  through(n, (k) => number(bit, all[k]!, 0), run)
  return at > bytes.length + 8 ? null : run
}
