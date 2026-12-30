// The strokes of the brush: grass, planks, specks in the asphalt. Drawn once at the start, by hand so to speak, as
// a stack of tiles; the graphics card then blurs them as they get smaller, so that nothing glitters far away.
import { STUFF } from '../types'
import { breath, type GL } from './gpu'

/** Points on a side of a tile. */
const SIZE = 512
type Ctx = CanvasRenderingContext2D
/** Three pictures in one: dark strokes in red, light ones in green, pen lines in blue. */
const DARK = '#f00', LIGHT = '#0f0', LINE = '#00f'
type Dice = () => number

const rolling = (seed: number): Dice => () => {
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

interface Mark { id: string; draw(c: Ctx, dice: Dice): void | Generator<void> }
const TAU = Math.PI * 2

/** In the order of the stack; what a surface is made of picks one (LAYER). */
const MARKS: readonly Mark[] = [
  { id: 'grass', draw(c, dice) {
    for (const [x, y, i] of spread(9, dice)) {
      const paint = i % 5 < 3 ? DARK : LIGHT
      const way = dice() * TAU
      const n = 2 + Math.floor(dice() * 3)
      for (let k = 0; k < n; k++)
        dab(c, x + (k - n / 2) * 7, y + dice() * 6, way + (k - (n - 1) / 2) * 0.32, 20 + dice() * 17, 4.6 + dice() * 1.7, paint, 3)
    }
  } },
  { id: 'dirt', draw(c, dice) {
    for (const [x, y] of spread(8, dice)) dab(c, x, y, dice() * 0.8 - 0.4, 24 + dice() * 38, 3.5 + dice() * 3, dice() < 0.6 ? DARK : LIGHT)
    for (const [x, y] of spread(5, dice, 1)) {
      const r = 4 + dice() * 9, way = dice() * 3
      blob(c, x + 1.5, y + r * 0.35, r, 0.72, way, DARK, dice)
      blob(c, x, y, r * 0.86, 0.66, way, LIGHT, dice)
    }
  } },
  { id: 'sand', draw(c, dice) {
    for (let i = 0; i < 9; i++) {
      const y = (i + 0.5 + (dice() - 0.5) * 0.4) * (SIZE / 9)
      across(c, y, 7, 2, 4, DARK, dice)
      across(c, y + 5, 7, 2, 3, LIGHT, dice)
    }
    for (const [x, y] of spread(7, dice, 1)) blob(c, x, y, 1.6 + dice() * 1.7, 0.8, 0, dice() < 0.5 ? DARK : LIGHT, dice)
  } },
  { id: 'road', draw(c, dice) {
    for (const [x, y] of spread(17, dice, 1)) blob(c, x, y, 1.6 + dice() * 2.9, 0.8, dice() * 3, dice() < 0.55 ? DARK : LIGHT, dice, 5)
    for (const [x, y, i] of spread(3, dice, 1)) if (i % 2) dab(c, x, y, dice() * 0.3, 60 + dice() * 60, 3.4, LIGHT)
    for (const [x, y, i] of spread(2, dice, 0.8)) if (i % 3 === 0) {
      const steps = Array.from({ length: 6 }, () => [18 + dice() * 18, dice() * 34 - 17] as const)
      wrapped(c, x, y, 220, () => {
        c.strokeStyle = DARK
        c.lineWidth = 3
        c.lineJoin = 'round'
        c.beginPath()
        let [px, py] = [-90, 0]
        c.moveTo(px, py)
        for (const [dx, dy] of steps) c.lineTo((px += dx), (py += dy))
        c.stroke()
      })
    }
  } },
  { id: 'stone', draw(c, dice) {
    for (const [x, y] of spread(3, dice)) blob(c, x, y, 58 + dice() * 30, 0.7, dice() * 3, 'rgb(70,0,0)', dice, 6)
    for (const [x, y] of spread(3, dice)) blob(c, x, y, 44 + dice() * 34, 0.6, dice() * 3, 'rgb(0,86,0)', dice, 5)
    for (const [x, y] of spread(5, dice, 1)) {
      const way = dice() * TAU
      dab(c, x, y, way, 30 + dice() * 52, 4.5, DARK, dice() * 7 - 3)
      if (dice() < 0.6) dab(c, x + 3, y + 5, way, 26 + dice() * 30, 3.4, LIGHT)
    }
  } },
  { id: 'wood', draw(c, dice) {
    const boards = 4, h = SIZE / boards
    for (let b = 0; b < boards; b++) {
      c.fillStyle = `rgb(${[52, 0, 88, 14][b]},${[0, 70, 0, 26][b]},0)`
      c.fillRect(0, b * h, SIZE, h)
      for (let i = 0; i < 9; i++)
        dab(c, dice() * SIZE, (b + 0.16 + dice() * 0.68) * h, (dice() - 0.5) * 0.05, 50 + dice() * 120, 3 + dice() * 3, dice() < 0.65 ? DARK : LIGHT, 2)
      const seam = dice() * SIZE
      c.fillStyle = LINE
      c.fillRect(0, b * h - 2.6, SIZE, 5.2)
      if (b === 0) c.fillRect(0, SIZE - 2.6, SIZE, 5.2)
      c.fillRect(seam - 2.2, b * h, 4.4, h)
      for (const side of [-15, 15]) for (const k of [0.24, 0.76]) blob(c, seam + side, (b + k) * h, 4.4, 1, 0, LINE, dice)
    }
  } },
  { id: 'card', draw(c, dice) {
    // The flutes under the paper, and what a box goes through.
    for (let y = 0; y < SIZE; y += 16) {
      c.fillStyle = 'rgb(56,0,0)'
      c.fillRect(0, y, SIZE, 5)
      c.fillStyle = 'rgb(0,44,0)'
      c.fillRect(0, y + 8, SIZE, 4)
    }
    for (const [x, y] of spread(6, dice, 1)) dab(c, x, y, dice() * TAU, 10 + dice() * 22, 2.4, dice() < 0.5 ? 'rgb(150,0,0)' : 'rgb(0,170,0)', 2)
    for (const [x, y, i] of spread(2, dice)) if (i % 2) dab(c, x, y, 0.4 + dice(), 130, 3, 'rgb(0,200,0)', 5)
  } },
  { id: 'paper', draw(c, dice) {
    for (const [x, y, i] of spread(2, dice)) {
      const r = 120 + dice() * 60, way = dice() * 3
      blob(c, x, y, r, 0.7, way, i % 2 ? 'rgb(46,0,0)' : 'rgb(0,70,0)', dice, 4)
    }
    for (const [x, y] of spread(3, dice)) dab(c, x, y, dice() * TAU, 90 + dice() * 90, 3, dice() < 0.5 ? 'rgb(150,0,0)' : LIGHT, 4)
  } },
  { id: 'cloth', draw(c, dice) {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++)
      dab(c, (i + (j % 2) / 2) * 32 + 8, j * 32 + 8, 0.72, 20 + dice() * 5, 2.8, (i + j) % 3 ? 'rgb(120,0,0)' : 'rgb(0,130,0)')
    for (const y of [128, 384]) for (let i = 0; i < 12; i++) dab(c, (i + 0.5) * (SIZE / 12), y, 0, 27, 4.6, LINE)
  } },
  { id: 'metal', draw(c, dice) {
    for (const [at, wide] of [[70, 34], [122, 12], [330, 58], [404, 9]] as const) for (const dx of [-SIZE, 0, SIZE]) {
      c.fillStyle = 'rgb(0,150,0)'
      c.beginPath()
      c.moveTo(at + dx, SIZE), c.lineTo(at + dx + wide, SIZE), c.lineTo(at + dx + wide + SIZE, 0), c.lineTo(at + dx + SIZE, 0)
      c.fill()
    }
    for (const [x, y] of spread(4, dice, 1)) dab(c, x, y, dice() * 0.5 - 0.25, 30 + dice() * 60, 2, 'rgb(170,0,0)')
  } },
  { id: 'studs', draw(c, dice) {
    // Two by two to a tile. The light comes from the upper left, as in every manual.
    for (const x of [128, 384]) for (const y of [128, 384]) {
      const r = 76
      blob(c, x + 13, y + 15, r + 3, 1, 0, 'rgb(150,0,0)', dice)
      c.globalCompositeOperation = 'source-over'
      blob(c, x, y, r, 1, 0, 'rgb(0,60,0)', dice)
      c.globalCompositeOperation = 'lighter'
      c.lineWidth = 7
      c.strokeStyle = LIGHT
      c.beginPath(), c.arc(x, y, r - 9, 2.7, 5), c.stroke()
      c.lineWidth = 5
      c.strokeStyle = 'rgb(0,0,150)'
      c.beginPath(), c.arc(x, y, r, 0, 7), c.stroke()
    }
    for (const [x, y] of spread(3, dice, 1)) dab(c, x, y, dice() * TAU, 26 + dice() * 30, 2, 'rgb(0,110,0)')
  } },
  { id: 'fur', draw(c, dice) {
    for (const [x, y] of spread(11, dice)) dab(c, x, y, 1.57 + (dice() - 0.5) * 0.7, 22 + dice() * 18, 3.6, dice() < 0.62 ? DARK : LIGHT, 3)
  } },
  { id: 'hatch', draw(c, dice) {
    // A marker pen that is running out, from side to side.
    for (let i = 0; i < 15; i++) {
      const y = (i + 0.5) * (SIZE / 15)
      across(c, y, 3.5, 1, 21 + dice() * 9, 'rgb(200,0,0)')
      across(c, y + 12, 3, 2, 4, LIGHT, dice)
    }
  } },
  { id: 'blots', *draw(c) {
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
  { id: 'nap', *draw(c, dice) {
    // Close up: the slopes and depth of the flecks of foam in a tree or the grit in a road.
    const h = new Float32Array(SIZE * SIZE)
    const at = (x: number, y: number) => (y & (SIZE - 1)) * SIZE + (x & (SIZE - 1))
    const due = breath()
    for (let i = 0; i < 23500; i++) {
      const x = Math.floor(dice() * SIZE), y = Math.floor(dice() * SIZE)
      const r = 1 + dice() ** 3 * 8, top = (0.35 + dice() * 0.65) * Math.sqrt(r)
      for (let j = -Math.floor(r); j <= r; j++) for (let k = -Math.floor(r); k <= r; k++) {
        const t = 1 - (j * j + k * k) / (r * r)
        if (t <= 0) continue
        const a = at(x + j, y + k)
        h[a] = Math.max(h[a]!, top * Math.sqrt(t))
      }
      if (!(i % 512) && due()) yield
    }
    const rows = c.createImageData(SIZE, SIZE)
    for (let y = 0, i = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++, i += 4) {
        rows.data[i] = 128 + 112 * (h[at(x - 1, y)]! - h[at(x + 1, y)]!)
        rows.data[i + 1] = 128 + 112 * (h[at(x, y - 1)]! - h[at(x, y + 1)]!)
        rows.data[i + 2] = 34 + 78 * h[at(x, y)]! + dice() * 42
        rows.data[i + 3] = 255
      }
      if (due()) yield
    }
    c.putImageData(rows, 0, 0)
  } },
  { id: 'fibre', draw(c, dice) {
    for (const [x, y] of spread(72, dice, 1)) {
      dab(c, x, y, dice() * TAU, 2 + dice() * 11, 1 + dice() * 1.3, dice() < 0.5 ? DARK : LIGHT, 1)
    }
    for (const [x, y] of spread(7, dice, 1)) {
      dab(c, x, y, dice() * TAU, 12 + dice() ** 2 * 94, 0.7 + dice() * 1.3, LINE, dice() * 4 - 2)
    }
  } },
]
const layerOf = (id: string) => MARKS.findIndex((m) => m.id === id)
export const NAP = layerOf('nap'), FIBRE = layerOf('fibre')
export const HATCH = layerOf('hatch'), BLOTS = layerOf('blots')

/** For each number of STUFF from 20 on: its tile, how many metres that covers, and how strong dark, light and lines are. */
export const TILES: Readonly<Record<number, readonly [layer: number, metres: number, dark: number, light: number, line: number]>> = {
  [STUFF.grass]: [layerOf('grass'), 5.2, 0.55, 0.6, 0],
  [STUFF.dirt]: [layerOf('dirt'), 6, 0.5, 0.42, 0],
  [STUFF.sand]: [layerOf('sand'), 7, 0.26, 0.5, 0],
  [STUFF.road]: [layerOf('road'), 5, 0.6, 0.45, 0],
  [STUFF.stone]: [layerOf('stone'), 5, 0.6, 0.5, 0],
  [STUFF.wood]: [layerOf('wood'), 2.6, 0.55, 0.5, 0.85],
  [STUFF.card]: [layerOf('card'), 1.9, 0.5, 0.5, 0],
  [STUFF.paper]: [layerOf('paper'), 4, 0.4, 0.5, 0],
  [STUFF.cloth]: [layerOf('cloth'), 2.4, 0.4, 0.4, 0.5],
  [STUFF.metal]: [layerOf('metal'), 3, 0.5, 0.5, 0],
  [STUFF.glass]: [layerOf('metal'), 5, 0, 0.8, 0],
  [STUFF.studs]: [layerOf('studs'), 2, 0.55, 0.6, 0.5],
  [STUFF.leaves]: [NAP, 2.8, 0, 0, 0],
  [STUFF.fur]: [layerOf('fur'), 1.5, 0.5, 0.45, 0],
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
  if (slanted) gl.texParameterf(t, slanted.TEXTURE_MAX_ANISOTROPY_EXT,
    Math.min(2, gl.getParameter(slanted.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = SIZE
  const c = sheet.getContext('2d', { willReadFrequently: true })!
  for (const [i, mark] of MARKS.entries()) {
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#000'
    c.fillRect(0, 0, SIZE, SIZE)
    c.globalCompositeOperation = 'lighter'
    const work = mark.draw(c, rolling(i * 131 + 7))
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
