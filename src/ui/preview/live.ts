// Everything that moves, drawn fresh each frame over the cached terrain: water, units, cities, fog, rivals,
// and tier 6's weather and fireworks. Time `t` is seconds since the preview mounted.
import { EMPIRES, PLACEHOLDER_CITY } from './copy'
import { PAL, SANS, SYSTEM, centers, clamp, font, mix, roundRect, smoothPath, smoothstep, walkPath, wrap } from './draw'
import type { Ctx } from './draw'
import { SQRT3, hexPath } from './hex'
import { worldMinimap } from './hud'
import { hudBands, overlaps } from './layout'
import type { Scene } from './scene'
import { TERRAIN, hash1, isWater } from './world'
import type { World } from './world'

type UnitKind = 'warrior' | 'scout' | 'settler' | 'worker'
interface Unit { kind: UnitKind; empire: number; x: number; y: number; hex: number; label: string | null }

/** `words` false leaves out the map's text, the city names and the diplomacy bubble, for a backdrop. */
export function paintLive(ctx: Ctx, world: World, s: Scene, t: number, words = true): void {
  if (s.tier === 0) return
  if (s.grid) {
    if (s.grid.cursor) paintCursor(ctx, world, t)
    return
  }
  if (s.decor) paintWaves(ctx, world, t)
  if (s.polish && s.rivers) paintRiverFlow(ctx, world, t)
  if (s.routes) paintRoutes(ctx, world, s, t)
  paintCityTokens(ctx, world, s, t)
  const units = unitsFor(world, s, t)
  if (s.pathPreview && units[0]) paintPathPreview(ctx, world, s, t)
  for (const u of units) drawUnit(ctx, world, u, s)
  if (s.battles && world.battle) paintBattle(ctx, world, t)
  if (Number.isFinite(s.fog)) paintFog(ctx, world, s, units)
  if (s.polish) paintWeather(ctx, world, s, t)
  if (!words) return
  paintCityLabels(ctx, world, s)
  if (s.diplomacy) paintDiplomacy(ctx, world, s, t)
}

// ---------- water ----------
function paintWaves(ctx: Ctx, world: World, t: number): void {
  const { cx, cy, R, terrain, inView } = world
  const n = world.cols * world.rows
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    if (!inView[i] || terrain[i] !== TERRAIN.deep || hash1(i, 3) > 0.5) continue
    const dx = Math.sin(t * 0.9 + hash1(i, 4) * 6.28) * R * 0.12
    const x = cx[i]! + dx - R * 0.36
    const y = cy[i]! + (hash1(i, 6) - 0.5) * R * 0.5
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + R * 0.18, y - R * 0.14, x + R * 0.36, y)
    ctx.quadraticCurveTo(x + R * 0.54, y + R * 0.14, x + R * 0.72, y)
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.lineWidth = Math.max(1, R * 0.065)
  ctx.lineCap = 'round'
  ctx.stroke()
}

function paintRiverFlow(ctx: Ctx, world: World, t: number): void {
  const { R } = world
  ctx.save()
  ctx.setLineDash([R * 0.25, R * 0.7])
  ctx.lineDashOffset = -t * R * 0.9
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.lineWidth = Math.max(1, R * 0.06)
  ctx.lineCap = 'round'
  for (const river of world.rivers) {
    const pts = centers(world, river.slice(0, -1))
    ctx.beginPath()
    smoothPath(ctx, pts)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- tier 1: the hover highlight the agent was very proud of ----------
function paintCursor(ctx: Ctx, world: World, t: number): void {
  const { cx, cy, R, inView, cols } = world
  const n = cols * world.rows
  const visible: number[] = []
  for (let i = 0; i < n; i++) if (inView[i] && cx[i]! > R * 2 && cx[i]! < world.w - R * 5 && cy[i]! > R * 3 && cy[i]! < world.h - R * 2) visible.push(i)
  if (visible.length === 0) return
  const i = visible[Math.floor(hash1(Math.floor(t / 0.9), 9) * visible.length)]!
  ctx.beginPath()
  hexPath(ctx, cx[i]!, cy[i]!, R)
  ctx.strokeStyle = '#ffff00'
  ctx.lineWidth = 3
  ctx.stroke()
  font(ctx, Math.max(9, R * 0.4), 400, SYSTEM)
  ctx.fillStyle = '#000'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'bottom'
  ctx.fillText(`clicked ${i % cols},${Math.floor(i / cols)}`, cx[i]! + R * 0.7, cy[i]! - R * 0.5)
}

// ---------- trade ----------
function paintRoutes(ctx: Ctx, world: World, s: Scene, t: number): void {
  const { R } = world
  for (const route of world.routes) {
    if (route.rival > s.rivals) continue
    const pts = centers(world, route.path)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    smoothPath(ctx, pts)
    ctx.strokeStyle = 'rgba(40, 24, 10, 0.35)'
    ctx.lineWidth = Math.max(2.5, R * 0.16)
    ctx.stroke()
    ctx.setLineDash([R * 0.16, R * 0.16])
    ctx.lineDashOffset = -t * R * 0.5
    ctx.strokeStyle = 'rgba(255, 246, 216, 0.85)'
    ctx.lineWidth = Math.max(1.2, R * 0.07)
    ctx.stroke()
    ctx.restore()
    // a caravan walking the route and back
    const lens = [0]
    for (let k = 1; k < pts.length; k++) lens.push(lens[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]))
    const L = lens[lens.length - 1]!
    if (L <= 0) continue
    let d = (t * R * 0.8 + route.rival * L * 0.6) % (2 * L)
    if (d > L) d = 2 * L - d
    let k = 1
    while (k < lens.length - 1 && lens[k]! < d) k++
    const f = (d - lens[k - 1]!) / Math.max(1e-6, lens[k]! - lens[k - 1]!)
    const x = pts[k - 1]![0] + (pts[k]![0] - pts[k - 1]![0]) * f
    const y = pts[k - 1]![1] + (pts[k]![1] - pts[k - 1]![1]) * f
    const cw = R * 0.42
    const ch = R * 0.26
    roundRect(ctx, x - cw / 2, y - ch / 2, cw, ch, R * 0.06)
    ctx.fillStyle = '#8a5a2b'
    ctx.fill()
    ctx.strokeStyle = PAL.cream
    ctx.lineWidth = Math.max(1, R * 0.05)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y - ch * 0.75, R * 0.1, 0, Math.PI * 2)
    ctx.fillStyle = PAL.gold
    ctx.fill()
  }
}

// ---------- cities ----------
function activeCities(world: World, s: Scene): { hex: number; empire: number; index: number; name: string }[] {
  const out: { hex: number; empire: number; index: number; name: string }[] = []
  world.cities.forEach((list, e) => {
    const on = e === 0 ? list.slice(0, s.cities) : e <= s.rivals ? list : []
    for (const c of on) {
      const newest = e === 0 && c.index === s.cities - 1
      const name = s.cityPlaceholder && newest ? PLACEHOLDER_CITY(c.index + 1) : c.name
      out.push({ ...c, name })
    }
  })
  return out
}

function paintCityTokens(ctx: Ctx, world: World, s: Scene, t: number): void {
  const { cx, cy, R } = world
  for (const c of activeCities(world, s)) {
    const x = cx[c.hex]!
    const y = cy[c.hex]!
    const emp = EMPIRES[c.empire]!
    const r = R * (c.index === 0 ? 0.46 : 0.4)
    if (s.polish) {
      ctx.beginPath()
      ctx.arc(x, y, r * (1.5 + 0.08 * Math.sin(t * 2 + c.hex)), 0, Math.PI * 2)
      ctx.fillStyle = emp.color
      ctx.globalAlpha = 0.25
      ctx.fill()
      ctx.globalAlpha = 1
    }
    ctx.beginPath()
    ctx.ellipse(x, y + r * 0.9, r * 1.05, r * 0.38, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(10, 6, 30, 0.3)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = emp.color
    ctx.fill()
    ctx.lineWidth = Math.max(1.5, R * 0.11)
    ctx.strokeStyle = emp.ink
    ctx.stroke()
    ctx.fillStyle = emp.ink
    if (c.index === 0) star(ctx, x, y, r * 0.58)
    else {
      // three little roofs
      const k = r * 0.22
      for (const dx of [-1.6, 0, 1.6]) {
        ctx.beginPath()
        ctx.moveTo(x + dx * k - k, y + k * (dx === 0 ? 0.4 : 1.2))
        ctx.lineTo(x + dx * k, y - k * (dx === 0 ? 1.5 : 0.6))
        ctx.lineTo(x + dx * k + k, y + k * (dx === 0 ? 0.4 : 1.2))
        ctx.closePath()
        ctx.fill()
      }
    }
  }
}

function star(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath()
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5
    const rr = k % 2 ? r * 0.45 : r
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr
    if (k === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}

function paintCityLabels(ctx: Ctx, world: World, s: Scene): void {
  const { cx, cy, R, w, h } = world
  const fs = Math.max(8, R * 0.42)
  const pop = (s.tier === 4 && s.p >= 0.5) || s.tier >= 5
  font(ctx, fs, 700, SANS)
  ctx.textBaseline = 'middle'
  for (const c of activeCities(world, s)) {
    const emp = EMPIRES[c.empire]!
    const tw = ctx.measureText(c.name).width
    const ph = fs * 1.6
    const badge = pop ? ph : 0
    const pw = tw + fs * 1.1 + badge
    const x = clamp(cx[c.hex]! - pw / 2, 2, w - pw - 2)
    const y = clamp(cy[c.hex]! + R * 0.56, 2, h - ph - 2)
    roundRect(ctx, x, y, pw, ph, ph / 2)
    ctx.fillStyle = s.polish ? 'rgba(20, 16, 40, 0.9)' : 'rgba(20, 16, 40, 0.82)'
    ctx.fill()
    ctx.strokeStyle = emp.color
    ctx.lineWidth = Math.max(1, R * 0.055)
    ctx.stroke()
    if (badge) {
      roundRect(ctx, x + 1.5, y + 1.5, badge - 3, ph - 3, (ph - 3) / 2)
      ctx.fillStyle = emp.color
      ctx.fill()
      ctx.fillStyle = emp.ink
      ctx.textAlign = 'center'
      const size = 2 + (c.index === 0 ? s.tier - 1 : 1) + Math.floor(hash1(c.hex, 21) * 3)
      ctx.fillText(String(size), x + badge / 2, y + ph / 2 + 0.5)
    }
    ctx.textAlign = 'left'
    ctx.fillStyle = PAL.cream
    ctx.fillText(c.name, x + badge + fs * 0.55, y + ph / 2 + 0.5)
  }
}

// ---------- units ----------
function unitsFor(world: World, s: Scene, t: number): Unit[] {
  const { paths } = world
  const out: Unit[] = []
  const add = (kind: UnitKind, empire: number, path: number[] | undefined, phase: number, label: string | null): void => {
    if (!path || path.length === 0) return
    const p = walkPath(world, path, t, phase)
    out.push({ kind, empire, x: p.x, y: p.y, hex: p.hex, label })
  }
  if (s.units.warrior) add('warrior', 0, s.oceanBug ? paths.wet : paths.patrol, 0, s.placeholderUnits ? 'Warrior (1)' : null)
  if (s.units.scout) add('scout', 0, paths.scout, 0.37, s.placeholderUnits ? 'Warrior (2)' : null)
  if (s.units.settler) {
    const next = paths.settlers[Math.max(1, s.cities)]
    if (next && next.length > 1) add('settler', 0, next, 0.71, null)
  }
  if (s.units.worker) add('worker', 0, paths.worker, 0.53, null)
  if (s.units.rivals) for (let e = 1; e <= s.rivals; e++) add('warrior', e, paths.rival[e - 1], 0.2 * e, null)
  return out
}

function drawUnit(ctx: Ctx, world: World, u: Unit, s: Scene): void {
  const { R } = world
  const x = u.x
  const y = u.y
  if (u.label !== null) {
    // agent-made: a white circle and its debug name
    const r = R * 0.3
    if (isWater(world.terrain[u.hex]!)) splash(ctx, x, y, r)
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1
    ctx.stroke()
    font(ctx, Math.max(8, R * 0.38), 400, SYSTEM)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#fff'
    ctx.strokeText(u.label, x, y + r + 2)
    ctx.fillStyle = '#000'
    ctx.fillText(u.label, x, y + r + 2)
    return
  }
  token(ctx, x, y, R, u.kind, u.empire, s.polish)
}

function splash(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.lineWidth = 1.2
  for (const k of [1.4, 2]) {
    ctx.beginPath()
    ctx.ellipse(x, y + r * 0.8, r * k, r * k * 0.35, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function token(ctx: Ctx, x: number, y: number, R: number, kind: UnitKind, empire: number, polish: boolean): void {
  const emp = EMPIRES[empire]!
  const r = R * 0.34
  ctx.beginPath()
  ctx.ellipse(x, y + r * 1.05, r * 0.9, r * 0.32, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(10, 6, 30, 0.32)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = polish ? mix(PAL.cream, '#ffffff', 0.4) : PAL.cream
  ctx.fill()
  ctx.lineWidth = Math.max(1.5, R * 0.1)
  ctx.strokeStyle = empire === 2 ? '#1b2f55' : emp.color
  ctx.stroke()
  ctx.strokeStyle = '#3b2400'
  ctx.fillStyle = '#3b2400'
  ctx.lineWidth = Math.max(1.2, R * 0.075)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const k = r * 0.5
  ctx.beginPath()
  if (kind === 'warrior') {
    ctx.moveTo(x - k, y + k)
    ctx.lineTo(x + k, y - k)
    ctx.moveTo(x - k * 0.9, y + k * 0.1)
    ctx.lineTo(x - k * 0.1, y + k * 0.9)
    ctx.stroke()
  } else if (kind === 'scout') {
    ctx.moveTo(x - k * 0.6, y + k * 1.1)
    ctx.lineTo(x - k * 0.6, y - k * 1.1)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x - k * 0.6, y - k * 1.1)
    ctx.lineTo(x + k * 1.1, y - k * 0.55)
    ctx.lineTo(x - k * 0.6, y)
    ctx.closePath()
    ctx.fill()
  } else if (kind === 'settler') {
    ctx.moveTo(x - k * 1.1, y - k * 0.05)
    ctx.lineTo(x, y - k * 1.1)
    ctx.lineTo(x + k * 1.1, y - k * 0.05)
    ctx.stroke()
    ctx.strokeRect(x - k * 0.7, y - k * 0.05, k * 1.4, k * 1.05)
  } else {
    ctx.moveTo(x - k * 0.9, y + k * 0.9)
    ctx.lineTo(x + k * 0.35, y - k * 0.35)
    ctx.stroke()
    ctx.save()
    ctx.translate(x + k * 0.35, y - k * 0.35)
    ctx.rotate(-Math.PI / 4)
    ctx.fillRect(-k * 0.85, -k * 0.35, k * 1.7, k * 0.7)
    ctx.restore()
  }
}

function paintPathPreview(ctx: Ctx, world: World, s: Scene, t: number): void {
  const { R, cx, cy } = world
  const path = s.oceanBug ? world.paths.wet : world.paths.patrol
  if (path.length < 2) return
  const at = walkPath(world, path, t, 0)
  // the far end of the current leg
  const S = path.length - 1
  const m = Math.floor(t / 1.15) % (2 * S)
  const end = path[m < S ? S : 0]!
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(at.x, at.y + R * 0.3, R * 0.55, R * 0.22, 0, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(255, 246, 216, ${0.55 + 0.35 * Math.sin(t * 5)})`
  ctx.lineWidth = Math.max(1.5, R * 0.08)
  ctx.stroke()
  ctx.setLineDash([R * 0.08, R * 0.22])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(at.x, at.y)
  ctx.lineTo(cx[end]!, cy[end]!)
  ctx.strokeStyle = 'rgba(255, 246, 216, 0.85)'
  ctx.lineWidth = Math.max(1.5, R * 0.09)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(cx[end]!, cy[end]!, R * 0.22, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

// ---------- war ----------
function paintBattle(ctx: Ctx, world: World, t: number): void {
  const [a, b] = world.battle!
  const { cx, cy, R } = world
  const ax = cx[a]!
  const ay = cy[a]!
  const bx = cx[b]!
  const by = cy[b]!
  const cyc = 1.8
  const u = (t % cyc) / cyc
  const lunge = (start: number): number => {
    const v = (u - start) / 0.22
    return v >= 0 && v <= 1 ? Math.sin(v * Math.PI) * 0.34 : 0
  }
  const la = lunge(0.05)
  const lb = lunge(0.55)
  const pa: [number, number] = [ax + (bx - ax) * la, ay + (by - ay) * la]
  const pb: [number, number] = [bx + (ax - bx) * lb, by + (ay - by) * lb]
  token(ctx, pa[0], pa[1], R, 'warrior', 0, false)
  token(ctx, pb[0], pb[1], R, 'warrior', 1, false)
  const round = Math.floor(t / cyc) % 6
  hp(ctx, pa[0], pa[1] - R * 0.62, R, 1 - round * 0.12, EMPIRES[0]!.color)
  hp(ctx, pb[0], pb[1] - R * 0.62, R, 1 - round * 0.15, EMPIRES[1]!.color)
  const mx = (ax + bx) / 2
  const my = (ay + by) / 2
  for (const [start, tx, ty, dmg] of [[0.16, bx, by, '−3'], [0.66, ax, ay, '−2']] as const) {
    const v = (u - start) / 0.3
    if (v < 0 || v > 1) continue
    // the clash
    ctx.save()
    ctx.globalAlpha = 1 - v
    ctx.strokeStyle = PAL.gold
    ctx.lineWidth = Math.max(1.5, R * 0.07)
    ctx.beginPath()
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI) / 4 + 0.3
      const r0 = R * (0.08 + v * 0.15)
      const r1 = R * (0.22 + v * 0.3)
      ctx.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0)
      ctx.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1)
    }
    ctx.stroke()
    // the damage, floating up off whoever got hit
    font(ctx, Math.max(9, R * 0.5), 800, SANS)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 3
    ctx.strokeStyle = '#1d1729'
    ctx.strokeText(dmg, tx + R * 0.35, ty - R * (0.7 + v * 0.6))
    ctx.fillStyle = '#ff6b5a'
    ctx.fillText(dmg, tx + R * 0.35, ty - R * (0.7 + v * 0.6))
    ctx.restore()
  }
}

function hp(ctx: Ctx, x: number, y: number, R: number, v: number, color: string): void {
  const w = R * 0.7
  const h = Math.max(2.5, R * 0.1)
  ctx.fillStyle = 'rgba(16, 10, 30, 0.7)'
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2)
  ctx.fillStyle = v > 0.5 ? '#43d18f' : '#ffb547'
  ctx.fillRect(x - w / 2, y, w * clamp(v, 0, 1), h)
  ctx.fillStyle = color
  ctx.fillRect(x - w / 2 - 1, y - 1, 2, h + 2)
}

// ---------- fog of war ----------
const fogPatterns = new Map<number, CanvasPattern | string>()
function fogPattern(ctx: Ctx, R: number): CanvasPattern | string {
  const size = Math.max(4, Math.round(R * 0.3))
  const hit = fogPatterns.get(size)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  let pat: CanvasPattern | string = PAL.void
  if (g) {
    g.fillStyle = PAL.void
    g.fillRect(0, 0, size, size)
    g.strokeStyle = PAL.fogStripe
    g.lineWidth = size * 0.34
    g.beginPath()
    for (let k = -1; k <= 1; k++) {
      g.moveTo(k * size, size)
      g.lineTo(k * size + size, 0)
    }
    g.stroke()
    pat = ctx.createPattern(c, 'repeat') ?? PAL.void
  }
  fogPatterns.set(size, pat)
  return pat
}

function paintFog(ctx: Ctx, world: World, s: Scene, units: Unit[]): void {
  const { cx, cy, R, inView, distCap } = world
  const n = world.cols * world.rows
  const step = SQRT3 * R
  const seers: [number, number][] = units.filter((u) => u.empire === 0).map((u) => [u.x, u.y])
  const cities = world.cities[0]!.slice(0, s.cities).map((c): [number, number] => [cx[c.hex]!, cy[c.hex]!])
  const pattern = fogPattern(ctx, R)
  for (let i = 0; i < n; i++) {
    if (!inView[i]) continue
    let near = Infinity
    for (const [x, y] of seers) near = Math.min(near, Math.hypot(cx[i]! - x, cy[i]! - y) / step)
    let town = Infinity
    for (const [x, y] of cities) town = Math.min(town, Math.hypot(cx[i]! - x, cy[i]! - y) / step)
    const lift = Math.max(1 - smoothstep(1.2, 2.3, near), 1 - smoothstep(1.6, 2.6, town))
    const unexplored = distCap[i]! > s.fog
    const a = unexplored ? 1 - lift * 0.9 : s.fogDim ? 0.34 * (1 - lift) : 0
    if (a < 0.02) continue
    ctx.globalAlpha = a
    ctx.fillStyle = unexplored ? pattern : PAL.void
    ctx.beginPath()
    hexPath(ctx, cx[i]!, cy[i]!, R + 0.6)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

// ---------- tier 6: weather, day and night, fireworks ----------
function paintWeather(ctx: Ctx, world: World, s: Scene, t: number): void {
  const { w, h, R, cx, cy } = world
  // clouds and their shadows drift east
  for (let k = 0; k < 3; k++) {
    const size = R * (1.6 + hash1(k, 41) * 1.1)
    const span = w + size * 4
    const x = ((hash1(k, 42) * span + t * R * (0.3 + hash1(k, 43) * 0.2)) % span) - size * 2
    const y = h * (0.18 + 0.64 * hash1(k, 44))
    cloud(ctx, x + R * 0.8, y + R * 1.4, size, 'rgba(20, 12, 50, 0.16)', R * 0.5)
    cloud(ctx, x, y, size, 'rgba(255, 255, 255, 0.62)', R * 0.35)
  }
  // day and night, a 32 second day
  const phase = (t / 32 + 0.08) % 1
  const night = smoothstep(0.42, 0.56, phase) * (1 - smoothstep(0.86, 0.98, phase))
  const dusk = Math.exp(-(((phase - 0.47) / 0.05) ** 2)) + Math.exp(-(((phase - 0.93) / 0.04) ** 2))
  const tint = mix(mix('#ffffff', '#ffb37a', clamp(dusk, 0, 1) * 0.8), '#5d62b4', night)
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'lighter'
  // city lights at night
  if (night > 0.02) {
    for (const c of activeCities(world, s)) {
      const x = cx[c.hex]!
      const y = cy[c.hex]!
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6)
      g.addColorStop(0, `rgba(255, 190, 90, ${0.55 * night})`)
      g.addColorStop(1, 'rgba(255, 190, 90, 0)')
      ctx.fillStyle = g
      ctx.fillRect(x - R * 1.6, y - R * 1.6, R * 3.2, R * 3.2)
    }
    // fireflies over the forests
    const n = world.cols * world.rows
    let shown = 0
    for (let i = 0; i < n && shown < 24; i++) {
      if (!world.inView[i] || world.terrain[i] !== TERRAIN.forest || hash1(i, 51) > 0.45) continue
      shown++
      const blink = 0.5 + 0.5 * Math.sin(t * (2 + hash1(i, 52) * 2) + hash1(i, 53) * 6)
      ctx.fillStyle = `rgba(220, 255, 140, ${0.8 * night * blink})`
      ctx.beginPath()
      ctx.arc(cx[i]! + Math.sin(t * 0.7 + i) * R * 0.4, cy[i]! + Math.cos(t * 0.6 + i) * R * 0.3, Math.max(1, R * 0.06), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // fireworks over a player city: it shipped. A rocket climbs, then bursts into streaks that slow and fall.
  const period = 2.6
  const burst = Math.floor(t / period)
  const local = t - burst * period
  const towns = world.cities[0]!.slice(0, s.cities)
  if (towns.length > 0 && local < 2.1) {
    const town = towns[burst % towns.length]!
    const sx = cx[town.hex]!
    const sy = cy[town.hex]!
    const ox = sx + (hash1(burst, 61) - 0.5) * R
    const oy = Math.max(hudBands(w, h).top + R * 1.4, sy - R * (2 + hash1(burst, 62) * 0.8))
    const colors = [PAL.gold, '#ff5d8f', '#7cf5c8', '#b49bff', '#6ccbff']
    const color = colors[burst % colors.length]!
    ctx.lineCap = 'round'
    if (local < 0.45) {
      const v = local / 0.45
      const rx = sx + (ox - sx) * v
      const ry = sy + (oy - sy) * (1 - (1 - v) * (1 - v))
      ctx.strokeStyle = 'rgba(255, 236, 190, 0.9)'
      ctx.lineWidth = Math.max(1, R * 0.06)
      ctx.beginPath()
      ctx.moveTo(rx, ry + R * 0.35)
      ctx.lineTo(rx, ry)
      ctx.stroke()
    } else {
      const u = local - 0.45
      const fade = 1 - u / 1.65
      if (u < 0.18) {
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, R * 0.9)
        g.addColorStop(0, `rgba(255, 255, 255, ${0.9 * (1 - u / 0.18)})`)
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = g
        ctx.fillRect(ox - R, oy - R, R * 2, R * 2)
      }
      const at = (k: number, uu: number): [number, number] => {
        const ang = (k / 34) * Math.PI * 2 + hash1(burst, 63)
        const sp = R * (1.5 + hash1(k + burst * 37, 64) * 1.2)
        const d = sp * uu * (1 - 0.3 * uu)
        return [ox + Math.cos(ang) * d, oy + Math.sin(ang) * d + R * 0.8 * uu * uu]
      }
      ctx.strokeStyle = color
      ctx.lineWidth = Math.max(1.2, R * 0.075)
      for (let k = 0; k < 34; k++) {
        const twinkle = k % 3 === 0 ? 0.55 + 0.45 * Math.sin(t * 38 + k) : 1
        ctx.globalAlpha = Math.max(0, fade * twinkle)
        const [x0, y0] = at(k, Math.max(0, u - 0.09))
        const [x1, y1] = at(k, u)
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
  }
  ctx.restore()
  // a soft vignette, the one piece of chrome a finished game earns
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62)
  v.addColorStop(0, 'rgba(14, 8, 34, 0)')
  v.addColorStop(1, 'rgba(14, 8, 34, 0.42)')
  ctx.fillStyle = v
  ctx.fillRect(0, 0, w, h)
}

/** A flat-bottomed cartoon cloud with soft edges. */
function cloud(ctx: Ctx, x: number, y: number, size: number, color: string, blur: number): void {
  ctx.save()
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = blur
  ctx.beginPath()
  ctx.moveTo(x - size, y)
  ctx.arc(x - size * 0.55, y - size * 0.05, size * 0.45, Math.PI, Math.PI * 1.5)
  ctx.arc(x - size * 0.05, y - size * 0.25, size * 0.55, Math.PI * 1.1, Math.PI * 1.9)
  ctx.arc(x + size * 0.55, y - size * 0.05, size * 0.42, Math.PI * 1.4, 0)
  ctx.lineTo(x + size * 0.97, y)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// ---------- diplomacy ----------
function paintDiplomacy(ctx: Ctx, world: World, s: Scene, t: number): void {
  const { cx, cy, R, w, h } = world
  if (s.rivals === 0) return
  const period = 4.2
  const k = Math.floor(t / period)
  const local = t - k * period
  if (local > 3.5) return
  const e = 1 + (k % s.rivals)
  const emp = EMPIRES[e]!
  const cap = world.cities[e]![0]
  if (!cap) return
  const line = emp.lines[Math.floor(k / s.rivals) % emp.lines.length]!
  const x = cx[cap.hex]!
  const y = cy[cap.hex]!
  // the ping
  for (const d of [0, 0.35]) {
    const v = (local - d) / 0.9
    if (v < 0 || v > 1) continue
    ctx.beginPath()
    ctx.arc(x, y, R * (0.5 + v * 1.4), 0, Math.PI * 2)
    ctx.strokeStyle = emp.color
    ctx.globalAlpha = 1 - v
    ctx.lineWidth = Math.max(1.5, R * 0.09)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  // the bubble
  const fs = Math.max(8.5, R * 0.42)
  const pad = fs * 0.7
  font(ctx, fs, 600, SANS)
  const lines = wrap(ctx, line, Math.min(w * 0.42, fs * 17))
  const head = emp.name
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width), ctx.measureText(head).width * 0.95)
  const bw = tw + pad * 2
  const bh = pad * 1.6 + fs * 1.15 * (lines.length + 1)
  const pop = local < 0.18 ? 0.85 + (local / 0.18) * 0.15 : 1
  const fade = local > 3.2 ? 1 - (local - 3.2) / 0.3 : 1
  // above the capital, unless that hides it under the HUD; then below
  const bands = hudBands(w, h)
  const mini = worldMinimap(world)
  const bx = clamp(x - bw / 2, 4, w - bw - 4)
  let by = y - R * 0.9 - bh
  let tailUp = false
  if (by < bands.top || overlaps({ x: bx, y: by, w: bw, h: bh }, mini)) {
    by = y + R * 0.56 + Math.max(8, R * 0.42) * 1.6 + R * 0.25 // under the city's name pill
    tailUp = true
  }
  by = clamp(by, bands.top, h - bands.bottom - bh)
  ctx.save()
  ctx.globalAlpha = fade
  ctx.translate(x, y)
  ctx.scale(pop, pop)
  ctx.translate(-x, -y)
  ctx.shadowColor = 'rgba(10, 6, 30, 0.45)'
  ctx.shadowBlur = R * 0.4
  ctx.shadowOffsetY = R * 0.08
  roundRect(ctx, bx, by, bw, bh, fs * 0.6)
  ctx.fillStyle = PAL.cream
  ctx.fill()
  ctx.shadowColor = 'transparent'
  // tail toward the capital
  const tx = clamp(x, bx + fs, bx + bw - fs)
  ctx.beginPath()
  if (tailUp) {
    ctx.moveTo(tx - fs * 0.45, by + 1)
    ctx.lineTo(tx, by - R * 0.22)
    ctx.lineTo(tx + fs * 0.45, by + 1)
  } else {
    ctx.moveTo(tx - fs * 0.5, by + bh - 1)
    ctx.lineTo(x, y - R * 0.45)
    ctx.lineTo(tx + fs * 0.5, by + bh - 1)
  }
  ctx.fill()
  ctx.fillStyle = e === 2 ? '#1b2f55' : emp.color
  ctx.fillRect(bx, by + fs * 0.5, Math.max(2, fs * 0.22), bh - fs)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  font(ctx, fs * 0.82, 800, SANS)
  ctx.fillStyle = e === 2 ? '#5b6b8a' : emp.color
  ctx.fillText(head, bx + pad, by + pad * 0.8)
  font(ctx, fs, 600, SANS)
  ctx.fillStyle = PAL.ink
  lines.forEach((l, j) => ctx.fillText(l, bx + pad, by + pad * 0.8 + fs * 1.15 * (j + 1)))
  ctx.restore()
}
