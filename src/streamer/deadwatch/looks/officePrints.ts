// Everything painted or written in the citizens' office.
import { traced } from '../../world/signs/hand'
import { lettered, type Print } from './kit'

type C2 = CanvasRenderingContext2D

/** A sheet of paper somebody wrote on with a marker. */
const note = (text: string, w = 236, h = 150, back = '#f2e6bd', pen = '#2b2438'): Print => ({
  w, h, glow: .2,
  draw(c) {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#0000001c'
    c.fillRect(0, h * .5, w, 2)
    const l = traced(text, { high: 60, seed: text.length, wobble: .7 })
    const k = Math.min((w * .84) / l.w, (h * .78) / l.h)
    c.translate(w / 2, h / 2)
    c.scale(k, k)
    c.lineCap = c.lineJoin = 'round'
    c.lineWidth = l.pen
    c.strokeStyle = pen
    for (const d of l.paths) c.stroke(new Path2D(d))
  },
})

/** A number over a window: one of them is open. */
const number = (n: number): Print => ({
  w: 120, h: 120, glow: n === 3 ? .95 : .1,
  draw(c, w, h) {
    c.fillStyle = n === 3 ? '#ffd76b' : '#6f6a55'
    c.fillRect(0, 0, w, h)
    c.fillStyle = n === 3 ? '#2a1408' : '#2f2c24'
    c.font = '900 104px "Archivo Variable"'
    c.fillText(String(n), w / 2, h * .54)
  },
})

const clock: Print = {
  w: 190, h: 190, glow: .3,
  draw(c, w) {
    const r = w / 2
    c.fillStyle = '#2a2018'
    c.fillRect(0, 0, w, w)
    c.translate(r, r)
    c.fillStyle = '#f4ecd0'
    c.beginPath()
    c.arc(0, 0, r * .9, 0, 7)
    c.fill()
    c.fillStyle = '#241c18'
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      c.fillRect(-4, -r * .84, 8, i % 3 === 2 ? 26 : 13)
    }
    // It stopped at the beginning of lunch.
    c.fillRect(-6, -r * .52, 12, r * .6)
    c.rotate(.045)
    c.fillStyle = '#b8301f'
    c.fillRect(-4, -r * .76, 8, r * .86)
  },
}

/** The head of the office, in oil. He has been in it for some time as well. */
const portrait: Print = {
  w: 176, h: 222, glow: .22,
  draw(c, w, h) {
    c.fillStyle = '#b98a3a'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#4b2f22'
    c.fillRect(14, 14, w - 28, h - 28)
    const oval = (x: number, y: number, rx: number, ry: number, tint: string) => {
      c.fillStyle = tint
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, 7)
      c.fill()
    }
    const x = w / 2
    c.save()
    c.beginPath()
    c.rect(14, 14, w - 28, h - 28)
    c.clip()
    oval(x, h * .98, 74, 72, '#232a35')
    oval(x, h * .74, 16, 26, '#e9dfc4')
    oval(x, h * .44, 38, 48, '#a5ae8c')
    oval(x - 16, h * .42, 11, 12, '#1a1a18')
    oval(x + 16, h * .42, 11, 12, '#1a1a18')
    oval(x - 15, h * .42, 3, 3, '#f1b84a')
    oval(x + 17, h * .42, 3, 3, '#f1b84a')
    c.fillStyle = '#1a1a18'
    c.fillRect(x - 18, h * .55, 36, 9)
    c.fillStyle = '#ded3a8'
    for (let i = 0; i < 4; i++) c.fillRect(x - 15 + i * 9, h * .55, 5, 6)
    // The chain, and the hair he has kept.
    c.strokeStyle = '#f0c14e'
    c.lineWidth = 7
    c.beginPath()
    c.arc(x, h * .72, 44, .35, 2.8)
    c.stroke()
    oval(x, h * .93, 13, 13, '#f0c14e')
    c.strokeStyle = '#3a342c'
    c.lineWidth = 3
    for (let i = -2; i < 3; i++) {
      c.beginPath()
      c.arc(x + 6, h * .5, 62, -1.75 + i * .05, -1.2 + i * .03)
      c.stroke()
    }
    c.restore()
  },
}

const poster = (lines: readonly string[], back: string, letters: string, w: number, h: number): Print => ({
  w, h, glow: .25,
  draw(c: C2) {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.strokeStyle = letters
    c.lineWidth = 6
    c.strokeRect(12, 12, w - 24, h - 24)
    c.fillStyle = letters
    const line = (h - 40) / lines.length
    lines.forEach((t, i) => {
      c.font = `900 ${(line * .86).toFixed(0)}px "Archivo Variable"`
      c.fillText(t, w / 2, 20 + line * (i + .53), w - 48)
    })
  },
})

const PRINTS = {
  noRunning: lettered('NO RUNNING', '#f3e8cc', '#b32a1b', 440, 104, .3),
  quiet: lettered('QUIET PLEASE', '#2c4a3f', '#f3e4b4', 440, 88, .25),
  exit: lettered('EXIT', '#0d5b34', '#d9ffe2', 200, 76, 1.1),
  staff: poster(['STAFF', 'ONLY'], '#b32a1b', '#fff0cf', 230, 160),
  turn: poster(['YOUR', 'TURN', 'WILL', 'COME'], '#e2a63a', '#2a1c14', 220, 300),
  take: lettered('TAKE A NUMBER', '#c23220', '#fff0cf', 300, 70, .5),
  canteen: lettered('CANTEEN', '#24382f', '#f3e4b4', 300, 70),
  clock,
  portrait,
  one: number(1),
  two: number(2),
  three: number(3),
  four: number(4),
  five: number(5),
  back5: note('BACK IN\n5 MINUTES'),
  lunch: note('LUNCH'),
  see5: note('SEE\nWINDOW 5'),
  see4: note('SEE\nWINDOW 4'),
  year: lettered('EMPLOYEE OF THE YEAR', '#24382f', '#f3e4b4', 440, 64, .3),
  night: poster(['WE HAVE', 'ALL NIGHT'], '#2f4d6b', '#f3e4b4', 300, 190),
  smile: note('SMILE!', 200, 110, '#f6d24d'),
} satisfies Record<string, Print>

export type PrintId = keyof typeof PRINTS
export const prints: readonly Print[] = Object.values(PRINTS)
export const printOf = (id: PrintId): number => Object.keys(PRINTS).indexOf(id)
