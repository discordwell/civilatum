import type { CarModel, Floor, State } from '../types'

// The picture on the board: the cheese or a car from the side, on the floor one hears, and behind it the last seconds of what
// one heard, as hills. Nothing of it is in the game.

const INK = '#2b2033'
interface Look { ground: string; mark: string; every: number; draw(c: CanvasRenderingContext2D, y: number, n: number): void }
const line = (c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w = 3) => {
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x1, y1)
  c.stroke()
}
const blob = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx, a = 0) => {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, 7)
  c.fill()
}
const dice = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1
/** What each floor looks like from the side: a mark every so many metres. */
const LOOKS: Record<Floor, Look> = {
  plate: { ground: '#b5c4d2', mark: '#8fa3b6', every: 0.8, draw: (c, y) => { c.fillStyle = '#b5c4d2'; c.fillRect(-11, y - 9, 22, 10); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-11, y - 9, 22, 10); c.fillRect(-9, y - 1, 18, 4) } },
  grass: { ground: '#7ccf5a', mark: '#4fa23a', every: 0.45, draw: (c, y, n) => { const h = 8 + 12 * dice(n); line(c, 0, y + 1, -4, y - h); line(c, 3, y + 1, 7, y - h * 0.7) } },
  dirt: { ground: '#c98a55', mark: '#94592d', every: 0.7, draw: (c, y, n) => blob(c, 0, y + 14 + 26 * dice(n), 5 + 5 * dice(n + 3), 4) },
  sand: { ground: '#fbe1a3', mark: '#e0b763', every: 1.6, draw: (c, y, n) => { c.lineWidth = 3; c.beginPath(); c.arc(0, y + 30 + 20 * dice(n), 30, 3.7, 5.7); c.stroke() } },
  mud: { ground: '#7a553f', mark: '#a47c60', every: 1.1, draw: (c, y, n) => { blob(c, 0, y + 1, 16 + 10 * dice(n), 5); c.lineWidth = 2; c.beginPath(); c.arc(10, y - 5, 4 + 4 * dice(n + 1), 0, 7); c.stroke() } },
  road: { ground: '#4a5168', mark: '#ffd65f', every: 6.25, draw: (c, y) => { c.fillRect(-60, y + 28, 120, 8); c.strokeStyle = INK; line(c, 130, y, 130, y + 60, 4) } },
  stone: { ground: '#a9a4b8', mark: '#c9c4d6', every: 0.46, draw: (c, y, n) => { c.beginPath(); c.ellipse(0, y + 5, 12, 9 + 3 * dice(n), 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke() } },
  wood: { ground: '#d99a56', mark: INK, every: 0.55, draw: (c, y, n) => { line(c, 0, y, 0, y + 22, 3); if (n % 17 === 5) { c.fillStyle = '#d99a56'; c.save(); c.translate(0, y); c.rotate(-0.07); c.fillRect(0, -5, 28, 9); c.strokeRect(0, -5, 28, 9); c.restore() } } },
  metal: { ground: '#93a7bb', mark: '#dfeaf4', every: 0.5, draw: (c, y) => { line(c, 0, y + 6, 10, y + 20, 4) } },
  card: { ground: '#cb824d', mark: '#8f5228', every: 0.3, draw: (c, y) => { c.lineWidth = 2.5; c.beginPath(); c.moveTo(-8, y + 16); c.quadraticCurveTo(-4, y + 4, 0, y + 16); c.quadraticCurveTo(4, y + 28, 8, y + 16); c.stroke() } },
  paper: { ground: '#f4f1e6', mark: '#b9b2a2', every: 0.6, draw: (c, y, n) => { const h = 10 * dice(n); line(c, -12, y + h, 0, y - 6 + h); line(c, 0, y - 6 + h, 12, y + 8 + h) } },
  cloth: { ground: '#ef6f7c', mark: '#c53f55', every: 1.25, draw: (c, y) => { c.lineWidth = 3; c.beginPath(); c.moveTo(-26, y + 10); c.quadraticCurveTo(0, y - 8, 26, y + 10); c.stroke() } },
  rubber: { ground: '#3c3547', mark: '#6d6480', every: 0.5, draw: (c, y) => c.fillRect(-7, y - 5, 14, 8) },
  ice: { ground: '#bfeaf6', mark: '#ffffff', every: 1.4, draw: (c, y, n) => { line(c, 0, y + 10, 18 + 20 * dice(n), y + 26); line(c, 12, y + 8, 20, y + 14) } },
  glass: { ground: '#8fd8cf', mark: '#eafffb', every: 2.2, draw: (c, y) => { line(c, 0, y + 46, 34, y + 8, 5); line(c, 18, y + 46, 40, y + 22, 4) } },
  wet: { ground: '#d7bd8a', mark: '#9fdfe2', every: 1.2, draw: (c, y, n) => blob(c, 0, y + 4, 20 + 14 * dice(n), 3) },
  cloud: { ground: '#ffffff', mark: '#dfe6f5', every: 0.9, draw: (c, y, n) => { c.fillStyle = '#fff'; blob(c, 0, y + 6, 26, 14 + 6 * dice(n)) } },
}
const BODIES: Record<CarModel, { c: string; long: number; high: number; wheel: number }> = {
  wagon: { c: '#fff5d7', long: 190, high: 84, wheel: 32 }, card: { c: '#cb824d', long: 150, high: 62, wheel: 22 }, racer: { c: '#2f7fe0', long: 150, high: 46, wheel: 25 }, stunt: { c: '#ef273a', long: 142, high: 50, wheel: 34 }, family: { c: '#1f8f8c', long: 200, high: 62, wheel: 25 },
}

/** The last seconds of what was heard: decibels, one a frame. */
export interface Heard { at: Float32Array; n: number }
export const heard = (frames = 720): Heard => ({ at: new Float32Array(frames).fill(-70), n: 0 })
export function hears(h: Heard, db: number): void {
  h.at[h.n % h.at.length] = Math.max(-70, db)
  h.n++
}

export function paint(canvas: HTMLCanvasElement, s: State, way: number, h: Heard, word: string): void {
  const { clientWidth: w, clientHeight: high } = canvas
  const k = Math.min(2, devicePixelRatio || 1)
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(high * k)) (canvas.width = Math.round(w * k)), (canvas.height = Math.round(high * k))
  const c = canvas.getContext('2d')
  if (!c) return
  c.setTransform(k, 0, 0, k, 0, 0)
  c.lineJoin = c.lineCap = 'round'
  const [ground, me] = [high - 62, Math.round(Math.min(w * 0.4, 460))]
  c.fillStyle = '#3a2e4d'
  c.fillRect(0, 0, w, high)

  // The hills are what one heard: where the top of a jackpot would be there is a dotted line.
  const up = (db: number) => ground - Math.max(0, (db + 62) / 48) * (ground - 26)
  c.beginPath()
  c.moveTo(0, ground)
  const n = h.at.length
  for (let i = 0; i < n; i += 2) {
    const j = h.n - n + i
    const v = j < 0 ? -70 : Math.max(h.at[((j % n) + n) % n], h.at[(((j + 1) % n) + n) % n])
    c.lineTo((i / n) * me, up(v))
  }
  c.lineTo(me, ground)
  c.closePath()
  c.fillStyle = '#5d4a78'
  c.fill()
  c.setLineDash([2, 8])
  c.strokeStyle = '#a48fbd'
  line(c, 0, up(-17), w, up(-17), 2)
  c.setLineDash([])
  c.fillStyle = '#c9b8d8'
  c.font = '600 12px system-ui, sans-serif'
  c.textAlign = 'right'
  c.fillText('as loud as a jackpot', w - 18, up(-17) - 7)

  // The floor.
  const { ride } = s
  const f = LOOKS[ride.floor]
  c.fillStyle = f.ground
  c.fillRect(0, ground, w, high - ground)
  const px = 46
  for (let i = Math.floor((way - me / px) / f.every); i <= (way + (w - me) / px) / f.every + 1; i++) {
    c.save()
    c.translate(me + (i * f.every - way) * px, 0)
    c.fillStyle = c.strokeStyle = f.mark
    f.draw(c, ground, i)
    c.restore()
  }
  c.strokeStyle = INK
  line(c, 0, ground, w, ground, 4)

  const lift = Math.min(high - 200, (s.ride.air ? s.ride.at[1] : 0) * 14)
  c.save()
  c.translate(me, ground - lift)
  if (ride.kind === 'car') car(c, ride.model, way, s.tick)
  else if (s.fall) fallen(c, s)
  else {
    // It leans towards us: from the side one sees less of its height, and more of him.
    const lean = ride.lean
    c.save()
    c.scale(1, Math.cos(lean * 0.95))
    cheese(c, ride.turn, !!ride.whole)
    c.restore()
    c.translate(0, -104 * Math.cos(lean * 0.95) + 2)
    c.rotate(lean * 0.35)
    mouse(c, Math.abs(ride.v) > 0.3 ? ride.turn * 4 : 0, ride.danger, ride.air > 0)
  }
  c.restore()
  if (word) {
    c.font = '900 30px system-ui, sans-serif'
    c.textAlign = 'left'
    c.lineWidth = 7
    c.strokeStyle = INK
    c.strokeText(word, me + 118, ground - 96)
    c.fillStyle = '#fff1cf'
    c.fillText(word, me + 118, ground - 96)
  }
}
function cheese(c: CanvasRenderingContext2D, turn: number, whole: boolean): void {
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
  c.fillStyle = '#ffca32'
  c.fill()
  c.strokeStyle = INK
  c.lineWidth = 5
  c.stroke()
  c.fillStyle = '#e59a16'
  for (const [x, y, q] of [[-20, -18, 9], [14, -26, 6], [24, 6, 8], [-26, 12, 6], [-2, -4, 5]] as const) blob(c, x, y, q)
  c.restore()
}
function mouse(c: CanvasRenderingContext2D, trot: number, fear: number, flies: boolean): void {
  c.strokeStyle = INK
  c.lineWidth = 4
  const step = Math.sin(trot) * 9
  line(c, -7, -16, -9 + (flies ? -10 : step), 0, 6)
  line(c, 6, -16, 8 + (flies ? 9 : -step), 0, 6)
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(-14, -22)
  c.quadraticCurveTo(-34, -20 - 12 * fear, -40, -38 - 22 * fear)
  c.stroke()
  const shape = (x: number, y: number, rx: number, ry: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.lineWidth = 4; c.stroke() }
  shape(0, -28, 16, 18, '#9a6238')
  line(c, 4, -32, 18 + 8 * fear, -28 - 26 * fear, 5)
  shape(-10, -66, 9, 10, '#c98a68')
  shape(4, -54, 19, 17, '#a86c40')
  c.fillStyle = '#ffd21f'
  c.beginPath()
  c.arc(2, -57, 20, Math.PI * 0.98, Math.PI * 2.02)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = INK
  blob(c, 13, -51, 3 + 2 * fear)
  blob(c, 24, -48, 3)
}
function car(c: CanvasRenderingContext2D, model: CarModel, way: number, tick: number): void {
  const b = BODIES[model]
  const bob = Math.sin(tick * 0.4) * 1.5
  c.strokeStyle = INK
  c.save()
  c.translate(6, -b.wheel - b.high * 0.72 + bob)
  mouse(c, 0, 0, false)
  c.restore()
  c.fillStyle = b.c
  c.lineWidth = 5
  c.beginPath()
  c.roundRect(-b.long / 2, -b.wheel - b.high * 0.75 + bob, b.long, b.high * 0.75, model === 'card' ? 2 : 14)
  c.fill()
  c.stroke()
  if (model === 'wagon') { c.beginPath(); c.ellipse(-20, -b.wheel - b.high * 0.7, 76, 52, 0, Math.PI, 0); c.fill(); c.stroke() }
  if (model === 'family') for (const [i, col] of ['#c55a2b', '#ffd35a', '#7a4fb0'].entries()) { c.fillStyle = col; c.fillRect(-86 + i * 6, -b.wheel - b.high - 22 * i, 58 - i * 10, 22); c.strokeRect(-86 + i * 6, -b.wheel - b.high - 22 * i, 58 - i * 10, 22) }
  if (model === 'card') { c.fillStyle = INK; c.font = '900 26px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('CAR', 34, -b.wheel - 14 + bob) }
  for (const x of [-b.long * 0.32, b.long * 0.32]) {
    c.save()
    c.translate(x, -b.wheel)
    c.rotate((way * 46) / b.wheel)
    c.fillStyle = model === 'card' ? '#f4f1e6' : INK
    c.beginPath()
    c.arc(0, 0, b.wheel, 0, 7)
    c.fill()
    c.stroke()
    c.fillStyle = model === 'card' ? INK : '#fff1cf'
    blob(c, 0, 0, b.wheel * 0.36)
    c.strokeStyle = model === 'card' ? INK : '#fff1cf'
    line(c, 0, 0, b.wheel * 0.8, 0, 4)
    c.strokeStyle = INK
    c.restore()
  }
}
function fallen(c: CanvasRenderingContext2D, s: State): void {
  const f = s.fall!
  const t = s.tick - f.tick
  const spin = s.tick - f.alone.coin
  const u = Math.max(0, Math.min(1, spin / 114))
  c.save()
  c.translate(150, -8 - 34 * (1 - u))
  // The edge it stands on runs round.
  c.rotate((1 - u) * 0.5 * Math.cos(f.alone.yaw))
  c.scale(1, 0.24 + 0.6 * (1 - u) * Math.abs(Math.sin(f.alone.yaw * 0.5 + 0.7)))
  c.translate(0, 52)
  cheese(c, 1, false)
  c.restore()
  c.save()
  const run = Math.max(0, Math.min(1, (t - 78) / 60))
  c.translate(-40 + 130 * run, t < 45 ? -40 * Math.abs(Math.sin(t * 0.07)) : 0)
  c.rotate(t < 45 ? t * 0.18 : 0)
  mouse(c, run > 0 && run < 1 ? s.tick * 0.7 : 0, t < 78 ? 0.6 : 0, false)
  c.restore()
}
