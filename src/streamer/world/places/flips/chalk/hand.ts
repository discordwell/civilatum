// One hand, one piece of chalk. Whatever is drawn on the back of the rim goes through this pen: a few points make a line that is round, swells and thins as a hand presses, and shivers a little
// from one picture to the next. It draws on a sheet: x along the wall and y up from the drawn road, in metres; who holds the sheet against the wall is outside.ts.

/** A piece of a line: its four corners on the sheet, one side and the other of where it begins and ends, and how hard it was pressed there, 0 to 1. */
export type Lay = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number, from: number, to: number) => void

const DEEP = 12, MOST = 160
/** Metres between two points of a round line, for a sheet at full size; how far a point shivers, and how thick the chalk is, both in the size of what is drawn. */
const FINE = 0.2, SHIVER = 0.018, THICK = 0.05

/** Numbers from -1 to 1, thrown once: a hand that shivers asks for thousands of them in every picture. */
const THROWN = Float64Array.from({ length: 4096 }, (_, i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1 })
/** One of them, always the same for the same three. */
export const shake = (a: number, b: number, c: number): number => THROWN[(Math.imul(a | 0, 1597) + Math.imul(b | 0, 51749) + Math.imul(c | 0, 244944)) & 4095]!

export class Pen {
  /** Where the next line goes: x' = a x + c y + e, y' = b x + d y + f. */
  private a = 1; private b = 0; private c = 0; private d = 1; private e = 0; private f = 0
  private readonly kept = new Float64Array(DEEP * 7)
  private deep = 0
  /** How large it draws now, for its thickness and its shiver. */
  private size = 1
  private nth = 0
  private picture = 0
  private readonly px = new Float64Array(MOST); private readonly py = new Float64Array(MOST)
  /** How hard it presses, over all: a drawing pales with it. */
  press = 1
  /** So many metres of line are left in it: whatever is only just being drawn ends there. */
  left = Infinity
  /** Round holes in the sheet, x, y and r of each: no line goes through them. What stands before something has wiped it. */
  readonly holes = new Float64Array(3 * 8)
  wiped = 0
  /** Nothing is drawn between these two along the wall, or nothing but there. */
  gap: { from: number; to: number; only?: boolean } | null = null
  /** And nothing lower than this: whoever is in a hole is behind the edge of it. */
  low = -Infinity
  /** From far away: only the lines that make it what it is, and with half as many corners. */
  plain = false
  /** The piece of chalk is so many times as thick: whoever looks from far away would see threads. */
  thick = 1

  constructor(private readonly lay: Lay) {}

  /** A new picture: `which` of them, and a number of its own for whatever is drawn, so that no two shiver alike. */
  begin(which: number, own = 0): this {
    this.picture = which
    this.nth = own * 97
    this.deep = this.wiped = 0
    this.a = this.d = this.size = this.press = 1
    this.b = this.c = this.e = this.f = 0
    this.left = Infinity
    this.gap = null
    this.low = -Infinity
    this.plain = false
    this.thick = 1
    return this
  }
  /** From here on in a place of its own: there, turned to the left, so large; `wide` below 0 looks the other way. */
  push(x: number, y: number, turn = 0, wide = 1, high = Math.abs(wide)): this {
    const { a, b, c, d, e, f, kept } = this, k = this.deep++ * 7
    kept[k] = a; kept[k + 1] = b; kept[k + 2] = c; kept[k + 3] = d; kept[k + 4] = e; kept[k + 5] = f; kept[k + 6] = this.size
    const [n, m] = [Math.cos(turn), Math.sin(turn)]
    this.a = (a * n + c * m) * wide; this.b = (b * n + d * m) * wide
    this.c = (c * n - a * m) * high; this.d = (d * n - b * m) * high
    this.e = a * x + c * y + e; this.f = b * x + d * y + f
    this.size *= Math.sqrt(Math.abs(wide * high))
    return this
  }
  pop(): this {
    const k = --this.deep * 7, { kept } = this
    this.a = kept[k]!; this.b = kept[k + 1]!; this.c = kept[k + 2]!; this.d = kept[k + 3]!; this.e = kept[k + 4]!; this.f = kept[k + 5]!; this.size = kept[k + 6]!
    return this
  }
  /** Where a point lies on the sheet. */
  x(x: number, y: number): number { return this.a * x + this.c * y + this.e }
  y(x: number, y: number): number { return this.b * x + this.d * y + this.f }
  /** Whatever is drawn after this keeps out of a round of it. */
  wipe(x: number, y: number, r: number): void {
    if (this.wiped >= this.holes.length) return
    this.holes[this.wiped++] = this.x(x, y); this.holes[this.wiped++] = this.y(x, y); this.holes[this.wiped++] = r * this.size
  }
  private out(x: number, y: number): boolean {
    if (y < this.low) return true
    if (this.gap && (x > this.gap.from && x < this.gap.to) !== !!this.gap.only) return true
    for (let i = 0; i < this.wiped; i += 3) if ((x - this.holes[i]!) ** 2 + (y - this.holes[i + 1]!) ** 2 < this.holes[i + 2]! ** 2) return true
    return false
  }
  /** A line through these points, x and y of each, as one draws it: round. `fat` so many times as thick, `hard` how hard it presses; `sharp`: from point to point, with corners. */
  line(p: readonly number[], fat = 1, hard = 1, how: { closed?: boolean; sharp?: boolean; even?: boolean } = {}): void {
    const { closed = false, sharp = false, even = false } = how
    const { px, py, size, picture } = this, n = p.length >> 1, own = this.nth++
    if (this.left <= 0 || n < 2 || (this.plain && fat * hard < 1.05)) return
    // Its points first, each a little beside where it was in the last picture.
    let m = 0
    const by = SHIVER * size, fine = size / (this.plain ? FINE * 3 : FINE), spans = closed ? n : n - 1
    for (let i = 0; i < spans; i++) {
      const next = i + 1 < n ? i + 1 : 0, h = (i ? i - 1 : closed ? n - 1 : 0) * 2, k3 = (closed ? (i + 2) % n : Math.min(n - 1, i + 2)) * 2
      const x1 = p[i * 2]!, y1 = p[i * 2 + 1]!, x2 = p[next * 2]!, y2 = p[next * 2 + 1]!, x0 = p[h]!, y0 = p[h + 1]!, x3 = p[k3]!, y3 = p[k3 + 1]!
      const parts = sharp ? 1 : Math.min(4, Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * fine)))
      const ax = shake(own, i, picture) * by, ay = shake(own, i + 50, picture) * by, bx = shake(own, next, picture) * by, by_ = shake(own, next + 50, picture) * by
      for (let k = 0; k < parts && m < MOST - 1; k++) {
        const t = k / parts, u = 1 - t
        // From one shiver to the next as softly as along the line.
        const x = sharp ? x1 : 0.5 * (2 * x1 + (x2 - x0) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t * t + (3 * x1 - x0 - 3 * x2 + x3) * t * t * t)
        const y = sharp ? y1 : 0.5 * (2 * y1 + (y2 - y0) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t * t + (3 * y1 - y0 - 3 * y2 + y3) * t * t * t)
        px[m] = this.a * x + this.c * y + this.e + ax * u + bx * t; py[m++] = this.b * x + this.d * y + this.f + ay * u + by_ * t
      }
    }
    if (closed) { px[m] = px[0]!; py[m++] = py[0]! }
    else {
      const x = p[n * 2 - 2]!, y = p[n * 2 - 1]!
      px[m] = this.x(x, y) + shake(own, n - 1, picture) * by; py[m++] = this.y(x, y) + shake(own, n + 49, picture) * by
    }
    const w = ((THICK * fat * Math.sqrt(size * 0.8 + 0.2)) / 2 + THICK * 0.2) * (fat < 5 ? this.thick : 1), checks = this.wiped > 0 || !!this.gap || this.low > -99
    let lx = 0, ly = 0, rx = 0, ry = 0, was = 0
    for (let i = 0; i < m; i++) {
      const h = i ? i - 1 : closed ? m - 2 : 0, j = i < m - 1 ? i + 1 : closed ? 1 : i
      const dx = px[j]! - px[h]!, dy = py[j]! - py[h]!, l = Math.sqrt(dx * dx + dy * dy) || 1
      // It is set down thin, pressed, and lifted off.
      const u = i / (m - 1), swell = closed || even ? 1 : Math.min(1, 0.5 + u * 5, 0.4 + (1 - u) * 4), k = (w * swell * (1 + 0.16 * shake(own, i, 7))) / l
      const now = this.press * hard * (0.86 + 0.14 * shake(own, i, 3)) * (0.75 + 0.25 * swell)
      const x = px[i]!, y = py[i]!, x0 = x - dy * k, y0 = y + dx * k, x1 = x + dy * k, y1 = y - dx * k
      if (i && this.left > 0) {
        const ox = px[i - 1]!, oy = py[i - 1]!
        this.left -= Math.sqrt((x - ox) ** 2 + (y - oy) ** 2)
        if (!checks || !this.out((x + ox) / 2, (y + oy) / 2)) this.lay(lx, ly, rx, ry, x1, y1, x0, y0, was, now)
      }
      lx = x0; ly = y0; rx = x1; ry = y1; was = now
    }
  }
  /** Round a point, from one angle to another, in radians to the left from straight ahead. */
  bow(x: number, y: number, r: number, from = 0, to = Math.PI * 2, fat = 1, hard = 1, high = r): void {
    const n = Math.max(3, Math.ceil(Math.abs(to - from) / 0.7)), p = arcs[n] ??= new Array<number>(n * 2 + 2).fill(0)
    for (let i = 0; i <= n; i++) { const t = from + ((to - from) * i) / n; p[i * 2] = x + Math.cos(t) * r; p[i * 2 + 1] = y + Math.sin(t) * high }
    this.line(p, fat, hard)
  }
  /** A dot: as large as one presses. */
  dot(x: number, y: number, r: number, hard = 1): void {
    dots[0] = x - r * 0.45; dots[1] = y; dots[2] = x + r * 0.45; dots[3] = y
    this.line(dots, (r * 2) / THICK, hard, { sharp: true, even: true })
  }
  /** Filled in as one does it in a hurry: to and fro, from (x, y), so wide and so high. */
  scribble(x: number, y: number, wide: number, high: number, times: number, fat = 1, hard = 0.7): void {
    const p = zigs[times] ??= new Array<number>((times + 1) * 2).fill(0)
    for (let i = 0; i <= times; i++) { p[i * 2] = x + (i % 2 ? wide : 0) + (i / times - 0.5) * wide * 0.2; p[i * 2 + 1] = y + (high * i) / times }
    this.line(p, fat, hard, { sharp: true })
  }
}
const arcs: number[][] = [], zigs: number[][] = [], dots = [0, 0, 0, 0]
