// Very few letters for very many small numbers: a number that is likely takes next to no room (arithmetic coding, and it learns from what went before what is likely).

/** The letters an address may have after its `#` anywhere, in a chat too. */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const TOP = 2 ** 32, LOW = 2 ** 24

/** How often it was 0 and how often 1 so far. The latest count for more. */
type Seen = [no: number, yes: number]
const LASTS = 40
const learns = (seen: Seen, bit: boolean): void => {
  seen[bit ? 1 : 0] += 1
  if (seen[0] + seen[1] > LASTS) (seen[0] /= 2), (seen[1] /= 2)
}
/** Where the range is cut: below it is a 0. */
const cut = (range: number, [no, yes]: Seen): number => Math.min(range - 1, Math.max(1, Math.floor((range * no) / (no + yes))))

/** Writes or reads one bit, in the same words: so both sides are one piece of code, and never differ. `bit`: what is written; who reads does not look at it. */
export interface Bits { bit(seen: Seen, bit?: boolean): boolean }

export function writer(): Bits & { done(): string } {
  let [low, range] = [0, TOP - 1]
  const out: number[] = []
  const carries = (): void => {
    for (let i = out.length - 1; i >= 0; i--) if ((out[i] = (out[i]! + 1) & 255) !== 0) break
  }
  const gives = (): void => {
    out.push(Math.floor(low / LOW))
    low = (low % LOW) * 256
  }
  return {
    bit(seen, bit = false) {
      const c = cut(range, seen)
      if (bit) (low += c), (range -= c)
      else range = c
      if (low >= TOP) (low -= TOP), carries()
      while (range < LOW) gives(), (range *= 256)
      learns(seen, bit)
      return bit
    },
    done() {
      // As few of its last ones as say it: any number within the range will do.
      const most = low + range - 1
      for (let n = 1; n <= 4; n++) {
        const unit = 256 ** (4 - n), up = Math.ceil(low / unit) * unit
        if (up > most) continue
        low = up
        if (low >= TOP) (low -= TOP), carries()
        for (let i = 0; i < n; i++) gives()
        break
      }
      while (out.at(-1) === 0) out.pop()
      let text = ''
      for (let i = 0; i < out.length * 8; i += 6) {
        const at = i >> 3, two = ((out[at] ?? 0) << 8) | (out[at + 1] ?? 0)
        text += LETTERS[(two >> (10 - (i & 7))) & 63]
      }
      return text
    },
  }
}

/** Of a text of these letters. Past its end it reads noughts. */
export function reader(text: string): Bits {
  const six = Array.from(text, (c) => LETTERS.indexOf(c))
  let at = 0
  const byte = (): number => {
    const i = Math.floor((at * 8) / 6), shift = (at * 8) % 6, all = ((six[i] ?? 0) << 12) | ((six[i + 1] ?? 0) << 6) | (six[i + 2] ?? 0)
    at++
    return (all >> (10 - shift)) & 255
  }
  let [value, range] = [0, TOP - 1]
  for (let i = 0; i < 4; i++) value = value * 256 + byte()
  return {
    bit(seen) {
      const c = cut(range, seen), bit = value >= c
      if (bit) (value -= c), (range -= c)
      else range = c
      while (range < LOW) (value = value * 256 + byte()), (range *= 256)
      learns(seen, bit)
      return bit
    },
  }
}

/** A number of so many bits of which nothing is known. */
export function plain(b: Bits, bits: number, n = 0): number {
  let out = 0
  for (let i = bits - 1; i >= 0; i--) out += b.bit([1, 1], Math.floor(n / 2 ** i) % 2 === 1) ? 2 ** i : 0
  return out
}
/** What is known of a kind of small numbers: whether it is nought (after a nought, and after none), below nought, and more than 1, 2, 3 ... */
export interface Small { none: [Seen, Seen]; minus: Seen; more: Seen[]; was: 0 | 1 }
export const small = (): Small => ({ none: [[1, 4], [1, 1]], minus: [1, 1], more: Array.from({ length: 12 }, (): Seen => [2, 1]), was: 0 })
const LARGEST = 400
export function whole(b: Bits, k: Small, n = 0): number {
  if (b.bit(k.none[k.was], n === 0)) return (k.was = 0)
  k.was = 1
  const minus = b.bit(k.minus, n < 0)
  let size = 1
  while (size < LARGEST && b.bit(k.more[Math.min(k.more.length, size) - 1]!, Math.abs(n) > size)) size++
  return minus ? -size : size
}
