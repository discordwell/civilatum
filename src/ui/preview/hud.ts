// The game's own interface, drawn over the map: debug counters at first, then a resource bar, minimap,
// research pill and an End turn button that gets shinier every tier. Positions come from layout.ts.
import { TECHS } from './copy'
import { MONO, PAL, SANS, SYSTEM, WIDE, fit, font, roundRect } from './draw'
import type { Ctx } from './draw'
import { isCompact, minimapRect, uiScale } from './layout'
import type { Rect } from './layout'
import type { Scene } from './scene'
import { aspectOf, hash1 } from './world'
import type { World } from './world'

export function worldMinimap(world: World): Rect {
  return minimapRect(world.w, world.h, aspectOf(world.cols, world.rows))
}

export function paintHud(ctx: Ctx, world: World, s: Scene, t: number, minimap: CanvasImageSource | null): void {
  const { w, h } = world
  const u = uiScale(w, h)
  const pad = 8 * u
  if (s.tier === 0) return paintWaiting(ctx, w, h, u, t)

  const compact = isCompact(w, h)
  let top = pad
  if (s.hud === 'bar') top = resourceBar(ctx, s, t, pad, pad, u, w) + 6 * u
  if (compact) {
    if (s.endTurn !== 'none') endTurn(ctx, s, t, w - pad, h - pad, u)
    return
  }
  if (s.fps) top = fpsBox(ctx, s, t, pad, top, u, world) + 6 * u
  if (s.hud === 'debug') debugLine(ctx, `turn: ${s.turn}   selected: ${s.placeholderUnits ? 'Warrior (1)' : 'Warrior'}`, pad, top, u)

  if (s.minimap !== 'none') minimapFrame(ctx, s, worldMinimap(world), u, minimap)

  // the bottom row, left to right, with End turn holding the right end
  const right = s.endTurn !== 'none' ? endTurn(ctx, s, t, w - pad, h - pad, u) - 8 * u : w - pad
  let left = pad
  if (s.tag) left = tag(ctx, s, pad, h - pad, u) + 6 * u
  if (s.tech) techPill(ctx, s, t, left, h - pad, u, right - left)
}

// ---------- tier 0 ----------
function paintWaiting(ctx: Ctx, w: number, h: number, u: number, t: number): void {
  const dots = '.'.repeat(1 + (Math.floor(t * 2) % 3))
  font(ctx, 8.5 * u, 400, MONO)
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.fillText(`[hmr] waiting for changes${dots.padEnd(3)}`, w - 10 * u, h - 8 * u)
}

// ---------- debug ----------
function fpsBox(ctx: Ctx, s: Scene, t: number, x: number, y: number, u: number, world: World): number {
  const [lo, hi] = s.fps!
  const fps = (k: number): number => Math.round(lo + (hi - lo) * hash1(Math.floor(t * 4) - k, 71))
  const hexes = world.cols * world.rows
  const extra = s.tier === 1 ? `hexes: ${hexes}` : s.tier === 2 ? `draw calls: ${(hexes * 4 + 12).toLocaleString('en-US')}` : 'fog.ts: 41 ms (!)'
  const head = `${fps(0)} FPS (${lo}-${hi})`
  font(ctx, 9 * u, 700, MONO)
  const bw = Math.max(ctx.measureText(head).width, 70 * u) + 8 * u
  const bh = 40 * u
  ctx.fillStyle = s.tier === 1 ? '#000' : 'rgba(0, 0, 0, 0.78)'
  ctx.fillRect(x, y, bw, bh)
  const ink = s.tier === 3 ? '#ffd23f' : '#0f0'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = ink
  ctx.fillText(head, x + 4 * u, y + 3 * u)
  // the little history graph
  const gx = x + 4 * u
  const gy = y + 15 * u
  const gw = bw - 8 * u
  const gh = 12 * u
  ctx.globalAlpha = 0.16
  ctx.fillRect(gx, gy, gw, gh)
  ctx.globalAlpha = 1
  const bars = 26
  for (let k = 0; k < bars; k++) {
    const v = (fps(bars - k) - lo + 4) / (hi - lo + 8)
    ctx.fillRect(gx + (k * gw) / bars, gy + gh * (1 - v), Math.max(1, gw / bars - 0.6), gh * v)
  }
  font(ctx, 7.5 * u, 400, MONO)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.fillText(extra, x + 4 * u, y + 29 * u)
  return y + bh
}

function debugLine(ctx: Ctx, text: string, x: number, y: number, u: number): void {
  font(ctx, 9 * u, 700, MONO)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#000'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = '#fff'
  ctx.fillText(text, x, y)
}

// ---------- tier 4+: the resource bar ----------
function resourceBar(ctx: Ctx, s: Scene, t: number, x: number, y: number, u: number, w: number): number {
  const p = s.p
  const turn = s.polish ? s.turn + Math.floor(t * 3.2) : s.turn
  const gold = s.polish ? 1200 + Math.floor(t * 37) : s.tier === 4 ? 40 + Math.floor(p * 160) : 320 + Math.floor(p * 600)
  const sci = s.polish ? 48 : s.tier === 4 ? 3 + Math.floor(p * 6) : 12 + Math.floor(p * 14)
  const segs = [`Turn ${turn}`, `Gold ${gold.toLocaleString('en-US')}`, `Science +${sci}`]
  if (s.tier >= 5) segs.push(s.polish ? 'Score 9,001' : `Rivals ${s.rivals}`)
  const fs = 10.5 * u
  const bh = 20 * u
  const segPad = 8 * u
  const setFont = (k: number): void => (s.polish && k === 0 ? font(ctx, fs * 1.05, 800, WIDE) : font(ctx, fs, 700, SANS))
  const widths = segs.map((sg, k) => {
    setFont(k)
    // the racing counter gets room for a digit more, so the bar does not jitter as it grows
    return ctx.measureText(s.polish && k === 0 ? `Turn ${turn}0` : sg).width + segPad * 2
  })
  // drop segments that do not fit before the minimap
  while (widths.length > 2 && widths.reduce((a, b) => a + b, 0) > w * 0.62) {
    widths.pop()
    segs.pop()
  }
  const total = widths.reduce((a, b) => a + b, 0) + (segs.length - 1) * 2 * u
  ctx.save()
  if (s.polish) {
    ctx.shadowColor = 'rgba(255, 209, 102, 0.35)'
    ctx.shadowBlur = 10 * u
  }
  roundRect(ctx, x - 1, y - 1, total + 2, bh + 2, bh / 2)
  ctx.fillStyle = PAL.barEdge
  ctx.fill()
  ctx.restore()
  let cx = x
  segs.forEach((sg, k) => {
    const sw = widths[k]!
    const hot = s.polish && k === 0
    const g = ctx.createLinearGradient(0, y, 0, y + bh)
    g.addColorStop(0, hot ? '#7a4a1a' : PAL.barTop)
    g.addColorStop(1, hot ? '#3d2108' : PAL.barBottom)
    const r = k === 0 ? [bh / 2, 0, 0, bh / 2] : k === segs.length - 1 ? [0, bh / 2, bh / 2, 0] : 0
    roundRect(ctx, cx + 0.5, y + 0.5, sw - 1, bh - 1, r)
    ctx.fillStyle = g
    ctx.fill()
    setFont(k)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#000'
    ctx.fillText(sg, cx + sw / 2, y + bh / 2 + 1.5)
    ctx.fillStyle = hot ? PAL.gold : '#fff7d6'
    ctx.fillText(sg, cx + sw / 2, y + bh / 2 + 0.5)
    cx += sw + 2 * u
  })
  return y + bh
}

// ---------- minimap ----------
function minimapFrame(ctx: Ctx, s: Scene, r: Rect, u: number, img: CanvasImageSource | null): void {
  const { x, y, w: mw, h: mh } = r
  if (s.minimap === 'wip' || !img) {
    ctx.fillStyle = '#d8d8d8'
    ctx.fillRect(x, y, mw, mh)
    ctx.strokeStyle = '#888'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 0.5, y + 0.5, mw - 1, mh - 1)
    font(ctx, 8 * u, 400, MONO)
    ctx.fillStyle = '#555'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('minimap (wip)', x + mw / 2, y + mh / 2)
    return
  }
  ctx.save()
  const fancy = s.tier >= 4
  if (fancy) {
    ctx.shadowColor = 'rgba(10, 6, 30, 0.5)'
    ctx.shadowBlur = 8 * u
    roundRect(ctx, x - 2 * u, y - 2 * u, mw + 4 * u, mh + 4 * u, 5 * u)
    ctx.fillStyle = PAL.barEdge
    ctx.fill()
    ctx.shadowBlur = 0
    roundRect(ctx, x, y, mw, mh, 3.5 * u)
    ctx.clip()
  }
  ctx.drawImage(img, x, y, mw, mh)
  ctx.restore()
  if (!fancy) {
    ctx.strokeStyle = '#9a9a9a'
    ctx.lineWidth = 1
    ctx.strokeRect(x - 0.5, y - 0.5, mw + 1, mh + 1)
  }
}

// ---------- bottom row ----------
/** Returns the right edge of the tag. */
function tag(ctx: Ctx, s: Scene, x: number, bottom: number, u: number): number {
  const fs = 9.5 * u
  if (s.tier === 1) {
    // a code comment someone forgot on top of the canvas
    font(ctx, fs, 400, MONO)
    const tw = ctx.measureText(s.tag).width
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.fillRect(x - 3 * u, bottom - fs * 1.45, tw + 6 * u, fs * 1.45)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'bottom'
    ctx.fillStyle = '#6a737d'
    ctx.fillText(s.tag, x, bottom - fs * 0.2)
    return x + tw
  }
  font(ctx, fs, 500, SANS)
  const tw = ctx.measureText(s.tag).width + fs * 1.2
  const th = fs * 1.75
  roundRect(ctx, x, bottom - th, tw, th, 6 * u)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(s.tag, x + fs * 0.6, bottom - th / 2 + 0.5)
  return x + tw
}

/** The tech tree, folded into a pill: a little tree glyph, what is being researched, and how long. */
function techPill(ctx: Ctx, s: Scene, t: number, x: number, bottom: number, u: number, room: number): void {
  const list = TECHS[s.tier] ?? TECHS[4]!
  const idx = s.polish ? 0 : Math.min(list.length - 1, Math.floor(s.p * list.length))
  const name = s.polish ? `Future Tech ${12 + Math.floor(t * 1.6)}` : list[idx]!
  const turns = s.polish ? 1 : Math.max(1, 4 - Math.floor(((s.p * list.length) % 1) * 4))
  const fs = 9.5 * u
  const ph = fs * 2.2
  const glyph = 30 * u
  font(ctx, fs, 700, SANS)
  const label = `${name}, ${turns} turn${turns === 1 ? '' : 's'}`
  const want = glyph + ctx.measureText(label).width + 14 * u
  const pw = Math.min(want, room)
  if (pw < glyph + 40 * u) return
  const y = bottom - ph
  roundRect(ctx, x, y, pw, ph, ph / 2)
  ctx.fillStyle = 'rgba(20, 16, 40, 0.88)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(108, 203, 255, 0.6)'
  ctx.lineWidth = 1
  ctx.stroke()
  // the tree: two finished techs feed the current one, which unlocks the next
  const gx = x + 9 * u
  const gy = y + ph / 2
  const step = 7 * u
  const nodes: [number, number, boolean][] = [
    [gx, gy - 4 * u, true],
    [gx, gy + 4 * u, true],
    [gx + step, gy, false],
    [gx + step * 2, gy, false],
  ]
  ctx.strokeStyle = 'rgba(108, 203, 255, 0.7)'
  ctx.beginPath()
  ctx.moveTo(nodes[0]![0], nodes[0]![1])
  ctx.lineTo(nodes[2]![0], nodes[2]![1])
  ctx.lineTo(nodes[1]![0], nodes[1]![1])
  ctx.moveTo(nodes[2]![0], nodes[2]![1])
  ctx.lineTo(nodes[3]![0], nodes[3]![1])
  ctx.stroke()
  nodes.forEach(([nx, ny, done], k) => {
    ctx.beginPath()
    ctx.arc(nx, ny, (k === 2 ? 3.2 : 2.3) * u, 0, Math.PI * 2)
    ctx.fillStyle = done ? '#6ccbff' : k === 2 ? `rgba(255, 209, 102, ${0.65 + 0.35 * Math.sin(t * 4)})` : '#3a3366'
    ctx.fill()
  })
  ctx.fillStyle = PAL.cream
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(fit(ctx, label, pw - glyph - 10 * u), x + glyph, gy + 0.5)
}

/** Draws End turn with its bottom right at (right, bottom); returns its left edge. */
function endTurn(ctx: Ctx, s: Scene, t: number, right: number, bottom: number, u: number): number {
  if (s.endTurn === 'default') {
    // an unstyled browser button, exactly as the agent left it
    font(ctx, 11 * u, 400, SYSTEM)
    const label = 'End Turn'
    const bw = ctx.measureText(label).width + 14 * u
    const bh = 19 * u
    const x = right - bw
    const y = bottom - bh
    roundRect(ctx, x, y, bw, bh, 2 * u)
    ctx.fillStyle = '#efefef'
    ctx.fill()
    ctx.strokeStyle = '#767676'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = '#000'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, x + bw / 2, y + bh / 2 + 0.5)
    return x
  }
  const party = s.endTurn === 'party'
  const label = party ? 'One more turn' : 'End turn'
  const fs = 12 * u
  font(ctx, fs, 800, party ? WIDE : SANS)
  const bw = ctx.measureText(label).width + 28 * u
  const bh = 27 * u
  const x = right - bw
  const y = bottom - bh - 3 * u
  ctx.save()
  const glow = party ? 0.55 + 0.45 * Math.sin(t * 3.2) : 0.6
  ctx.shadowColor = `rgba(255, 214, 102, ${glow})`
  ctx.shadowBlur = (party ? 26 : 18) * u
  // the 3D lip
  roundRect(ctx, x, y + 3 * u, bw, bh, bh / 2)
  ctx.fillStyle = '#7a5410'
  ctx.fill()
  ctx.shadowBlur = 0
  const g = ctx.createRadialGradient(x + bw / 2, y + bh * 0.3, 0, x + bw / 2, y + bh * 0.3, bw * 0.7)
  g.addColorStop(0, '#ffe38a')
  g.addColorStop(0.7, PAL.goldDeep)
  roundRect(ctx, x, y, bw, bh, bh / 2)
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = '#fff3c4'
  ctx.lineWidth = 2 * u
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = '#3b2400'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x + bw / 2, y + bh / 2 + 1)
  return x
}
