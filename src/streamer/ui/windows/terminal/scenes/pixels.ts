// What the pixel pictures of the terminal are drawn with: rectangles on whole pixels, puffs of smoke, and a little arithmetic.
export type Ctx = CanvasRenderingContext2D

export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
/** 0..1 of the way through [a, b]. */
export const span = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a))
export const outCubic = (x: number): number => 1 - (1 - x) ** 3
export const outBack = (x: number): number => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
export const inOut = (x: number): number => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
/** Still the same number for the same n: every speck of dust has its own. */
export const noise = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function box(g: Ctx, x: number, y: number, w: number, h: number, ink: string): void {
  g.fillStyle = ink
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

export function puff(g: Ctx, x: number, y: number, r: number, ink: string, alpha: number): void {
  if (r < 0.8 || alpha <= 0.02) return
  g.globalAlpha = Math.min(1, alpha)
  g.fillStyle = ink
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const half = Math.sqrt(Math.max(0, r * r - dy * dy))
    if (half > 0) g.fillRect(Math.round(x - half), Math.round(y + dy), Math.max(1, Math.round(half * 2)), 1)
  }
  g.globalAlpha = 1
}

/** A small picture as rows of letters, one ink a letter; '.' is nothing. */
export type Rows = readonly string[]
export type Inks = Record<string, string>

export function sprite(g: Ctx, rows: Rows, inks: Inks, x: number, y: number): void {
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ink = inks[row[c]!]
      if (!ink) continue
      let c2 = c
      while (row[c2 + 1] === row[c]) c2++
      box(g, x + c, y + r, c2 - c + 1, 1, ink)
      c = c2
    }
  })
}

/** The same picture `k` times as large, turned by `a` radians about its point `at`, which lies on (x, y); `flip` mirrors it. */
export function turned(g: Ctx, rows: Rows, inks: Inks, at: readonly [number, number], x: number, y: number, a: number, k: number, flip = false): void {
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const f = flip ? -1 : 1
  const R = (Math.max(rows[0]!.length, rows.length) + 1) * k
  for (let py = -R; py <= R; py++) {
    for (let px = -R; px <= R; px++) {
      const u = (cos * px * f + sin * py) / k + at[0] + 0.5
      const v = (-sin * px * f + cos * py) / k + at[1] + 0.5
      const ink = inks[rows[Math.floor(v)]?.[Math.floor(u)] ?? '.']
      if (!ink) continue
      g.fillStyle = ink
      g.fillRect(Math.round(x + px), Math.round(y + py), 1, 1)
    }
  }
}
