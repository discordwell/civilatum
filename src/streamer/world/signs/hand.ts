import { dice, dot, FLOATS, hex, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { BOARD, plainly } from '../draw/kept'
import { STUFF } from '../types'
import { glyph, type Stroke } from './glyphs'

// One tired person with one marker pen wrote everything on the island. No letter comes out twice the same, the line climbs a
// little, and where the room runs out the last letters get narrow.

export const INK = hex(0x1f1830), CHALK = hex(0xfff5d7)
/** Red to write with: as light as other reds are it was gone from a white board as soon as that lay in the shade. */
export const RED = hex(0xa50f1f)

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
  /** Left out, it waits for its turn to be read (draw/reading.ts); whoever says a stuff here can always be read: `flat` for whoever speaks, or a floor's own paint. */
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
export function balanced(text: string, n: number): string[] {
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
  // If it has to break, then rather where a sentence ends.
  const told = parts.flatMap((p) => p.split(/(?<=[.!?]) /))
  if (lines.length > parts.length && told.length > parts.length && told.length <= (hand.lines ?? 6) && unitIn(told) > unit * 0.8) [lines, unit] = [told, unitIn(told)]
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
    // Near, keep the whole Catmull-Rom curve, including its actual knots. In the distance
    // keep just the bends whose angle is big enough to survive on screen.
    const steps = turn ? 6 : 4
    const run: P[] = [s[0]]
    let last: P = s[0], way = NaN
    for (let k = 1; k < s.length; k++) {
      const [a, b, m, n, d] = [s[k - 1], s[k], slope(k - 1), slope(k), t[k] - t[k - 1]]
      for (let j = 1; j <= steps; j++) {
        const u = j / steps, u2 = u * u, u3 = u2 * u
        const at = [0, 1].map((c) => (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * d * m[c] + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * d * n[c]) as P
        if (!turn) {
          run.push(at)
          continue
        }
        const now = Math.atan2(at[1] - last[1], at[0] - last[0])
        if (way !== way) way = now
        if (Math.abs(Math.atan2(Math.sin(now - way), Math.cos(now - way))) > turn) {
          run.push(last)
          way = now
        }
        last = at
      }
    }
    if (turn) run.push(last)
    out.push(run)
  }
  return out
}

/** One line of the pen, as runs of points on the whole text's grid (a capital is 6 high, y up): a corner lies between two runs. */
interface Pen { runs: P[][]; half: number }
/** Every line of the pen, one after another as he writes: where `middle` says, x to the right and y up. For far away: what stands for the words. */
function drawn(l: Laid, hand: Hand, line: (pen: Pen, letter: number) => void, dash?: (corners: readonly [P, P, P, P]) => void) {
  const { seed = 1, wobble = 1, long = 1, middle = true, fat = FAT } = hand
  const turn = hand.far ? 0.95 : l.high > 0.4 ? 0 : 0.44
  let foot = middle ? l.h / l.unit / long / 2 - FAT - l.top : -FAT - l.top
  let n = seed * 977, count = 0
  l.lines.forEach((text, row) => {
    foot -= l.leading[row]
    const { at, wide } = places(text)
    const room = hand.crowd && hand.wide ? hand.wide / l.unit - 2 * FAT : Infinity
    // The room runs out: the letters that stand past the middle all get narrower.
    const tight = wide > room
    const pivot = tight ? at.findIndex((x) => x > room * 0.42) : at.length
    const squeeze = tight ? (room - at[pivot]) / (wide - at[pivot]) : 1
    const xOf = (x: number) => (x <= (at[pivot] ?? Infinity) ? x : at[pivot] + (x - at[pivot]) * squeeze)
    const start = middle ? -Math.min(wide, room) / 2 : FAT
    const slope = (dice(++n) - 0.35) * 0.035 * wobble, wave = dice(++n) * 6
    const drift = (x: number) => foot + (x - wide / 2) * slope + Math.sin(x * 0.21 + wave) * 0.16 * wobble
    if (dash) {
      let x = 0
      for (const word of text.split(' ')) {
        const w = widthOf(word), [a, b] = [start + xOf(x), start + xOf(x + w)], [u, v] = [drift(x), drift(x + w)]
        if (w) dash([[a, 1.3 + u], [b, 1.3 + v], [b, 3.1 + v], [a, 3.1 + u]])
        x += w + widthOf(' ') + 2 * GAP
      }
      return
    }
    ;[...text].forEach((c, i) => {
      const g = glyph(c)
      const r = () => (dice(++n) * 2 - 1) * wobble
      const late = tight && i >= pivot
      const [ox, oy] = [start + xOf(at[i]) + r() * 0.13, drift(at[i]) + r() * 0.13]
      const sx = (g.wide ? (xOf(at[i] + g.wide) - xOf(at[i])) / g.wide : 1) * (1 + r() * 0.05), sy = 1 + r() * 0.045 + (late ? 0.05 : 0)
      const lean = 0.02 * wobble + r() * 0.045
      for (const s of g.lines) {
        const shaken = s.points.map(([x, y]): P => {
          const [u, v] = [(x + r() * 0.1) * sx, y + r() * 0.1]
          return [ox + u + v * lean, oy + v * sy - u * lean * 0.5]
        })
        line({ runs: runs(s, shaken, turn), half: fat * (late ? 0.94 : 1) }, count)
      }
      count++
    })
  })
}

/** What has been written, as it lies on the grid of its text: three numbers a corner, the third where across the nib it is, 0 to 1. Most of it is there in every picture, and the pen takes longer than all the rest. */
interface Script { l: Laid; at: Float64Array }
const scripts = new Map<string, Script>()
/** So many are remembered: a clock writes something else every second. */
const MANY = 600
function script(text: string, hand: Hand): Script {
  const { high, seed, wobble, wide, tall, lines, crowd, middle, fat, long, far } = hand
  const key = [text, high, seed, wobble, wide, tall, lines, crowd, middle, fat, long, far].join('|')
  let it = scripts.get(key)
  if (!it) {
    if (scripts.size >= MANY) scripts.clear()
    const l = laid(text, hand)
    scripts.set(key, it = { l, at: penned(l, hand) })
  }
  return it
}

/** For whoever checks what is written (signs/names.ts): it is told each text with its corners. */
export const PEN: { hears: ((text: string, at: Float64Array, long: number) => void) | null } = { hears: null }

/** What nobody writes on; and what somebody writes on that is no board: it has its own light, day and night, or a pattern for a colour. */
const NOTHING = new Set<number>([STUFF.written, STUFF.chalked, STUFF.marker, STUFF.shade, STUFF.nothing, STUFF.cutting, STUFF.arrow, STUFF.cloud, STUFF.cloudlit])
const OWN_LIGHT = new Set<number>([STUFF.flat, STUFF.glow, STUFF.screen, STUFF.pane, STUFF.window, STUFF.cheese, STUFF.water, STUFF.ice, STUFF.studs])
/** So many corners before the words it looks for what they stand on, and so many triangles more once it has found some of it: that has been drawn right before them, and whoever moves is drawn anew in every picture. And how far behind
 * them it may lie, in metres. */
const BEFORE = 24000, MORE = 300, BEHIND = 0.55
/** How light a colour is, as one sees it. The sun here is a late one and makes most of red (`warm`): a red board under white words is the first to be too light. */
export const lightOf = ([r, g, b]: RGB, warm = false): number => (warm ? 0.45 : 0.21) * Math.max(r, 0) ** 2.2 + 0.72 * Math.max(g, 0) ** 2.2 + (warm ? 0.04 : 0.07) * Math.max(b, 0) ** 2.2
/** So light, of its board, may dark ink be, and so light a board that somebody writes on in chalk: then one is four and a half times as light as the other also in the shade, where the board is held at 0.3 (draw/surface.ts,
 * legible; scripts/signs.mjs counts it). A red or an orange pen is darker on white for it, and a red board under white letters too. */
const MOST = { ink: 0.07, board: 0.073 }
const dimmed = (c: RGB, k: number): RGB => { const u = k ** (1 / 2.2); return [c[0] * u, c[1] * u, c[2] * u] }
/** The corners of the triangle one is at, as they lie in the frame of the words; so many points under the words, seven beside each other in three rows, and what is under each. */
const flat = new Float64Array(6), POINTS = 21, under = new Float64Array(2 * POINTS)
function inside([a, b, c, d, e, f]: Float64Array, u: number, v: number): boolean {
  const p = (c! - a!) * (v - b!) - (d! - b!) * (u - a!), q = (e! - c!) * (v - d!) - (f! - d!) * (u - c!), r = (a! - e!) * (v - f!) - (b! - f!) * (u - e!)
  return (p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)
}
/**
 * What the words stand on: whatever has just been drawn behind them and looks the same way. If it is lighter than their ink it becomes a board, all of it (draw/kept.ts), and the ink is dark enough for it; if the ink is the lighter one
 * the board is. Whether the ink is dark, and its colour; null if there is nothing behind them. `all`: the thing is small and round (a can), and what is of the same stuff belongs to it on every side.
 */
export function onBoard({ data: d, n }: Sink, { o, x, y, z }: Frame, { w, h }: { w: number; h: number }, middle: boolean, colour: RGB, all = false): { dark: boolean; colour: RGB } | null {
  const l = Math.hypot(...z) || 1, [left, foot] = middle ? [-w / 2, -h / 2] : [0, -h], aside = w * 0.35 + h * 1.5, found: number[] = []
  // At a few points under the words: what is the nearest behind them there, how near it is, and which triangle.
  under.fill(-Infinity)
  const reach = all ? 9 : BEHIND, [ox, oy, oz] = o, [xx, xy, xz] = x, [yx, yy, yz] = y, zx = z[0] / l, zy = z[1] / l, zz = z[2] / l
  let since = 0
  for (let i = n - 3 * FLOATS, last = Math.max(0, n - BEFORE * FLOATS); i >= last; i -= 3 * FLOATS) {
    if (!all && found.length && ++since > MORE) break
    const raw = d[i + 9]!, deep = (d[i]! - ox) * zx + (d[i + 1]! - oy) * zy + (d[i + 2]! - oz) * zz
    // Most of what comes along here lies somewhere else.
    if (raw < 0 || deep > reach || deep < -reach) continue
    const stuff = plainly(raw)
    if (stuff > 49 || stuff % 1 || NOTHING.has(stuff)) continue
    // A cloth has two sides in one place, and one sees either.
    const nx = d[i + 3]!, ny = d[i + 4]!, nz = d[i + 5]!, turn = nx * zx + ny * zy + nz * zz
    if ((stuff === STUFF.cloth ? Math.abs(turn) : turn) < (all ? 0.4 : 0.9) * Math.sqrt(nx * nx + ny * ny + nz * nz)) continue
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, near = -Infinity, far = Infinity
    for (let k = 0; k < 3; k++) {
      const c = i + k * FLOATS, a = d[c]! - ox, b = d[c + 1]! - oy, e = d[c + 2]! - oz, u = a * xx + b * xy + e * xz, v = a * yx + b * yy + e * yz, w_ = a * zx + b * zy + e * zz
      flat[2 * k] = u
      flat[2 * k + 1] = v
      if (u < u0) u0 = u
      if (u > u1) u1 = u
      if (v < v0) v0 = v
      if (v > v1) v1 = v
      if (w_ > near) near = w_
      if (w_ < far) far = w_
    }
    // So far round them it is still the same board.
    if (near > (all ? 0.3 : 0.06) || far < -BEHIND || u1 < left - aside || u0 > left + w + aside || v1 < foot - h * 1.5 || v0 > foot + h * 2.5) continue
    found.push(i)
    since = 0
    for (let k = 0; k < POINTS; k++) if (near > under[2 * k]! && inside(flat, left + (w * ((k % 7) + 0.5)) / 7, foot + (h * (Math.floor(k / 7) + 0.5)) / 3)) {
      under[2 * k] = near
      under[2 * k + 1] = i
    }
  }
  // The stuff that is there most often is the board, and its colour what that has on the average; what has another one is its frame, or the wall it hangs on.
  const often = new Map<number, number[]>()
  for (let k = 0; k < POINTS; k++) if (under[2 * k]! > -Infinity) { const i = under[2 * k + 1]!, stuff = plainly(d[i + 9]!); often.set(stuff, [...(often.get(stuff) ?? []), i]) }
  const [made, on] = [...often].reduce((a, b) => (b[1].length > a[1].length ? b : a), [-1, [] as number[]]), largest = on.length
  const paint: RGB = [6, 7, 8].map((c) => on.reduce((sum, i) => sum + d[i + c]!, 0) / largest) as unknown as RGB, light = lightOf(paint)
  if (!largest) return null
  const ink = lightOf(colour), dark = light > ink * 1.01
  // A painted face that takes no light has the light it was painted with. Under white words it takes it, or at night it would be as light as they are.
  if (OWN_LIGHT.has(made) && (dark || made !== STUFF.flat)) return { dark, colour: dark && ink > light * MOST.ink ? dimmed(colour, (light * MOST.ink) / ink) : colour }
  if (all) {
    found.length = 0
    for (let i = 0; i < n; i += 3 * FLOATS) if (plainly(d[i + 9]!) === made) found.push(i)
  }
  const least = light * 0.45, fades = Math.min(1, MOST.board / lightOf(paint, true))
  for (const i of found) {
    const own: RGB = [d[i + 6]!, d[i + 7]!, d[i + 8]!]
    if (lightOf(own) < least || dot(own, paint) < (all ? 0.93 : 0.985) * Math.hypot(...own) * Math.hypot(...paint)) continue
    for (let c = i; c < i + 3 * FLOATS; c += FLOATS) {
      if (dark) { if (d[c + 9]! < BOARD) d[c + 9] = d[c + 9]! + BOARD } else {
        if (fades < 1) d.set(dimmed([d[c + 6]!, d[c + 7]!, d[c + 8]!], fades), c + 6)
        if (d[c + 9] === STUFF.flat) d[c + 9] = STUFF.matt
      }
    }
  }
  return { dark, colour: dark && ink > light * MOST.ink ? dimmed(colour, (light * MOST.ink) / ink) : colour }
}

/** Writes on a surface: the frame lies in it, x to the right as one reads, y up, z towards whoever reads. */
export function write(sink: Sink, f: Frame, text: string, hand: Hand): Written {
  const { l, at } = script(text, hand)
  PEN.hears?.(text, at, hand.long ?? 1)
  const { long = 1 } = hand
  const own = hand.stuff === undefined || hand.stuff === STUFF.marker, on = own ? onBoard(sink, f, l, hand.middle ?? true, hand.colour ?? INK) : null
  // Drawn by itself, and laid on its board later: a grey or a white one is chalk, a coloured one a pen on something light.
  const own_ = hand.colour ?? INK, how = lightOf(own_), pen = how < 0.18 || (how < 0.45 && Math.max(...own_) - Math.min(...own_) > 0.4)
  const dark = on?.dark ?? pen, colour = on?.colour ?? (own && dark && how > MOST.ink ? dimmed(own_, MOST.ink / how) : own_)
  const stuff = !own ? hand.stuff! : !dark ? STUFF.chalked : hand.stuff ?? STUFF.written
  const lift = 0.008 + l.unit * 0.05
  const { o, x: fx, y: fy } = f, [nx, ny, nz] = f.z
  // Of a marker one sees how it runs dry across the nib: that is told instead of its blue.
  const across: [number, number, number] | null = stuff === STUFF.marker ? [colour[0], colour[1], 0.5] : null
  sink.room(at.length / 3)
  for (let i = 0; i < at.length; i += 3) {
    const u = at[i] * l.unit, v = at[i + 1] * l.unit * long
    if (across) across[2] = at[i + 2]
    sink.corner(o[0] + fx[0] * u + fy[0] * v + nx * lift, o[1] + fx[1] * u + fy[1] * v + ny * lift, o[2] + fx[2] * u + fy[2] * v + nz * lift, nx, ny, nz, across ?? colour, stuff)
  }
  return l
}

function penned(l: Laid, hand: Hand): Float64Array {
  const out: number[] = []
  const put = ([x, y]: P, across = 0.5) => out.push(x, y, across)
  const tri = (a: P, b: P, c: P) => {
    put(a)
    put(b)
    put(c)
  }
  const band = (a: P, b: P, c: P, d: P) => {
    put(b, 1)
    put(d, 1)
    put(c, 0)
    put(b, 1)
    put(c, 0)
    put(a, 0)
  }
  drawn(l, hand, ({ runs: pieces, half }) => {
    const count = pieces.reduce((a, p) => a + p.length - 1, 0)
    let done = 0
    // The two edges at a point on the way (dx, dy): the pen is lifted a little towards the end.
    const edge = ([x, y]: P, dx: number, dy: number, k = 1): [P, P] => {
      const q = half * (1.05 - 0.13 * (done / count)) * k
      return [[x - dy * q, y + dx * q], [x + dy * q, y - dx * q]]
    }
    const way = (a: P, b: P): P => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
    }
    const round = !hand.far && l.high > 0.4
    const end = (p: P, dx: number, dy: number) => {
      const [a, b] = edge(p, dx, dy)
      if (!round) return band(a, b, ...edge([p[0] + dx * half * 0.8, p[1] + dy * half * 0.8], dx, dy,
        hand.far ? 0.8 : 0.52))
      const r = half * (1.05 - 0.13 * (done / count))
      const u: P = [p[0] + (dx - dy) * r * 0.707, p[1] + (dy + dx) * r * 0.707]
      const v: P = [p[0] + (dx + dy) * r * 0.707, p[1] + (dy - dx) * r * 0.707]
      band(a, b, u, v)
      tri(u, v, [p[0] + dx * r, p[1] + dy * r])
    }
    pieces.forEach((run, k) => {
      let now = way(run[0], run[1])
      if (!k) end(run[0], -now[0], -now[1])
      else {
        // The outside of a corner is round.
        const old = way(pieces[k - 1][pieces[k - 1].length - 2], run[0])
        const side = old[0] * now[1] - old[1] * now[0] > 0 ? 1 : 0
        const p = run[0], a = edge(p, ...old)[side], b = edge(p, ...now)[side]
        const [mx, my] = [old[0] + now[0], old[1] + now[1]], m = Math.hypot(mx, my)
        const mid = m > 0.05 ? edge(p, mx / m, my / m)[side] : ([p[0] + old[0] * half, p[1] + old[1] * half] as P)
        const [u, v] = side ? [a, b] : [b, a]
        tri(p, u, mid)
        tri(p, mid, v)
      }
      let [a, b] = edge(run[0], ...now)
      for (let j = 1; j < run.length; j++) {
        done++
        const next = j < run.length - 1 ? way(run[j], run[j + 1]) : now
        const [mx, my] = [now[0] + next[0], now[1] + next[1]], m = Math.hypot(mx, my) || 1
        const [c, d] = edge(run[j], mx / m, my / m, Math.min(1.3, 2 / m))
        band(a, b, c, d)
        ;[a, b] = [c, d]
        now = next
      }
      if (k === pieces.length - 1) end(run[run.length - 1], ...now)
    })
  }, hand.far === 2 ? ([a, b, c, d]) => {
    tri(a, b, c)
    tri(a, c, d)
  } : undefined)
  return Float64Array.from(out)
}

/** A patch of fresh tar where `write` is to write in white on a floor: asphalt with the sun on it is too light for that. */
export function tar(sink: Sink, f: Frame, text: string, hand: Hand): void {
  const { w, h, high } = measure(text, hand), n = 18, by = high * 0.55
  const rim = (i: number): V3 => {
    const a = ((i % n) / n) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = (1 + 0.09 * Math.sin((i % n) * 2.4 + w)) / (Math.abs(c) ** 5 + Math.abs(d) ** 5) ** 0.2, [u, v] = [c * k * (w / 2 + by), d * k * (h / 2 + by)]
    return [0, 1, 2].map((q) => f.o[q]! + f.x[q]! * u + f.y[q]! * v) as unknown as V3
  }
  sink.room(n * 3)
  for (let i = 0; i < n; i++) for (const p of [f.o, rim(i), rim(i + 1)]) sink.corner(p[0], p[1], p[2], f.z[0], f.z[1], f.z[2], TAR, STUFF.matt)
}
const TAR: RGB = [0.13, 0.125, 0.18]

/** The same lines for a drawing in HTML, a letter after the other: paths of a pen `pen` thick with round ends, y down, their middle at 0. */
export function traced(text: string, hand: Hand): Written & { pen: number; paths: string[] } {
  const l = laid(text, hand)
  const paths: string[] = []
  const at = ([x, y]: P) => `${(x * l.unit).toFixed(1)} ${(-y * l.unit).toFixed(1)}`
  drawn(l, hand, ({ runs: pieces }, letter) => { paths[letter] = (paths[letter] ?? '') + `M${at(pieces[0][0])}` + pieces.flatMap((run) => run.slice(1).map((p) => `L${at(p)}`)).join('') })
  return { ...l, pen: 2 * (hand.fat ?? FAT) * l.unit, paths: Array.from(paths, (p) => p ?? '') }
}
