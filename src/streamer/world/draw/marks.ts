// The strokes of the brush: grass, dirt, leaves. Drawn once at the start, by hand so to speak, as
// a stack of tiles; the graphics card then blurs them as they get smaller, so that nothing glitters far away.
import { scraps } from './scraps'
import { STUFF } from '../types'
import { breath, type GL } from './gpu'

/** Points on a side of a tile. */
const SIZE = 512
type Ctx = CanvasRenderingContext2D
/** Three pictures in one: dark strokes in red, light ones in green. */
const DARK = '#f00', LIGHT = '#0f0'
type Dice = () => number

export const rolling = (seed: number): Dice => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Draws it again beyond each edge it may cross, so that the tiles fit. `reach` in points. */
function wrapped(c: Ctx, x: number, y: number, reach: number, draw: () => void) {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
    if (x + dx + reach < 0 || x + dx - reach > SIZE || y + dy + reach < 0 || y + dy - reach > SIZE) continue
    c.save()
    c.translate(x + dx, y + dy)
    draw()
    c.restore()
  }
}

/** A stroke of the brush: pointed at both ends, fattest near its beginning. */
function dab(c: Ctx, x: number, y: number, way: number, long: number, wide: number, paint: string, bent = 0) {
  wrapped(c, x, y, long, () => {
    c.rotate(way)
    c.fillStyle = paint
    c.beginPath()
    c.moveTo(-long / 2, 0)
    c.quadraticCurveTo(-long * 0.2, -wide + bent, long / 2, bent * 0.6)
    c.quadraticCurveTo(-long * 0.1, wide * 0.4 + bent, -long / 2, 0)
    c.fill()
  })
}
function blob(c: Ctx, x: number, y: number, r: number, flat: number, way: number, paint: string, dice: Dice, corners = 0) {
  const kinks = Array.from({ length: corners }, () => 0.72 + dice() * 0.5)
  wrapped(c, x, y, r * 1.4, () => {
    c.rotate(way)
    c.fillStyle = paint
    c.beginPath()
    if (corners) kinks.forEach((k, i) => c.lineTo(Math.cos((i / corners) * 6.2832) * r * k, Math.sin((i / corners) * 6.2832) * r * k * flat))
    else c.ellipse(0, 0, r, r * flat, 0, 0, 7)
    c.fill()
  })
}
/** Places that are nowhere crowded: a grid, shaken. */
function* spread(n: number, dice: Dice, shake = 0.85): Generator<[x: number, y: number, i: number]> {
  const step = SIZE / n
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
    yield [(i + 0.5 + (dice() - 0.5) * shake) * step, (j + 0.5 + (dice() - 0.5) * shake) * step, j * n + i]
}
/** A line all the way across that comes out where it went in. */
function across(c: Ctx, y: number, wave: number, turns: number, wide: number, paint: string, breaks: Dice | null = null) {
  c.strokeStyle = paint
  c.lineCap = 'round'
  for (const dy of [-SIZE, 0, SIZE]) {
    let pen = false
    for (let x = 0; x <= SIZE; x += 8) {
      const at = y + dy + Math.sin((x / SIZE) * 6.2832 * turns + y) * wave + Math.sin((x / SIZE) * 6.2832 * (turns + 1) + y * 3) * wave * 0.4
      const on = !breaks || Math.sin(x * 0.021 + y * 12.7) + Math.sin(x * 0.0123 * 4 + y * 5) > -0.35
      if (on && !pen) c.beginPath(), c.moveTo(x, at), (pen = true)
      else if (on) c.lineTo(x, at)
      if (pen && (!on || x + 8 > SIZE)) {
        c.lineWidth = wide
        c.stroke()
        pen = false
      }
    }
  }
}

interface Mark { id: string; seed: number; draw(c: Ctx, dice: Dice): void | Generator<void> }
const TAU = Math.PI * 2

/** In the order of the stack; what a surface is made of picks one (LAYER). */
const MARKS: readonly Mark[] = [
  { id: 'grass', seed: 0, draw(c, dice) {
    for (const [x, y, i] of spread(9, dice)) {
      const paint = i % 5 < 3 ? DARK : LIGHT
      const way = dice() * TAU
      const n = 2 + Math.floor(dice() * 3)
      for (let k = 0; k < n; k++)
        dab(c, x + (k - n / 2) * 7, y + dice() * 6, way + (k - (n - 1) / 2) * 0.32, 20 + dice() * 17, 4.6 + dice() * 1.7, paint, 3)
    }
  } },
  { id: 'dirt', seed: 1, draw(c, dice) {
    for (const [x, y] of spread(8, dice)) dab(c, x, y, dice() * 0.8 - 0.4, 24 + dice() * 38, 3.5 + dice() * 3, dice() < 0.6 ? DARK : LIGHT)
    for (const [x, y] of spread(5, dice, 1)) {
      const r = 4 + dice() * 9, way = dice() * 3
      blob(c, x + 1.5, y + r * 0.35, r, 0.72, way, DARK, dice)
      blob(c, x, y, r * 0.86, 0.66, way, LIGHT, dice)
    }
  } },
  { id: 'stone', seed: 4, draw(c, dice) {
    for (const [x, y] of spread(3, dice)) blob(c, x, y, 58 + dice() * 30, 0.7, dice() * 3, 'rgb(70,0,0)', dice, 6)
    for (const [x, y] of spread(3, dice)) blob(c, x, y, 44 + dice() * 34, 0.6, dice() * 3, 'rgb(0,86,0)', dice, 5)
    for (const [x, y] of spread(5, dice, 1)) {
      const way = dice() * TAU
      dab(c, x, y, way, 30 + dice() * 52, 4.5, DARK, dice() * 7 - 3)
      if (dice() < 0.6) dab(c, x + 3, y + 5, way, 26 + dice() * 30, 3.4, LIGHT)
    }
  } },
  { id: 'card', seed: 6, draw(c, dice) {
    for (const [x, y] of spread(6, dice, 1)) dab(c, x, y, dice() * TAU, 10 + dice() * 22, 2.4, dice() < 0.5 ? 'rgb(150,0,0)' : 'rgb(0,170,0)', 2)
    for (const [x, y, i] of spread(2, dice)) if (i % 2) dab(c, x, y, 0.4 + dice(), 130, 3, 'rgb(0,200,0)', 5)
  } },
  { id: 'metal', seed: 9, draw(c, dice) {
    for (const [at, wide] of [[70, 34], [122, 12], [330, 58], [404, 9]] as const) for (const dx of [-SIZE, 0, SIZE]) {
      c.fillStyle = 'rgb(0,150,0)'
      c.beginPath()
      c.moveTo(at + dx, SIZE), c.lineTo(at + dx + wide, SIZE), c.lineTo(at + dx + wide + SIZE, 0), c.lineTo(at + dx + SIZE, 0)
      c.fill()
    }
    for (const [x, y] of spread(4, dice, 1)) dab(c, x, y, dice() * 0.5 - 0.25, 30 + dice() * 60, 2, 'rgb(170,0,0)')
  } },
  { id: 'fur', seed: 11, draw(c, dice) {
    for (const [x, y] of spread(11, dice)) dab(c, x, y, 1.57 + (dice() - 0.5) * 0.7, 22 + dice() * 18, 3.6, dice() < 0.62 ? DARK : LIGHT, 3)
  } },
  { id: 'hatch', seed: 12, draw(c, dice) {
    // A marker pen that is running out, from side to side.
    for (let i = 0; i < 15; i++) {
      const y = (i + 0.5) * (SIZE / 15)
      across(c, y, 3.5, 1, 21 + dice() * 9, 'rgb(200,0,0)')
      across(c, y + 12, 3, 2, 4, LIGHT, dice)
    }
  } },
  { id: 'blots', seed: 13, *draw(c) {
    // Smooth hills and valleys in each colour, for everything that must not look even.
    const rows = c.createImageData(SIZE, SIZE)
    const layers = [4, 9, 23]
    // For each a coarse one and one twice as fine.
    const lattice = layers.map((n, k) => [n, n * 2].map((m) => Array.from({ length: m * m }, rolling(m * 77 + k))))
    const at = (g: number[], n: number, x: number, y: number) => {
      const xi = Math.floor(x), yi = Math.floor(y)
      const u = x - xi, v = y - yi
      const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]
      const p = (i: number, j: number) => g[((j % n) + n) % n * n + ((i % n) + n) % n]!
      return (p(xi, yi) * (1 - a) + p(xi + 1, yi) * a) * (1 - b) + (p(xi, yi + 1) * (1 - a) + p(xi + 1, yi + 1) * a) * b
    }
    const due = breath()
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) for (let k = 0; k < 3; k++) {
        const n = layers[k]!, u = (x / SIZE) * n, v = (y / SIZE) * n
        const value = at(lattice[k]![0]!, n, u, v) * 0.68 + at(lattice[k]![1]!, n * 2, u * 2, v * 2) * 0.32
        rows.data[(y * SIZE + x) * 4 + k] = Math.min(255, Math.max(0, (value - 0.5) * 1.35 * 255 + 128))
        rows.data[(y * SIZE + x) * 4 + 3] = 255
      }
      if (due()) yield
    }
    c.putImageData(rows, 0, 0)
  } },
  { id: 'foliage', seed: 14, draw(c, dice) {
    // Leaves over leaves: how far out each lies in red, a shade of its own in green, its rib in blue.
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = 'rgb(26,120,100)'
    c.fillRect(0, 0, SIZE, SIZE)
    const rows = 5, high = 210 / rows
    for (let layer = 0; layer < rows; layer++) for (const [x, y] of spread(9, dice, 1)) {
      const long = 62 + dice() * 26, way = Math.PI / 2 + (dice() - 0.5) * 2.6, out = Math.round(40 + layer * high + dice() * high * 0.9), tone = Math.round(60 + dice() * 180)
      wrapped(c, x, y, long, () => {
        c.rotate(way)
        for (const [side, less] of [[1, 0], [-1, 26]] as const) {
          c.fillStyle = `rgb(${out},${Math.max(0, tone - less)},${less ? 90 : 160})`
          c.beginPath()
          c.moveTo(-long / 2, 0)
          c.quadraticCurveTo(-long * 0.08, side * long * 0.46, long / 2, 0)
          c.fill()
        }
      })
    }
  } },
  { id: 'scraps', seed: 52, draw: scraps },
  { id: 'plies', seed: 53, *draw(c, dice) {
    // Short crushed bundles of different thicknesses. Folded ends, corrugated cuts and shadows.
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#8a7871'
    c.fillRect(0, 0, SIZE, SIZE)
    const stock = ['#a58b76', '#b29a80', '#c4bfb1', '#958c89', '#c3b395', '#998677', '#b8b2ab']
    const wrappers = ['#a25e55', '#698c94', '#c59859', '#768092', '#c4c6cd']
    for (let i = 0; i < 228; i++) {
      if (i % 76 === 75) yield
      const bits = i % 11 === 0
      const palette = bits ? wrappers : stock
      const ink = palette[Math.floor(dice() * palette.length)]!
      const w = bits ? 11 + 22 * dice() : 23 + 55 * dice()
      const h = 7 + 26 * dice() ** 1.4, k = dice() * 0.23 - 0.115, turn = dice() * 18 - 9
      const bend = 0.28 + 0.68 * dice()
      wrapped(c, dice() * SIZE, dice() * SIZE, w + 42, () => {
        c.rotate(k)
        c.beginPath()
        c.moveTo(-w, 0)
        c.lineTo(-w * 0.71, 1)
        c.lineTo(0, turn)
        c.lineTo(w, turn - 1)
        c.lineTo(w - 4, turn + h * 0.32)
        c.lineTo(w - 1, turn + h * 0.63)
        c.lineTo(w - 12, turn + h)
        c.lineTo(0, turn + h * bend + 1)
        c.lineTo(-w * 0.72, h)
        c.lineTo(-w * 0.64, h * 0.58)
        c.closePath()
        c.strokeStyle = '#473a38bd'
        c.lineWidth = 4.5
        c.stroke()
        c.fillStyle = ink
        c.fill()
        c.clip()
        c.lineWidth = 1.7
        c.strokeStyle = '#fff8df88'
        c.stroke()
        if (i % 4 === 1 && h > 11) {
          const r = Math.min(h * 0.22, 4)
          c.strokeStyle = '#695341'
          c.lineWidth = 1.6
          c.beginPath()
          for (let x = 0; x < w; x++) c.lineTo(x, turn + r * (1.48 + Math.sin(x * 0.62)))
          c.stroke()
          c.fillStyle = '#59423387'
          c.fillRect(0, turn + r * 2.52, w, 2)
        } else if (i % 5 === 0) {
          c.fillStyle = '#423c487d'
          for (let x = 3; x < w; x += 4) c.fillRect(x, turn + 1, 1 + x % 3, h * 0.58)
        } else {
          c.fillStyle = '#ede1c55c'
          c.fillRect(-w, 0, w * bend, h * 0.25)
        }
      })
    }
  } },
]
const layerOf = (id: string) => MARKS.findIndex((m) => m.id === id)
export const SCRAPS = layerOf('scraps'), PLIES = layerOf('plies')
export const HATCH = layerOf('hatch'), BLOTS = layerOf('blots'), FOLIAGE = layerOf('foliage')

/** For each number of STUFF from 20 on: its tile, how many metres that covers, and how strong dark and light are. */
export const TILES: Readonly<Record<number, readonly [layer: number, metres: number, dark: number, light: number]>> = {
  [STUFF.grass]: [layerOf('grass'), 5.2, 0.55, 0.6],
  [STUFF.dirt]: [layerOf('dirt'), 6, 0.5, 0.42],
  [STUFF.stone]: [layerOf('stone'), 5, 0, 0],
  [STUFF.card]: [layerOf('card'), 1.9, 0, 0],
  [STUFF.glass]: [layerOf('metal'), 5, 0, 0.8],
  [STUFF.fur]: [layerOf('fur'), 1.5, 0.5, 0.45],
}

/** Paints one tile after the other into the stack; the slicer may go on in the next frame. */
export function* marks(gl: GL): Generator<void, WebGLTexture, void> {
  const tex = gl.createTexture()!
  const t = gl.TEXTURE_2D_ARRAY
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(t, tex)
  gl.texStorage3D(t, Math.log2(SIZE) + 1, gl.RGBA8, SIZE, SIZE, MARKS.length)
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const slanted = gl.getExtension('EXT_texture_filter_anisotropic')
  if (slanted) gl.texParameterf(t, slanted.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(slanted.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = SIZE
  const c = sheet.getContext('2d', { willReadFrequently: true })!
  for (const [i, mark] of MARKS.entries()) {
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#000'
    c.fillRect(0, 0, SIZE, SIZE)
    c.globalCompositeOperation = 'lighter'
    const work = mark.draw(c, rolling(mark.seed * 131 + 7))
    if (work) yield* work
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(t, tex)
    gl.texSubImage3D(t, 0, 0, 0, i, SIZE, SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.getImageData(0, 0, SIZE, SIZE).data)
    yield
  }
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(t, tex)
  gl.generateMipmap(t)
  return tex
}
