// The words that lie over an ending, on their own canvas: her name card, the streak, the taunts, and YOU LOSE stamped
// on everything. The first YOU WIN and YOU LOSE are not here: they stand in the scene.
import { LOSS, WIN, WORDS } from './ending'
import type { EndingFrame } from './ending'
import type { Box } from '../hud'
import { clamp, lerp, smooth } from './mesh'

type C = CanvasRenderingContext2D

/** A part of the picture, clear of what lies over it. */
export interface Room {
  x: number
  y: number
  w: number
  h: number
}

/** The biggest part of a band of the picture that the cover leaves: beside it, or under it. */
export function roomFor(f: Pick<EndingFrame, 'w' | 'h' | 'cover'>, y0: number, y1: number, want: number): Room {
  const pad = Math.max(6, 0.02 * Math.min(f.w, f.h))
  const all: Room = { x: pad, y: y0, w: f.w - 2 * pad, h: y1 - y0 }
  const c = f.cover
  if (!c || c.y > y1 || c.y + c.h < y0 || c.w < 8) return all
  const left = c.x + c.w / 2 > f.w / 2
  const beside: Room = left ? { ...all, w: c.x - 2 * pad } : { ...all, x: c.x + c.w + pad,
    w: f.w - c.x - c.w - 2 * pad }
  const under: Room = { ...all, y: c.y + c.h + pad / 2, h: y1 - c.y - c.h - pad / 2 }
  // Whichever lets a line this many times as wide as it is tall be the taller.
  const tall = (r: Room): number => Math.min(r.h, r.w / want)
  return tall(under) > tall(beside) ? under : beside
}

function font(c: C, px: number, stretch: 'condensed' | 'normal' | 'expanded' = 'normal', weight = 900): void {
  c.font = `${weight} ${px.toFixed(1)}px "Archivo Variable", system-ui, sans-serif`
  c.fontStretch = stretch
}

/** Text as big as fits a width and a height, its middle at 0, 0; returns its size. */
function fitted(c: C, text: string, w: number, h: number,
  stretch: 'condensed' | 'normal' | 'expanded' = 'normal'): { px: number; w: number } {
  font(c, 100, stretch)
  const px = Math.min(h / 0.74, (100 * w) / Math.max(1, c.measureText(text).width))
  font(c, px, stretch)
  return { px, w: c.measureText(text).width }
}

/** A line cut out of card: a thick dark edge, a face, a side below it. */
function cut(c: C, text: string, px: number, face: string, side: string, edge = '#12060a'): void {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  const deep = Math.max(2, px * 0.07)
  c.lineWidth = Math.max(3, px * 0.17)
  c.strokeStyle = edge
  c.strokeText(text, 0, deep * 0.5)
  c.fillStyle = side
  for (let i = Math.ceil(deep); i > 0; i -= 1.5) c.fillText(text, 0, i)
  c.fillStyle = face
  c.fillText(text, 0, 0)
}

const back = (x: number): number => {
  const u = clamp(x) - 1
  return 1 + 2.6 * u * u * u + 1.6 * u * u
}

function placed(c: C, x: number, y: number, k: number, turn: number, draw: () => void): void {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(k, k)
  draw()
  c.restore()
}

/** Her name card and her streak: `side` boxes the picture has left for them. */
export function winWords(c: C, f: EndingFrame, b: number, card: Room, row: Room): void {
  const on = b >= 5.5 && b < 14.6
  if (on) {
    const u = back((b - 5.5) / 0.8) * (1 - smooth((b - 14) / 0.6))
    const out = (1 - u) * -(card.x + card.w + 20)
    const h = Math.min(card.h, card.w * 0.52)
    const y = card.y + card.h - h
    c.save()
    c.translate(card.x + out, y)
    const name = fitted(c, WORDS.name, card.w * 0.8, h * 0.56, 'expanded')
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
    c.lineJoin = 'round'
    c.lineWidth = name.px * 0.16
    c.strokeStyle = '#0a1420'
    c.strokeText(WORDS.name, 0, h * 0.56)
    c.fillStyle = '#ffd23f'
    c.fillText(WORDS.name, 0, h * 0.56)
    // Who she is, on a strip of ticket.
    const [first, second] = WORDS.who.split(/(?<=\.) /) as [string, string]
    const line = h * 0.19
    font(c, line * 0.86, 'condensed', 800)
    for (const [i, t] of [first, second].entries()) {
      const show = smooth((b - 6 - i * 1.5) / 0.4)
      if (show <= 0) continue
      font(c, Math.min(line * 0.9, (line * 0.9 * (card.w - line)) / Math.max(1, c.measureText(t).width)), 'condensed',
        800)
      const w = c.measureText(t).width + line * 0.7
      c.fillStyle = i ? '#c8322f' : '#f6e7bf'
      c.fillRect(0, h * 0.63 + i * line * 1.06, w * show, line)
      if (show < 1) continue
      c.fillStyle = i ? '#fff3d6' : '#1c2733'
      c.textBaseline = 'middle'
      c.fillText(t, line * 0.35, h * 0.63 + i * line * 1.06 + line * 0.54)
    }
    c.restore()
  }
  if (b >= WIN.bellFrom) {
    const t = WORDS.inARow(f.streak)
    const hit = b - WIN.bellFrom
    const size = fitted(c, t, row.w * 0.94, Math.min(row.h * 0.5, row.w * 0.12), 'condensed')
    const pulse = 1 + 0.05 * Math.exp(-5 * (b % 1))
    placed(c, row.x + row.w / 2, row.y + row.h - size.px * 0.5, back(hit / 0.7) * pulse, -0.035, () => {
      fitted(c, t, row.w * 0.94, Math.min(row.h * 0.5, row.w * 0.12), 'condensed')
      cut(c, t, size.px, '#fff3c9', '#e0662a', '#0a1420')
    })
  }
}

/** Slammed down: big and faint, then on the page, with a knock to it. */
const slam = (s: number): { k: number; a: number } => ({ k: s < 0 ? 0 : 1 + 1.1 * (1 - smooth(s / 0.16)) +
  0.07 * Math.exp(-6 * s) * Math.sin(20 * s), a: smooth(s / 0.08) })

export function lossWords(c: C, f: EndingFrame, b: number): void {
  const { w, h } = f
  // The picture closes in from its edges.
  const dark = c.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.hypot(w, h) * 0.56)
  dark.addColorStop(0, 'rgba(14,0,2,0)')
  dark.addColorStop(1, `rgba(14,0,2,${(0.5 + 0.1 * Math.exp(-4 * (b % 1))).toFixed(3)})`)
  c.fillStyle = dark
  c.fillRect(0, 0, w, h)
  const m = Math.min(w, h)
  // HA, HA, HA: off him to either side, clear of his face.
  LOSS.laughs.forEach((at, i) => {
    const s = b - at
    if (s < 0 || s > 1.7) return
    const side = i % 2 ? 1 : -1
    const u = 1 - Math.exp(-2.2 * s)
    const px = m * (0.13 + 0.014 * i)
    const x = clamp(w * (0.5 + side * lerp(0.24, 0.33 + 0.04 * (i % 3), u)), px * 0.95, w - px * 0.95)
    // Under the corner that is covered, on that side.
    const cover = f.cover && x + px > f.cover.x && x - px < f.cover.x + f.cover.w ? f.cover.y + f.cover.h : 0
    const y = Math.max(cover + px * 0.7, h * (0.44 - 0.06 * (i % 3)) - u * h * 0.16)
    c.globalAlpha = 1 - smooth((s - 1.1) / 0.6)
    placed(c, x, y, back(s / 0.3), side * (0.12 + 0.1 * (i % 3)), () => {
      font(c, px, 'expanded')
      cut(c, 'HA', px, '#ffe14a', '#c22a1c')
    })
    c.globalAlpha = 1
  })

  // The streak runs out, and is stamped flat.
  if (b >= LOSS.count && b < LOSS.danceFrom + 0.2) {
    const s = b - LOSS.count
    const go = 1 - smooth((b - LOSS.danceFrom + 0.3) / 0.5)
    const r = roomFor(f, h * 0.06, h * 0.72, 1.5)
    const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
    c.globalAlpha = go
    if (f.streak > 0) {
      const gone = b - LOSS.gone
      const top = Math.min(r.h * 0.2, r.w * 0.13)
      placed(c, cx, r.y + top * 0.6, slam(s).k, -0.03, () => {
        const q = fitted(c, WORDS.streak, r.w * 0.8, top, 'condensed')
        cut(c, WORDS.streak, q.px, '#ffffff', '#8a1a14')
      })
      if (gone < 0) {
        // One down for each of them, whatever there were, the last of them on the last beat but one.
        const left = Math.max(0, Math.ceil(f.streak * (1 - Math.max(0, s - 0.5) / 2)))
        const tick = f.streak > 0 ? (Math.max(0, s - 0.5) * f.streak) / 2 : 0
        const knock = left > 0 ? 1 + 0.16 * Math.exp(-7 * (tick % 1)) : 1 +
          0.06 * Math.sin(b * 30) * (b > LOSS.gone - 0.6 ? 1 : 0)
        placed(c, r.x + r.w * 0.34, cy + top * 0.6, slam(s - 0.2).k * knock, 0, () => {
          const q = fitted(c, String(left), r.w * 0.5, r.h * 0.56, 'expanded')
          cut(c, String(left), q.px, left > 0 ? '#ffe14a' : '#ff4a36', '#8a1a14')
        })
      } else {
        const flat = slam(gone)
        placed(c, r.x + r.w * 0.34, cy + top * 0.7, flat.k, -0.09, () => {
          const q = fitted(c, WORDS.gone, r.w * 0.64, r.h * 0.44, 'expanded')
          cut(c, WORDS.gone, q.px, '#ff4a36', '#6a0d0a')
        })
        // The pieces of the nought.
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4
          const v = 0.5 + 0.5 * ((i * 37) % 10) / 10
          const t = gone * 0.47
          placed(c, r.x + r.w * 0.36 + Math.cos(a) * v * t * w * 0.9,
            cy + (Math.sin(a) * v * t * 0.8 + t * t * 1.5) * h * 0.9, 1, a + gone * 6, () => {
            c.fillStyle = i % 3 ? '#ff4a36' : '#ffe14a'
            c.fillRect(-m * 0.022, -m * 0.012, m * 0.05, m * 0.026)
          })
        }
      }
    } else {
      const parts = WORDS.none.split(/(?<=\.) /)
      parts.forEach((t, i) => {
        const at = s - i
        if (at < 0) return
        const line = r.h / parts.length
        placed(c, r.x + r.w * 0.34, r.y + line * (i + 0.5), slam(at).k, [-0.05, 0.04, -0.03][i]!, () => {
          const q = fitted(c, t, r.w * 0.62, line * 0.66, i === 2 ? 'expanded' : 'condensed')
          cut(c, t, q.px, ['#ffffff', '#ffe14a', '#ff4a36'][i]!, '#6a0d0a')
        })
      })
    }
    c.globalAlpha = 1
  }

  // The taunts, one at a time, over the heads of the dancers.
  LOSS.taunts.forEach((at, i) => {
    const next = LOSS.taunts[i + 1] ?? LOSS.stamps[0]
    if (b < at || b >= next) return
    const s = b - at
    const r = roomFor(f, h * 0.04, h * 0.27, 6)
    const t = WORDS.taunts[i]!
    const beat = 1 + 0.045 * Math.exp(-5 * (b % 1))
    placed(c, r.x + r.w / 2, r.y + r.h / 2, slam(s).k * beat, [-0.045, 0.035, -0.06][i]!, () => {
      const q = fitted(c, t, r.w * 0.94, r.h * 0.8, i === 2 ? 'expanded' : 'condensed')
      cut(c, t, q.px, ['#ffffff', '#ffe14a', '#ff4a36'][i]!, ['#8a1a14', '#a33a12', '#6a0d0a'][i]!)
    })
  })

  // And again. And again.
  const spots: readonly (readonly [number, number, number, number])[] = [[0.34, 0.24, -0.16, 0.5],
    [0.66, 0.5, 0.13, 0.6], [0.4, 0.74, -0.1, 0.74], [0.5, 0.42, 0.06, 0.96]]
  LOSS.stamps.forEach((at, i) => {
    const s = b - at
    if (s < 0 || b > LOSS.last + 0.9) return
    const [x, y, turn, k] = spots[i]!
    const wide = w * k
    const cover: Box | null = f.cover
    // Off the face in the corner.
    const sink = cover && y * h < cover.y + cover.h + h * 0.08 && x * w + wide / 2 > cover.x ? Math.max(0,
      cover.y + cover.h + h * 0.09 - y * h) : 0
    c.globalAlpha = slam(s).a * (1 - smooth((b - LOSS.last) / 0.3))
    placed(c, clamp(x * w, wide / 2 + 4, w - wide / 2 - 4), y * h + sink, slam(s).k, turn, () => {
      const q = fitted(c, WORDS.again, wide * 0.94, h * 0.3, 'expanded')
      cut(c, WORDS.again, q.px, i % 2 ? '#ffffff' : '#ff4a36', i % 2 ? '#c22a1c' : '#6a0d0a')
    })
    c.globalAlpha = 1
  })
}
