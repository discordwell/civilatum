// The cached layer: everything that only changes when the tier or a progress step changes.
import { DEV_ERRORS, DEV_ERROR_FOOTER, EMPIRES } from './copy'
import { MONO, PAL, SERIF, TERRAIN_FILL, font, mix, roundRect, smoothPath, wrap } from './draw'
import { uiScale } from './layout'
import type { Ctx } from './draw'
import { SQRT3, corner, hexDistance, hexPath } from './hex'
import type { Scene } from './scene'
import { TERRAIN, hash1, isWater } from './world'
import type { World } from './world'

/** Which empire owns each hex (-1 nobody), from the cities on the map and their border radius. */
export function territory(world: World, s: Scene): Int8Array {
  const n = world.cols * world.rows
  const own = new Int8Array(n).fill(-1)
  const best = new Float32Array(n).fill(Infinity)
  const radius = [s.borders, s.rivals >= 1 ? Math.max(2, s.borders) : 0, s.rivals >= 2 ? Math.max(2, s.borders) : 0]
  world.cities.forEach((list, e) => {
    const rad = radius[e]!
    if (rad <= 0) return
    const on = e === 0 ? list.slice(0, s.cities) : list
    for (const city of on) {
      const r = city.index === 0 ? rad : Math.max(1, rad - 1)
      const cc = city.hex % world.cols
      const cr = Math.floor(city.hex / world.cols)
      for (let i = 0; i < n; i++) {
        if (world.terrain[i] === TERRAIN.deep) continue
        const d = hexDistance(cc, cr, i % world.cols, Math.floor(i / world.cols))
        if (d <= r && d < best[i]!) {
          best[i] = d
          own[i] = e
        }
      }
    }
  })
  return own
}

function missingTexture(ctx: Ctx, cell: number): CanvasPattern | string {
  const c = document.createElement('canvas')
  c.width = c.height = Math.max(2, Math.round(cell * 2))
  const g = c.getContext('2d')
  if (!g) return PAL.magenta
  g.fillStyle = '#111'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = PAL.magenta
  g.fillRect(0, 0, c.width / 2, c.height / 2)
  g.fillRect(c.width / 2, c.height / 2, c.width / 2, c.height / 2)
  return ctx.createPattern(c, 'repeat') ?? PAL.magenta
}

export function paintTerrain(ctx: Ctx, world: World, s: Scene): void {
  if (s.tier === 0) return paintDevPage(ctx, world, s)
  if (s.grid) return paintProgrammerGrid(ctx, world, s)
  const { w, h, R, cx, cy, terrain, inView, nb } = world
  const n = world.cols * world.rows
  const q = R / 22 // the mock's art was drawn at R = 22
  ctx.fillStyle = PAL.void
  ctx.fillRect(0, 0, w, h)

  // fills
  for (let i = 0; i < n; i++) {
    if (!inView[i]) continue
    const x = cx[i]!
    const y = cy[i]!
    const base = TERRAIN_FILL[terrain[i]!]!
    if (s.polish) {
      const g = ctx.createLinearGradient(x, y - R, x + R * 0.3, y + R)
      g.addColorStop(0, mix(base, '#ffffff', 0.16))
      g.addColorStop(0.55, base)
      g.addColorStop(1, mix(base, '#1d1729', 0.14))
      ctx.fillStyle = g
    } else ctx.fillStyle = base
    ctx.beginPath()
    hexPath(ctx, x, y, R + 0.5)
    ctx.fill()
  }

  // grid lines, one stroke
  ctx.beginPath()
  for (let i = 0; i < n; i++) if (inView[i]) hexPath(ctx, cx[i]!, cy[i]!, R)
  ctx.strokeStyle = s.polish ? 'rgba(20, 16, 50, 0.16)' : PAL.grid
  ctx.lineWidth = s.polish ? 1 : 1.2
  ctx.stroke()
  if (s.polish) bevel(ctx, world)

  if (s.shore) {
    // beaches where land meets water
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      if (!inView[i] || isWater(terrain[i]!)) continue
      for (let k = 0; k < 6; k++) {
        const j = nb[i * 6 + k]!
        if (j < 0 || !isWater(terrain[j]!)) continue
        const [ax, ay] = corner(cx[i]!, cy[i]!, R * 0.97, k)
        const [bx, by] = corner(cx[i]!, cy[i]!, R * 0.97, k + 1)
        ctx.moveTo(ax, ay)
        ctx.lineTo(bx, by)
      }
    }
    ctx.strokeStyle = PAL.sand
    ctx.lineWidth = Math.max(1.5, R * 0.12)
    ctx.lineCap = 'round'
    ctx.stroke()
  }

  if (s.decor) for (let i = 0; i < n; i++) if (inView[i]) decorate(ctx, cx[i]!, cy[i]!, terrain[i]!, q, i, s.polish)

  if (s.rivers) {
    for (const river of world.rivers) {
      // wobble each bend a little so a straight run of hexes still reads as a river
      const pts: [number, number][] = river.map((j, k) => {
        const wob = k === 0 || k === river.length - 1 ? 0 : R * 0.28
        return [cx[j]! + (hash1(j, 81) - 0.5) * wob, cy[j]! + (hash1(j, 82) - 0.5) * wob]
      })
      const last = pts.length - 1
      if (last >= 1) {
        // end the river at the shore, not the middle of the sea tile
        const [lx, ly] = pts[last - 1]!
        pts[last] = [lx + (pts[last]![0] - lx) * 0.55, ly + (pts[last]![1] - ly) * 0.55]
      }
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      smoothPath(ctx, pts)
      ctx.strokeStyle = PAL.riverBed
      ctx.lineWidth = Math.max(3, R * 0.27)
      ctx.stroke()
      ctx.strokeStyle = PAL.river
      ctx.lineWidth = Math.max(2, R * 0.17)
      ctx.stroke()
    }
  }

  if (s.borders > 0 || s.rivals > 0) paintBorders(ctx, world, s)

  if (s.todo === 'missing' || s.todo === 'magenta') {
    const x = cx[world.todo]!
    const y = cy[world.todo]!
    ctx.beginPath()
    hexPath(ctx, x, y, R + 0.5)
    ctx.fillStyle = s.todo === 'missing' ? missingTexture(ctx, Math.max(3, R * 0.24)) : '#ff00ff'
    ctx.fill()
    font(ctx, Math.max(8, R * 0.46), 800, MONO)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = Math.max(2, R * 0.12)
    ctx.strokeStyle = '#000'
    ctx.lineJoin = 'round'
    ctx.strokeText('TODO', x, y)
    ctx.fillStyle = '#fff'
    ctx.fillText('TODO', x, y)
  }
}

/** Tier 6 tiles catch the light: a bright rim on the upper edges, a shade on the lower ones. */
function bevel(ctx: Ctx, world: World): void {
  const { cx, cy, R, inView } = world
  const n = world.cols * world.rows
  const rim = (from: number, to: number, color: string): void => {
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      if (!inView[i]) continue
      const [ax, ay] = corner(cx[i]!, cy[i]!, R * 0.93, from)
      ctx.moveTo(ax, ay)
      for (let k = from + 1; k <= to; k++) {
        const [bx, by] = corner(cx[i]!, cy[i]!, R * 0.93, k)
        ctx.lineTo(bx, by)
      }
    }
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1, R * 0.07)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.stroke()
  }
  rim(3, 6, 'rgba(255, 255, 255, 0.26)')
  rim(0, 3, 'rgba(20, 10, 40, 0.16)')
}

function decorate(ctx: Ctx, x: number, y: number, t: number, q: number, i: number, polish: boolean): void {
  const h = hash1(i, 5)
  if (t === TERRAIN.forest) {
    const trees: [number, number, number][] = [[-6, 2, 4.6], [5, -3, 5.1], [3, 7, 3.6]]
    if (h > 0.5) trees.push([-2, -7, 3.4])
    for (const [dx, dy, r] of trees) {
      ctx.beginPath()
      ctx.arc(x + dx * q, y + dy * q, r * q, 0, Math.PI * 2)
      ctx.fillStyle = dy < 0 ? '#246b49' : '#1f5e40'
      ctx.fill()
      if (polish) {
        ctx.beginPath()
        ctx.arc(x + (dx - r * 0.3) * q, y + (dy - r * 0.35) * q, r * 0.38 * q, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(190, 255, 200, 0.22)'
        ctx.fill()
      }
    }
  } else if (t === TERRAIN.mountains) {
    ctx.beginPath()
    ctx.moveTo(x - 11 * q, y + 8 * q)
    ctx.lineTo(x - 2 * q, y - 9 * q)
    ctx.lineTo(x + 7 * q, y + 8 * q)
    ctx.closePath()
    ctx.fillStyle = '#6e5e93'
    ctx.fill()
    if (polish) {
      ctx.beginPath()
      ctx.moveTo(x - 2 * q, y - 9 * q)
      ctx.lineTo(x + 7 * q, y + 8 * q)
      ctx.lineTo(x + 1 * q, y + 8 * q)
      ctx.closePath()
      ctx.fillStyle = '#5a4b7e'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.moveTo(x - 5 * q, y - 3 * q)
    ctx.lineTo(x - 2 * q, y - 9 * q)
    ctx.lineTo(x + 1 * q, y - 3 * q)
    ctx.closePath()
    ctx.fillStyle = '#f4f0ff'
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x, y + 8 * q)
    ctx.lineTo(x + 7 * q, y - 2 * q)
    ctx.lineTo(x + 13 * q, y + 8 * q)
    ctx.closePath()
    ctx.fillStyle = '#7b6aa3'
    ctx.fill()
  } else if (t === TERRAIN.hills) {
    ctx.beginPath()
    ctx.moveTo(x - 12 * q, y + 6 * q)
    ctx.quadraticCurveTo(x - 6 * q, y - 4 * q, x, y + 6 * q)
    ctx.quadraticCurveTo(x + 6 * q, y - 3 * q, x + 12 * q, y + 6 * q)
    ctx.strokeStyle = '#a9813f'
    ctx.lineWidth = 2.2 * q
    ctx.lineCap = 'round'
    ctx.stroke()
  } else if (t === TERRAIN.desert) {
    ctx.fillStyle = '#c79d43'
    for (const [dx, dy] of [[-4, 3], [5, -2], [1, 7]] as const) {
      ctx.beginPath()
      ctx.arc(x + dx * q, y + dy * q, 1.3 * q, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (t === TERRAIN.plains && h < 0.45) {
    ctx.beginPath()
    for (const [dx, dy] of [[-5, 2], [4, -3]] as const) {
      ctx.moveTo(x + (dx - 2) * q, y + (dy - 3) * q)
      ctx.lineTo(x + dx * q, y + dy * q)
      ctx.lineTo(x + (dx + 2) * q, y + (dy - 3) * q)
    }
    ctx.strokeStyle = '#6aac55'
    ctx.lineWidth = 1.4 * q
    ctx.lineCap = 'round'
    ctx.stroke()
  }
}

function paintBorders(ctx: Ctx, world: World, s: Scene): void {
  const { cx, cy, R, nb, inView } = world
  const n = world.cols * world.rows
  const own = territory(world, s)
  // soft fill
  for (let i = 0; i < n; i++) {
    const e = own[i]!
    if (e < 0 || !inView[i]) continue
    ctx.beginPath()
    hexPath(ctx, cx[i]!, cy[i]!, R + 0.5)
    ctx.fillStyle = EMPIRES[e]!.color
    ctx.globalAlpha = s.polish ? 0.2 : 0.16
    ctx.fill()
  }
  ctx.globalAlpha = 1
  // inset edges where the owner changes: dark underlay, then the empire's colour
  const edges: [number, number, number, number, number][] = []
  for (let i = 0; i < n; i++) {
    const e = own[i]!
    if (e < 0 || !inView[i]) continue
    for (let k = 0; k < 6; k++) {
      const j = nb[i * 6 + k]!
      if (j >= 0 && own[j] === e) continue
      const [ax, ay] = corner(cx[i]!, cy[i]!, R * 0.86, k)
      const [bx, by] = corner(cx[i]!, cy[i]!, R * 0.86, k + 1)
      edges.push([ax, ay, bx, by, e])
    }
  }
  ctx.lineCap = 'round'
  const width = Math.max(2, R * 0.13)
  ctx.beginPath()
  for (const [ax, ay, bx, by] of edges) {
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
  }
  ctx.strokeStyle = 'rgba(16, 10, 30, 0.45)'
  ctx.lineWidth = width + Math.max(1.5, R * 0.08)
  ctx.stroke()
  for (let e = 0; e < EMPIRES.length; e++) {
    ctx.beginPath()
    for (const [ax, ay, bx, by, ee] of edges) {
      if (ee !== e) continue
      ctx.moveTo(ax, ay)
      ctx.lineTo(bx, by)
    }
    ctx.strokeStyle = EMPIRES[e]!.color
    ctx.lineWidth = width
    if (s.polish) {
      ctx.shadowColor = EMPIRES[e]!.color
      ctx.shadowBlur = R * 0.35
    }
    ctx.stroke()
    ctx.shadowBlur = 0
  }
}

// ---------- tier 1: an agent's first hex grid ----------
function paintProgrammerGrid(ctx: Ctx, world: World, s: Scene): void {
  const g = s.grid!
  const { w, h, R, cols, cx, cy, terrain, inView } = world
  const n = world.cols * world.rows
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  const visible: number[] = []
  for (let i = 0; i < n; i++) if (inView[i]) visible.push(i)
  const shown = Math.floor(visible.length * g.reveal)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#000'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let v = 0; v < shown; v++) {
    const i = visible[v]!
    let x = cx[i]!
    let y = cy[i]!
    if (g.spacingBug) {
      // forgot the half-row offset on odd columns, and the column pitch is a little off
      const c = i % cols
      x = world.x0 + c * 1.5 * R * 1.07
      y = world.y0 + Math.floor(i / cols) * SQRT3 * R
    }
    const todo = i === world.todo && s.todo === 'magenta'
    ctx.beginPath()
    hexPath(ctx, x, y, R)
    ctx.fillStyle = todo ? '#ff00ff' : isWater(terrain[i]!) ? '#4169e1' : '#32cd32'
    ctx.fill()
    ctx.stroke()
    if (todo) {
      font(ctx, Math.max(8, R * 0.42), 700, MONO)
      ctx.fillStyle = '#000'
      ctx.fillText('TODO', x, y)
    } else if (g.coords && R >= 13) {
      font(ctx, Math.max(7, R * 0.34), 400, MONO)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
      ctx.fillText(`${i % cols},${Math.floor(i / cols)}`, x, y)
    }
  }
}

// ---------- tier 0: a blank page under the dev server's error overlay ----------
function paintDevPage(ctx: Ctx, world: World, s: Scene): void {
  const { w, h } = world
  const u = uiScale(w, h)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  font(ctx, 22 * u, 700, SERIF)
  ctx.fillStyle = '#000'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText('Civilatum', 8 * u, 10 * u)
  // the default 300x150 canvas, empty
  ctx.strokeStyle = '#c8c8c8'
  ctx.lineWidth = 1
  ctx.strokeRect(8.5 * u, 42.5 * u, 300 * u * 0.6, 150 * u * 0.6)
  if (s.error === 2) {
    ctx.beginPath()
    hexPath(ctx, 8 * u + 16 * u, 42 * u + 16 * u, 10 * u)
    ctx.fillStyle = '#ff00ff'
    ctx.fill()
  }

  // the overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.66)'
  ctx.fillRect(0, 0, w, h)
  const err = DEV_ERRORS[Math.max(0, s.error)]!
  const pad = 10 * u
  const pw = Math.min(w - pad * 2, 620 * u)
  const px = (w - pw) / 2
  const py = Math.min(pad * 1.6, h * 0.06)
  const inner = pw - 24 * u
  const line = (px: number): number => px * 1.45

  // measure first, so the panel hugs its text
  font(ctx, 11 * u, 700, MONO)
  const title = wrap(ctx, err.title, inner)
  const fs = 9 * u
  const height = 14 * u + line(11 * u) * title.length + 8 * u + line(fs) + 8 * u + (err.frame.length * line(fs) + 12 * u) + 8 * u + err.stack.length * line(fs * 0.95) + 10 * u + line(fs * 0.9) + 12 * u
  const ph = Math.min(h - py * 2, height)
  ctx.save()
  roundRect(ctx, px, py, pw, ph, 6 * u)
  ctx.fillStyle = '#181818'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 24 * u
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundRect(ctx, px, py, pw, ph, 6 * u)
  ctx.clip()
  ctx.fillStyle = '#ff5555'
  ctx.fillRect(px, py, pw, 4 * u)

  let y = py + 14 * u
  const x = px + 12 * u
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  font(ctx, 11 * u, 700, MONO)
  ctx.fillStyle = '#ff6b6b'
  for (const t of title) {
    ctx.fillText(t, x, y)
    y += line(11 * u)
  }
  y += 8 * u
  font(ctx, fs, 400, MONO)
  ctx.fillStyle = '#2dd9fe'
  ctx.fillText(err.file, x, y)
  ctx.fillStyle = '#ff9a9a'
  ctx.textAlign = 'right'
  ctx.fillText(err.count, px + pw - 12 * u, y)
  ctx.textAlign = 'left'
  y += line(fs) + 8 * u
  const fh = err.frame.length * line(fs) + 12 * u
  ctx.fillStyle = '#242424'
  ctx.fillRect(x, y, inner, fh)
  let fy = y + 6 * u
  for (const f of err.frame) {
    ctx.fillStyle = f.n === null ? '#ff6b6b' : '#6b6b6b'
    ctx.fillText(f.n === null ? '   |' : `${String(f.n).padStart(3)}|`, x + 6 * u, fy)
    ctx.fillStyle = f.n === null ? '#ff6b6b' : '#d4d4d4'
    ctx.fillText(f.text, x + 6 * u + ctx.measureText('000| ').width, fy)
    fy += line(fs)
  }
  y += fh + 8 * u
  font(ctx, fs * 0.95, 400, MONO)
  ctx.fillStyle = '#8c8c8c'
  for (const st of err.stack) {
    ctx.fillText(st, x + 8 * u, y)
    y += line(fs * 0.95)
  }
  y += 10 * u
  font(ctx, fs * 0.9, 400, MONO)
  ctx.fillStyle = '#9a9a9a'
  ctx.fillText(DEV_ERROR_FOOTER, x, y)
  ctx.restore()
}

// ---------- the minimap: the whole world, the view as a rectangle ----------
export function paintMinimap(ctx: Ctx, world: World, s: Scene, mw: number, mh: number): void {
  const { cols, rows, terrain, cx, cy, R, w, h } = world
  const n = cols * rows
  const minX = cx[0]! - R
  const minY = cy[0]! - R
  const spanX = cx[n - 1]! + R - minX
  const spanY = cy[n - 1]! + R * SQRT3 - minY
  const sx = mw / spanX
  const sy = mh / spanY
  ctx.fillStyle = PAL.void
  ctx.fillRect(0, 0, mw, mh)
  const own = s.borders > 0 || s.rivals > 0 ? territory(world, s) : null
  const cw = Math.ceil(1.5 * R * sx) + 1
  const ch = Math.ceil(SQRT3 * R * sy) + 1
  for (let i = 0; i < n; i++) {
    const fogged = Number.isFinite(s.fog) && world.distCap[i]! > Math.floor(s.fog)
    const e = own ? own[i]! : -1
    ctx.fillStyle = fogged ? '#211c45' : e >= 0 ? mix(TERRAIN_FILL[terrain[i]!]!, EMPIRES[e]!.color, 0.55) : TERRAIN_FILL[terrain[i]!]!
    ctx.fillRect(Math.floor((cx[i]! - minX - R * 0.75) * sx), Math.floor((cy[i]! - minY - R * 0.85) * sy), cw, ch)
  }
  if (s.cities > 0) {
    for (const list of world.cities) {
      for (const c of list) {
        if (c.empire === 0 && c.index >= s.cities) continue
        if (c.empire > s.rivals) continue
        ctx.fillStyle = c.empire === 0 ? PAL.cream : EMPIRES[c.empire]!.color
        ctx.fillRect(Math.round((cx[c.hex]! - minX) * sx) - 1.5, Math.round((cy[c.hex]! - minY) * sy) - 1.5, 3, 3)
      }
    }
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = 1
  ctx.strokeRect(Math.round(-minX * sx) + 0.5, Math.round(-minY * sy) + 0.5, Math.round(w * sx), Math.round(h * sy))
}
