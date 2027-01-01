import { lined } from '../games/carGame/Said'
import type { Floor, State } from '../types'
import { blob, figure, INK, line, sizeOf } from './figures'

// The picture on the board: the cheese or a car from the side, on the floor one hears, and behind it the last seconds of what
// one heard, as hills. Nothing of it is in the game.

interface Look { ground: string; mark: string; every: number; draw(c: CanvasRenderingContext2D, y: number, n: number): void }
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
  snow: { ground: '#eef3f8', mark: '#c9d8e8', every: 0.5, draw: (c, y, n) => { c.fillStyle = '#c9d8e8'; blob(c, 0, y + 4, 5 + 5 * dice(n), 3) } },
  cloud: { ground: '#ffffff', mark: '#dfe6f5', every: 0.9, draw: (c, y, n) => { c.fillStyle = '#fff'; blob(c, 0, y + 6, 26, 14 + 6 * dice(n)) } },
}
/** The last seconds of what was heard: decibels, one a frame. */
export interface Heard { at: Float32Array; n: number }
export const heard = (frames = 720): Heard => ({ at: new Float32Array(frames).fill(-70), n: 0 })
export function hears(h: Heard, db: number): void {
  h.at[h.n % h.at.length] = Math.max(-70, db)
  h.n++
}

/** A word that stands beside his mouth, as loud as he says it; `age` in ticks; `grown`: what it is when he is done, if it grows. */
export interface Said { word: string; grown?: string; loud: number; age: number; hums?: boolean; open?: number }

/** How high the ground is drawn, and how large he is, so that he fits with his hat on. */
const layout = (w: number, high: number) => {
  const ground = Math.round(high - Math.min(62, high * 0.25))
  return { ground, size: Math.min(1, (ground - 8) / 190, w / 540), me: Math.round(w > 700 ? Math.min(w * 0.4, 460) : w * 0.31) }
}

/** `way`: metres he has come; `steps`: how many the ox has made; `title`: where the heading begins, and how far down it goes. */
export function paint(canvas: HTMLCanvasElement, s: State, way: number, steps: number, h: Heard, said: Said | null, title: readonly [x: number, y: number]): void {
  const { clientWidth: w, clientHeight: high } = canvas
  const k = Math.min(2, devicePixelRatio || 1)
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(high * k)) (canvas.width = Math.round(w * k)), (canvas.height = Math.round(high * k))
  const c = canvas.getContext('2d')
  if (!c) return
  c.setTransform(k, 0, 0, k, 0, 0)
  c.lineJoin = c.lineCap = 'round'
  const { ground, size, me } = layout(w, high)
  c.fillStyle = '#3a2e4d'
  c.fillRect(0, 0, w, high)

  // The hills are what one heard.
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

  // The floor.
  const f = LOOKS[s.ride.floor]
  c.fillStyle = f.ground
  c.fillRect(0, ground, w, high - ground)
  const px = 46 * size
  for (let i = Math.floor((way - me / px) / f.every); i <= (way + (w - me) / px) / f.every + 1; i++) {
    c.save()
    c.translate(me + (i * f.every - way) * px, ground)
    c.scale(size, size)
    c.fillStyle = c.strokeStyle = f.mark
    f.draw(c, 0, i)
    c.restore()
  }
  c.strokeStyle = INK
  line(c, 0, ground, w, ground, 4)

  // However high he flies, he never leaves the picture.
  const { tall, mouth } = sizeOf(s)
  const metres = s.ride.air ? s.ride.at[1] : 0
  const lift = Math.max(0, ground - tall * size - 8) * (1 - Math.exp(-metres / 3.5))
  if (metres > 0.1) {
    c.fillStyle = 'rgb(43 32 51 / 0.35)'
    blob(c, me, ground + 9 * size, (70 - lift * 0.3) * size, 6 * size)
  }
  c.save()
  c.translate(me, ground - lift)
  c.scale(size, size)
  figure(c, s, way, steps, said?.open ?? 0)
  c.restore()
  if (said?.word) write(c, said, me + mouth[0] * size, ground - lift + mouth[1] * size, w, size, title)
}

/** With the marker pen of CAR GAME (1), as it stands beside his head there. */
function write(c: CanvasRenderingContext2D, { word, grown = word, loud, age, hums }: Said, x: number, y: number, w: number, size: number, title: readonly [x: number, y: number]): void {
  const { d, wide } = lined(word)
  const pop = age < 5 ? 0.7 + age * 0.08 : 1
  // A capital is 6 high.
  const k = Math.min((w - x - 26) / (wide + 2), size * (hums ? 3.6 : 4.2 + 2.6 * loud)) * pop
  // It rises a little; one that is going to be long does so under the heading.
  const most = (lined(grown).wide + 2) * k
  const up = 0.07 * most
  const top = x + 16 + most > title[0] ? Math.max(y - 3 * k, title[1] + up + 2 * k) : y - 3 * k
  c.save()
  c.translate(x + 16, top + (hums ? Math.sin(age * 1.9) * 1.4 * loud : 0))
  c.rotate(-0.07)
  c.scale(k, k)
  const path = new Path2D(d)
  c.strokeStyle = '#fff1cf'
  c.lineWidth = 3
  c.stroke(path)
  c.strokeStyle = INK
  c.lineWidth = 1.15
  c.stroke(path)
  c.restore()
}
