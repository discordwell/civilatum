// A match lost in the citizens' office: the same dance, before the five windows. You have a number as well by then, in what
// you can see of your hand, and the board has got to it.
import { BEAT, stageOf } from './ending'
import type { EndingFrame } from './ending'
import { STUFF, Sink, WORLD, ball, box, hex, rod, shade, smooth, tube } from './mesh'
import type { Frame, V3 } from './mesh'
import { letter } from './letters'
import { band } from './words'
import type { Room } from './words'

const { gloss, glow, leather, cloth, brass } = STUFF

/** The board, in beats: a word on each beat of the dance, then the number, and it rings; then it goes on as if nothing had been. */
export const BOARD = {
  down: 15.4,
  says: [[16, 'YOUR'], [17, 'NUMBER'], [18, 'IS UP'], [19, 'D07'], [22, 'NEXT']],
  ding: 19,
  up: 23.5,
} as const
/** Your ticket. The line is hers. */
const TICKET = 'D07'
const FLAPS = 7

const at = (x: number, y: number, z: number): Frame => ({ ...WORLD, o: [x, y, z] })

/** The windows as one sees them from the floor of the hall: gloss paint, five shutters, one of them up, and nobody at it. */
export function hall(): Sink {
  const s = new Sink()
  const z = -4.2
  const [low, high, dark, tin] = [hex(0x24382c), hex(0x6e4a34), hex(0x2a1612), hex(0x5b4a46)]
  box(s, at(0, 0.7, z - 0.2), [16, 0.72, 0.2], low, gloss)
  box(s, at(0, 4.6, z - 0.2), [16, 3.2, 0.2], high, cloth)
  box(s, at(0, 1.42, z + 0.02), [16, 0.035, 0.03], dark, gloss)
  box(s, at(0, 0.1, z + 0.03), [16, 0.1, 0.04], dark, gloss)
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.75
    const open = i === 0
    box(s, at(x, 1.95, z + 0.01), [1.12, 0.95, 0.02], open ? hex(0xe8a04a) : dark, open ? glow : leather)
    box(s, at(x, 0.98, z + 0.14), [1.24, 0.05, 0.2], hex(0x7a4a2c), gloss)
    for (const e of [-1, 1]) box(s, at(x + e * 1.16, 1.95, z + 0.05), [0.06, 1, 0.07], dark, gloss)
    box(s, at(x, 2.95, z + 0.05), [1.24, 0.07, 0.08], dark, gloss)
    // Slats: down, or only their roll at the top.
    for (let k = 0; k < (open ? 3 : 17); k++) box(s, at(x, 2.83 - k * 0.108, z + 0.06), [1.09, 0.048, 0.022], tin, gloss)
    box(s, at(x, 3.42, z + 0.05), [0.3, 0.3, 0.04], open ? hex(0xffcf5a) : hex(0x4a3a34), open ? glow : cloth)
    // Window 3's number is the only one one can read.
    if (open) letter(s, '3', at(x, 3.42, z + 0.1), 0.42, { front: dark, side: dark, depth: 0.03, stuff: cloth })
  }
  for (const x of [-2.1, 2.1]) {
    rod(s, [x, 5.7, -1.6], [x, 4.2, -1.6], 0.018, dark)
    box(s, at(x, 4.15, -1.6), [0.7, 0.05, 0.16], shade(tin, 0.7), gloss)
    for (const e of [-0.07, 0.07]) tube(s, [-0.62, 0.62].map((d) => ({ o: [x + d, 4.08, -1.6 + e] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: 0.032, rz: 0.032 })), { c: hex(0xffb070), stuff: glow, segs: 8 })
  }
  // The bell on the counter.
  ball(s, at(0.7, 1.08, z + 0.2), [0.1, 0.07, 0.1], hex(0xe0a63a), brass, 14)
  return s
}

type C = CanvasRenderingContext2D
const lettering = (c: C, px: number): void => {
  c.font = `900 ${px.toFixed(1)}px "Archivo Variable", system-ui, sans-serif`
  c.fontStretch = 'condensed'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
}

/** The board comes down on its chains into the room over their heads. */
export function boardWords(c: C, f: EndingFrame, b: number): void {
  if (b < BOARD.down || b > BOARD.up + 0.6) return
  const r: Room = band(f, f.h * 0.05, f.h * 0.3)
  const cell = Math.min((r.w * 0.9) / FLAPS, r.h / 1.75)
  const [w, h] = [cell * FLAPS, cell * 1.62]
  const s = b - BOARD.down
  const come = s < 0.6 ? smooth(s / 0.6) : 1 + 0.06 * Math.exp(-3 * (s - 0.6)) * Math.sin((s - 0.6) * 11)
  const y = r.y + h * 0.5 - (r.y + h * 1.4) * (1 - come + smooth((b - BOARD.up) / 0.5))
  c.save()
  c.translate(r.x + r.w / 2, y)
  c.rotate(0.022 * Math.sin(b * Math.PI) + 0.05 * Math.exp(-1.6 * s) * Math.sin(s * 7))
  const beat = 1 + 0.03 * Math.exp(-5 * (b % 1))
  c.scale(beat, beat)
  c.strokeStyle = '#150f12'
  c.lineWidth = Math.max(2, cell * 0.09)
  for (const e of [-0.36, 0.36]) {
    c.beginPath()
    c.moveTo(e * w, -h / 2)
    c.lineTo(e * w, -h / 2 - f.h)
    c.stroke()
  }
  const rim = cell * 0.16
  c.fillStyle = '#3a4146'
  c.fillRect(-w / 2 - rim * 1.6, -h / 2 - rim * 1.6, w + rim * 3.2, h + rim * 3.2)
  c.fillStyle = '#0e0c12'
  c.fillRect(-w / 2 - rim, -h / 2 - rim, w + 2 * rim, h + 2 * rim)
  const now = [...BOARD.says].reverse().find(([from]) => b >= from) ?? [BOARD.down, '']
  const since = b - now[0]
  const text = ' '.repeat(Math.floor((FLAPS - now[1].length) / 2)) + now[1]
  const rang = b >= BOARD.ding && b < BOARD.says[4][0]
  const lit = rang && Math.floor((b - BOARD.ding) * 4) % 2 === 0
  for (let i = 0; i < FLAPS; i++) {
    const x = (i - (FLAPS - 1) / 2) * cell
    const runs = since < 0.18 + 0.05 * i
    const ch = runs ? String.fromCharCode(65 + (Math.floor(since * 40) + i * 7) % 26) : (text[i] ?? ' ')
    c.fillStyle = '#241f2b'
    c.fillRect(x - cell * 0.46, -h / 2, cell * 0.92, h)
    c.save()
    c.translate(x, h * 0.03)
    if (runs) c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(since * 60 + i)))
    lettering(c, h * 0.98)
    c.fillStyle = rang ? (lit ? '#ffcf3f' : '#ff6a3a') : '#fff0cd'
    c.fillText(ch, 0, 0, cell * 0.84)
    c.restore()
    c.fillStyle = '#0e0c12'
    c.fillRect(x - cell * 0.5, -h * 0.012, cell, h * 0.024)
  }
  c.restore()
}

/** The ticket in your glove, `x`, `y` where the glove is in the picture. It goes up when it is its turn. */
export function ticketWords(c: C, f: EndingFrame, b: number, x: number, y: number): void {
  if (b < 1 || b > 28.4) return
  const m = Math.min(stageOf(f), f.h * 1.5)
  const turn = smooth((b - BOARD.ding) / 0.35) * (1 - smooth((b - 22.6) / 0.6))
  const w = m * (0.15 + 0.035 * turn)
  const h = w * 0.62
  c.save()
  c.translate(Math.min(x, stageOf(f) - w * 0.6), Math.min(y, f.h - h * 0.42) - turn * f.h * 0.1)
  c.rotate(-0.2 + 0.14 * turn + (0.05 * turn) * Math.sin(b * Math.PI * 4))
  c.globalAlpha = smooth((b - 1) / 0.3)
  c.fillStyle = '#00000066'
  c.fillRect(-w / 2 + w * 0.03, -h / 2 + w * 0.04, w, h)
  c.fillStyle = turn > 0.5 && Math.floor((b - BOARD.ding) * 4) % 2 === 0 ? '#ffe08a' : '#f4e6bf'
  c.fillRect(-w / 2, -h / 2, w, h)
  // Torn off the roll.
  c.beginPath()
  for (let i = 0; i <= 10; i++) c.lineTo(-w / 2 + (w * i) / 10, -h / 2 - (i % 2 ? h * 0.05 : 0))
  c.lineTo(w / 2, -h / 2 + 1)
  c.lineTo(-w / 2, -h / 2 + 1)
  c.fill()
  c.fillStyle = '#b32a1b'
  c.fillRect(-w / 2, -h / 2 + h * 0.06, w, h * 0.17)
  c.fillStyle = '#fff0cf'
  lettering(c, h * 0.15)
  c.fillText('YOUR NUMBER', 0, -h / 2 + h * 0.155, w * 0.9)
  c.fillStyle = '#231a20'
  lettering(c, h * 0.78)
  c.fillText(TICKET, 0, h * 0.17, w * 0.88)
  c.restore()
}

/** Seconds of the board's noises: the flaps, and the bell. */
export const BOARD_SOUNDS = { flips: BOARD.says.map(([from]) => from * BEAT), ding: BOARD.ding * BEAT } as const
