import type { Shop } from '../wear'
import { ease, shape, spot, stroke, wash, type Pen } from './paint'

// Six brush widths across at the start. He doesn't measure the last word.
const ALPHABET: Record<string, string> = {
  U: 'M1 0 L0 33 Q1 52 23 51 Q47 51 47 32 L49 -1',
  N: 'M-1 51 L0 0 L46 49 L48 0',
  D: 'M1 50 L0 0 C62 -5 64 50 1 50',
  E: 'M46 0 L0 1 L0 51 L48 50 M1 24 L39 23',
  R: 'M0 51 L2 1 C61 -9 62 28 4 27 M23 27 L48 50',
  W: 'M-2 0 L6 51 L24 12 L39 50 L51 0',
  M: 'M-1 50 L3 0 L25 33 L47 0 L50 51',
  A: 'M-2 51 L24 -1 L51 51 M9 35 L41 34',
  G: 'M46 6 C30 -8 -2 1 0 29 C2 58 32 54 48 45 L47 26 L28 26',
  T: 'M-1 0 L48 -1 M23 1 L24 51',
}

function handPaint(c: Pen): void {
  let x = 81
  const phrase = 'UNDER NEW MANAGEMENT'
  for (let i = 0; i < phrase.length; i++) {
    const letter = phrase[i]
    const red = i > 5 && i < 9
    if (letter === ' ') {
      x += 24
      continue
    }
    const size = i < 10 ? 0.75 : 0.67 - (i - 10) * 0.035
    c.save()
    c.translate(x, 4 + 2 * Math.sin(i * 8))
    c.transform(size, Math.sin(i * 3.4) * 0.057, -0.074 + 0.072 * Math.sin(i * 11), 0.96, 0, 0)
    c.lineCap = 'square'
    c.lineJoin = 'round'
    stroke(c, ALPHABET[letter], letter === 'T' ? 15 : 12.8, red ? '#e21650' : '#471738')
    c.restore()
    x += 70 * size + (i >= 10 ? 2.5 : 0)
  }
  shape(c, 'M364 64 Q451 53 531 64 L471 63 L378 69Z', '#e21650', 0)
}

function tape(c: Pen, x: number, y: number, angle: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(0.69, 0.78)
  const cut = 'M-52 -19 L-46 -11 L-52 -5 L-46 0 L-52 7 L-46 12 L-52 19 H50 L45 12 L50 6 L45 0 ' +
    'L50 -7 L45 -13 L50 -19Z'
  shape(c, cut, '#ffc67ecf', 2, '#8b4939a8')
  stroke(c, 'M-39 -11 H18 M28 -11 H38', 4, '#fff6ccbf')
  c.restore()
}

function roll(c: Pen, x: number): void {
  c.save()
  c.translate(x, 0)
  const g = c.createLinearGradient(-39, 0, 10, 0)
  g.addColorStop(0, '#c96a4c')
  g.addColorStop(0.5, '#ffecad')
  g.addColorStop(0.68, '#fffbe0')
  g.addColorStop(1, '#eca959')
  shape(c, 'M-38 -9 Q-7 -21 12 -8 V80 Q-8 94 -38 82Z', g, 5)
  spot(c, -13, 80, 25, 7, '#6a2339')
  spot(c, -8, 80, 15, 4, '#dc864c')
  c.restore()
}

export const banner: Shop['banner'] = (c, { on, w, h, t }) => {
  if (on <= 0) return
  c.save()
  const height = Math.min(0.094 * h, w * 0.102)
  c.scale(w / 1000, height / 117)
  c.lineJoin = c.lineCap = 'round'
  c.beginPath()
  c.rect(0, 0, 1000, 117)
  c.clip()
  c.translate(0, 32)
  c.transform(1, -0.011, 0.029, 1, 0, 0)
  const end = 49 + 929 * ease(on, 0, 0.94)
  const flap = 10 + 5 * Math.sin(t * 3.7) + 10 * (1 - on)
  const sheet = 'M27 -21 L249 -10 L283 -17 L603 -5 L688 -13 L949 -14 L986 2 ' +
    `L981 ${74 + flap} L894 65 L639 78 L375 73 L343 67 L41 76Z`
  c.save()
  c.beginPath()
  c.rect(0, -30, end + 8, 132)
  c.clip()
  shape(c, sheet, wash(c, -16, 76, '#ffedb5', '#fff8d8', '#ffe7a4'), 6)
  shape(c, 'M250 -11 L284 -15 L372 71 L344 65Z M603 -4 L684 -12 L639 76 L626 51Z', '#c362372c', 0)
  stroke(c, 'M284 -13 L312 14 M685 -9 L671 27 M371 68 L352 50', 4, '#fffbea')
  handPaint(c)
  shape(c, `M894 65 L981 ${74 + flap} L980 27 Q965 76 894 65Z`, '#e69b5c', 3, '#9f4330')
  c.restore()
  tape(c, 37, 8, -0.73)
  if (on < 0.97) {
    c.globalAlpha *= 1 - ease(on, 0.89, 0.97)
    roll(c, end)
  } else {
    tape(c, 964, 12 + (1 - on) * 260, 0.8)
  }
  c.restore()
}
