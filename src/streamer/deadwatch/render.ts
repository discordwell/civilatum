// Draws a match with Canvas 2D: the rooftop at dusk, the Padlock Gang, your wall, your gun, the effects and the HUD.
// The world is drawn in the engine's frame units, so what you see is exactly what a shot tests against; the HUD is
// drawn in screen pixels so its text stays sharp at every window size.
import {
  BACK_Z,
  CROUCH_SQUASH,
  FIRE_COVER_MAX,
  FRAME_H,
  FRAME_W,
  HORIZON_Y,
  INTRO_SEC,
  KINDS,
  MAG,
  MAX_HP,
  MAX_MULT,
  HITS_PER_MULT,
  RELOAD_SEC,
  RESPAWN_SEC,
  RESTART_AFTER,
  SPOTS,
  WALL,
  cameraOf,
  enemyShape,
  fireIn,
  placeAt,
  project,
  rankOf,
  smooth,
  timeLeft,
  traceShot,
  wallTopY,
} from './engine'
import type { Camera, Enemy, DeadwatchState, Spot } from './engine'
import type { Fx } from './fx'
import { killsAMinute, roundHitRate } from './report'

/** A canvas's size: screen pixels, device pixels per screen pixel, and screen pixels per frame unit. */
export interface Viewport {
  w: number
  h: number
  dpr: number
  k: number
}

export function viewportFor(w: number, h: number, dpr: number): Viewport {
  return { w, h, dpr, k: Math.min(w / FRAME_W, h / FRAME_H) }
}

export const toScreen = (vp: Viewport, x: number, y: number) => ({ x: vp.w / 2 + x * vp.k, y: vp.h / 2 + y * vp.k })
export const toFrame = (vp: Viewport, px: number, py: number) => ({
  x: (px - vp.w / 2) / vp.k,
  y: (py - vp.h / 2) / vp.k,
})

/** A box in the canvas's pixels. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface DrawOpts {
  /** False while the player's keys do not reach the game: it says "Click to play". */
  focused: boolean
  /** A script is playing: no "Click to play". */
  scripted: boolean
  /**
   * What lies over the canvas and hides it (the desk's facecam), so nothing the player must read is drawn there. Null
   * when nothing does; left out, the desk's cam corner is assumed (look.md 3: the window's top-right 228x200 px).
   */
  cover?: Box | null
}

type Ctx = CanvasRenderingContext2D

const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif'
const INK = '#1b1030'

/** The desk's cam corner (look.md 3): where the facecam sits over a window when nobody says otherwise. */
const CAM = { w: 228, h: 200 }

const meets = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Where to centre a line `hw` half-wide and `h` tall whose top is at `top`: the middle, or beside the cover. */
function clearX(W: number, top: number, h: number, hw: number, cv: Box | null): number {
  const mid = W / 2
  if (!cv || !meets({ x: mid - hw, y: top, w: 2 * hw, h }, cv)) return mid
  const left = cv.x
  const right = W - (cv.x + cv.w)
  return left >= right ? Math.max(hw + 8, Math.min(mid, left - hw - 8)) : Math.min(W - hw - 8, Math.max(mid, cv.x + cv.w + hw + 8))
}

function measure(ctx: Ctx, str: string, size: number, weight = 800, wide = false): number {
  ctx.font = `${weight} ${Math.max(9, size)}px ${FONT}`
  ctx.fontStretch = wide ? 'expanded' : 'normal'
  const w = ctx.measureText(str).width
  ctx.fontStretch = 'normal'
  return w
}

// The palette: a rooftop at dusk. Warm sun from the right, violet shade, teal for the player, brass for the gang.
const C = {
  skyTop: '#1c1440',
  skyMid: '#5b2b70',
  skyLow: '#c9557c',
  skyHorizon: '#ffa36c',
  sun: '#fff0c4',
  sunLow: '#ffb468',
  cityFar: '#8a4c7e',
  cityNear: '#3a2252',
  window: '#ffd38c',
  floorFar: '#6c5687',
  floorNear: '#2a2040',
  parapet: '#4b3a69',
  parapetTop: '#7a64a0',
  line: '#241632',
  rim: 'rgba(255, 178, 120, 0.85)',
  teal: '#3ff0d8',
  wallTop: '#55457a',
  wallFace: '#2c2242',
  wallFaceLow: '#1b1430',
}

/** The painter keeps the sky, which never moves, as a picture redrawn only when the canvas changes size. */
export interface Painter {
  draw(ctx: Ctx, s: DeadwatchState, fx: Fx, vp: Viewport, opts: DrawOpts): void
}

export function createPainter(): Painter {
  let sky: HTMLCanvasElement | null = null
  let skyKey = ''
  return {
    draw(ctx, s, fx, vp, opts) {
      const key = `${vp.w}x${vp.h}@${vp.dpr}`
      if (!sky || skyKey !== key) {
        sky = document.createElement('canvas')
        sky.width = Math.round(vp.w * vp.dpr)
        sky.height = Math.round(vp.h * vp.dpr)
        const sc = sky.getContext('2d')!
        sc.setTransform(vp.dpr * vp.k, 0, 0, vp.dpr * vp.k, (vp.dpr * vp.w) / 2, (vp.dpr * vp.h) / 2)
        drawSky(sc, vp)
        skyKey = key
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(sky, 0, 0)
      drawScene(ctx, s, fx, vp)
      drawOverlays(ctx, s, fx, vp, opts)
    },
  }
}

// ---- Small helpers ----

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2))
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, rad)
}

function poly(ctx: Ctx, pts: { x: number; y: number }[]): void {
  ctx.beginPath()
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
  ctx.closePath()
}

/** A fixed hash for scenery: the same city every time, with no dice. */
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

function extents(vp: Viewport) {
  return { x0: -vp.w / 2 / vp.k, x1: vp.w / 2 / vp.k, y0: -vp.h / 2 / vp.k, y1: vp.h / 2 / vp.k }
}

// ---- The sky and the far city (cached) ----

function drawSky(ctx: Ctx, vp: Viewport): void {
  const e = extents(vp)
  const g = ctx.createLinearGradient(0, e.y0, 0, HORIZON_Y + 30)
  g.addColorStop(0, C.skyTop)
  g.addColorStop(0.45, C.skyMid)
  g.addColorStop(0.8, C.skyLow)
  g.addColorStop(1, C.skyHorizon)
  ctx.fillStyle = g
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0)

  // The sun, low on the right, and its glow.
  const sx = 380
  const sy = HORIZON_Y - 70
  const glow = ctx.createRadialGradient(sx, sy, 60, sx, sy, 520)
  glow.addColorStop(0, 'rgba(255, 214, 150, 0.55)')
  glow.addColorStop(1, 'rgba(255, 140, 120, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0)
  const disc = ctx.createLinearGradient(0, sy - 110, 0, sy + 110)
  disc.addColorStop(0, C.sun)
  disc.addColorStop(1, C.sunLow)
  ctx.fillStyle = disc
  ctx.beginPath()
  ctx.arc(sx, sy, 105, 0, Math.PI * 2)
  ctx.fill()

  // Long clouds, lit from below.
  for (let i = 0; i < 9; i++) {
    const y = -420 + hash(i) * 300
    const x = -900 + hash(i + 40) * 1800
    const w = 260 + hash(i + 80) * 520
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 175, 185, 0.28)' : 'rgba(115, 62, 140, 0.4)'
    rr(ctx, x, y, w, 10 + hash(i + 9) * 14, 12)
    ctx.fill()
  }

  // Two rows of towers past the roof's edge: a hazy far row, then a darker near row with lit windows.
  const base = HORIZON_Y + 120
  for (let row = 0; row < 2; row++) {
    let x = e.x0 - 40
    let i = row * 100
    while (x < e.x1 + 40) {
      const w = (row === 0 ? 50 : 70) + hash(i) * (row === 0 ? 80 : 110)
      const top = HORIZON_Y - (row === 0 ? 40 + hash(i + 7) * 150 : 20 + hash(i + 7) * 210)
      ctx.fillStyle = row === 0 ? C.cityFar : C.cityNear
      ctx.fillRect(x, top, w, base - top)
      if (hash(i + 3) > 0.6) ctx.fillRect(x + w * 0.2, top - 18, w * 0.5, 18)
      if (hash(i + 5) > 0.75) ctx.fillRect(x + w * 0.45, top - 60, 3, 60)
      if (row === 1) {
        // Sun-side rim and windows.
        ctx.fillStyle = 'rgba(255, 160, 120, 0.25)'
        ctx.fillRect(x + w - 4, top, 4, base - top)
        for (let wy = top + 10; wy < base - 8; wy += 14)
          for (let wx = x + 8; wx < x + w - 10; wx += 12) {
            const lit = hash(wx * 3.1 + wy * 7.7)
            if (lit < 0.62) continue
            ctx.fillStyle = `rgba(255, 211, 140, ${0.35 + (lit - 0.62) * 1.4})`
            ctx.fillRect(wx, wy, 5, 7)
          }
      }
      x += w + (row === 0 ? 6 : 10) + hash(i + 11) * 30
      i++
    }
  }
}

// ---- The scene ----

function drawScene(ctx: Ctx, s: DeadwatchState, fx: Fx, vp: Viewport): void {
  const cam = cameraOf(s)
  const shakeX = (Math.sin(s.t * 91) + Math.sin(s.t * 57)) * fx.shake * 0.5
  const shakeY = (Math.cos(s.t * 83) + Math.sin(s.t * 41)) * fx.shake * 0.5
  const d = vp.dpr
  ctx.setTransform(d * vp.k, 0, 0, d * vp.k, d * (vp.w / 2 + shakeX * vp.k), d * (vp.h / 2 + shakeY * vp.k))
  const e = extents(vp)
  drawBackdrop(ctx, s, cam, e)
  drawFloor(ctx, cam, e)

  // Cover and the gang, far to near, so nearer things hide farther ones.
  type Item = { z: number; draw: () => void }
  const items: Item[] = SPOTS.map((sp) => ({ z: sp.z, draw: () => drawSpot(ctx, cam, sp) }))
  for (const en of s.enemies) {
    const at = en.diedAt ?? s.t
    items.push({ z: placeAt(en, at).z, draw: () => drawEnemy(ctx, s, cam, en) })
  }
  items.sort((a, b) => b.z - a.z)
  for (const it of items) it.draw()

  drawTracers(ctx, s, fx, vp)
  drawParticles(ctx, fx)
  drawWall(ctx, cam, e)
  drawThreats(ctx, s, cam)
  drawGun(ctx, s, vp)
}

/**
 * While you are down, the wall hides the gang, so each lock-on shows as a red mark on the wall's top edge, above where
 * it is, filling as its shot comes: stay down while there are marks, come up when they are gone.
 */
function drawThreats(ctx: Ctx, s: DeadwatchState, cam: Camera): void {
  const a = clamp((s.player.cover - 0.4) / 0.4, 0, 1)
  if (a <= 0) return
  const y = wallTopY(cam)
  ctx.globalAlpha = a
  for (const en of s.enemies) {
    const f = fireIn(en, s.t)
    if (f === null) continue
    const leg = en.legs[0]!
    const q = clamp(1 - f / (leg.t1 - leg.t0), 0, 1)
    const x = enemyShape(cam, en, s.t).feet.x
    const hot = q > 0.8 && Math.floor(s.t * 14) % 2 === 1
    const mark = (half: number, tall: number) => {
      ctx.beginPath()
      ctx.moveTo(x - half, y + 4)
      ctx.lineTo(x + half, y + 4)
      ctx.lineTo(x, y + 4 + tall)
      ctx.closePath()
    }
    mark(34, 48)
    ctx.fillStyle = 'rgba(20, 8, 30, 0.85)'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = hot ? '#ffffff' : '#ff3d55'
    ctx.stroke()
    // It fills from the top as the shot comes.
    ctx.save()
    mark(34, 48)
    ctx.clip()
    ctx.fillStyle = hot ? '#ffffff' : '#ff3d55'
    ctx.fillRect(x - 40, y + 4, 80, 48 * q)
    ctx.restore()
  }
  ctx.globalAlpha = 1
}

function drawBackdrop(ctx: Ctx, s: DeadwatchState, cam: Camera, e: ReturnType<typeof extents>): void {
  // A neon sign on the next roof, the game's own: DEADWATCH beside a padlock, flickering now and then. It stands left
  // of the two pillars' line of sight, which used to cut its last letter (verify:overlock:r1, "OVERLOC").
  const sign = { x0: -20, x1: -10, y0: 5.2, y1: 8.4, z: 46 }
  const a = project(cam, sign.x0, sign.y1, sign.z)
  const b = project(cam, sign.x1, sign.y0, sign.z)
  ctx.fillStyle = '#2a1840'
  for (const lx of [sign.x0 + 1.5, sign.x1 - 1.5]) {
    const top = project(cam, lx, sign.y0, sign.z)
    const bot = project(cam, lx, 0, sign.z)
    ctx.fillRect(top.x - 4, top.y, 8, bot.y - top.y)
  }
  rr(ctx, a.x, a.y, b.x - a.x, b.y - a.y, 6)
  ctx.fillStyle = 'rgba(30, 14, 50, 0.92)'
  ctx.fill()
  const flicker = Math.sin(s.t * 1.7) + Math.sin(s.t * 13.1) * 0.4 > 1.2 ? 0.35 : 1
  const cx = (a.x + b.x) / 2
  const cy = (a.y + b.y) / 2
  ctx.save()
  ctx.font = `900 100px ${FONT}`
  ctx.fontStretch = 'expanded'
  // As big as the board allows, leaving room for the padlock on its left.
  const fs = Math.min((b.y - a.y) * 0.5, (100 * (b.x - a.x) * 0.7) / ctx.measureText('DEADWATCH').width)
  ctx.font = `900 ${fs}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = '#ff4fa3'
  ctx.shadowBlur = 16
  ctx.fillStyle = `rgba(255, 120, 190, ${flicker})`
  ctx.fillText('DEADWATCH', cx + (b.x - a.x) * 0.08, cy)
  ctx.restore()
  padlockIcon(ctx, a.x + (b.x - a.x) * 0.09, cy, fs * 0.5, `rgba(90, 240, 220, ${flicker === 1 ? 1 : 0.5})`)

  // A water tower on the right.
  const tw = project(cam, 13, 0, 52)
  const u = tw.s
  ctx.fillStyle = '#3a2152'
  for (const dx of [-1.6, 1.6]) ctx.fillRect(tw.x + dx * u - 3, tw.y - 7 * u, 6, 7 * u)
  rr(ctx, tw.x - 2.4 * u, tw.y - 11 * u, 4.8 * u, 4.4 * u, u * 0.6)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(tw.x - 2.6 * u, tw.y - 11 * u)
  ctx.lineTo(tw.x, tw.y - 12.6 * u)
  ctx.lineTo(tw.x + 2.6 * u, tw.y - 11 * u)
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 170, 120, 0.4)'
  ctx.fillRect(tw.x + 2.0 * u, tw.y - 10.8 * u, 0.4 * u, 4 * u)

  // The parapet at the back of the roof.
  const pTop = project(cam, 0, 1.1, BACK_Z).y
  const pBot = project(cam, 0, 0, BACK_Z).y
  ctx.fillStyle = C.parapet
  ctx.fillRect(e.x0, pTop, e.x1 - e.x0, pBot - pTop + 2)
  ctx.fillStyle = C.parapetTop
  ctx.fillRect(e.x0, pTop - 3, e.x1 - e.x0, 5)

  // String lights between two poles, sagging over the roof.
  const poles = [-13, 13]
  ctx.strokeStyle = '#24163a'
  ctx.lineWidth = 3
  for (const px of poles) {
    const top = project(cam, px, 4.4, BACK_Z - 1)
    const bot = project(cam, px, 0, BACK_Z - 1)
    ctx.beginPath()
    ctx.moveTo(top.x, top.y)
    ctx.lineTo(bot.x, bot.y)
    ctx.stroke()
  }
  ctx.lineWidth = 1.5
  ctx.beginPath()
  const bulbs: { x: number; y: number; i: number }[] = []
  for (let i = 0; i <= 24; i++) {
    const u2 = i / 24
    const x = -13 + 26 * u2
    const y = 4.3 - 1.2 * Math.sin(Math.PI * u2)
    const p = project(cam, x, y, BACK_Z - 1)
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
    if (i % 2 === 1) bulbs.push({ x: p.x, y: p.y + 4, i })
  }
  ctx.stroke()
  for (const bl of bulbs) {
    const tw2 = 0.75 + 0.25 * Math.sin(s.t * 3 + bl.i * 1.7)
    ctx.fillStyle = `rgba(255, 200, 120, ${0.22 * tw2})`
    ctx.beginPath()
    ctx.arc(bl.x, bl.y, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = bl.i % 3 === 0 ? '#ffe9b0' : bl.i % 3 === 1 ? '#ffb8d8' : '#b8fff2'
    ctx.beginPath()
    ctx.arc(bl.x, bl.y, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawFloor(ctx: Ctx, cam: Camera, e: ReturnType<typeof extents>): void {
  const top = project(cam, 0, 0, BACK_Z).y
  const g = ctx.createLinearGradient(0, top, 0, e.y1)
  g.addColorStop(0, C.floorFar)
  g.addColorStop(0.35, '#4a3a63')
  g.addColorStop(1, C.floorNear)
  ctx.fillStyle = g
  ctx.fillRect(e.x0, top, e.x1 - e.x0, e.y1 - top)

  // Warm light from the sun across the far half of the roof.
  const warm = ctx.createRadialGradient(380, top + 20, 10, 380, top + 20, 700)
  warm.addColorStop(0, 'rgba(255, 170, 120, 0.28)')
  warm.addColorStop(1, 'rgba(255, 170, 120, 0)')
  ctx.fillStyle = warm
  ctx.fillRect(e.x0, top, e.x1 - e.x0, e.y1 - top)

  // Tile seams: lines running away from you, and lines across at even steps of depth.
  ctx.strokeStyle = 'rgba(20, 10, 40, 0.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = -22; x <= 22; x += 2.5) {
    const a = project(cam, x, 0, BACK_Z)
    const b = project(cam, x, 0, 1.4)
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
  }
  for (let z = 3; z < BACK_Z; z *= 1.22) {
    const p = project(cam, 0, 0, z)
    ctx.moveTo(e.x0, p.y)
    ctx.lineTo(e.x1, p.y)
  }
  ctx.stroke()
  // A painted lane line in faded yellow down each side.
  ctx.strokeStyle = 'rgba(255, 205, 90, 0.35)'
  ctx.lineWidth = 4
  ctx.setLineDash([22, 18])
  ctx.beginPath()
  for (const x of [-9.5, 9.5]) {
    const a = project(cam, x, 0, BACK_Z)
    const b = project(cam, x, 0, 2)
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
  }
  ctx.stroke()
  ctx.setLineDash([])

  // Skylights set into the roof near you: glass that holds the sunset.
  for (const sk of SKYLIGHTS) {
    const P = (x: number, y: number, z: number) => project(cam, x, y, z)
    const x0 = sk.x - sk.w / 2
    const x1 = sk.x + sk.w / 2
    const front = [P(x0, 0, sk.z), P(x1, 0, sk.z), P(x1, 0.2, sk.z), P(x0, 0.2, sk.z)]
    const top = [P(x0, 0.2, sk.z), P(x1, 0.2, sk.z), P(x1, 0.2, sk.z + sk.d), P(x0, 0.2, sk.z + sk.d)]
    ctx.lineWidth = 2.5
    ctx.strokeStyle = C.line
    poly(ctx, front)
    ctx.fillStyle = '#9690b4'
    ctx.fill()
    ctx.stroke()
    poly(ctx, top)
    const g2 = ctx.createLinearGradient(0, top[2]!.y, 0, top[0]!.y)
    g2.addColorStop(0, '#d48a8a')
    g2.addColorStop(0.35, '#5c4580')
    g2.addColorStop(1, '#232448')
    ctx.fillStyle = g2
    ctx.fill()
    ctx.stroke()
    // Mullions in the frame's colour, and a glint.
    ctx.strokeStyle = '#9690b4'
    ctx.lineWidth = 4
    ctx.beginPath()
    for (let i = 1; i < 3; i++) {
      const a = P(x0 + (sk.w * i) / 3, 0.2, sk.z)
      const b = P(x0 + (sk.w * i) / 3, 0.2, sk.z + sk.d)
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
    }
    ctx.stroke()
    const ga = P(x0 + sk.w * 0.1, 0.2, sk.z + sk.d * 0.8)
    const gb = P(x0 + sk.w * 0.3, 0.2, sk.z + sk.d * 0.2)
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.45)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(ga.x, ga.y)
    ctx.lineTo(gb.x, gb.y)
    ctx.stroke()
  }
}

/** Scenery only: too low to hide anyone, so shots pass over them to the floor. */
const SKYLIGHTS = [{ x: 1.9, z: 4.6, w: 1.8, d: 1.1 }]

const LOOKS = {
  crate: { front: '#b5602c', top: '#dc8c50', side: '#7d3c1d', trim: '#e8a064' },
  barrier: { front: '#8d87a8', top: '#aba5c6', side: '#66608a', trim: '#b9b3d4' },
  pillar: { front: '#54467a', top: '#6e5f98', side: '#3a3058', trim: '#7d6eaa' },
  unit: { front: '#a3acc4', top: '#c4cce0', side: '#78819d', trim: '#d6dcea' },
}

function drawSpot(ctx: Ctx, cam: Camera, sp: Spot): void {
  const x0 = sp.x - sp.w / 2
  const x1 = sp.x + sp.w / 2
  const z0 = sp.z
  const z1 = sp.z + sp.d
  const P = (x: number, y: number, z: number) => project(cam, x, y, z)
  const look = LOOKS[sp.look]
  const lw = clamp(P(0, 0, z0).s * 0.035, 1.5, 5)
  ctx.lineJoin = 'round'
  ctx.lineWidth = lw
  ctx.strokeStyle = C.line
  const face = (pts: { x: number; y: number }[], fill: string) => {
    poly(ctx, pts)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.stroke()
  }
  if (x1 < cam.x) face([P(x1, 0, z0), P(x1, 0, z1), P(x1, sp.h, z1), P(x1, sp.h, z0)], look.side)
  if (x0 > cam.x) face([P(x0, 0, z0), P(x0, 0, z1), P(x0, sp.h, z1), P(x0, sp.h, z0)], look.side)
  if (sp.h < cam.y) face([P(x0, sp.h, z0), P(x1, sp.h, z0), P(x1, sp.h, z1), P(x0, sp.h, z1)], look.top)
  const a = P(x0, sp.h, z0)
  const b = P(x1, 0, z0)
  face([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], look.front)
  const w = b.x - a.x
  const h = b.y - a.y
  const u = P(0, 0, z0).s
  ctx.save()
  rr(ctx, a.x, a.y, w, h, 0)
  ctx.clip()
  if (sp.look === 'crate') {
    ctx.strokeStyle = look.trim
    ctx.lineWidth = lw * 0.9
    const rows = sp.h > 2 ? 2 : 1
    for (let r = 0; r < rows; r++) {
      const y0 = a.y + (h * r) / rows
      const y1 = a.y + (h * (r + 1)) / rows
      const inset = 0.09 * u
      ctx.strokeRect(a.x + inset, y0 + inset, w - 2 * inset, y1 - y0 - 2 * inset)
      ctx.beginPath()
      ctx.moveTo(a.x + inset, y1 - inset)
      ctx.lineTo(b.x - inset, y0 + inset)
      ctx.stroke()
      if (r > 0) {
        ctx.strokeStyle = C.line
        ctx.beginPath()
        ctx.moveTo(a.x, y0)
        ctx.lineTo(b.x, y0)
        ctx.stroke()
        ctx.strokeStyle = look.trim
      }
    }
  } else if (sp.look === 'barrier') {
    // A hazard band across the top.
    const bandH = h * 0.3
    ctx.fillStyle = '#ffc93d'
    ctx.fillRect(a.x, a.y + h * 0.12, w, bandH)
    ctx.fillStyle = '#2b2238'
    const step = 0.32 * u
    for (let x = a.x - bandH; x < b.x + bandH; x += step * 2) {
      ctx.beginPath()
      ctx.moveTo(x, a.y + h * 0.12 + bandH)
      ctx.lineTo(x + step, a.y + h * 0.12 + bandH)
      ctx.lineTo(x + step + bandH, a.y + h * 0.12)
      ctx.lineTo(x + bandH, a.y + h * 0.12)
      ctx.fill()
    }
  } else if (sp.look === 'pillar') {
    const sx = a.x + w * 0.5
    ctx.fillStyle = 'rgba(63, 240, 216, 0.25)'
    ctx.fillRect(sx - 0.09 * u, a.y + 0.2 * u, 0.18 * u, h - 0.5 * u)
    ctx.fillStyle = C.teal
    ctx.fillRect(sx - 0.03 * u, a.y + 0.25 * u, 0.06 * u, h - 0.6 * u)
  } else {
    ctx.strokeStyle = 'rgba(30, 20, 50, 0.5)'
    ctx.lineWidth = lw * 0.8
    for (let i = 1; i < 6; i++) {
      const y = a.y + (h * i) / 6
      ctx.beginPath()
      ctx.moveTo(a.x + w * 0.08, y)
      ctx.lineTo(b.x - w * 0.08, y)
      ctx.stroke()
    }
  }
  // The sun's rim along the right edge.
  ctx.fillStyle = C.rim
  ctx.fillRect(b.x - lw * 1.2, a.y, lw * 1.2, h)
  ctx.restore()
  if (sp.look === 'unit' && sp.h < cam.y) {
    // A fan on top, a circle on the roof plane seen from above.
    const pts = []
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2
      pts.push(P(sp.x + Math.cos(t) * 0.55, sp.h, sp.z + sp.d / 2 + Math.sin(t) * 0.5))
    }
    poly(ctx, pts)
    ctx.fillStyle = '#4b5068'
    ctx.fill()
    ctx.lineWidth = lw * 0.8
    ctx.stroke()
  }
}

// ---- The gang ----

const SUITS = {
  latch: { suit: '#3b2f78', suitHi: '#5a4aa8', lock: ['#ffe07a', '#d18e22'], shackle: '#d6dde6' },
  pin: { suit: '#13808a', suitHi: '#29b3b8', lock: ['#f3f7fb', '#9aa6b8'], shackle: '#ffffff' },
  deadbolt: { suit: '#6e2140', suitHi: '#9a345c', lock: ['#d58a43', '#7c4519'], shackle: '#b9c1cc' },
}

function drawEnemy(ctx: Ctx, s: DeadwatchState, cam: Camera, en: Enemy): void {
  const k = KINDS[en.kind]
  const dying = en.diedAt !== null ? s.t - en.diedAt : -1
  const at = en.diedAt ?? s.t
  const sh = enemyShape(cam, en, at)
  const place = placeAt(en, at)
  const H = k.height
  const u = sh.feet.s
  const sq = 1 - CROUCH_SQUASH * place.crouch
  const fx0 = sh.feet.x
  const fy0 = sh.feet.y
  const act = en.legs[0]!.act
  const look = SUITS[en.kind]
  const flash = s.t - en.hitAt < 0.08 && dying < 0
  const col = (c: string) => (flash ? '#ffffff' : c)
  const lw = clamp(u * 0.03, 1.2, 4.5)

  // The shadow stays on the floor even while the body falls.
  ctx.fillStyle = 'rgba(20, 8, 32, 0.35)'
  ctx.beginPath()
  ctx.ellipse(fx0, fy0, 0.26 * H * u, 0.06 * H * u, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(fx0, fy0)
  if (dying >= 0) {
    const fall = smooth(Math.min(1, dying / 0.45))
    ctx.globalAlpha = 1 - smooth(clamp((dying - 0.35) / 0.6, 0, 1))
    ctx.rotate((en.id % 2 ? 1 : -1) * fall * 1.35)
  } else if (act === 'flinch') {
    ctx.rotate((en.id % 2 ? 1 : -1) * 0.12)
  }
  const X = (f: number) => f * H * u
  const Y = (f: number) => -f * H * sq * u
  ctx.lineJoin = 'round'
  ctx.lineWidth = lw
  ctx.strokeStyle = C.line

  // Legs: a running stride while it dashes or walks.
  const running = act === 'dash' || act === 'walk'
  const phase = running ? Math.sin(s.t * (act === 'dash' ? 16 : 8) + en.id) : 0
  ctx.fillStyle = col('#1c1838')
  for (const side of [-1, 1]) {
    const swing = side * phase * 0.05
    rr(ctx, X(side * 0.065 - 0.05 + swing), Y(0.37), X(0.1), -Y(0.37) + (side * phase > 0 ? -X(0.03) : 0), X(0.03))
    ctx.fill()
    ctx.stroke()
  }

  // Body and belt.
  const bodyW = en.kind === 'pin' ? 0.28 : en.kind === 'deadbolt' ? 0.4 : 0.34
  rr(ctx, X(-bodyW / 2), Y(0.71), X(bodyW), Y(0.33) - Y(0.71), X(0.07))
  ctx.fillStyle = col(look.suit)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = col(look.suitHi)
  rr(ctx, X(bodyW / 2 - 0.07), Y(0.69), X(0.05), Y(0.38) - Y(0.69), X(0.025))
  ctx.fill()
  ctx.fillStyle = col('#15102a')
  ctx.fillRect(X(-bodyW / 2), Y(0.41), X(bodyW), Y(0.37) - Y(0.41))
  ctx.fillStyle = col('#ffcf5a')
  ctx.fillRect(X(-0.03), Y(0.415), X(0.06), Y(0.365) - Y(0.415))

  // Arms to the gun, held at the chest: raised and pointed at you while it locks on.
  const aiming = act === 'aim'
  const gunY = aiming ? 0.56 : act === 'dash' ? 0.47 : 0.5
  const gunX = act === 'dash' ? (place.x > 0 ? -0.1 : 0.1) : -0.02
  ctx.strokeStyle = col(look.suit)
  ctx.lineWidth = X(0.075)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(X(-bodyW / 2 + 0.03), Y(0.66))
  ctx.lineTo(X(gunX - 0.05), Y(gunY))
  ctx.moveTo(X(bodyW / 2 - 0.03), Y(0.66))
  ctx.lineTo(X(gunX + 0.05), Y(gunY))
  ctx.stroke()
  ctx.lineCap = 'butt'
  ctx.lineWidth = lw
  ctx.strokeStyle = C.line
  rr(ctx, X(gunX - 0.09), Y(gunY + 0.045), X(0.18), Y(gunY - 0.045) - Y(gunY + 0.045), X(0.02))
  ctx.fillStyle = col('#211d2c')
  ctx.fill()
  ctx.stroke()
  const f = fireIn(en, s.t)
  const q = f === null ? 0 : clamp(1 - f / (en.legs[0]!.t1 - en.legs[0]!.t0), 0, 1)
  ctx.fillStyle = aiming ? `rgb(${Math.round(60 + 195 * q)}, ${Math.round(30 + 20 * q)}, 40)` : '#0b0812'
  ctx.beginPath()
  ctx.arc(X(gunX), Y(gunY), X(0.032), 0, Math.PI * 2)
  ctx.fill()

  // The head: a padlock. A headshot kill springs its shackle open.
  const headW = en.kind === 'deadbolt' ? 0.27 : 0.24
  const popped = dying >= 0 && en.headshot
  ctx.save()
  if (popped) {
    const pop = smooth(Math.min(1, dying / 0.2))
    ctx.translate(X(0.05 * pop), Y(0.1 * pop) - Y(0))
    ctx.rotate(-0.6 * pop)
  }
  ctx.strokeStyle = col(look.shackle)
  ctx.lineWidth = X(0.045)
  ctx.beginPath()
  ctx.moveTo(X(-0.075), Y(0.86))
  ctx.lineTo(X(-0.075), Y(0.93))
  ctx.arc(0, Y(0.93), X(0.075), Math.PI, 0)
  ctx.lineTo(X(0.075), Y(0.86))
  ctx.stroke()
  ctx.restore()
  const g = ctx.createLinearGradient(0, Y(0.9), 0, Y(0.7))
  g.addColorStop(0, col(look.lock[0]!))
  g.addColorStop(1, col(look.lock[1]!))
  rr(ctx, X(-headW / 2), Y(0.9), X(headW), Y(0.7) - Y(0.9), X(0.05))
  ctx.fillStyle = g
  ctx.fill()
  ctx.lineWidth = lw
  ctx.strokeStyle = C.line
  ctx.stroke()
  // The keyhole: its eye. It glows as the lock-on builds.
  const ky = Y(0.815)
  if (aiming) {
    const halo = ctx.createRadialGradient(0, ky, 0, 0, ky, X(0.05 + 0.16 * q))
    halo.addColorStop(0, `rgba(255, 60, 70, ${0.5 + 0.5 * q})`)
    halo.addColorStop(1, 'rgba(255, 40, 60, 0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(0, ky, X(0.05 + 0.16 * q), 0, Math.PI * 2)
    ctx.fill()
  }
  const blink = q > 0.8 && Math.floor(s.t * 14) % 2 === 1
  ctx.fillStyle = aiming ? (blink ? '#ffffff' : '#ff2a3d') : popped ? '#000000' : '#1a1020'
  ctx.beginPath()
  ctx.arc(0, ky, X(0.032), 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(X(-0.012), ky)
  ctx.lineTo(X(0.012), ky)
  ctx.lineTo(X(0.022), Y(0.745))
  ctx.lineTo(X(-0.022), Y(0.745))
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // The Deadbolt's door, held in front.
  if (sh.shield && dying < 0) {
    const b = sh.shield
    rr(ctx, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, (b.x1 - b.x0) * 0.06)
    const sg = ctx.createLinearGradient(b.x0, 0, b.x1, 0)
    sg.addColorStop(0, col('#5d6580'))
    sg.addColorStop(0.7, col('#8a93ad'))
    sg.addColorStop(1, col('#b7bfd6'))
    ctx.fillStyle = sg
    ctx.fill()
    ctx.lineWidth = lw * 1.2
    ctx.strokeStyle = C.line
    ctx.stroke()
    const bw = b.x1 - b.x0
    const bh = b.y1 - b.y0
    ctx.fillStyle = '#ffc93d'
    ctx.fillRect(b.x0 + bw * 0.08, b.y0 + bh * 0.72, bw * 0.84, bh * 0.08)
    ctx.fillStyle = '#1b1430'
    rr(ctx, b.x0 + bw * 0.3, b.y0 + bh * 0.12, bw * 0.4, bh * 0.06, bh * 0.03)
    ctx.fill()
    ctx.fillStyle = '#d9deea'
    for (const fx2 of [0.12, 0.88])
      for (const fy2 of [0.1, 0.5, 0.9]) {
        ctx.beginPath()
        ctx.arc(b.x0 + bw * fx2, b.y0 + bh * fy2, bw * 0.025, 0, Math.PI * 2)
        ctx.fill()
      }
  }

  // The lock-on ring closes on its head; at the end a "!" says duck now.
  if (aiming && dying < 0) {
    const hx = (sh.head.x0 + sh.head.x1) / 2
    const hy = (sh.head.y0 + sh.head.y1) / 2
    const r = (0.5 - 0.32 * q) * H * u
    ctx.save()
    ctx.translate(hx, hy)
    ctx.fillStyle = `rgba(255, 40, 70, ${0.08 + 0.12 * q})`
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = `rgba(255, 60, 80, ${0.55 + 0.45 * q})`
    ctx.lineWidth = clamp(u * 0.045, 2.5, 6)
    ctx.rotate(s.t * 2.2)
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.arc(0, 0, r, (i * Math.PI) / 2 + 0.25, (i * Math.PI) / 2 + Math.PI / 2 - 0.25)
      ctx.stroke()
    }
    ctx.restore()
    if (f !== null && f < 0.45) {
      const sz = clamp(0.32 * H * u, 18, 60)
      ctx.font = `900 ${sz}px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.lineWidth = sz * 0.18
      ctx.strokeStyle = INK
      ctx.strokeText('!', hx, sh.head.y0 - 0.12 * H * u)
      ctx.fillStyle = Math.floor(s.t * 12) % 2 ? '#ffffff' : '#ff3d55'
      ctx.fillText('!', hx, sh.head.y0 - 0.12 * H * u)
    }
  }
}

function padlockIcon(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = r * 0.28
  ctx.beginPath()
  ctx.arc(x, y - r * 0.35, r * 0.5, Math.PI, 0)
  ctx.lineTo(x + r * 0.5, y - r * 0.1)
  ctx.moveTo(x - r * 0.5, y - r * 0.1)
  ctx.lineTo(x - r * 0.5, y - r * 0.35)
  ctx.stroke()
  rr(ctx, x - r * 0.8, y - r * 0.15, r * 1.6, r * 1.15, r * 0.2)
  ctx.fill()
  ctx.restore()
}

// ---- Effects ----

function drawTracers(ctx: Ctx, s: DeadwatchState, fx: Fx, vp: Viewport): void {
  const m = gunPose(s, vp).muzzle
  ctx.lineCap = 'round'
  for (const t of fx.tracers) {
    const age = (s.t - t.born) / 0.12
    const x0 = t.fromGun ? m.x : t.x0
    const y0 = t.fromGun ? m.y : t.y0
    ctx.strokeStyle = t.color
    ctx.globalAlpha = Math.max(0, 1 - age)
    ctx.lineWidth = t.width * (1 - age * 0.6)
    ctx.beginPath()
    // Only the front of the streak: it reads as a fast round, not a laser.
    const u0 = clamp(age * 1.6 - 0.4, 0, 1)
    ctx.moveTo(x0 + (t.x1 - x0) * u0, y0 + (t.y1 - y0) * u0)
    ctx.lineTo(t.x1, t.y1)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.lineCap = 'butt'
}

function drawParticles(ctx: Ctx, fx: Fx): void {
  for (const p of fx.particles) {
    const a = p.life / p.max
    ctx.globalAlpha = p.kind === 'puff' ? a * 0.55 : Math.min(1, a * 1.5)
    ctx.fillStyle = p.color
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color
      ctx.lineWidth = p.size * 0.6
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03)
      ctx.stroke()
    } else if (p.kind === 'puff') {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
  }
  ctx.globalAlpha = 1
}

// ---- Your wall and your gun ----

function drawWall(ctx: Ctx, cam: Camera, e: ReturnType<typeof extents>): void {
  const near = project(cam, 0, WALL.h, WALL.z).y
  if (cam.y > WALL.h) {
    const far = project(cam, 0, WALL.h, WALL.z + WALL.d).y
    const g = ctx.createLinearGradient(0, far, 0, near)
    g.addColorStop(0, '#6a5890')
    g.addColorStop(1, C.wallTop)
    ctx.fillStyle = g
    ctx.fillRect(e.x0, far, e.x1 - e.x0, near - far)
    ctx.fillStyle = 'rgba(255, 180, 130, 0.35)'
    ctx.fillRect(e.x0, far, e.x1 - e.x0, 3)
  }
  const g = ctx.createLinearGradient(0, near, 0, Math.max(near + 1, e.y1))
  g.addColorStop(0, C.wallFace)
  g.addColorStop(1, C.wallFaceLow)
  ctx.fillStyle = g
  ctx.fillRect(e.x0, near, e.x1 - e.x0, e.y1 - near)
  ctx.fillStyle = '#7a66a6'
  ctx.fillRect(e.x0, near - 2, e.x1 - e.x0, 6)
  // Formwork lines, bolts and a stencil: the face you look at while you are down behind it.
  const z = WALL.z
  const face = (y: number) => project(cam, 0, y, z).y
  ctx.strokeStyle = 'rgba(10, 4, 20, 0.4)'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (const x of [-0.62, 0.05, 0.71]) {
    const p = project(cam, x, WALL.h, z)
    ctx.moveTo(p.x, near + 6)
    ctx.lineTo(p.x, e.y1)
  }
  for (const y of [WALL.h - 0.28, WALL.h - 0.56]) {
    ctx.moveTo(e.x0, face(y))
    ctx.lineTo(e.x1, face(y))
  }
  ctx.stroke()
  ctx.fillStyle = 'rgba(10, 4, 20, 0.5)'
  for (const x of [-0.62, 0.05, 0.71])
    for (const y of [WALL.h - 0.14, WALL.h - 0.42]) {
      const p = project(cam, x + 0.06, y, z)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2)
      ctx.fill()
    }
  ctx.fillStyle = 'rgba(63, 240, 216, 0.1)'
  ctx.fillRect(e.x0, face(WALL.h - 0.3), e.x1 - e.x0, face(WALL.h - 0.34) - face(WALL.h - 0.3))
  const st = project(cam, -0.36, WALL.h - 0.43, z)
  ctx.save()
  ctx.font = `900 ${0.07 * st.s}px ${FONT}`
  ctx.fontStretch = 'expanded'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(90, 230, 210, 0.13)'
  ctx.fillText('KESTREL', st.x, st.y)
  ctx.restore()
}

/** The gun's muzzle in its own drawing units (the drawing points up, the muzzle at the top). */
const MUZZLE = { x: 7, y: -402 }

/** Where the gun is drawn this frame, in frame units: its base, its turn, its size, and its muzzle. */
export interface GunPose {
  x: number
  y: number
  angle: number
  scale: number
  muzzle: { x: number; y: number }
}

export function gunPose(s: DeadwatchState, vp: Viewport): GunPose {
  const e = extents(vp)
  const scale = ((e.y1 - e.y0) / FRAME_H) * 0.68
  const pl = s.player
  const kick = Math.max(0, 1 - (s.t - pl.firedAt) / 0.16)
  const rel = pl.reloadUntil !== null ? 1 - (pl.reloadUntil - s.t) / RELOAD_SEC : 0
  const swing = Math.sin(Math.PI * clamp(rel, 0, 1))
  const bob = Math.sin(s.t * 2.1) * 5
  const x = Math.min(e.x1 - 200 * scale, 600) + pl.aim.x * 0.1
  const drop = 5 + pl.cover * 380 + kick * 30 + swing * 90 + bob
  const y = e.y1 + drop * scale + pl.aim.y * 0.06
  // The barrel leans toward the crosshair, kicks up on a shot and rolls left while you reload.
  const angle = 0.6 * Math.atan2(pl.aim.x - x, -(pl.aim.y - y)) + kick * 0.14 - swing * 0.6
  const c = Math.cos(angle)
  const sn = Math.sin(angle)
  const muzzle = { x: x + (MUZZLE.x * c - MUZZLE.y * sn) * scale, y: y + (MUZZLE.x * sn + MUZZLE.y * c) * scale }
  return { x, y, angle, scale, muzzle }
}

/** Kestrel's six-shooter, seen from behind her right hand: six lights on its back show the rounds left. */
function drawGun(ctx: Ctx, s: DeadwatchState, vp: Viewport): void {
  const g = gunPose(s, vp)
  const pl = s.player
  const P = (pts: number[][]) => poly(ctx, pts.map(([x, y]) => ({ x: x!, y: y! })))
  ctx.save()
  ctx.translate(g.x, g.y)
  ctx.rotate(g.angle)
  ctx.scale(g.scale, g.scale)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 5
  ctx.strokeStyle = INK

  // Sleeve and glove.
  P([[40, 160], [250, 160], [160, -30], [20, -5]])
  ctx.fillStyle = '#0f5357'
  ctx.fill()
  ctx.stroke()
  P([[120, 160], [160, 160], [118, -18], [96, -14]])
  ctx.fillStyle = '#1fb8aa'
  ctx.fill()

  // Barrel shroud and slide, receding toward the crosshair.
  P([[-22, -326], [44, -326], [26, -400], [-12, -400]])
  ctx.fillStyle = '#d3dfe3'
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(MUZZLE.x, MUZZLE.y, 21, 8, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#0d1418'
  ctx.fill()
  ctx.stroke()
  P([[-42, -288], [72, -288], [52, -330], [-26, -330]])
  ctx.fillStyle = '#eef4f5'
  ctx.fill()
  ctx.stroke()

  // The receiver.
  P([[-60, -92], [94, -92], [72, -290], [-42, -290]])
  const fg = ctx.createLinearGradient(-60, 0, 94, 0)
  fg.addColorStop(0, '#a9bbc2')
  fg.addColorStop(0.45, '#f4f8f9')
  fg.addColorStop(1, '#c9d6da')
  ctx.fillStyle = fg
  ctx.fill()
  ctx.stroke()
  P([[6, -100], [28, -100], [21, -282], [8, -282]])
  ctx.fillStyle = '#22d3c5'
  ctx.fill()
  ctx.fillStyle = '#1d2533'
  ctx.fillRect(-32, -306, 12, 20)
  ctx.fillRect(48, -306, 12, 20)

  // The back plate: one light per round. While reloading they fill one by one.
  const rel = pl.reloadUntil !== null ? clamp(1 - (pl.reloadUntil - s.t) / RELOAD_SEC, 0, 1) : 0
  rr(ctx, -44, -186, 128, 46, 12)
  ctx.fillStyle = '#18202c'
  ctx.fill()
  ctx.stroke()
  for (let i = 0; i < MAG; i++) {
    const loaded = pl.reloadUntil !== null ? i < Math.floor(rel * (MAG + 0.99)) : i < pl.ammo
    rr(ctx, -34 + i * 19.5, -176, 13, 26, 4)
    ctx.fillStyle = loaded ? '#6ff8ff' : '#0b1017'
    ctx.fill()
    if (loaded) {
      ctx.fillStyle = 'rgba(111, 248, 255, 0.25)'
      ctx.fillRect(-37 + i * 19.5, -180, 19, 34)
    }
  }

  // The glove over the grip.
  ctx.beginPath()
  ctx.ellipse(66, -66, 80, 58, -0.25, 0, Math.PI * 2)
  ctx.fillStyle = '#25212f'
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = '#3b3549'
  ctx.lineWidth = 4
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(20 + i * 30, -50, 18, Math.PI * 1.1, Math.PI * 1.9)
    ctx.stroke()
  }
  // The thumb along the frame, and the sun catching the knuckles.
  ctx.beginPath()
  ctx.ellipse(-28, -112, 24, 46, 0.35, 0, Math.PI * 2)
  ctx.fillStyle = '#25212f'
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255, 176, 128, 0.55)'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.ellipse(66, -66, 72, 50, -0.25, Math.PI * 1.2, Math.PI * 1.7)
  ctx.stroke()

  // Muzzle flash.
  const since = s.t - pl.firedAt
  if (since < 0.05) {
    ctx.translate(MUZZLE.x, MUZZLE.y - 8)
    ctx.fillStyle = 'rgba(255, 230, 160, 0.5)'
    ctx.beginPath()
    ctx.arc(0, 0, 100, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff7d6'
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 26 : 82
      const a = (i / 16) * Math.PI * 2 + s.t * 40
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

// ---- The HUD, in screen pixels ----

function drawOverlays(ctx: Ctx, s: DeadwatchState, fx: Fx, vp: Viewport, opts: DrawOpts): void {
  const d = vp.dpr
  ctx.setTransform(d, 0, 0, d, 0, 0)
  const W = vp.w
  const H = vp.h
  const u = clamp(Math.min(W / 960, H / 540), 0.62, 1.3)
  const compact = W < 600
  const pl = s.player
  const cv = opts.cover === undefined ? { x: W - CAM.w, y: 0, w: CAM.w, h: CAM.h } : opts.cover

  // Getting hit: a red flash from the edges, heaviest on the side the shot came from.
  const hurtAge = s.t - fx.hurtAt
  const low = pl.hp < 35 && s.phase === 'play' ? 0.4 + 0.15 * Math.sin(s.t * 6) : 0
  const hurtA = Math.max(hurtAge < 0.5 ? 0.6 * (1 - hurtAge / 0.5) : 0, low)
  if (hurtA > 0.01) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75)
    g.addColorStop(0, 'rgba(255, 30, 60, 0)')
    g.addColorStop(1, `rgba(255, 30, 60, ${hurtA})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    if (hurtAge < 0.6) {
      const side = fx.hurtFrom
      const g2 = ctx.createLinearGradient(side < 0 ? 0 : W, 0, W / 2, 0)
      g2.addColorStop(0, `rgba(255, 40, 60, ${0.5 * (1 - hurtAge / 0.6) * Math.abs(side)})`)
      g2.addColorStop(1, 'rgba(255, 40, 60, 0)')
      ctx.fillStyle = g2
      ctx.fillRect(0, 0, W, H)
    }
  }

  // Banners: GO, multikills, DOWN, the Deadbolt's entrance.
  const banner = fx.banner && s.phase !== 'over' ? fx.banner : null
  const bannerSize = (vp.w < 600 ? 34 : 46) * u
  const bannerBand = { y0: H * 0.3 - bannerSize, y1: H * 0.3 + bannerSize * 1.3 }

  // Popups rise from where the kill was; one rising through a banner is left out, as the banner says it louder.
  for (const p of fx.popups) {
    const age = s.t - p.born
    const sp = toScreen(vp, p.x, p.y)
    const y = sp.y - age * 50 * u
    if (banner && y > bannerBand.y0 && y < bannerBand.y1) continue
    const size = (p.big ? 20 : 16) * u
    ctx.globalAlpha = 1 - smooth(clamp((age - 0.6) / 0.5, 0, 1))
    text(ctx, p.text, sp.x, y, size, p.color, 'center', 900)
  }
  ctx.globalAlpha = 1

  drawCrosshair(ctx, s, fx, vp, u)
  drawHud(ctx, s, vp, u, compact, cv)

  if (banner) {
    const age = s.t - banner.at
    const pop = age < 0.12 ? 0.7 + 0.3 * (age / 0.12) : 1
    ctx.globalAlpha = 1 - smooth(clamp((age - 0.9) / 0.5, 0, 1))
    const size = bannerSize * pop
    const hw = measure(ctx, banner.text, size, 900, true) / 2
    const x = clearX(W, H * 0.3 - size / 2, size * 1.6, hw, cv)
    text(ctx, banner.text, x, H * 0.3, size, banner.color, 'center', 900, true)
    if (banner.sub) text(ctx, banner.sub, x, H * 0.3 + size * 0.75, 16 * u, '#ffffff', 'center', 800)
    ctx.globalAlpha = 1
  }

  if (s.phase === 'intro') {
    const left = Math.max(0, INTRO_SEC - (s.t - s.phaseAt))
    panelText(ctx, W, H, u, `Round ${s.round}`, left > 0.8 ? 'READY' : 'SET', '#4fe0d0', cv)
    if (s.round === 1 && !compact) {
      const tip = 'Aim with the mouse  ·  click to fire  ·  hold Space to duck  ·  R to reload'
      text(ctx, tip, clearX(W, H * 0.62 - 7 * u, 14 * u, measure(ctx, tip, 13 * u, 700) / 2, cv), H * 0.62, 13 * u, '#ffffff', 'center', 700)
    }
  }
  // Until ducking is a habit, a lock-on shows which key ducks, at every size (verify:overlock:r1).
  const lockedOn = s.phase === 'play' && s.enemies.some((e) => fireIn(e, s.t) !== null)
  if (lockedOn && fx.ducks < 3 && pl.cover < 0.5 && opts.focused && !opts.scripted) duckHint(ctx, W / 2, H - 58 * u, u, Math.floor(s.t * 4) % 2 === 0)
  if (s.phase === 'down') {
    ctx.fillStyle = 'rgba(40, 0, 25, 0.45)'
    ctx.fillRect(0, 0, W, H)
    const left = Math.max(0, RESPAWN_SEC - (s.t - s.phaseAt))
    panelText(ctx, W, H, u, 'Down', `back in ${Math.ceil(left)}`, '#ff4b5c', cv)
  }
  if (s.phase === 'over') drawResults(ctx, s, vp, u, cv)
  if (!opts.focused && !opts.scripted) {
    ctx.fillStyle = 'rgba(10, 6, 20, 0.35)'
    ctx.fillRect(0, 0, W, H)
    pill(ctx, W / 2, H - 70 * u, 'Click to play', 15 * u, 'rgba(20, 12, 36, 0.85)', '#ffffff')
  }
}

function text(
  ctx: Ctx,
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign,
  weight = 800,
  wide = false,
): void {
  ctx.font = `${weight} ${Math.max(9, size)}px ${FONT}`
  ctx.fontStretch = wide ? 'expanded' : 'normal'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(2.5, size * 0.16)
  ctx.strokeStyle = INK
  ctx.strokeText(str, x, y)
  ctx.fillStyle = color
  ctx.fillText(str, x, y)
  ctx.fontStretch = 'normal'
}

function pill(ctx: Ctx, x: number, y: number, str: string, size: number, bg: string, color: string): void {
  ctx.font = `800 ${Math.max(9, size)}px ${FONT}`
  const w = ctx.measureText(str).width + size * 1.6
  const h = size * 2
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2)
  ctx.fillStyle = bg
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(str, x, y + 1)
}

function panelText(ctx: Ctx, W: number, H: number, u: number, small: string, big: string, color: string, cv: Box | null): void {
  const hw = measure(ctx, big.toUpperCase(), 44 * u, 900, true) / 2
  const x = clearX(W, H * 0.4 - 41 * u, 64 * u, hw, cv)
  text(ctx, small.toUpperCase(), x, H * 0.4 - 34 * u, 14 * u, '#ffffff', 'center', 800)
  text(ctx, big.toUpperCase(), x, H * 0.4, 44 * u, color, 'center', 900, true)
}

/** A Space keycap and "duck", centred on x; the key blinks red with `blink`. */
function duckHint(ctx: Ctx, x: number, y: number, u: number, blink: boolean): void {
  const k = Math.max(0.75, u)
  const label = 'duck'
  const kw = measure(ctx, 'SPACE', 11 * k, 900) + 18 * k
  const lw = measure(ctx, label, 15 * k, 800)
  const gap = 8 * k
  const x0 = x - (kw + gap + lw) / 2
  rr(ctx, x0 - 8 * k, y - 17 * k, kw + gap + lw + 16 * k, 34 * k, 17 * k)
  ctx.fillStyle = 'rgba(20, 12, 36, 0.82)'
  ctx.fill()
  rr(ctx, x0, y - 11 * k, kw, 22 * k, 5 * k)
  ctx.fillStyle = blink ? '#ff3d55' : 'rgba(15, 8, 28, 0.9)'
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.5 * k
  ctx.stroke()
  ctx.font = `900 ${Math.max(9, 11 * k)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'
  ctx.fillText('SPACE', x0 + kw / 2, y + 1)
  ctx.font = `800 ${Math.max(9, 15 * k)}px ${FONT}`
  ctx.textAlign = 'left'
  ctx.fillText(label, x0 + kw + gap, y + 1)
}

function drawCrosshair(ctx: Ctx, s: DeadwatchState, fx: Fx, vp: Viewport, u: number): void {
  const pl = s.player
  const p = toScreen(vp, pl.aim.x, pl.aim.y)
  const canFire = s.phase === 'play' && pl.cover <= FIRE_COVER_MAX && pl.reloadUntil === null && pl.ammo > 0
  const onEnemy = s.phase === 'play' && traceShot(s, pl.aim).kind === 'enemy'
  const color = !canFire ? 'rgba(255, 255, 255, 0.45)' : onEnemy ? '#ff3d6e' : '#ffffff'
  const r = (10 + fx.bloom * 7) * Math.max(0.8, u)
  ctx.lineCap = 'round'
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? 'rgba(20, 10, 35, 0.8)' : color
    ctx.lineWidth = pass === 0 ? 4.5 : 2
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      ctx.moveTo(p.x + dx * (r + 3), p.y + dy * (r + 3))
      ctx.lineTo(p.x + dx * (r + 9), p.y + dy * (r + 9))
    }
    ctx.stroke()
    ctx.fillStyle = pass === 0 ? 'rgba(20, 10, 35, 0.8)' : color
    ctx.beginPath()
    ctx.arc(p.x, p.y, pass === 0 ? 3 : 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  // Rounds left, as six pips under the ring: you never have to look away to count.
  for (let i = 0; i < MAG; i++) {
    const a = Math.PI / 2 + ((i - (MAG - 1) / 2) * 0.32)
    const x = p.x + Math.cos(a) * (r + 15)
    const y = p.y + Math.sin(a) * (r + 15)
    ctx.beginPath()
    ctx.arc(x, y, 2.6, 0, Math.PI * 2)
    ctx.fillStyle = i < pl.ammo && pl.reloadUntil === null ? '#6ff8ff' : 'rgba(20, 10, 35, 0.75)'
    ctx.fill()
  }
  // The hit marker: white for the body, gold for the head, red for a kill.
  if (fx.hitMark && s.t - fx.hitMark.at < 0.18) {
    const age = (s.t - fx.hitMark.at) / 0.18
    const c = { body: '#ffffff', head: '#ffd45e', kill: '#ff3d55', shield: '#9fd8ff' }[fx.hitMark.kind]
    const big = fx.hitMark.kind === 'kill' ? 1.4 : 1
    ctx.strokeStyle = c
    ctx.lineWidth = 3
    ctx.globalAlpha = 1 - age
    ctx.beginPath()
    for (const [dx, dy] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const) {
      ctx.moveTo(p.x + dx * 7 * big, p.y + dy * 7 * big)
      ctx.lineTo(p.x + dx * 15 * big, p.y + dy * 15 * big)
    }
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  ctx.lineCap = 'butt'
}

const MULT_COLORS = ['#ffffff', '#ffffff', '#3ff0d8', '#ffd45e', '#ff9d3d', '#ff4fa3']

function drawHud(ctx: Ctx, s: DeadwatchState, vp: Viewport, u: number, compact: boolean, cv: Box | null): void {
  const W = vp.w
  const H = vp.h
  const pad = 14 * u
  const pl = s.player

  // Score and multiplier, top left.
  if (!compact) text(ctx, 'SCORE', pad, pad + 6 * u, 11 * u, 'rgba(255,255,255,0.75)', 'left', 800)
  const scoreY = compact ? pad + 10 * u : pad + 28 * u
  const scoreStr = s.score.toLocaleString('en-US')
  text(ctx, scoreStr, pad, scoreY, 28 * u, '#ffffff', 'left', 900)
  ctx.font = `900 ${Math.max(9, 28 * u)}px ${FONT}`
  const sw = ctx.measureText(scoreStr).width
  if (s.mult > 1 || s.streak > 0) {
    const mx = pad + sw + 26 * u
    const into = (s.streak % HITS_PER_MULT) / HITS_PER_MULT
    ctx.lineWidth = 3 * u
    ctx.strokeStyle = 'rgba(20, 10, 35, 0.6)'
    ctx.beginPath()
    ctx.arc(mx, scoreY, 15 * u, 0, Math.PI * 2)
    ctx.stroke()
    if (s.mult < MAX_MULT) {
      ctx.strokeStyle = MULT_COLORS[Math.min(5, s.mult + 1)]!
      ctx.beginPath()
      ctx.arc(mx, scoreY, 15 * u, -Math.PI / 2, -Math.PI / 2 + into * Math.PI * 2)
      ctx.stroke()
    }
    text(ctx, `×${s.mult}`, mx, scoreY + 1, 14 * u, MULT_COLORS[s.mult]!, 'center', 900)
  }

  // Time left, top middle.
  const left = timeLeft(s)
  if (left !== null) {
    const sec = Math.ceil(left)
    const str = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
    const hurry = left <= 10 && s.phase !== 'over'
    const beat = hurry ? 1 + 0.12 * Math.max(0, Math.sin((left % 1) * Math.PI)) : 1
    ctx.font = `900 ${20 * u * beat}px ${FONT}`
    const w = Math.max(64 * u, ctx.measureText(str).width + 26 * u)
    const tx = clearX(W, pad - 2 * u, 32 * u, w / 2, cv)
    rr(ctx, tx - w / 2, pad - 2 * u, w, 32 * u, 16 * u)
    ctx.fillStyle = hurry ? 'rgba(120, 10, 30, 0.8)' : 'rgba(20, 12, 36, 0.62)'
    ctx.fill()
    text(ctx, str, tx, pad + 14 * u, 20 * u * beat, hurry ? '#ffd0d6' : '#ffffff', 'center', 900)
  }

  // Kills and accuracy under the score: the top right is the facecam's (look.md 3, the cam corner).
  const t = s.roundTotals
  const ky = scoreY + 25 * u
  padlockIcon(ctx, pad + 7 * u, ky + 1 * u, 8 * u, '#ffd45e')
  const killStr = `${t.kills}`
  text(ctx, killStr, pad + 19 * u, ky, 17 * u, '#ffffff', 'left', 900)
  if (!compact && t.shots > 0) {
    const acc = `${Math.round((100 * t.hits) / t.shots)}% hits`
    const kw = measure(ctx, killStr, 17 * u, 900)
    text(ctx, acc, pad + 19 * u + kw + 10 * u, ky + 1 * u, 12 * u, 'rgba(255,255,255,0.8)', 'left', 700)
  }

  // Health, bottom left: ten cells, the hero's name over them.
  const bw = (compact ? 120 : 190) * u
  const bh = 11 * u
  const by = H - pad - bh
  if (!compact) text(ctx, 'KESTREL', pad, by - 12 * u, 11 * u, '#3ff0d8', 'left', 900, true)
  const hpFrac = pl.hp / MAX_HP
  const hpColor = hpFrac > 0.6 ? '#3ff0d8' : hpFrac > 0.3 ? '#ffd45e' : '#ff4b5c'
  rr(ctx, pad - 3 * u, by - 3 * u, bw + 6 * u, bh + 6 * u, 5 * u)
  ctx.fillStyle = 'rgba(15, 8, 28, 0.7)'
  ctx.fill()
  for (let i = 0; i < 10; i++) {
    const cw = bw / 10
    const fill = clamp(hpFrac * 10 - i, 0, 1)
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fillRect(pad + i * cw + 1, by, cw - 2, bh)
    if (fill > 0) {
      ctx.fillStyle = hpColor
      ctx.fillRect(pad + i * cw + 1, by, (cw - 2) * fill, bh)
    }
  }
  text(ctx, `${Math.ceil(pl.hp)}`, pad + bw + 10 * u, by + bh / 2, 15 * u, hpColor, 'left', 900)

  // The cylinder, bottom right: six chambers; it spins while you reload.
  const cr = 21 * u
  const cx = W - pad - cr - 2 * u
  const cy = H - pad - cr - 2 * u
  ctx.beginPath()
  ctx.arc(cx, cy, cr + 3 * u, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(15, 8, 28, 0.75)'
  ctx.fill()
  const reloading = pl.reloadUntil !== null
  const rel = reloading ? 1 - (pl.reloadUntil! - s.t) / RELOAD_SEC : 0
  for (let i = 0; i < MAG; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / MAG + (reloading ? rel * Math.PI * 2 : 0)
    const loaded = reloading ? i < Math.floor(rel * (MAG + 1)) : i < pl.ammo
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * cr * 0.58, cy + Math.sin(a) * cr * 0.58, cr * 0.24, 0, Math.PI * 2)
    ctx.fillStyle = loaded ? '#6ff8ff' : 'rgba(255,255,255,0.12)'
    ctx.fill()
  }
  if (reloading) {
    ctx.strokeStyle = '#6ff8ff'
    ctx.lineWidth = 3 * u
    ctx.beginPath()
    ctx.arc(cx, cy, cr + 3 * u, -Math.PI / 2, -Math.PI / 2 + rel * Math.PI * 2)
    ctx.stroke()
  }
  if (pl.ammo === 0 && !reloading && s.phase === 'play') {
    const blink = Math.floor(s.t * 4) % 2 === 0
    keycap(ctx, cx - cr - 30 * u, cy, 'R', u, blink ? '#ff4b5c' : '#ffffff')
    const rx = clearX(W, H * 0.64 - 11 * u, 22 * u, measure(ctx, 'RELOAD', 22 * u, 900, true) / 2, cv)
    text(ctx, 'RELOAD', rx, H * 0.64, 22 * u, blink ? '#ff4b5c' : '#ffffff', 'center', 900, true)
  } else if (s.phase === 'play' && pl.ammo <= 2 && !reloading) {
    keycap(ctx, cx - cr - 30 * u, cy, 'R', u, '#ffffff')
  }
}

function keycap(ctx: Ctx, x: number, y: number, key: string, u: number, color: string): void {
  const s = 24 * u
  rr(ctx, x - s / 2, y - s / 2, s, s, 5 * u)
  ctx.fillStyle = 'rgba(15, 8, 28, 0.8)'
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5 * u
  ctx.stroke()
  ctx.font = `900 ${Math.max(9, 13 * u)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(key, x, y + 1)
}

/** The results card's height in units: its four rows of numbers and the line under them. */
const CARD_H = 290

function drawResults(ctx: Ctx, s: DeadwatchState, vp: Viewport, u: number, cv: Box | null): void {
  const W = vp.w
  const H = vp.h
  const age = s.t - s.phaseAt
  ctx.fillStyle = `rgba(14, 8, 28, ${0.6 * smooth(Math.min(1, age / 0.3))})`
  ctx.fillRect(0, 0, W, H)
  const pw = Math.min(460 * u, W - 24)
  const ph = Math.min(CARD_H * u, H - 24)
  let x = (W - pw) / 2
  let y = (H - ph) / 2
  if (cv && meets({ x, y, w: pw, h: ph }, cv)) {
    // It would sit under the cover: below it if the window is tall enough, else beside it, on the wider side.
    if (H - ph - 12 >= cv.y + cv.h + 8) y = cv.y + cv.h + 8
    else if (cv.x >= W - (cv.x + cv.w)) x = Math.max(12, Math.min(x, cv.x - pw - 8))
    else x = Math.min(W - pw - 12, Math.max(x, cv.x + cv.w + 8))
  }
  const k = Math.min(pw / (460 * u), ph / (CARD_H * u))
  const uu = u * k
  rr(ctx, x, y, pw, ph, 16 * uu)
  ctx.fillStyle = 'rgba(28, 18, 52, 0.94)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(63, 240, 216, 0.5)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  const t = s.roundTotals
  const rank = rankOf(s.score, s.matchSec)
  text(ctx, 'ROUND OVER', x + 24 * uu, y + 30 * uu, 14 * uu, '#3ff0d8', 'left', 900, true)
  const rankColor = rank === 'S' ? '#ff4fa3' : rank === 'A' ? '#ffd45e' : '#ffffff'
  text(ctx, rank, x + 70 * uu, y + 125 * uu, 96 * uu, rankColor, 'center', 900, true)
  text(ctx, s.score.toLocaleString('en-US'), x + 140 * uu, y + 78 * uu, 34 * uu, '#ffffff', 'left', 900)
  const acc = Math.round(100 * (roundHitRate(s) ?? 0))
  // The round's kills a minute beside its hits: a person's own aim as a number (report.ts FULL_MARKS_KPM).
  // (user, 2026-12-19) "we could have issues where the scripted players are either like perfect aimbots or really,
  // really, really bad"
  const rows: [string, string][] = [
    ['Kills', `${t.kills}`],
    ['Headshots', `${t.headshots}`],
    ['Hits', `${acc}%`],
    ['Kills/min', killsAMinute(s).toFixed(1)],
    ['Best ×', `${s.bestMult}`],
    ['Downs', `${t.deaths}`],
    ['Best', s.best.toLocaleString('en-US')],
  ]
  rows.forEach(([label, value], i) => {
    const cx = x + 140 * uu + (i % 2) * 150 * uu
    const cy = y + 118 * uu + Math.floor(i / 2) * 30 * uu
    text(ctx, label, cx, cy, 12 * uu, 'rgba(255,255,255,0.7)', 'left', 700)
    text(ctx, value, cx + 128 * uu, cy, 15 * uu, '#ffffff', 'right', 900)
  })
  if (age >= RESTART_AFTER) {
    const blink = 0.6 + 0.4 * Math.sin(age * 5)
    ctx.globalAlpha = blink
    text(ctx, 'Click to play again', x + pw / 2, y + ph - 24 * uu, 14 * uu, '#ffffff', 'center', 800)
    ctx.globalAlpha = 1
  }
}
