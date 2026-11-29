// Owns one preview canvas: sizing (CSS size x devicePixelRatio x the Stage's own scale), the cached terrain
// layer, tier transitions, and a 20 fps loop that sleeps while the canvas is hidden or off screen.
import { SANS, WIDE, easeInOut } from './draw'
import { paintHud, worldMinimap } from './hud'
import { paintLive } from './live'
import { sceneFor, staticKey } from './scene'
import { paintMinimap, paintTerrain } from './terrain'
import { buildWorld } from './world'
import type { World } from './world'

const FRAME_MS = 1000 / 20
const MAX_BACKING_PX = 2560 * 1600 // past this the canvas renders below device resolution; nobody can tell
const REVEAL_SEC = 1.3
const FADE_SEC = 0.45
const STILL_T = 5 // the moment drawn when motion is reduced: a diplomacy bubble is up, units mid-patrol

interface Transition { kind: 'reveal' | 'fade'; start: number }

export class PreviewRenderer {
  private readonly ctx: CanvasRenderingContext2D | null
  private world: World | null = null
  private cssW = 0
  private cssH = 0
  private k = 1
  private dpr = 1
  private layer = document.createElement('canvas')
  private prev = document.createElement('canvas')
  private minimap = document.createElement('canvas')
  private layerKey = ''
  private layerTier = -1
  private transition: Transition | null = null
  private tier = 0
  private progress = 0
  private hud = true
  private readonly born = performance.now()
  private raf = 0
  private lastDraw = -Infinity
  private docVisible = true
  private onScreen = true
  private reduced = false
  private fontsVersion = 0
  private dead = false
  private readonly cleanup: (() => void)[] = []

  constructor(private readonly canvas: HTMLCanvasElement, private readonly host: HTMLElement, tier: number, progress: number, hud: boolean) {
    this.ctx = canvas.getContext('2d')
    this.tier = tier
    this.progress = progress
    this.hud = hud
    this.docVisible = document.visibilityState !== 'hidden'

    const ro = new ResizeObserver(() => this.measure())
    ro.observe(host)
    this.cleanup.push(() => ro.disconnect())

    // the Stage scales the board with a transform, which ResizeObserver does not see
    const onResize = (): void => this.measure()
    window.addEventListener('resize', onResize)
    this.cleanup.push(() => window.removeEventListener('resize', onResize))

    const onVis = (): void => {
      this.docVisible = document.visibilityState !== 'hidden'
      this.sync()
    }
    document.addEventListener('visibilitychange', onVis)
    this.cleanup.push(() => document.removeEventListener('visibilitychange', onVis))

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver((entries) => {
        this.onScreen = entries.some((e) => e.isIntersecting)
        this.sync()
      })
      io.observe(host)
      this.cleanup.push(() => io.disconnect())
    }

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (mq) {
      this.reduced = mq.matches
      const onMq = (): void => {
        this.reduced = mq.matches
        this.sync()
        this.drawNow()
      }
      mq.addEventListener('change', onMq)
      this.cleanup.push(() => mq.removeEventListener('change', onMq))
    }

    // canvas text needs the web fonts loaded before it can use them; repaint the cached layer once they are
    if (document.fonts) {
      Promise.all([document.fonts.load(`700 12px ${SANS}`), document.fonts.load(`800 12px ${WIDE}`)])
        .then(() => {
          this.fontsVersion++
          if (!this.dead) this.drawNow()
        })
        .catch(() => {})
    }

    this.measure()
    this.sync()
  }

  setProps(tier: number, progress: number, hud: boolean): void {
    this.tier = tier
    this.progress = progress
    this.hud = hud
    if (!this.raf) this.drawNow()
  }

  destroy(): void {
    this.dead = true
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    for (const f of this.cleanup) f()
    // free the backing stores now rather than at the next GC
    for (const c of [this.layer, this.prev, this.minimap]) c.width = c.height = 0
  }

  private running(): boolean {
    return !this.reduced && this.docVisible && this.onScreen && this.cssW > 0 && this.cssH > 0
  }

  private sync(): void {
    if (this.running()) {
      if (!this.raf) this.raf = requestAnimationFrame(this.tick)
    } else if (this.raf) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    }
  }

  private readonly tick = (now: number): void => {
    this.raf = 0
    if (!this.running()) return
    this.raf = requestAnimationFrame(this.tick)
    if (now - this.lastDraw < FRAME_MS - 4) return
    this.lastDraw = now
    this.draw(now)
  }

  private drawNow(): void {
    this.draw(performance.now())
  }

  private measure(): void {
    const cssW = this.host.clientWidth
    const cssH = this.host.clientHeight
    const dpr = window.devicePixelRatio || 1
    const rect = this.host.getBoundingClientRect()
    const stageScale = cssW > 0 && rect.width > 0 ? rect.width / cssW : 1
    let k = dpr * stageScale
    if (cssW * cssH * k * k > MAX_BACKING_PX) k = Math.sqrt(MAX_BACKING_PX / (cssW * cssH))
    k = Math.max(0.5, Math.round(k * 100) / 100)
    const resized = cssW !== this.cssW || cssH !== this.cssH
    if (!resized && k === this.k) return
    this.cssW = cssW
    this.cssH = cssH
    this.k = k
    this.dpr = dpr
    if (cssW === 0 || cssH === 0) {
      this.sync()
      return
    }
    const bw = Math.round(cssW * k)
    const bh = Math.round(cssH * k)
    this.canvas.width = bw
    this.canvas.height = bh
    for (const c of [this.layer, this.prev]) {
      c.width = bw
      c.height = bh
    }
    if (resized) this.world = buildWorld(cssW, cssH)
    this.layerKey = ''
    this.transition = null
    this.sync()
    this.drawNow() // resizing cleared the canvas; refill it before the browser paints
  }

  private draw(now: number): void {
    const ctx = this.ctx
    const world = this.world
    if (!ctx || !world || this.cssW === 0) return
    if ((window.devicePixelRatio || 1) !== this.dpr) {
      this.measure()
      return
    }
    const t = this.reduced ? STILL_T : (now - this.born) / 1000
    const s = sceneFor(this.tier, this.progress)
    const key = `${staticKey(s)}|${this.fontsVersion}|${this.k}`
    if (key !== this.layerKey) {
      const hadLayer = this.layerKey !== ''
      const sameContent = hadLayer && this.layerKey.split('|').slice(0, -2).join('|') === key.split('|').slice(0, -2).join('|')
      ;[this.prev, this.layer] = [this.layer, this.prev]
      this.paintLayers(world, s)
      this.transition = hadLayer && !sameContent && !this.reduced ? { kind: s.tier !== this.layerTier ? 'reveal' : 'fade', start: t } : null
      this.layerKey = key
      this.layerTier = s.tier
    }

    ctx.setTransform(this.k, 0, 0, this.k, 0, 0)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    const { w, h } = world
    const tr = this.transition
    const v = tr ? (t - tr.start) / (tr.kind === 'reveal' ? REVEAL_SEC : FADE_SEC) : 1
    if (!tr || v >= 1) {
      this.transition = null
      ctx.drawImage(this.layer, 0, 0, w, h)
    } else if (tr.kind === 'fade') {
      ctx.drawImage(this.prev, 0, 0, w, h)
      ctx.globalAlpha = easeInOut(v)
      ctx.drawImage(this.layer, 0, 0, w, h)
      ctx.globalAlpha = 1
    } else {
      // a hot reload: the new build spreads out from the capital
      const ox = world.cx[world.capital]!
      const oy = world.cy[world.capital]!
      const radius = easeInOut(v) * Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy))
      ctx.drawImage(this.prev, 0, 0, w, h)
      ctx.save()
      ctx.beginPath()
      ctx.arc(ox, oy, radius, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(this.layer, 0, 0, w, h)
      ctx.restore()
    }

    ctx.save()
    paintLive(ctx, world, s, t, this.hud) // a backdrop (no HUD) draws no words either
    ctx.restore()
    if (this.hud || s.tier === 0) {
      ctx.save()
      paintHud(ctx, world, s, t, s.minimap === 'real' ? this.minimap : null)
      ctx.restore()
    }

    if (this.transition?.kind === 'reveal') {
      const ox = world.cx[world.capital]!
      const oy = world.cy[world.capital]!
      const radius = easeInOut(v) * Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy))
      ctx.save()
      ctx.globalAlpha = 1 - v
      ctx.beginPath()
      ctx.arc(ox, oy, Math.max(1, radius), 0, Math.PI * 2)
      ctx.strokeStyle = '#ffffff'
      ctx.shadowColor = '#b49bff'
      ctx.shadowBlur = world.R
      ctx.lineWidth = Math.max(2, world.R * 0.18)
      ctx.stroke()
      ctx.restore()
    }
  }

  private paintLayers(world: World, s: ReturnType<typeof sceneFor>): void {
    const g = this.layer.getContext('2d')
    if (g) {
      g.save()
      g.setTransform(this.k, 0, 0, this.k, 0, 0)
      g.clearRect(0, 0, world.w, world.h)
      paintTerrain(g, world, s)
      g.restore()
    }
    if (s.minimap === 'real') {
      const { w: mw, h: mh } = worldMinimap(world)
      this.minimap.width = Math.max(1, Math.round(mw * this.k))
      this.minimap.height = Math.max(1, Math.round(mh * this.k))
      const m = this.minimap.getContext('2d')
      if (m) {
        m.save()
        m.setTransform(this.k, 0, 0, this.k, 0, 0)
        paintMinimap(m, world, s, mw, mh)
        m.restore()
      }
    }
  }
}
