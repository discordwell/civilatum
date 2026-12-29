// Gacha Gamblor's window: the board, the drops replayed on it, and the buttons. It decides nothing. The parent spins
// the engine when asked, passes the drops back, and the view replays each fall the engine already decided, landing on
// the parent's clock so the money and the ball arrive together.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Out } from '../../ui/audio/synth'
import { BigWinShow } from './BigWinShow'
import { BIG_WIN_SEC, isBig } from './bigwin'
import type { BigWin } from './bigwin'
import { BINS, FALL_SEC, JACKPOT_HALF, Y_FLOOR, ballAt, ballPath, sideOf } from './board'
import type { BallPath } from './board'
import {
  BALL_COLORS, SLOT_LOOK, ballSprite, ballY, falling, geometry, glowColumn, makeProps, paintCoins, paintCups, paintLastPegs, paintPops, paintSign,
  paintSparks, paintStatic, pegSpots, popLife, px, py, signBox, spit, tileRect,
} from './draw'
import type { Coin, Geo, Hit, PegSpot, Pop, Props, Spark } from './draw'
import { paintClosing } from './duel/closing'
import { paintHalves, paintRow } from './duel/glass'
import { answer, guiseNow, newDuelScene, stepDuel, takeCall } from './duel/scene'
import type { DuelNow, DuelScene } from './duel/scene'
import { CLOSING } from './duel/times'
import type { Guise } from './duel/dress'
import { reads } from './engine'
import { answered, drawHost, knockBy, landed, newHost, spat, stepHost } from './host'
import type { Host, Watched } from './host'
import { HIRE_SEC, SHELF, TRIED, hiring, paintLever, paintSpot } from './lever'
import type { Hand } from './lever'
import * as sfx from './sound'
import type { GachaDrop, Side, Slot, SpinCount } from './types'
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
  /** Left or right (duel/): what he knows of the next ball, and how it stands between him and the player. Without it nobody calls. */
  duel?: DuelNow
  /** The player says where the next ball goes, and it drops. Return false when refused. */
  onCall?: (side: Side) => boolean | void
  /** The two arrows stand beside his face. */
  arrows?: boolean
  /** Something stuck over the word on the Spin button. */
  label?: ReactNode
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
   * A press on a half of the board calls it and drops a ball. Default true. The desk passes its focus: a click that only brings the window
   * forward never spends (SPEC 10).
   */
  boardSpins?: boolean
  /**
   * The view takes its own keys while it has the browser's focus. Default true. The desk routes keys itself and
   * hands them over through the ref's press().
   */
  ownKeys?: boolean
  /**
   * The keys reach the view now: its buttons wear the caps of the keys that press them where there is room (play-first10:
   * Space and X appeared nowhere). Default: ownKeys. The desk passes its focus, as the inbox shows its keys only while it
   * has them.
   */
  keys?: boolean
  /** How far what is larger than the board may reach past the view's sides, in pixels: the desk lends it the strip behind the face. */
  beyond?: { left: number; right: number }
  /** Where the sounds go. Silent without it. */
  audio?: Out | null
}

/** What a parent that routes keys itself can do: press() a key as the board would take it; true if it was used. */
export interface GachaViewHandle {
  press(key: string): boolean
}

type Size = 'compact' | 'normal' | 'large'

/** The least width that holds all the buttons in one row with their keys on them. Narrower, the bet has a row of its own. */
const ONE_ROW = 520

/** The layout for a view this size. */
const sizeOf = (w: number, h: number): Size => (h < 360 || w < ONE_ROW ? 'compact' : w >= 640 && h >= 480 ? 'large' : 'normal')

/** "Gamblor" is this wide for its size, in the logo's widest letters and its narrowest. */
const NAME_WIDE = 5.5
const NAME_NARROW = 4.1
const LETTERS = 7

/** The logo either side of his head: its type size, and whether its letters are the narrow ones. */
function logoBy(w: number, face: Geo['face']): { px: number; narrow: boolean } {
  const room = w / 2 - face.r * 1.16 - 10
  const wide = room / NAME_WIDE
  return wide >= 20 ? { px: Math.min(50, wide), narrow: false } : { px: Math.max(12, room / NAME_NARROW), narrow: true }
}

/** Buttons this wide have room for the price of ten, besides their keys. */
const priced = (w: number, size: Size): boolean => size !== 'compact' && w >= (size === 'large' ? 760 : 560)

/** How long the question stands whether A, one key among many, meant to spend that much. */
const ASK_MS = 4000

/** Seconds the board must sit empty before its lights start to run. */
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
  props: Props | null
  pegs: PegSpot[]
  live: Map<number, Live>
  done: Set<number>
  glow: Map<string, { at: number; color: string }>
  binHit: (Hit | undefined)[]
  rimHit: { at: number; side: number } | null
  sparks: Spark[]
  coins: Coin[]
  pops: Pop[]
  host: Host | null
  /** When Claude, bought while this was open, comes up; and whether his tune is still to play. */
  hiredAt: number
  tune: boolean
  /** The last of his knocks that was heard, in seconds without a ball. */
  knocked: number
  /** The view's clock: the parent's, smoothed between its ticks. */
  t: number
  perf: number
  /** Real seconds when the board last held a ball. */
  busyAt: number
  duel: DuelScene
  /** Which of the closing's sounds have been played, by the second they are for. */
  rang: number
  beat: number
}

function newScene(): Scene {
  return { geo: null, layer: null, sprites: [], props: null, pegs: [], live: new Map(), done: new Set(), glow: new Map(), binHit: [], rimHit: null, sparks: [], coins: [], pops: [], host: null, hiredAt: -Infinity, tune: false, knocked: 0, t: NaN, perf: 0, busyAt: 0, duel: newDuelScene(), rang: 99, beat: 0 }
}

/** Your face stands beside the machine, and bored it leans over by this much of its width, right where the last button is. */
const LEAN = 0.16
const leanRoom = (beyond?: { left: number; right: number }): CSSProperties | undefined =>
  beyond && { marginLeft: Math.round(beyond.left * LEAN), marginRight: Math.round(beyond.right * LEAN) }

export const GachaView = forwardRef<GachaViewHandle, GachaViewProps>(function GachaView(props, ref) {
  const { bet, bets, stake, auto, money: wallet, boardSpins = true, ownKeys = true } = props
  const caps = props.keys ?? ownKeys
  const rootRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const spinRef = useRef<HTMLButtonElement>(null)
  const tenRef = useRef<HTMLButtonElement>(null)
  const arrowRefs = { [-1]: useRef<HTMLElement>(null), [1]: useRef<HTMLElement>(null) }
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
  const handRef = useRef<Hand>('none')
  // Claude Auto-Spin is bought: he comes to work.
  const owned = auto !== undefined
  const ownedRef = useRef(owned)
  useEffect(() => {
    const scene = sceneRef.current
    if (owned && !ownedRef.current && !Number.isNaN(scene.t)) Object.assign(scene, { hiredAt: scene.t, tune: true })
    ownedRef.current = owned
  }, [owned])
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
  const size = sizeOf(box.w, box.h)
  const [head, setHead] = useState<Geo['face'] | null>(null)
  const [idle, setIdle] = useState(false)
  const [banner, setBanner] = useState<{ id: number; amount: number } | null>(null)
  const [buying, setBuying] = useState(false)
  const [refusal, setRefusal] = useState<{ id: number; count: SpinCount; text: string } | null>(null)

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

  // The canvas follows the board's box; the static layer and ball sprites are redrawn for each size. The frame that draws
  // does it: a canvas loses its picture with its size, and an observer comes too late in a frame to draw it again.
  const sizedRef = useRef(false)
  const rebuildRef = useRef(() => {})
  useEffect(() => {
    const board = boardRef.current!
    const canvas = canvasRef.current!
    const scene = sceneRef.current
    rebuildRef.current = () => {
      sizedRef.current = true
      const { width: w, height: h } = board.getBoundingClientRect()
      if (w < 10 || h < 10) return
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      const beyond = propsRef.current.beyond ?? { left: 0, right: 0 }
      const wide = beyond.left + w + beyond.right
      canvas.width = Math.round(wide * dpr)
      canvas.height = Math.round(h * dpr)
      Object.assign(canvas.style, { left: `${-beyond.left}px`, width: `${wide}px` })
      const g = geometry(w, h, dpr, beyond)
      const layer = document.createElement('canvas')
      layer.width = Math.round(w * dpr)
      layer.height = canvas.height
      const c = layer.getContext('2d')!
      c.scale(dpr, dpr)
      paintStatic(c, g)
      scene.geo = g
      scene.layer = layer
      scene.pegs = pegSpots(g)
      scene.props = makeProps(g)
      setHead(g.face)
      scene.sprites = BALL_COLORS.map((col) => ballSprite(g, col))
    }
    const again = () => void (sizedRef.current = false)
    const ro = new ResizeObserver(again)
    ro.observe(board)
    // The labels on the cups are drawn with the font, so draw again once it has loaded.
    void document.fonts?.ready.then(again)
    document.fonts?.addEventListener('loadingdone', again)
    return () => {
      ro.disconnect()
      document.fonts?.removeEventListener('loadingdone', again)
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
      const big = isBig(d.slot)
      const show = propsRef.current.show?.id === d.id
      const { force, coins, sum } = DOWN[d.slot]
      scene.binHit[lv.path.bin] = { at: now, force }
      if (scene.host) landed(scene.host, d.slot, now)
      if (d.call) {
        const middle = d.slot === 'jackpot'
        const right = middle || sideOf(d) === d.call.side
        const was = answer(scene.duel, { side: d.call.side, right, middle }, now)
        if (scene.host) answered(scene.host, { right, read: reads(d.call.tell) === d.call.side, run: scene.duel.row.n }, now)
        if (scene.host?.feel === 'wipe') scene.duel.dress.wipedAt = now
        sound((o, t) => (right ? sfx.right(o, t, was + 1) : sfx.wrong(o, t, was)))
        if (!still && (right ? was + 1 >= 3 : was >= 3)) shake(right ? 2 + 0.4 * was : 5, right ? 200 : 380)
      }
      if (!show) scene.coins.push(...spit(g, lv.path.bin, still ? Math.ceil(coins / 3) : coins, now))
      // The sum is as large as it is worth: by what the cup pays, and a little by the bet.
      const popSize = Math.max(13, sum * Math.max(0.85, Math.min(1.3, g.ux / 42)) * (0.86 + 0.07 * Math.log10(Math.max(1, d.bet / 5))))
      // A big win's amount is in its banner. Quick wins in one bin add up in one rising number instead of stacking.
      const recent = big ? undefined : scene.pops.find((p) => p.bin === lv.path.bin && now - p.born < 0.45)
      if (recent) {
        recent.amount += d.payout
        recent.text = `+${money(recent.amount)}`
        recent.born = now - 0.08
        recent.size = Math.max(recent.size, popSize)
      } else if (!big) {
        const color = d.slot === 'common' ? '#c9ffe4' : look.fill
        const text = `+${money(d.payout)}`
        // Beside the Jackpot's sign, not on it.
        const sign = signBox(g)
        const clear = sign.w / 2 + 4 + text.length * popSize * 0.33
        const at = Math.abs(x - g.cx) < clear ? g.cx + Math.sign(x - g.cx) * clear : x
        scene.pops.push({ bin: lv.path.bin, amount: d.payout, x: at, y: tile.y - 4, text, color, size: popSize, born: now })
      }
      const scale = Math.max(0.75, Math.min(1.35, g.ux / 48))
      const confetti = ['#ff4fa3', '#ffd15c', '#5fd8ff', '#5cf0a8', '#a98bff', '#fff7d1']
      const n = { common: 0, rare: 6, epic: 26, legendary: 60, jackpot: 170 }[d.slot]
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
        scene.pops.push({ bin: -1, amount: 0, x: px(g, 0), y: g.rim - g.pegR, text: 'So close', color: '#ffc6ef', size: 14 * Math.max(0.8, Math.min(1.3, g.ux / 48)), born: now })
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
      if (!sizedRef.current) rebuildRef.current()
      const g = scene.geo
      const real = perf / 1000
      const target = p.clock()
      const dt = scene.perf === 0 ? 0 : Math.min(0.25, (perf - scene.perf) / 1000)
      scene.perf = perf
      scene.t = Number.isNaN(scene.t) ? target : Math.max(target - 0.12, Math.min(target + 0.1, scene.t + dt))
      const now = scene.t
      // A new day starts the clock again, and him with it.
      if (scene.host && now < scene.host.seen - 1) {
        scene.host = null
        Object.assign(scene, { hiredAt: -Infinity, tune: false })
      }
      const host = (scene.host ??= newHost(now))
      // Claude's entrance waits for a big win, and starts again after one that cut it short.
      if (p.show && now < scene.hiredAt + HIRE_SEC) Object.assign(scene, { hiredAt: p.show.at + BIG_WIN_SEC, tune: true })
      if (scene.tune && now >= scene.hiredAt) {
        scene.tune = false
        sound((o, at) => sfx.hired(o, at))
      }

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
        // Called, with a key, a press or his voice.
        if (d.call) {
          const { side } = d.call
          takeCall(scene.duel, side, Math.min(now, d.releaseAt))
          sound((o, at) => sfx.called(o, at, side))
        }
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
          if (lv.lastT < 0 && t >= 0) {
            spat(host, now)
            sound((o, at) => sfx.release(o, at))
          }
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
      const duel = p.duel ?? NOBODY
      const shutFor = duel.closedAt === null ? Infinity : now - duel.closedAt
      const claudePulls = handRef.current === 'pulls' && now >= scene.hiredAt + HIRE_SEC
      const heard = stepDuel(scene.duel, duel, {
        now,
        dt,
        busy: scene.live.size > 0 || p.drops.length > 0,
        movedTill: host.then ? host.until + 0.95 : host.until,
        pullsAt: claudePulls ? host.spatAt + 1 : null,
        away: p.show !== null && p.show !== undefined || shutFor < CLOSING.open,
      })
      for (const what of heard) sound((o, at) => sfx[what](o, at))
      // His heart, at seven and more.
      const beat = Math.floor((now * (60 + 8 * scene.duel.row.n)) / 60)
      if (beat !== scene.beat && scene.duel.row.n >= 7 && scene.duel.waitsFrom !== null) sound((o, at) => sfx.heart(o, at))
      scene.beat = beat
      for (const [at, ring] of CLOSING_SOUNDS) if (shutFor >= at && scene.rang < at && shutFor - at < 0.3) sound(ring)
      if (!still && shutFor >= CLOSING.hit && scene.rang < CLOSING.hit) shake(11, 520)
      scene.rang = shutFor
      if (nowIdle !== wasIdle) {
        wasIdle = nowIdle
        setIdle(nowIdle)
      }

      // The big win is him too: he comes back from it still beaming.
      if (p.show) Object.assign(host, { busyAt: now, feel: 'perk', until: now + 1.2 })
      // Whoever has just opened a shop is wide awake.
      if (shutFor < CLOSING.open) host.busyAt = now
      const quiet = now - host.busyAt
      const knock = knockBy(quiet)
      if (knock > scene.knocked && quiet - knock < 0.2) sound((o, at) => sfx.knock(o, at))
      scene.knocked = knock

      if (!g || !scene.layer) return
      // He is up there in the big win while it plays.
      const away = p.show ? Math.min(1, (now - p.show.at) / 0.3) * (1 - Math.max(0, (now - p.show.at - 14.4) / 0.5)) : 0
      draw(ctx, g, scene, host, now, real, {
        shutFor, invite: nowIdle && !still && scene.duel.row.n === 0, still, hand: now < scene.hiredAt ? 'none' : handRef.current, away: Math.max(0, Math.min(1, away)) })
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [shakeBoard])

  const isShut = (): boolean => {
    const { duel, clock } = propsRef.current
    return duel != null && duel.closedAt !== null && clock() - duel.closedAt < CLOSING.open
  }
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
      setRefusal({ id: Date.now(), count, text: short ? `Need ${money(bet * count)}` : isShut() ? 'Closed' : 'Chute full' })
    }
  }

  /** Left or right. Refused in silence while the last one is on its way: whoever hammers a key is not told off for it. */
  const call = (side: Side) => {
    const p = propsRef.current
    const o = p.audio?.ctx.state === 'closed' ? null : p.audio
    if (o?.ctx.state === 'suspended') void (o.ctx as AudioContext).resume?.()
    arrowRefs[side].current?.animate([{ transform: 'translateY(4px) scale(0.94)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' })
    if (!p.duel || !p.onCall) return ask(1)
    if (p.duel.open && p.onCall(side) !== false) {
      setRefusal(null)
    } else if (p.duel.open) {
      if (o) sfx.deny(o, o.ctx.currentTime + 0.003)
      const short = wallet !== undefined && wallet < bet
      setRefusal({ id: Date.now(), count: 1, text: short ? `Need ${money(bet)}` : 'Chute full' })
    }
  }

  useEffect(() => {
    if (!buying) return
    const id = setTimeout(() => setBuying(false), ASK_MS)
    return () => clearTimeout(id)
  }, [buying])
  useEffect(() => {
    if (!refusal) return
    const id = setTimeout(() => setRefusal(null), 1400)
    return () => clearTimeout(id)
  }, [refusal])
  useEffect(() => {
    if (!banner) return
    const id = setTimeout(() => setBanner(null), 2300)
    return () => clearTimeout(id)
  }, [banner])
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
  /**
   * ← and → call the next ball. Space spins, X spins ×10, A twice buys auto-spin and A then switches it, [ and ] step the bet. The first A only asks, for
   * whoever meant to type; any other key takes the question back.
   */
  const pressKey = (k: string): boolean => {
    const isA = k === 'a' || k === 'A'
    const buys = isA && props.sale !== undefined
    setBuying(buys && !buying)
    if (props.duel && (k === 'ArrowLeft' || k === 'ArrowRight')) call(k === 'ArrowLeft' ? -1 : 1)
    else if (k === ' ') ask(1)
    else if (k === 'x' || k === 'X') ask(10)
    else if (isA && auto !== undefined) props.onAuto?.(!auto)
    else if (buys) {
      if (buying) props.sale?.onBuy()
    } else if (k === '[' || k === ']') stepBet(k === ']' ? 1 : -1)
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
  handRef.current = auto === undefined ? 'none' : starved ? 'broke' : auto ? 'pulls' : 'rests'
  const logo = head && logoBy(box.w, head)
  const shut = isShut()
  const cap = (key: string) => caps && <kbd className="gg-cap">{key}</kbd>
  const refused = (count: SpinCount) => refusal?.count === count && <em>{refusal.text}</em>

  return (
    <div
      ref={rootRef}
      className={`gg gg-${size}`}
      tabIndex={ownKeys ? 0 : undefined}
      onKeyDown={ownKeys ? onKey : undefined}
      data-idle={idle && !shut}
      aria-label="Gacha Gamblor"
    >
      <div
        className="gg-board"
        ref={boardRef}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          const { left, width } = e.currentTarget.getBoundingClientRect()
          if (armedRef.current) call(e.clientX < left + width / 2 ? -1 : 1)
        }}
      >
        {logo && (
          <div
            className={`gg-logo${logo.narrow ? ' gg-logo-narrow' : ''}${show ? ' gg-logo-off' : ''}`}
            style={{ fontSize: logo.px, top: head.y - head.r * 0.3, columnGap: head.r * 2.32 }}
          >
            {SIGN[props.duel ? guiseNow(props.duel, props.clock()) : 'himself'].map((word) => (
              // The new letters have to fit where the old ones hung.
              <b key={word} style={word.length > LETTERS ? { fontSize: `${(LETTERS - 0.6) / word.length}em` } : undefined}>
                {word}
              </b>
            ))}
          </div>
        )}
        <canvas ref={canvasRef} aria-hidden="true" />
        {head &&
          props.arrows &&
          !shut &&
          ([-1, 1] as const).map((side) => (
            <kbd key={side} ref={arrowRefs[side]} className="gg-arrow" style={{ left: head.x + side * head.r * 1.4, top: head.y + head.r * 0.62, fontSize: Math.max(15, head.r * 0.3) }}>
              {side < 0 ? '←' : '→'}
            </kbd>
          ))}
        {show && (
          <>
            <BigWinShow key={show.id} win={show} now={sceneNow} cover={null} beyond={props.beyond} from={winBin} audio={props.audio} still={reducedMotion()} onSlam={shakeBoard} />
            <p className="gg-said" role="status" data-nofit>
              {SLOT_LOOK[show.slot].name}: {money(show.amount)}
            </p>
          </>
        )}
        {banner && (
          <div key={banner.id} className={`gg-banner${show ? ' gg-banner-under' : ''}`} role="status">
            <b>Legendary!</b>
            <span>+{money(banner.amount)}</span>
          </div>
        )}
      </div>
      <div className="gg-ctl" style={size === 'large' ? leanRoom(props.beyond) : undefined}>
        {bets && bets.length > 1 && (
          <div className={`gg-bet${stake ? ` gg-stake-${stake.size}` : ''}`} aria-label="Bet" title={stake?.title}>
            {stake && <i className="gg-show" style={{ width: `${Math.max(4, stake.show * 100)}%` }} />}
            <button className="gg-step" aria-label="Lower bet" disabled={betIndex <= 0} {...press(() => stepBet(-1))}>
              <b>‹</b>
              {cap('[')}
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
              <b>›</b>
              {cap(']')}
            </button>
          </div>
        )}
        <div className="gg-presses">
          <button ref={spinRef} className={`gg-spin${short(1) || shut ? ' gg-short' : ''}`} {...press(() => ask(1))}>
            <b>
              Spin
              {props.label}
            </b>
            {cap('Space')}
            {refused(1)}
          </button>
          <button ref={tenRef} className={`gg-ten${short(10) || shut ? ' gg-short' : ''}`} aria-label={`Spin ten times for ${money(bet * 10)}`} {...press(() => ask(10))}>
            <b>
              ×10 {priced(box.w, size) && <small>{money(bet * 10)}</small>}
            </b>
            {cap('X')}
            {refused(10)}
          </button>
          {props.sale && (
            <button className={`gg-auto${buying ? ' gg-on' : ''}`} title={props.sale.title} {...press(props.sale.onBuy)}>
              <b>
                {buying ? 'Buy it?' : props.sale.label}
                <small>{money(props.sale.price)}</small>
              </b>
              {cap('A')}
            </button>
          )}
          {auto !== undefined && (
            <button className={`gg-auto${auto ? ' gg-on' : ''}${starved ? ' gg-short' : ''}`} aria-pressed={auto} {...press(() => props.onAuto?.(!auto))}>
              <b>
                Auto
                {starved && <small>Need {money(autoNeeds)}</small>}
              </b>
              {!starved && cap('A')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
})

/** Nobody calls the balls here. */
const NOBODY: DuelNow = { tell: { side: 1, looks: 1, teeth: false }, ball: 0, run: 0, closed: 0, closedAt: null, open: false }

/** The sign over him. Under new management somebody has had to letter it again. */
const SIGN: Record<Guise, readonly [string, string]> = {
  himself: ['Gacha', 'Gamblor'],
  moustache: ['Gacha', 'Gomblor'],
  wig: ['Gacha', 'Gamblora'],
  bag: ['Somebody', 'Else'],
}

const CLOSING_SOUNDS: readonly (readonly [number, (o: Out, t: number) => void])[] = [
  [CLOSING.falls, (o, t) => sfx.shutter(o, t, CLOSING.hit - CLOSING.falls)],
  ...CLOSING.kicks.map((at) => [at, sfx.thud] as const),
  [CLOSING.peep[0], (o, t) => sfx.slat(o, t, true)],
  [CLOSING.peep[1], (o, t) => sfx.slat(o, t, false)],
  [CLOSING.rises, (o, t) => sfx.reopens(o, t, CLOSING.open - CLOSING.rises)],
]

/** What a landing does: how hard the cup takes it, the coins it spits, and the size of its sum. */
const DOWN: Record<Slot, { force: number; coins: number; sum: number }> = {
  common: { force: 0.1, coins: 1, sum: 14 },
  rare: { force: 0.3, coins: 3, sum: 21 },
  epic: { force: 0.65, coins: 14, sum: 36 },
  legendary: { force: 1, coins: 40, sum: 48 },
  jackpot: { force: 1, coins: 80, sum: 60 },
}

/** What Gamblor has to look at. */
function watched(g: Geo, s: Scene, now: number): Watched {
  const more = { shown: s.duel.shown, tense: s.duel.row.n >= 3, sweats: s.duel.row.n >= 7 }
  const { x, y, r } = g.face
  const claude = hiring({ now, hiredAt: s.hiredAt })
    ? { x: (g.shelf.x + SHELF.him * g.shelf.k - x) / r, y: (g.shelf.y - 24 * g.shelf.k - y) / r, liked: now > s.hiredAt + TRIED }
    : null
  let low: { x: number; y: number } | null = null
  for (const lv of s.live.values()) {
    const t = now - lv.drop.releaseAt
    if (t < 0 || t >= FALL_SEC) continue
    const p = ballAt(lv.path, t)
    if (!low || p.y > low.y) low = p
  }
  if (!low) return { ...more, ball: null, near: false, claude }
  return { ...more, claude, ball: { x: (px(g, low.x) - x) / r, y: (ballY(g, low.y) - y) / r }, near: low.y > 6 && Math.abs(low.x) < 0.56 }
}

/** One frame: the static board, then what moves on it. */
function draw(
  c: CanvasRenderingContext2D,
  g: Geo,
  s: Scene,
  host: Host,
  now: number,
  real: number,
  { invite, still, hand, away, shutFor }: { invite: boolean; still: boolean; hand: Hand; away: number; shutFor: number },
): void {
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  const left = Math.round(g.beyond.left * g.dpr)
  c.drawImage(s.layer!, left, 0)
  c.setTransform(g.dpr, 0, 0, g.dpr, left, 0)
  const watch = watched(g, s, now)
  stepHost(host, watch, now)
  const { duel } = s
  paintHalves(c, g, duel.called, now)
  paintRow(c, g, duel.row, now, still)
  paintLastPegs(c, g, s.props!, s.binHit, now)
  paintSign(c, g, now, watch.near, still)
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

  c.globalCompositeOperation = 'source-over'
  const lever = { now, spatAt: host.spatAt, hand, hiredAt: s.hiredAt, still }
  if (!hiring(lever)) paintLever(c, g, lever)
  if (away < 1) {
    c.globalAlpha = 1 - away
    drawHost(c, host, g.face, now, still, duel.dress, duel.shown)
    c.globalAlpha = 1
  }

  // Each fall with its trail. One that is down goes into its cup, behind its front, and the cup spits.
  const queued = [...s.live.values()].filter((lv) => now < lv.drop.releaseAt).length
  paintCoins(c, g, s.coins, now, true)
  for (const lv of s.live.values()) {
    const t = now - lv.drop.releaseAt
    if (t < FALL_SEC) continue
    const r = tileRect(g, lv.path.bin)
    const k = Math.min(1, (t - FALL_SEC) / SINK_SEC)
    const from = ballY(g, Y_FLOOR)
    stamp(c, g, s.sprites[lv.color]!, r.x + r.w / 2, from + (r.y + r.h * 0.7 - from) * k, 1 - 0.3 * k, 1 - 0.3 * k, 1)
  }
  paintCups(c, g, s.props!, s.binHit, now)
  c.globalCompositeOperation = 'lighter'
  for (const lv of s.live.values()) {
    const t = now - lv.drop.releaseAt
    if (t < 0 || t >= FALL_SEC) continue
    const color = BALL_COLORS[lv.color]!
    const p = ballAt(lv.path, t)
    const x = px(g, p.x)
    const y = ballY(g, p.y)
    // It comes up out of his throat.
    const scale = Math.min(1, 0.55 + t * 4.5)
    // A comet tail through where it was a few hundredths of a second ago, thinning as it goes.
    if (t > 0.02) {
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
    c.globalAlpha = 0.45
    c.fillStyle = halo
    c.beginPath()
    c.arc(x, y, g.ballR * 2.6, 0, Math.PI * 2)
    c.fill()
    const struck = p.key > 0 && p.since < 0.07 ? 1 - p.since / 0.07 : 0
    c.globalCompositeOperation = 'source-over'
    stamp(c, g, s.sprites[lv.color]!, x, y, (1 + 0.16 * struck) * scale, (1 - 0.14 * struck) * scale, 1)
    c.globalCompositeOperation = 'lighter'
  }
  c.globalAlpha = 1

  if (queued > 0) {
    c.globalCompositeOperation = 'source-over'
    const text = `+${queued}`
    c.font = `800 ${Math.max(12, Math.round(g.ballR * 1.1))}px "Archivo Variable", system-ui`
    const w = c.measureText(text).width + 10
    const x = g.face.x - g.face.r * 0.86 - w
    const y = g.face.y + g.face.r * 0.5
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
  paintCoins(c, g, s.coins, now, false)
  s.coins = s.coins.filter((k) => falling(g, k, now))
  if (hiring(lever)) {
    // Claude's first day: everything else goes dark but him, and Gamblor, who has to see this.
    paintSpot(c, g, lever)
    drawHost(c, host, g.face, now, still, duel.dress, duel.shown)
    paintLever(c, g, lever)
  }
  paintPops(c, g, s.pops, now)
  s.pops = s.pops.filter((p) => now - p.born < popLife(p))
  // Over the machine and not over the strip behind your face, which grows with the light and would hide half the words.
  if (shutFor < CLOSING.banner + 0.7) paintClosing(c, g.w, g.h, g.face.y + g.face.r * 1.06, shutFor, still)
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
