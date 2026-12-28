// Gacha Gamblor's window: the board, the drops replayed on it, and the buttons. It decides nothing. The parent spins
// the engine when asked, passes the drops back, and the view replays each fall the engine already decided, landing on
// the parent's clock so the money and the ball arrive together.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { Out } from '../../ui/audio/synth'
import { BigWinShow } from './BigWinShow'
import { bannerAt } from './banner'
import { isBig } from './bigwin'
import type { BigWin } from './bigwin'
import { BINS, FALL_SEC, JACKPOT_HALF, Y_CHUTE, Y_FLOOR, ballAt, ballPath } from './board'
import type { BallPath } from './board'
import { BALL_COLORS, SLOT_LOOK, ballSprite, ballY, geometry, glowColumn, paintPops, paintSparks, paintStatic, pegSpots, px, py, tileRect } from './draw'
import type { Geo, PegSpot, Pop, Spark } from './draw'
import * as sfx from './sound'
import type { GachaDrop, Slot, SpinCount } from './types'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/archivo/wdth-italic.css'
import './GachaView.css'

export interface GachaViewProps {
  /** Balls the parent has spun and not yet dropped from this list. Each id is replayed once, release to landing. */
  drops: readonly GachaDrop[]
  /** The big win playing now (bigwin.ts), or null. A Legendary that lands without one gets the short banner. */
  show?: BigWin | null
  /** The simulation's clock in seconds, read every frame. It may move in ticks; the view smooths it. */
  clock: () => number
  /** What one ball costs, in dollars. */
  bet: number
  /** What a ball at this bet is to the channel, in words; how much of a show it is there, 0 to 1; and its size. */
  stake?: { says: string; show: number; size: 'small' | 'fair' | 'big' | 'wasted'; title: string }
  /** The bets the player may choose from, low to high. Omit to hide the bet picker. */
  bets?: readonly number[]
  onBet?: (bet: number) => void
  /** The next bet the player cannot pick yet, and what opens it: the raise button says so. */
  nextBet?: { bet: number; needs: string }
  /** The player asks to spin. Return false when refused (no money, chute full): the button buzzes. */
  onSpin: (count: SpinCount) => boolean | void
  /** Money in hand, when the parent wants the buttons to show what can't be paid. */
  money?: number
  /** Auto-spin switched on (one ball a second); leave it out while it is not owned: no switch. */
  auto?: boolean
  onAuto?: (on: boolean) => void
  /** Auto-spin for sale, while it is not owned and the money pays for it. A click buys it; its key asks first. */
  sale?: { label: string; price: number; title: string; onBuy: () => void }
  /** The money auto-spin needs before it drops (a floor of its own, or the bet); the bet when left out. */
  autoNeeds?: number
  /**
   * A press on the board drops a ball. Default true. The desk passes its focus: a click that only brings the window
   * forward never spends (SPEC 10).
   */
  boardSpins?: boolean
  /**
   * The view takes its own keys while it has the browser's focus. Default true. The desk routes keys itself and
   * hands them over through the ref's press().
   */
  ownKeys?: boolean
  /**
   * The keys reach the view now: Spin, ×10 and Auto wear the caps of the keys that press them (play-first10: Space and
   * X appeared nowhere). Default: ownKeys. The desk passes its focus, as the inbox shows its keys only while it has
   * them.
   */
  keys?: boolean
  /**
   * What covers the view (the desk's facecam), in its pixels: the logo keeps clear of it. Null when nothing does;
   * left out, the desk's cam corner is assumed (look.md 3: the top-right 228x200 px).
   */
  cover?: Cover | null
  /** How far a big win's light reaches past the view's sides, in its pixels: to the stream's edge behind your face. */
  bleed?: { left: number; right: number }
  /** Where the sounds go. Silent without it. */
  audio?: Out | null
}

/** What a parent that routes keys itself can do: press() a key as the board would take it; true if it was used. */
export interface GachaViewHandle {
  press(key: string): boolean
}

type Size = 'compact' | 'normal' | 'large'

/** A box in the view's pixels. */
export interface Cover {
  x: number
  y: number
  w: number
  h: number
}

/** The logo's largest type size by layout, and its width per pixel of type: on one line, and as "Gacha / Gamblor". */
const LOGO_PX: Record<Size, number> = { compact: 18, normal: 26, large: 44 }
const LOGO_WIDTH = 9.8
const LOGO_STACKED_WIDTH = 5.6
/** The desk's cam corner (look.md 3): where the facecam sits over a window when nobody says otherwise. */
const CAM = { w: 228, h: 200 }
/** The cover as given, or the desk's cam corner when the parent says nothing. */
const coverOf = (w: number, cover: Cover | null | undefined): Cover | null =>
  cover === undefined ? { x: w - CAM.w, y: 0, w: CAM.w, h: CAM.h } : cover

/** How far down the logo reaches: a cover lower than this leaves it alone. */
const LOGO_ROW = 70

/** The least width with the bet, `buttons` buttons and their keys whole in one row; under it the bet has a row of its own. */
const ROW_OF: Record<number, number> = { 2: 440, 3: 520 }

/**
 * The layout for a view this size: compact under 4 desk rows, large from 5x6 cells (look.md 4). The logo sits left
 * and ends before whatever covers the top of the view (the facecam), going onto two lines when one would not read.
 */
function layoutFor(w: number, h: number, buttons: number, cover: Cover | null | undefined): { size: Size; logo: number; stack: boolean } {
  const size: Size = h < 360 || w < ROW_OF[buttons]! ? 'compact' : w >= 560 && h >= 560 ? 'large' : 'normal'
  const pad = size === 'large' ? 26 : 12
  const cv = coverOf(w, cover)
  const room = cv && cv.y < LOGO_ROW && cv.x > pad ? cv.x - pad - 8 : w - 2 * pad
  const cap = LOGO_PX[size]
  if (room / LOGO_WIDTH >= LOGO_PX.compact) return { size, logo: Math.min(cap, room / LOGO_WIDTH), stack: false }
  return { size, logo: Math.max(14, Math.min(cap, room / LOGO_STACKED_WIDTH)), stack: true }
}

/** How long the question stands whether A, one key among many, meant to spend that much. */
const ASK_MS = 4000

/** Seconds the board must sit empty before it starts inviting a click. */
const INVITE_AFTER = 2.5
const SINK_SEC = 0.28

const money = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

interface Live {
  drop: GachaDrop
  path: BallPath
  color: number
  /** Seconds after release at the last frame. */
  lastT: number
  landedAt: number | null
}

interface Scene {
  geo: Geo | null
  layer: HTMLCanvasElement | null
  sprites: HTMLCanvasElement[]
  pegs: PegSpot[]
  live: Map<number, Live>
  done: Set<number>
  glow: Map<string, { at: number; color: string }>
  binHit: ({ at: number } | undefined)[]
  rimHit: { at: number; side: number } | null
  sparks: Spark[]
  pops: Pop[]
  /** The view's clock: the parent's, smoothed between its ticks. */
  t: number
  perf: number
  /** Real seconds when the board last held a ball. */
  busyAt: number
  /** The board sits empty and invites a press. */
  inviting: boolean
}

function newScene(): Scene {
  return { geo: null, layer: null, sprites: [], pegs: [], live: new Map(), done: new Set(), glow: new Map(), binHit: [], rimHit: null, sparks: [], pops: [], t: NaN, perf: 0, busyAt: 0, inviting: false }
}

export const GachaView = forwardRef<GachaViewHandle, GachaViewProps>(function GachaView(props, ref) {
  const { bet, bets, stake, auto, money: wallet, boardSpins = true, ownKeys = true } = props
  const caps = props.keys ?? ownKeys
  const rootRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const spinRef = useRef<HTMLButtonElement>(null)
  const tenRef = useRef<HTMLButtonElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props
  const sceneRef = useRef<Scene>(newScene())
  // Whether a press on the board spins is read as it stood when the press began: the desk focuses the window on that
  // same press, and React may draw the new focus before the board hears it. A window capture runs before either.
  const armedRef = useRef(boardSpins)
  useEffect(() => {
    const note = () => void (armedRef.current = propsRef.current.boardSpins !== false)
    window.addEventListener('pointerdown', note, { capture: true })
    return () => window.removeEventListener('pointerdown', note, { capture: true })
  }, [])
  const shakeBoard = useCallback((px: number, ms: number) => {
    if (reducedMotion()) return
    const k = (f: number) => `translate(${(Math.sin(f * 37) * px).toFixed(1)}px, ${(Math.cos(f * 23) * px * 0.6).toFixed(1)}px)`
    boardRef.current?.animate([k(1), k(2), k(3), k(4), 'none'].map((transform) => ({ transform })), { duration: ms, easing: 'ease-out' })
  }, [])
  const show = props.show ?? null
  const sceneNow = useCallback(() => sceneRef.current.t, [])
  /** The middle of the tile the big win landed in, in the view's pixels. */
  const winBin = useCallback(() => {
    const g = sceneRef.current.geo
    const w = propsRef.current.show
    const board = boardRef.current
    if (!g || !w || !board) return null
    const r = tileRect(g, ballPath({ pathId: w.pathId, slot: w.slot, nearMiss: false }).bin)
    return { x: board.offsetLeft + r.x + r.w / 2, y: board.offsetTop + r.y + r.h / 2 }
  }, [])
  const [box, setBox] = useState({ w: 520, h: 620 })
  const { size, logo, stack } = layoutFor(box.w, box.h, auto !== undefined || props.sale ? 3 : 2, props.cover)
  const [idle, setIdle] = useState(false)
  const [banner, setBanner] = useState<{ id: number; amount: number } | null>(null)
  const [lastPull, setLastPull] = useState<{ slot: Slot; payout: number } | null>(null)
  const [refusal, setRefusal] = useState<{ id: number; count: SpinCount; text: string } | null>(null)
  const [buying, setBuying] = useState(false)

  // The window's size picks the layout: compact under 4 desk rows, large when the window could fill the frame.
  useEffect(() => {
    const el = rootRef.current!
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e!.contentRect
      setBox({ w, h })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // The canvas follows the board's box; the static layer and ball sprites are redrawn for each size.
  useEffect(() => {
    const board = boardRef.current!
    const canvas = canvasRef.current!
    const scene = sceneRef.current
    const rebuild = () => {
      const { width: w, height: h } = board.getBoundingClientRect()
      if (w < 10 || h < 10) return
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const g = geometry(w, h, dpr)
      const layer = document.createElement('canvas')
      layer.width = canvas.width
      layer.height = canvas.height
      const c = layer.getContext('2d')!
      c.scale(dpr, dpr)
      paintStatic(c, g)
      scene.geo = g
      scene.layer = layer
      scene.pegs = pegSpots(g)
      scene.sprites = BALL_COLORS.map((col) => ballSprite(g, col))
      // A canvas that changes size is blank, and this frame has been drawn already: draw it again.
      draw(canvas.getContext('2d')!, g, scene)
    }
    const ro = new ResizeObserver(rebuild)
    ro.observe(board)
    // The labels on the prize tiles are drawn with the font, so draw again once it has loaded.
    void document.fonts?.ready.then(rebuild)
    document.fonts?.addEventListener('loadingdone', rebuild)
    return () => {
      ro.disconnect()
      document.fonts?.removeEventListener('loadingdone', rebuild)
    }
  }, [])

  // The frame loop: replay the drops, fire their contacts, draw.
  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const scene = sceneRef.current
    const still = reducedMotion()
    let raf = 0
    let wasIdle = false

    const sound = (fn: (o: Out, t: number) => void) => {
      const o = propsRef.current.audio
      if (o && o.ctx.state === 'running') fn(o, o.ctx.currentTime + 0.005)
    }
    const shake = shakeBoard

    const land = (lv: Live, g: Geo, now: number) => {
      const d = lv.drop
      const look = SLOT_LOOK[d.slot]
      const tile = tileRect(g, lv.path.bin)
      const x = tile.x + tile.w / 2
      const pan = (BINS[lv.path.bin]!.left + 0.5) / 5
      scene.binHit[lv.path.bin] = { at: now }
      const scale = Math.max(0.75, Math.min(1.35, g.ux / 48))
      const popSize = { common: 12, rare: 16, epic: 21, legendary: 26, jackpot: 32 }[d.slot] * scale
      const n = { common: 5, rare: 12, epic: 26, legendary: 60, jackpot: 170 }[d.slot]
      const big = isBig(d.slot)
      const show = propsRef.current.show?.id === d.id
      // A big win's amount is in its banner. Quick wins in one bin add up in one rising number instead of stacking.
      const recent = big ? undefined : scene.pops.find((p) => p.bin === lv.path.bin && now - p.born < 0.45)
      if (recent) {
        recent.amount += d.payout
        recent.text = `+${money(recent.amount)}`
        recent.born = now - 0.08
        recent.size = Math.max(recent.size, popSize)
      } else if (!big) {
        const color = d.slot === 'common' ? '#c9ffe4' : look.fill
        scene.pops.push({ bin: lv.path.bin, amount: d.payout, x, y: tile.y, text: `+${money(d.payout)}`, color, size: popSize, born: now })
      }
      const confetti = ['#ff4fa3', '#ffd15c', '#5fd8ff', '#5cf0a8', '#a98bff', '#fff7d1']
      for (let i = 0; i < (still ? Math.ceil(n / 3) : n); i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * (big ? 2.4 : 1.6)
        const v = (big ? 220 + Math.random() * 380 : 90 + Math.random() * 160) * scale
        scene.sparks.push({
          x: x + (Math.random() - 0.5) * tile.w,
          y: tile.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          born: now,
          life: big ? 1.2 + Math.random() * 1.1 : 0.45 + Math.random() * 0.4,
          size: (big ? 3 + Math.random() * 3 : 1.6 + Math.random() * 1.8) * scale,
          color: big ? confetti[i % confetti.length]! : look.glow,
          flat: big && i % 3 !== 0,
          spin: (Math.random() - 0.5) * 18,
        })
      }
      if (!show) sound((o, t) => sfx.landing(o, t, d.slot, pan)) // the show brings its own
      if (d.slot !== 'common') setLastPull({ slot: d.slot, payout: d.payout })
      if (big) {
        if (!show) setBanner({ id: d.id, amount: d.payout })
        shake(d.slot === 'jackpot' ? 9 : 5, d.slot === 'jackpot' ? 700 : 420)
      } else if (d.slot === 'epic') shake(2, 220)
    }

    const contact = (lv: Live, key: BallPath['keys'][number], now: number, g: Geo) => {
      const pan = key.x / 5
      if (key.at === 'peg') {
        scene.glow.set(`${key.row}:${key.x}`, { at: now, color: BALL_COLORS[lv.color]![1] })
        sound((o, t) => sfx.peg(o, t, key.row, pan))
      } else if (key.at === 'rim') {
        scene.rimHit = { at: now, side: Math.sign(key.x) }
        scene.pops.push({ bin: -1, amount: 0, x: px(g, 0), y: py(g, Y_FLOOR) - g.tileH, text: 'So close', color: '#ffc6ef', size: 14 * Math.max(0.8, Math.min(1.3, g.ux / 48)), born: now })
        sound((o, t) => sfx.nearMiss(o, t, pan))
        shake(2, 200)
      } else if (key.at === 'floor') {
        lv.landedAt = now
        land(lv, g, now)
      }
    }

    const frame = (perf: number) => {
      raf = requestAnimationFrame(frame)
      const p = propsRef.current
      const g = scene.geo
      const real = perf / 1000
      const target = p.clock()
      const dt = scene.perf === 0 ? 0 : Math.min(0.25, (perf - scene.perf) / 1000)
      scene.perf = perf
      scene.t = Number.isNaN(scene.t) ? target : Math.max(target - 0.12, Math.min(target + 0.1, scene.t + dt))
      const now = scene.t

      // New drops join the board. One already long gone (the window was closed) is not replayed.
      for (const d of p.drops) {
        if (scene.live.has(d.id) || scene.done.has(d.id)) continue
        const t = now - d.releaseAt
        if (t > FALL_SEC + SINK_SEC) {
          scene.done.add(d.id)
          continue
        }
        // A fresh drop plays from its release; one caught mid-fall (the window just opened) plays on from where it is.
        const lastT = t < 0.3 ? Math.min(t, -1e-6) : t
        scene.live.set(d.id, { drop: d, path: ballPath(d), color: d.pathId % BALL_COLORS.length, lastT, landedAt: null })
      }
      // Forget finished ids the parent has dropped too, so a new run's ids (from 1 again) are never mistaken for them.
      if (scene.done.size > 0) {
        const ids = new Set(p.drops.map((d) => d.id))
        for (const id of scene.done) if (!ids.has(id)) scene.done.delete(id)
      }

      if (g) {
        for (const [id, lv] of scene.live) {
          // A big one waits at the floor for the parent to bank it (a tick at most): only then is it known whether it
          // starts a show.
          const held = isBig(lv.drop.slot) && lv.landedAt === null && p.drops.some((d) => d.id === id)
          const t = Math.min(now - lv.drop.releaseAt, held ? FALL_SEC - 1e-4 : Infinity)
          if (lv.lastT < 0 && t >= 0) sound((o, at) => sfx.release(o, at))
          for (const key of lv.path.keys) if (key.t > lv.lastT && key.t <= t && t - key.t < 0.4) contact(lv, key, now - (t - key.t), g)
          lv.lastT = Math.max(lv.lastT, t)
          if (t > FALL_SEC + SINK_SEC) {
            scene.live.delete(id)
            scene.done.add(id)
          }
        }
      }
      if (scene.live.size > 0) scene.busyAt = real
      const nowIdle = scene.live.size === 0 && real - scene.busyAt > INVITE_AFTER
      if (nowIdle !== wasIdle) {
        wasIdle = nowIdle
        setIdle(nowIdle)
      }

      scene.inviting = nowIdle && !still
      if (g) draw(ctx, g, scene)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [shakeBoard])

  const ask = (count: SpinCount) => {
    const accepted = propsRef.current.onSpin(count) !== false
    const btn = count === 10 ? tenRef.current : spinRef.current
    // A press may be the gesture that wakes the audio: resume it, and what is scheduled now plays as it starts.
    const o = propsRef.current.audio?.ctx.state === 'closed' ? null : propsRef.current.audio
    if (o?.ctx.state === 'suspended') void (o.ctx as AudioContext).resume?.()
    if (accepted) {
      if (o) sfx.coin(o, o.ctx.currentTime + 0.003, count === 10)
      btn?.animate([{ transform: 'translateY(3px) scale(0.97)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' })
      setRefusal(null)
    } else {
      if (o) sfx.deny(o, o.ctx.currentTime + 0.003)
      if (!reducedMotion()) btn?.animate([0, -6, 5, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300 })
      const short = wallet !== undefined && wallet < bet * count
      setRefusal({ id: Date.now(), count, text: short ? `Need ${money(bet * count)}` : 'Chute full' })
    }
  }

  useEffect(() => {
    if (!refusal) return
    const id = setTimeout(() => setRefusal(null), 1400)
    return () => clearTimeout(id)
  }, [refusal])
  useEffect(() => {
    if (!buying) return
    const id = setTimeout(() => setBuying(false), ASK_MS)
    return () => clearTimeout(id)
  }, [buying])
  useEffect(() => {
    if (!banner) return
    const id = setTimeout(() => setBanner(null), 2300)
    return () => clearTimeout(id)
  }, [banner])
  // The banner keeps clear of the cover (banner.ts), measured in layout pixels: the desk may scale the whole view.
  const bannerRef = useRef<HTMLDivElement>(null)
  const cv = coverOf(box.w, props.cover)
  useLayoutEffect(() => {
    const el = bannerRef.current
    const root = rootRef.current
    const board = boardRef.current
    if (!el || !root || !board || show) return // under a show it has a place of its own (.gg-banner-under)
    let x = 0
    let y = 0
    for (let n: HTMLElement | null = board; n && n !== root; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft
      y += n.offsetTop
    }
    el.style.removeProperty('--gg-fit') // measured at its full size
    const at = bannerAt({ x, y, w: board.clientWidth, h: board.clientHeight }, cv, el.offsetWidth, el.offsetHeight)
    el.style.left = at ? `${at.x}px` : ''
    el.style.top = at ? `${at.y}px` : ''
    if (at && at.fit < 1) el.style.setProperty('--gg-fit', at.fit.toFixed(3))
  }, [banner, show, box.w, box.h, cv?.x, cv?.y, cv?.w, cv?.h])

  const stepBet = (dir: 1 | -1) => {
    if (!bets || !props.onBet) return
    const i = Math.max(0, bets.indexOf(bet))
    const next = bets[Math.max(0, Math.min(bets.length - 1, i + dir))]!
    if (next !== bet) props.onBet(next)
  }
  // A press acts at once, as an arcade button does, and never takes the keyboard from the window you are typing in.
  const press = (fn: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      fn()
    },
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) fn()
    },
  })
  /** Space spins, X spins ×10, A switches auto-spin or, pressed twice, buys it, [ and ] step the bet. */
  const pressKey = (k: string): boolean => {
    if (k === ' ') ask(1)
    else if (k === 'x' || k === 'X') ask(10)
    else if ((k === 'a' || k === 'A') && auto !== undefined) props.onAuto?.(!auto)
    else if ((k === 'a' || k === 'A') && props.sale) {
      setBuying(!buying)
      if (buying) props.sale.onBuy()
    }
    else if (k === '[' || k === ']') stepBet(k === ']' ? 1 : -1)
    else return false
    return true
  }
  const pressRef = useRef(pressKey)
  pressRef.current = pressKey
  useImperativeHandle(ref, () => ({ press: (k) => pressRef.current(k) }), [])
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return
    if (pressKey(e.key)) e.preventDefault()
  }

  const short = (count: number) => wallet !== undefined && wallet < bet * count
  const betIndex = bets ? bets.indexOf(bet) : -1
  // Auto-spin is on and the money is under what it needs: it waits, and says what for (verify:gacha:r1).
  const autoNeeds = props.autoNeeds ?? bet
  const starved = auto === true && wallet !== undefined && wallet < autoNeeds
  const invite = starved
    ? `Auto-spin waits for ${money(autoNeeds)}`
    : boardSpins
      ? caps
        ? 'Space drops a ball'
        : 'Click to drop a ball'
      : 'Click to play'

  return (
    <div
      ref={rootRef}
      className={`gg gg-${size}`}
      tabIndex={ownKeys ? 0 : undefined}
      onKeyDown={ownKeys ? onKey : undefined}
      data-idle={idle}
      data-show={show !== null || undefined}
      aria-label="Gacha Gamblor"
    >
      <div className="gg-head">
        <div className="gg-logo" style={{ fontSize: Math.round(logo) }}>
          {stack ? (
            <>
              Gacha
              <br />
              Gamblor
            </>
          ) : (
            'Gacha Gamblor'
          )}
          <small>Spin to win</small>
        </div>
      </div>
      <div className="gg-board" ref={boardRef} {...press(() => armedRef.current && ask(1))}>
        <canvas ref={canvasRef} aria-hidden="true" />
        {idle && !banner && !show && (
          <div className="gg-invite" aria-hidden="true">
            {invite}
          </div>
        )}
        {size === 'large' && lastPull && (
          <div className="gg-last" style={{ '--slot': SLOT_LOOK[lastPull.slot].fill } as React.CSSProperties}>
            <i>{SLOT_LOOK[lastPull.slot].label}</i>
            <span>Last pull</span>
            <b>{SLOT_LOOK[lastPull.slot].name}</b>
            <em>+{money(lastPull.payout)}</em>
          </div>
        )}
        {show && (
          <>
            <BigWinShow key={show.id} win={show} now={sceneNow} cover={cv} bleed={props.bleed} from={winBin} audio={props.audio} still={reducedMotion()} onSlam={shakeBoard} />
            <p className="gg-said" role="status">
              {SLOT_LOOK[show.slot].name}: {money(show.amount)}
            </p>
          </>
        )}
        {banner && (
          <div key={banner.id} ref={bannerRef} className={`gg-banner${show ? ' gg-banner-under' : ''}`} role="status">
            <b>Legendary!</b>
            <span>+{money(banner.amount)}</span>
          </div>
        )}
      </div>
      <div className="gg-ctl">
        {bets && bets.length > 1 && (
          <div className={`gg-bet${stake ? ` gg-stake-${stake.size}` : ''}`} aria-label="Bet" title={stake?.title}>
            {stake && <i className="gg-show" style={{ width: `${Math.max(4, stake.show * 100)}%` }} />}
            <button className="gg-step" aria-label="Lower bet" disabled={betIndex <= 0} {...press(() => stepBet(-1))}>
              ‹{caps && <kbd className="gg-cap">[</kbd>}
            </button>
            <span>
              {money(bet)}
              <small>{stake?.says ?? 'Bet'}</small>
            </span>
            <button
              className="gg-step"
              aria-label="Raise bet"
              title={betIndex >= bets.length - 1 && props.nextBet ? `${money(props.nextBet.bet)} opens at ${props.nextBet.needs}` : undefined}
              disabled={betIndex >= bets.length - 1}
              {...press(() => stepBet(1))}
            >
              {caps && <kbd className="gg-cap">]</kbd>}›
            </button>
          </div>
        )}
        <button ref={spinRef} className={`gg-spin${short(1) ? ' gg-short' : ''}`} {...press(() => ask(1))}>
          Spin <small>{refusal?.count === 1 ? refusal.text : money(bet)}</small>
          {caps && <kbd className="gg-cap">Space</kbd>}
        </button>
        <button ref={tenRef} className={`gg-ten${short(10) ? ' gg-short' : ''}`} aria-label={`Spin ten times for ${money(bet * 10)}`} {...press(() => ask(10))}>
          ×10 {size !== 'compact' && <small>{refusal?.count === 10 ? refusal.text : money(bet * 10)}</small>}
          {caps && <kbd className="gg-cap">X</kbd>}
        </button>
        {props.sale && (
          <button className={`gg-auto gg-buy${buying ? ' gg-on' : ''}`} title={props.sale.title} {...press(props.sale.onBuy)}>
            <span>
              {buying ? 'Buy it?' : props.sale.label}
              <small>{money(props.sale.price)}</small>
            </span>
            {caps && <kbd className="gg-cap">A</kbd>}
          </button>
        )}
        {auto !== undefined && (
          <button className={`gg-auto${auto ? ' gg-on' : ''}${starved ? ' gg-short' : ''}`} aria-pressed={auto} {...press(() => props.onAuto?.(!auto))}>
            Auto{auto && <small>{starved ? `Need ${money(autoNeeds)}` : '1/s'}</small>}
            {caps && <kbd className="gg-cap">A</kbd>}
          </button>
        )}
      </div>
    </div>
  )
})

/** One frame: the static board, then what moves on it. */
function draw(c: CanvasRenderingContext2D, g: Geo, s: Scene): void {
  const now = s.t
  const real = s.perf / 1000
  const invite = s.inviting
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  c.drawImage(s.layer!, 0, 0)
  c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0)
  c.globalCompositeOperation = 'lighter'

  // The idle board runs a slow wave down its pegs, an arcade cabinet's attract mode.
  if (invite) {
    for (const p of s.pegs) {
      if (p.rail) continue
      const b = Math.max(0, Math.sin(p.row * 0.55 - real * 2.4 + p.x * 0.15)) ** 6
      if (b < 0.02) continue
      c.fillStyle = `rgba(255, 150, 230, ${0.55 * b})`
      c.beginPath()
      c.arc(p.px, p.py, g.pegR * (1.6 + 1.6 * b), 0, Math.PI * 2)
      c.fill()
    }
  }

  // Pegs a ball just struck flash in its colour.
  for (const [k, gl] of s.glow) {
    const age = now - gl.at
    if (age > 0.32 || age < 0) {
      if (age > 0.32) s.glow.delete(k)
      continue
    }
    const f = 1 - age / 0.32
    const [row, x] = k.split(':').map(Number) as [number, number]
    const cx = px(g, x)
    const cy = py(g, row + 1)
    const gr = c.createRadialGradient(cx, cy, 0, cx, cy, g.pegR * 4.5)
    gr.addColorStop(0, gl.color)
    gr.addColorStop(1, 'rgba(0, 0, 0, 0)')
    c.globalAlpha = 0.9 * f
    c.fillStyle = gr
    c.beginPath()
    c.arc(cx, cy, g.pegR * 4.5, 0, Math.PI * 2)
    c.fill()
    c.globalAlpha = 1
  }

  // A bin that just paid lights a column above its tile.
  s.binHit.forEach((hit, i) => {
    if (!hit) return
    const slot = BINS[i]!.slot
    const life = slot === 'jackpot' ? 1.8 : slot === 'legendary' ? 1.2 : slot === 'common' ? 0.35 : 0.6
    const age = now - hit.at
    if (age < 0 || age > life) return
    const f = 1 - age / life
    const r = tileRect(g, i)
    const reach = slot === 'common' ? g.vy * 1.4 : slot === 'rare' ? g.vy * 2.6 : slot === 'epic' ? g.vy * 4.5 : g.h * 0.95
    c.globalAlpha = (slot === 'common' ? 0.5 : 0.85) * f
    glowColumn(c, r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w * 1.5, g.ux * 1.2), reach, SLOT_LOOK[slot].glow)
    c.globalAlpha = 0.9 * f
    c.strokeStyle = '#ffffff'
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2, 6)
    c.stroke()
    c.globalAlpha = 1
  })

  if (s.rimHit) {
    const age = now - s.rimHit.at
    if (age >= 0 && age < 0.7) {
      const f = 1 - age / 0.7
      for (const side of [-1, 1]) {
        const x = px(g, side * JACKPOT_HALF)
        const gr = c.createRadialGradient(x, g.rim, 0, x, g.rim, g.pegR * 6)
        gr.addColorStop(0, '#fff6b0')
        gr.addColorStop(1, 'rgba(0, 0, 0, 0)')
        c.globalAlpha = (side === s.rimHit.side ? 1 : 0.45) * f
        c.fillStyle = gr
        c.beginPath()
        c.arc(x, g.rim, g.pegR * 6, 0, Math.PI * 2)
        c.fill()
      }
      c.globalAlpha = 1
    }
  }

  // Balls: a waiting one in the chute when the board is free, then each fall with its trail.
  let queued = 0
  let chuteBusy = false
  for (const lv of s.live.values()) {
    const t = now - lv.drop.releaseAt
    if (t < 0) queued++
    if (t < 0.25) chuteBusy = true
  }
  if (!chuteBusy) {
    const bob = invite ? Math.sin(real * 3.2) * g.ballR * 0.18 : 0
    c.globalCompositeOperation = 'source-over'
    stamp(c, g, s.sprites[0]!, g.cx, ballY(g, Y_CHUTE) + bob, 1, 1, 1)
    c.globalCompositeOperation = 'lighter'
  }

  for (const lv of s.live.values()) {
    const t = now - lv.drop.releaseAt
    if (t < 0) continue
    const color = BALL_COLORS[lv.color]!
    const p = ballAt(lv.path, Math.min(t, FALL_SEC))
    let x = px(g, p.x)
    let y = ballY(g, p.y)
    let alpha = 1
    let scale = 1
    if (lv.landedAt !== null || t >= FALL_SEC) {
      // Into the prize tile.
      const k = Math.min(1, (t - FALL_SEC) / SINK_SEC)
      const r = tileRect(g, lv.path.bin)
      x = r.x + r.w / 2
      y = y + (r.y + r.h * 0.4 - y) * k
      alpha = 1 - k
      scale = 1 - 0.5 * k
    }
    // A comet tail through where it was a few hundredths of a second ago, thinning as it goes.
    if (t > 0.02 && t < FALL_SEC) {
      c.lineCap = 'round'
      c.strokeStyle = color[3]
      let prev = { x, y }
      for (let i = 1; i <= 6; i++) {
        const q = ballAt(lv.path, Math.max(0, t - i * 0.014))
        const here = { x: px(g, q.x), y: ballY(g, q.y) }
        c.globalAlpha = 0.32 * (1 - i / 7)
        c.lineWidth = g.ballR * 1.7 * (1 - i / 7.5)
        c.beginPath()
        c.moveTo(prev.x, prev.y)
        c.lineTo(here.x, here.y)
        c.stroke()
        prev = here
      }
    }
    // A soft light under the ball, then the ball itself, squashed for a moment after each strike.
    const halo = c.createRadialGradient(x, y, 0, x, y, g.ballR * 2.6)
    halo.addColorStop(0, color[3])
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
    c.globalAlpha = 0.45 * alpha
    c.fillStyle = halo
    c.beginPath()
    c.arc(x, y, g.ballR * 2.6, 0, Math.PI * 2)
    c.fill()
    const struck = p.key > 0 && p.since < 0.07 && t < FALL_SEC ? 1 - p.since / 0.07 : 0
    c.globalCompositeOperation = 'source-over'
    stamp(c, g, s.sprites[lv.color]!, x, y, (1 + 0.16 * struck) * scale, (1 - 0.14 * struck) * scale, alpha)
    c.globalCompositeOperation = 'lighter'
  }
  c.globalAlpha = 1

  if (queued > 0) {
    c.globalCompositeOperation = 'source-over'
    const text = `+${queued}`
    c.font = `800 ${Math.max(10, Math.round(g.ballR * 1.1))}px "Archivo Variable", system-ui`
    const w = c.measureText(text).width + 10
    const x = g.cx + g.ballR * 2.4
    const y = ballY(g, Y_CHUTE) - g.ballR * 0.9
    c.fillStyle = 'rgba(255, 79, 163, 0.92)'
    c.beginPath()
    c.roundRect(x, y, w, g.ballR * 1.8, g.ballR)
    c.fill()
    c.fillStyle = '#fff'
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    c.fillText(text, x + 5, y + g.ballR * 0.92)
    c.globalCompositeOperation = 'lighter'
  }

  paintSparks(c, s.sparks, now, 520 * Math.max(0.7, g.vy / 45))
  s.sparks = s.sparks.filter((sp) => now - sp.born < sp.life)
  c.globalCompositeOperation = 'source-over'
  paintPops(c, s.pops, now)
  s.pops = s.pops.filter((p) => now - p.born < 1.1)
}

function stamp(c: CanvasRenderingContext2D, g: Geo, sprite: HTMLCanvasElement, x: number, y: number, sx: number, sy: number, alpha: number): void {
  const size = sprite.width / g.dpr
  c.globalAlpha = alpha
  c.save()
  c.translate(x, y)
  c.scale(sx, sy)
  c.drawImage(sprite, -size / 2, -size / 2, size, size)
  c.restore()
  c.globalAlpha = 1
}
