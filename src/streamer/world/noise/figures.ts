import { spins } from '../ride/fall'
import type { CarModel, State } from '../types'

// Who is seen on the board: the mouse, his cheese, his cars and the ox, from the side. Everybody stands with his feet at 0, 0
// and looks to the right.

type C = CanvasRenderingContext2D
export const INK = '#2b2033'
const CREAM = '#fff1cf'
const CARD = '#cb824d'
export const line = (c: C, x0: number, y0: number, x1: number, y1: number, w = 3) => {
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x1, y1)
  c.stroke()
}
export const blob = (c: C, x: number, y: number, rx: number, ry = rx, a = 0) => {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, 7)
  c.fill()
}
const inked = (c: C, fill: string, w = 4) => {
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = INK
  c.lineWidth = w
  c.stroke()
}
const oval = (c: C, x: number, y: number, rx: number, ry: number, fill: string, a = 0, w = 4) => {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, 7)
  inked(c, fill, w)
}

/** What he has on in each game. */
type Wears = 'helmet' | 'cowboy' | 'box' | 'goggles' | 'glasses'
const WEARS: Record<State['ride']['kind'] | CarModel, Wears> = { wheel: 'helmet', car: 'helmet', wagon: 'cowboy', card: 'box', racer: 'helmet', stunt: 'goggles', family: 'glasses' }

interface Body { long: number; high: number; wheel: number; colour: string }
const BODIES: Record<Exclude<CarModel, 'wagon'>, Body> = {
  card: { colour: CARD, long: 150, high: 62, wheel: 22 }, racer: { colour: '#2f7fe0', long: 150, high: 46, wheel: 25 }, stunt: { colour: '#ef273a', long: 142, high: 50, wheel: 34 }, family: { colour: '#1f8f8c', long: 200, high: 62, wheel: 25 },
}
const seat = (b: Body) => b.wheel + b.high * 0.72
/** How tall he is with all he sits on, and where his mouth is. */
export function sizeOf(s: State): { tall: number; mouth: readonly [x: number, y: number] } {
  if (s.ride.kind === 'wheel') return { tall: 184, mouth: [26, -152] }
  if (s.ride.model === 'wagon') return { tall: 172, mouth: [32, -128] }
  const up = seat(BODIES[s.ride.model])
  return { tall: up + 82, mouth: [32, -up - 50] }
}

/** `steps`: the ox's, counted as his hooves are. `open`: how far the flap of the box is open, 0 to 1. */
export function figure(c: C, s: State, way: number, steps: number, open: number): void {
  const { ride } = s
  if (ride.kind === 'car') return ride.model === 'wagon' ? wagon(c, way, steps, s.tick) : car(c, ride.model, way, s.tick, open)
  if (s.fall) return fallen(c, s)
  // It leans towards us: from the side one sees less of its height, and more of him.
  const lean = ride.lean
  c.save()
  c.save()
  c.scale(1, Math.cos(lean * 0.95))
  cheese(c, ride.turn, !!ride.whole)
  c.restore()
  c.translate(0, -104 * Math.cos(lean * 0.95) + 2)
  c.rotate(lean * 0.35)
  mouse(c, WEARS.wheel, { trot: Math.abs(ride.v) > 0.3 ? ride.turn * 4 : 0, fear: ride.danger, flies: ride.air > 0 })
  c.restore()
}

function cheese(c: C, turn: number, whole: boolean): void {
  const r = 52
  c.save()
  c.translate(0, -r)
  c.rotate(turn)
  c.beginPath()
  // The wedge that is missing is at the bottom at every whole turn.
  if (whole) c.arc(0, 0, r, 0, 7)
  else {
    c.moveTo(0, 0)
    c.arc(0, 0, r, Math.PI / 2 + 0.3, Math.PI / 2 - 0.3 + Math.PI * 2)
    c.closePath()
  }
  inked(c, '#ffca32', 5)
  c.fillStyle = '#e59a16'
  for (const [x, y, q] of [[-20, -18, 9], [14, -26, 6], [24, 6, 8], [-26, 12, 6], [-2, -4, 5]] as const) blob(c, x, y, q)
  c.restore()
}

function mouse(c: C, wears: Wears, { trot = 0, fear = 0, flies = false, open = 0 }: { trot?: number; fear?: number; flies?: boolean; open?: number }): void {
  c.strokeStyle = INK
  const step = Math.sin(trot) * 9
  line(c, -7, -16, -9 + (flies ? -10 : step), 0, 6)
  line(c, 6, -16, 8 + (flies ? 9 : -step), 0, 6)
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(-14, -22)
  c.quadraticCurveTo(-34, -20 - 12 * fear, -40, -38 - 22 * fear)
  c.stroke()
  oval(c, 0, -28, 16, 18, '#9a6238')
  line(c, 4, -32, 18 + 8 * fear, -28 - 26 * fear, 5)
  if (wears === 'box') return boxHead(c, open)
  oval(c, -10, -66, 9, 10, '#c98a68')
  oval(c, 4, -54, 19, 17, '#a86c40')
  if (wears === 'cowboy') {
    c.beginPath()
    c.moveTo(-15, -66)
    c.quadraticCurveTo(-12, -88, 0, -84)
    c.quadraticCurveTo(5, -80, 9, -85)
    c.quadraticCurveTo(20, -86, 20, -64)
    c.closePath()
    inked(c, '#c98a4b')
    c.beginPath()
    c.moveTo(-28, -68)
    c.quadraticCurveTo(2, -56, 34, -70)
    c.quadraticCurveTo(4, -50, -28, -68)
    inked(c, '#c98a4b')
  } else {
    c.beginPath()
    c.arc(2, -57, 20, Math.PI * 0.98, Math.PI * 2.02)
    c.closePath()
    inked(c, '#ffd21f')
  }
  c.fillStyle = INK
  if (wears === 'goggles' || wears === 'glasses') {
    const [r, glass] = wears === 'goggles' ? [7.5, '#8fe0ea'] : [8.5, '#ffffff']
    line(c, -14, -53, 8, -52, wears === 'goggles' ? 5 : 3)
    oval(c, 14, -51, r, r, glass, 0, 3.5)
    c.fillStyle = INK
  }
  blob(c, 14, -51, 3 + 2 * fear)
  blob(c, 24, -47, 3)
}
/** The cardboard box on his head: a hole for the eye, and a flap that is his mouth. */
function boxHead(c: C, open: number): void {
  c.save()
  c.translate(3, -56)
  c.rotate(-0.06)
  c.beginPath()
  c.moveTo(-22, 0)
  c.lineTo(-34, -8 - 6 * open)
  inked(c, CARD)
  c.beginPath()
  c.rect(-23, -22, 46, 42)
  inked(c, CARD)
  line(c, -23, -13, 23, -13, 2)
  c.fillStyle = INK
  c.fillRect(6, -8, 11, 10)
  c.fillStyle = '#fff'
  blob(c, 12.5, -3, 3)
  c.save()
  c.translate(23, 7)
  c.rotate(-1.1 * open)
  c.beginPath()
  c.rect(-1, 0, 5, 13)
  inked(c, '#e0a06a', 3)
  c.restore()
  c.restore()
}

function car(c: C, model: Exclude<CarModel, 'wagon'>, way: number, tick: number, open: number): void {
  const b = BODIES[model]
  const bob = Math.sin(tick * 0.4) * 1.5
  c.save()
  c.translate(6, -seat(b) + bob)
  mouse(c, WEARS[model], { open })
  c.restore()
  c.beginPath()
  c.roundRect(-b.long / 2, -b.wheel - b.high * 0.75 + bob, b.long, b.high * 0.75, model === 'card' ? 2 : 14)
  inked(c, b.colour, 5)
  if (model === 'family') for (const [i, col] of ['#c55a2b', '#ffd35a', '#7a4fb0'].entries()) { c.fillStyle = col; c.fillRect(-86 + i * 6, -b.wheel - b.high - 22 * i, 58 - i * 10, 22); c.strokeRect(-86 + i * 6, -b.wheel - b.high - 22 * i, 58 - i * 10, 22) }
  if (model === 'card') { c.fillStyle = INK; c.font = '900 26px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('CAR', 0, -b.wheel - 20 + bob) }
  for (const x of [-b.long * 0.32, b.long * 0.32]) {
    c.save()
    c.translate(x, -b.wheel)
    c.rotate((way * 46) / b.wheel)
    oval(c, 0, 0, b.wheel, b.wheel, model === 'card' ? '#f4f1e6' : INK, 0, 5)
    c.fillStyle = c.strokeStyle = model === 'card' ? INK : CREAM
    blob(c, 0, 0, b.wheel * 0.36)
    line(c, 0, 0, b.wheel * 0.8, 0, 4)
    c.restore()
  }
}

/** The covered wagon behind its ox. */
function wagon(c: C, way: number, steps: number, tick: number): void {
  const bob = Math.sin(steps * Math.PI * 0.5) * 1.6
  const wood = '#b9743c'
  c.strokeStyle = INK
  // The pole goes to his yoke.
  line(c, -24, -36, 66, -52, 9)
  c.strokeStyle = wood
  line(c, -24, -36, 66, -52, 4)
  c.save()
  c.translate(0, bob)
  // He sits on a plank before it.
  c.strokeStyle = INK
  line(c, -30, -84, 14, -84, 11)
  line(c, -2, -82, -14, -58, 8)
  c.strokeStyle = '#d79a5c'
  line(c, -30, -84, 14, -84, 5)
  c.save()
  c.translate(0, -76)
  mouse(c, 'cowboy', {})
  c.restore()
  // A sheet over four hoops; it hangs a little between them.
  const hoops = [[-172, -138], [-126, -148], [-80, -148], [-34, -140]] as const
  c.beginPath()
  c.moveTo(-158, -62)
  c.quadraticCurveTo(-178, -100, hoops[0][0], hoops[0][1])
  for (let i = 1; i < hoops.length; i++) c.quadraticCurveTo((hoops[i - 1][0] + hoops[i][0]) / 2, hoops[i][1] + 9, hoops[i][0], hoops[i][1])
  c.quadraticCurveTo(-24, -100, -34, -62)
  c.closePath()
  inked(c, CREAM, 5)
  c.strokeStyle = '#d9c39a'
  c.lineWidth = 4
  for (const [i, [x, y]] of hoops.slice(1, 3).entries()) {
    c.beginPath()
    c.moveTo(x, y + 5)
    c.quadraticCurveTo(x - 5 + 5 * i, -100, x, -66)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(-172, -76)
  c.lineTo(-12, -76)
  c.lineTo(-18, -40)
  c.lineTo(-164, -40)
  c.closePath()
  inked(c, wood, 5)
  line(c, -166, -58, -16, -58, 3)
  c.restore()
  for (const [x, r] of [[-134, 34], [-40, 27]] as const) {
    c.save()
    c.translate(x, -r)
    c.rotate((way * 46) / r)
    c.strokeStyle = INK
    c.beginPath()
    c.arc(0, 0, r - 4, 0, 7)
    c.lineWidth = 12
    c.stroke()
    for (let i = 0; i < 8; i++) line(c, 0, 0, Math.cos((i * Math.PI) / 4) * (r - 6), Math.sin((i * Math.PI) / 4) * (r - 6), 5)
    c.strokeStyle = '#d79a5c'
    c.beginPath()
    c.arc(0, 0, r - 4, 0, 7)
    c.lineWidth = 5
    c.stroke()
    oval(c, 0, 0, 7, 7, '#d79a5c', 0, 4)
    c.restore()
  }
  c.save()
  c.translate(104, 0)
  ox(c, steps, tick)
  c.restore()
  // The reins.
  c.strokeStyle = INK
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(19, -104 + bob)
  c.quadraticCurveTo(80, -86, 148, -92)
  c.stroke()
}
function ox(c: C, steps: number, tick: number): void {
  const [fur, dark] = ['#a5673f', '#7c492c']
  // One hoof after the other: each is a quarter of a stride behind the one before.
  const leg = (x: number, n: number, colour: string) => {
    const u = (((steps + n) / 4) % 1 + 1) % 1
    const [dx, up] = u < 0.75 ? [11 - (u / 0.75) * 22, 0] : [-11 + ((u - 0.75) / 0.25) * 22, Math.sin(((u - 0.75) / 0.25) * Math.PI) * 9]
    c.lineCap = 'butt'
    c.strokeStyle = INK
    line(c, x, -40, x + dx, -4 - up, 19)
    c.strokeStyle = colour
    line(c, x, -40, x + dx, -8 - up, 11)
    c.strokeStyle = INK
    line(c, x + dx - 9, -4 - up, x + dx + 9, -4 - up, 8)
    c.lineCap = 'round'
  }
  leg(-28, 1, dark)
  leg(30, 3, dark)
  const nod = Math.sin(steps * Math.PI * 0.5) * 2
  c.strokeStyle = INK
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(-46, -78)
  c.quadraticCurveTo(-60, -66, -56 + 5 * Math.sin(tick * 0.05), -44)
  c.stroke()
  blob(c, -56 + 5 * Math.sin(tick * 0.05), -40, 5, 8)
  c.beginPath()
  c.roundRect(-50, -94, 100, 60, 28)
  inked(c, fur, 5)
  c.fillStyle = CREAM
  blob(c, -14, -74, 16, 11, 0.3)
  leg(-34, 0, fur)
  leg(24, 2, fur)
  // The yoke, and his head before it.
  c.beginPath()
  c.roundRect(34, -100, 13, 46, 6)
  inked(c, '#d79a5c')
  c.save()
  c.translate(56, -84 + nod)
  c.lineWidth = 9
  c.strokeStyle = INK
  c.beginPath()
  c.moveTo(-3, -18)
  c.quadraticCurveTo(-8, -36, 10, -42)
  c.stroke()
  c.strokeStyle = CREAM
  c.lineWidth = 3.5
  c.stroke()
  oval(c, -13, -11, 11, 6, dark, -0.4)
  oval(c, 5, 0, 20, 21, fur, 0, 5)
  oval(c, 17, 10, 14, 11, '#e9b796', 0.15)
  c.fillStyle = INK
  blob(c, 9, -6, 3.2)
  blob(c, 24, 7, 2.6)
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(12, 15)
  c.quadraticCurveTo(19, 18, 26, 14)
  c.stroke()
  c.restore()
}

function fallen(c: C, s: State): void {
  const f = s.fall!
  const t = s.tick - f.tick
  const u = Math.max(0, Math.min(1, (s.tick - f.alone.coin) / spins(f)))
  c.save()
  c.translate(150, -8 - 34 * (1 - u))
  // The edge it stands on runs round.
  c.rotate((1 - u) * 0.5 * Math.cos(f.alone.yaw))
  c.scale(1, 0.24 + 0.6 * (1 - u) * Math.abs(Math.sin(f.alone.yaw * 0.5 + 0.7)))
  c.translate(0, 52)
  cheese(c, 1, false)
  c.restore()
  c.save()
  const run = Math.max(0, Math.min(1, (t - 62) / 26))
  c.translate(-40 + 130 * run, t < 45 ? -40 * Math.abs(Math.sin(t * 0.07)) : 0)
  c.rotate(t < 45 ? t * 0.18 : 0)
  mouse(c, 'helmet', { trot: run > 0 && run < 1 ? s.tick * 0.7 : 0, fear: t < 62 ? 0.6 : 0 })
  c.restore()
}
