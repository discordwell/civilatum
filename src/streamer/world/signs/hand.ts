import { dice, hex, type Frame, type RGB, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { glyph, type Stroke } from './glyphs'

// One tired person with one marker pen wrote everything on the island. No letter comes out twice the same, the line climbs a
// little, and where the room runs out the last letters get narrow.

export const INK = hex(0x302035), CHALK = hex(0xfff5d7), RED = hex(0xd8202f)

export interface Hand {
  /** How high a capital is, in metres. It gets smaller if the text does not fit into `wide`, `tall` and `lines`. */
  high: number
  colour?: RGB
  /** Another seed is another try of the same words. */
  seed?: number
  /** 1 a tired hand, 0 somebody careful. */
  wobble?: number
  /** Metres of room: a longer text breaks into lines, at most so many. A \n in the text breaks too. */
  wide?: number
  tall?: number
  lines?: number
  /** He began too big: the last letters of a line are squeezed into `wide`, and it does not break. */
  crowd?: boolean
  /** Round the frame's origin (as it is left out), or from it to the right and down. */
  middle?: boolean
  /** Half a stroke, where a capital is 6. */
  fat?: number
  /** So many times as high as wide: letters on a road, for whoever comes along it. */
  long?: number
  /** 0 near by, 1 from far away, 2 where nobody can read it any more. */
  far?: 0 | 1 | 2
  stuff?: number
}
export interface Written { w: number; h: number; lines: readonly string[]; high: number }

const GAP = 1.62, FAT = 0.5
const TAILS = /[gjpqyQ,;()[\]{}@$_|/\\]/, TALL = /[^acegmnopqrsuvwxyz.,:;\-_~+=\s]/

/** How far from the left each letter begins, and where the line ends. */
function places(line: string): { at: number[]; wide: number } {
  let x = 0, room = 0
  const at: number[] = []
  for (const c of line) {
    const g = glyph(c)
    if (at.length) x += GAP - room - g.tuck[0]
    at.push(x)
    x += g.wide
    room = g.tuck[1]
  }
  return { at, wide: x }
}
const widthOf = (line: string) => places(line).wide

/** Broken at its spaces so that no line is wider than `most`; null if a word is. */
function broken(words: readonly string[], most: number): string[] | null {
  const out: string[] = []
  let line = ''
  for (const w of words) {
    if (widthOf(w) > most) return null
    const longer = line ? `${line} ${w}` : w
    if (widthOf(longer) <= most) line = longer
    else {
      out.push(line)
      line = w
    }
  }
  return [...out, line]
}

/** In at most `n` lines, all of them as short as can be. */
function balanced(text: string, n: number): string[] {
  const words = text.split(' ')
  let low = Math.max(...words.map(widthOf)), high = Math.max(low, widthOf(text))
  let best = broken(words, high + 0.01)!
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2
    const lines = broken(words, mid)
    if (lines && lines.length <= n) {
      best = lines
      high = mid
    } else low = mid
  }
  return best
}

interface Laid extends Written { unit: number; leading: number[]; top: number }

function laid(text: string, hand: Hand): Laid {
  const long = hand.long ?? 1
  const parts = text.split('\n')
  const size = (lines: readonly string[]) => {
    const leading = lines.map((_, i): number => (i ? (TAILS.test(lines[i - 1]) ? 9.1 : 8.2) : 0))
    const top = TALL.test(lines[0]) ? 6 : 4.2, foot = TAILS.test(lines[lines.length - 1]) ? 1.7 : 0
    return { leading, top, w: Math.max(...lines.map(widthOf)) + 2 * FAT, h: (leading.reduce((a, b) => a + b, 0) + top + foot + 2 * FAT) * long }
  }
  // What the room says about the size of one unit of the grid.
  const unitIn = (lines: readonly string[]) => {
    const { w, h } = size(lines)
    return Math.min(hand.high / 6, hand.wide && !hand.crowd ? hand.wide / w : Infinity, hand.tall ? hand.tall / h : Infinity)
  }
  let lines = parts, unit = unitIn(parts)
  if (hand.wide && !hand.crowd) for (let n = 2; n <= (hand.lines ?? 6) && unit < hand.high / 6 - 1e-9; n++) {
    const more = n - parts.length + 1
    if (more < 1) continue
    // The longest part gets the lines that are left over.
    const most = parts.reduce((a, p, i) => (widthOf(p) > widthOf(parts[a]) ? i : a), 0)
    const next = parts.flatMap((p, i) => (parts.length > 1 && i !== most ? [p] : balanced(p, more)))
    const u = unitIn(next)
    if (u > unit * 1.02) [lines, unit] = [next, u]
  }
  const { leading, top, w, h } = size(lines)
  return { lines, unit, leading, top, high: unit * 6, w: hand.crowd && hand.wide ? Math.min(hand.wide, w * unit) : w * unit, h: h * unit }
}

/** How much room it takes, and how it breaks. */
export function measure(text: string, hand: Hand | number): Written {
  const { w, h, lines, high } = laid(text, typeof hand === 'number' ? { high: hand } : hand)
  return { w, h, lines, high }
}

type P = [x: number, y: number]

/** A line of the pen as runs of points: a new run after each corner. `turn`: how far it may bend, in radians, before it gets a point. */
function runs({ points, corner }: Stroke, shaken: readonly P[], turn: number): P[][] {
  const out: P[][] = []
  let from = 0
  for (let i = 1; i < points.length; i++) {
    if (!corner[i] && i < points.length - 1) continue
    const s = shaken.slice(from, i + 1)
    from = i
    if (s.length === 2) {
      out.push(s)
      continue
    }
    const t = [0]
    for (let k = 1; k < s.length; k++) t.push(t[k - 1] + Math.sqrt(Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1])) + 1e-6)
    const slope = (k: number): P => {
      const [a, b] = [Math.max(0, k - 1), Math.min(s.length - 1, k + 1)]
      const d = t[b] - t[a]
      return [(s[b][0] - s[a][0]) / d, (s[b][1] - s[a][1]) / d]
    }
    const run: P[] = [s[0]]
    let last: P = s[0], way = NaN
    for (let k = 1; k < s.length; k++) {
      const [a, b, m, n, d] = [s[k - 1], s[k], slope(k - 1), slope(k), t[k] - t[k - 1]]
      for (let j = 1; j <= 6; j++) {
        const u = j / 6, u2 = u * u, u3 = u2 * u
        const at = [0, 1].map((c) => (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * d * m[c] + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * d * n[c]) as P
        const now = Math.atan2(at[1] - last[1], at[0] - last[0])
        if (way !== way) way = now
        if (Math.abs(Math.atan2(Math.sin(now - way), Math.cos(now - way))) > turn) {
          run.push(last)
          way = now
        }
        last = at
      }
    }
    run.push(last)
    out.push(run)
  }
  return out
}

/** Writes on a surface: the frame lies in it, x to the right as one reads, y up, z towards whoever reads. */
export function write(sink: Sink, f: Frame, text: string, hand: Hand): Written {
  const l = laid(text, hand)
  const { unit, lines } = l
  const { colour = INK, seed = 1, wobble = 1, long = 1, far = 0, middle = true } = hand
  const fat = hand.fat ?? FAT
  const stuff = hand.stuff ?? (colour[0] + colour[1] + colour[2] > 1.3 ? STUFF.matt : STUFF.flat)
  const lift = 0.008 + unit * 0.05
  const [nx, ny, nz] = f.z
  let ox = 0, oy = 0, sx = 1, sy = 1, lean = 0
  // From the grid of one letter to its place on the surface.
  const put = (x: number, y: number) => {
    const u = (ox + x * sx + y * lean) * unit, v = (oy + y * sy + x * sx * -lean * 0.5) * unit * long
    sink.corner(f.o[0] + f.x[0] * u + f.y[0] * v + nx * lift, f.o[1] + f.x[1] * u + f.y[1] * v + ny * lift, f.o[2] + f.x[2] * u + f.y[2] * v + nz * lift, nx, ny, nz, colour, stuff)
  }
  const tri = (a: P, b: P, c: P) => {
    sink.room(3)
    put(a[0], a[1])
    put(b[0], b[1])
    put(c[0], c[1])
  }

  let foot = middle ? l.h / unit / long / 2 - FAT - l.top : -FAT - l.top
  let n = seed * 977
  lines.forEach((line, row) => {
    foot -= l.leading[row]
    const { at, wide } = places(line)
    const room = hand.crowd && hand.wide ? hand.wide / unit - 2 * FAT : Infinity
    const letters = [...line]
    // The room runs out: from the letter on that stands past the middle all get narrower, the last one most.
    const tight = wide > room
    const pivot = tight ? at.findIndex((x) => x > room * 0.42) : letters.length
    const squeeze = tight ? (room - at[pivot]) / (wide - at[pivot]) : 1
    const xOf = (x: number) => (x <= (at[pivot] ?? Infinity) ? x : at[pivot] + (x - at[pivot]) * squeeze)
    const start = middle ? -Math.min(wide, room) / 2 : FAT
    const slope = (dice(++n) - 0.35) * 0.035 * wobble, wave = dice(++n) * 6
    const drift = (x: number) => ((x - wide / 2) * slope + Math.sin(x * 0.21 + wave) * 0.16 * wobble)
    if (far === 2) {
      // Only that something is written there.
      let x = 0
      for (const word of line.split(' ')) {
        const w = widthOf(word)
        const [a, b] = [start + xOf(x), start + xOf(x + w)]
        ox = 0; sx = sy = 1; lean = 0
        oy = foot
        if (w) {
          tri([a, 1.3 + drift(x)], [b, 1.3 + drift(x + w)], [b, 3.1 + drift(x + w)])
          tri([a, 1.3 + drift(x)], [b, 3.1 + drift(x + w)], [a, 3.1 + drift(x)])
        }
        x += w + widthOf(' ') + 2 * GAP
      }
      return
    }
    const turn = far ? 0.95 : l.high * Math.max(1, long * 0.6) > 0.8 ? 0.32 : 0.44
    letters.forEach((c, i) => {
      const g = glyph(c)
      const r = () => (dice(++n) * 2 - 1) * wobble
      ox = start + xOf(at[i]) + r() * 0.13
      oy = foot + drift(at[i]) + r() * 0.13
      const narrow = (xOf(at[i] + g.wide) - xOf(at[i])) / (g.wide || 1)
      sx = (g.wide ? narrow : 1) * (1 + r() * 0.05)
      sy = 1 + r() * 0.045 + (tight && i >= pivot ? 0.05 : 0)
      lean = 0.02 * wobble + r() * 0.045
      const pen = fat * (tight && i >= pivot ? 0.94 : 1)
      for (const s of g.lines) {
        const shaken = s.points.map(([x, y]): P => [x + r() * 0.1, y + r() * 0.1])
        const pieces = runs(s, shaken, turn)
        const count = pieces.reduce((a, p) => a + p.length - 1, 0)
        let done = 0
        // Half the pen at both sides of a point, on the way (dx, dy). Narrow letters keep their thick strokes.
        const edge = ([x, y]: P, dx: number, dy: number, k: number): [P, P] => {
          const q = pen * (1.05 - 0.13 * (done / count)) * k
          return [[x - (dy * q) / sx, y + dx * q], [x + (dy * q) / sx, y - dx * q]]
        }
        const wayOf = (a: P, b: P): P => {
          const [dx, dy] = [(b[0] - a[0]) * sx, b[1] - a[1]]
          const d = Math.hypot(dx, dy) || 1
          return [dx / d, dy / d]
        }
        const end = (p: P, dx: number, dy: number) => {
          const [a, b] = edge(p, dx, dy, 1)
          const [c, d] = edge([p[0] + (dx * pen * 0.8) / sx, p[1] + dy * pen * 0.8], dx, dy, far ? 0.8 : 0.52)
          tri(b, d, c)
          tri(b, c, a)
        }
        pieces.forEach((run, k) => {
          let way = wayOf(run[0], run[1])
          if (!k) end(run[0], -way[0], -way[1])
          else {
            // The outside of a corner is round.
            const before = pieces[k - 1]
            const old = wayOf(before[before.length - 2], before[before.length - 1])
            const side = old[0] * way[1] - old[1] * way[0] > 0 ? 1 : 0
            const p = run[0]
            const [a, b] = [edge(p, old[0], old[1], 1)[side], edge(p, way[0], way[1], 1)[side]]
            const [mx, my] = [old[0] + way[0], old[1] + way[1]]
            const m = Math.hypot(mx, my)
            const mid = m > 0.05 ? edge(p, mx / m, my / m, 1)[side] : ([p[0] + (old[0] * pen) / sx, p[1] + old[1] * pen] as P)
            const [u, v] = side ? [a, b] : [b, a]
            tri(p, u, mid)
            tri(p, mid, v)
          }
          let [a, b] = edge(run[0], way[0], way[1], 1)
          for (let j = 1; j < run.length; j++) {
            done++
            const next = j < run.length - 1 ? wayOf(run[j], run[j + 1]) : way
            const [mx, my] = [way[0] + next[0], way[1] + next[1]]
            const m = Math.hypot(mx, my) || 1
            const [c, d] = edge(run[j], mx / m, my / m, Math.min(1.3, 2 / m))
            tri(b, d, c)
            tri(b, c, a)
            ;[a, b] = [c, d]
            way = next
          }
          if (k === pieces.length - 1) end(run[run.length - 1], way[0], way[1])
        })
      }
    })
  })
  return l
}
