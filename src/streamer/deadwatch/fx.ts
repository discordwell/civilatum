// The view's effects: sparks, dust, tracers, score pop-ups, shake and flashes. They come from the engine's events and
// change nothing in the match, so they live here, beside the drawing, and may use their own loose dice.
import { cameraOf, enemyShape, fireIn, project, timeLeft, wallTopY } from './engine'
import type { DeadwatchEvent, DeadwatchState, Point3 } from './engine'

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  /** Seconds left, and the seconds it started with. */
  life: number
  max: number
  size: number
  color: string
  kind: 'spark' | 'puff' | 'chip'
  gravity: number
}

export interface Popup {
  x: number
  y: number
  text: string
  color: string
  born: number
  big: boolean
}

export interface Tracer {
  /** The player's rounds start at the gun, wherever it is drawn; the gang's start at x0, y0. */
  fromGun: boolean
  x0: number
  y0: number
  x1: number
  y1: number
  born: number
  color: string
  width: number
}

export type HitMark = 'body' | 'head' | 'kill' | 'shield'

export interface Fx {
  particles: Particle[]
  popups: Popup[]
  tracers: Tracer[]
  /** Frame units of shake, decaying. */
  shake: number
  hurtAt: number
  /** Where on screen the last hit came from, -1 left .. 1 right. */
  hurtFrom: number
  hitMark: { kind: HitMark; at: number } | null
  banner: { text: string; sub: string; at: number; color: string } | null
  /** The crosshair's spread after a shot, 0..1. */
  bloom: number
  /** Lock-on ticks already played, by enemy id and threshold. */
  ticks: Map<number, number>
  seed: number
  /** The last whole second of the round's clock seen, for the closing countdown. */
  lastSec: number | null
  /** Times the player has ducked: until it is a habit, a lock-on shows which key ducks. */
  ducks: number
}

export function createFx(): Fx {
  return {
    particles: [],
    popups: [],
    tracers: [],
    shake: 0,
    hurtAt: -99,
    hurtFrom: 0,
    hitMark: null,
    banner: null,
    bloom: 0,
    ticks: new Map(),
    seed: 1,
    lastSec: null,
    ducks: 0,
  }
}

function rnd(fx: Fx): number {
  fx.seed = (fx.seed * 16807) % 2147483647
  return (fx.seed - 1) / 2147483646
}

const PALETTE = {
  brass: ['#ffe08a', '#ffc24a', '#ff9d3d'],
  steel: ['#f4fbff', '#b9d9ff', '#7fe9ff'],
  dust: ['#bfb1d6', '#9b8bb8', '#d9cbe6'],
  red: ['#ff4b5c', '#ff8a5c', '#ffd0a0'],
}

function burst(
  fx: Fx,
  x: number,
  y: number,
  n: number,
  colors: string[],
  speed: number,
  kind: Particle['kind'],
  size: number,
  gravity = 900,
): void {
  for (let i = 0; i < n; i++) {
    const a = rnd(fx) * Math.PI * 2
    const v = speed * (0.35 + rnd(fx) * 0.9)
    const life = kind === 'puff' ? 0.35 + rnd(fx) * 0.3 : 0.18 + rnd(fx) * 0.32
    fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (kind === 'puff' ? 40 : speed * 0.3),
      life,
      max: life,
      size: size * (0.6 + rnd(fx) * 0.8),
      color: colors[Math.floor(rnd(fx) * colors.length)]!,
      kind,
      gravity: kind === 'puff' ? -60 : gravity,
    })
  }
}

function at(s: DeadwatchState, p: Point3): { x: number; y: number; s: number } {
  return project(cameraOf(s), p.x, p.y, p.z)
}

/** Turns one step's events into effects. */
export function applyEvents(fx: Fx, s: DeadwatchState, events: DeadwatchEvent[]): void {
  for (const ev of events) {
    switch (ev.type) {
      case 'shot': {
        fx.bloom = 1
        fx.shake = Math.max(fx.shake, 4)
        const h = ev.hit
        const end = h.kind === 'sky' ? { x: ev.aim.x, y: ev.aim.y } : at(s, h.at)
        fx.tracers.push({ fromGun: true, x0: 0, y0: 0, x1: end.x, y1: end.y, born: s.t, color: '#bff8ff', width: 5 })
        const head = h.kind === 'enemy' && h.part === 'head'
        if (h.kind === 'enemy') burst(fx, end.x, end.y, head ? 14 : 8, PALETTE.brass, head ? 520 : 380, 'spark', 4)
        else if (h.kind === 'shield') burst(fx, end.x, end.y, 12, PALETTE.steel, 460, 'spark', 4)
        else if (h.kind === 'cover' || h.kind === 'floor' || h.kind === 'wall') {
          const size = h.kind === 'wall' ? 30 : Math.max(6, 0.12 * at(s, h.at).s)
          burst(fx, end.x, end.y, 5, PALETTE.dust, 90, 'puff', size)
          burst(fx, end.x, end.y, 4, PALETTE.brass, 260, 'spark', 3)
        }
        if (h.kind === 'shield') fx.hitMark = { kind: 'shield', at: s.t }
        break
      }
      case 'hit':
        fx.hitMark = { kind: ev.part === 'head' ? 'head' : 'body', at: s.t }
        break
      case 'kill': {
        fx.hitMark = { kind: 'kill', at: s.t }
        const p = at(s, ev.at)
        burst(fx, p.x, p.y, 18, ev.headshot ? PALETTE.brass : PALETTE.steel, 560, 'chip', 6)
        fx.shake = Math.max(fx.shake, 9)
        fx.popups.push({
          x: p.x,
          y: p.y - 30,
          text: ev.headshot ? `UNLOCKED +${ev.points}` : `+${ev.points}`,
          color: ev.headshot ? '#ffd45e' : '#ffffff',
          born: s.t,
          big: ev.headshot,
        })
        break
      }
      case 'multikill': {
        const word = ev.count === 3 ? 'TRIPLE LOCK' : ev.count === 4 ? 'QUAD LOCK' : 'LOCKDOWN'
        fx.banner = { text: word, sub: `+${ev.points}`, at: s.t, color: '#ff4fa3' }
        // The banner carries this kill: its own pop-up would sit on top of it.
        fx.popups = fx.popups.filter((p) => p.born !== s.t)
        break
      }
      case 'enemyFire': {
        const m = at(s, ev.from)
        const tx = (m.x > 0 ? -1 : 1) * 40 + m.x * 0.15
        if (ev.hurt) {
          fx.tracers.push({ fromGun: false, x0: m.x, y0: m.y, x1: tx, y1: 520, born: s.t, color: '#ff5a4a', width: 7 })
          fx.hurtAt = s.t
          fx.hurtFrom = Math.max(-1, Math.min(1, m.x / 600))
          fx.shake = Math.max(fx.shake, 16)
        } else if (s.player.cover >= 0.5 && s.phase === 'play') {
          // Spent on the wall: sparks along its top edge, where the shot would have come over.
          const wy = wallTopY(cameraOf(s))
          const wx = m.x * 0.4
          fx.tracers.push({ fromGun: false, x0: m.x, y0: m.y, x1: wx, y1: wy, born: s.t, color: '#ff8a4a', width: 4 })
          burst(fx, wx, wy, 10, PALETTE.red, 420, 'spark', 4)
          fx.shake = Math.max(fx.shake, 5)
        }
        break
      }
      case 'death':
        // The down screen says it; a banner as well would print it twice.
        fx.banner = null
        fx.shake = 22
        break
      case 'respawn':
        fx.banner = { text: 'BACK IN', sub: '', at: s.t, color: '#4fe0d0' }
        break
      case 'spawn':
        if (ev.kind !== 'deadbolt') break
        fx.banner = { text: 'DEADBOLT', sub: 'aim over the door', at: s.t, color: '#ff9d3d' }
        break
      case 'phase':
        if (ev.phase === 'play') fx.banner = { text: 'GO', sub: '', at: s.t, color: '#4fe0d0' }
        // The results card says the round's score: the last kill's pop-up would show through it.
        if (ev.phase === 'over') fx.popups = []
        break
      case 'cover':
        if (ev.down) fx.ducks++
        break
      default:
        break
    }
  }
}

/**
 * The closing seconds: a FINAL 10 banner as the clock reaches ten, then a beat each second from five. Returns the
 * second just reached while it is five or under, for the sound; null otherwise.
 */
export function countdown(fx: Fx, s: DeadwatchState): number | null {
  const left = timeLeft(s)
  const sec = left === null || s.phase === 'over' ? null : Math.ceil(left)
  const was = fx.lastSec
  fx.lastSec = sec
  if (sec === null || was === null || sec >= was) return null
  if (sec === 10) fx.banner = { text: 'FINAL 10', sub: '', at: s.t, color: '#ffd45e' }
  return sec <= 5 ? sec : null
}

/** Lock-on ticks to play: each enemy ticks as its shot comes 1.0, 0.55 and 0.2 s away. Returns how close each is. */
export function lockTicks(fx: Fx, s: DeadwatchState): { id: number; level: number; x: number }[] {
  const out: { id: number; level: number; x: number }[] = []
  const marks = [1, 0.55, 0.2]
  const live = new Set<number>()
  for (const e of s.enemies) {
    const f = fireIn(e, s.t)
    if (f === null) continue
    live.add(e.id)
    const done = fx.ticks.get(e.id) ?? 0
    let level = done
    while (level < marks.length && f <= marks[level]!) level++
    if (level > done) {
      fx.ticks.set(e.id, level)
      out.push({ id: e.id, level, x: enemyShape(cameraOf(s), e, s.t).feet.x })
    }
  }
  for (const id of fx.ticks.keys()) if (!live.has(id)) fx.ticks.delete(id)
  return out
}

export function tickFx(fx: Fx, dt: number, now: number): void {
  for (const p of fx.particles) {
    p.life -= dt
    p.vy += p.gravity * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vx *= p.kind === 'puff' ? 0.9 : 0.985
  }
  fx.particles = fx.particles.filter((p) => p.life > 0)
  if (fx.particles.length > 400) fx.particles.splice(0, fx.particles.length - 400)
  fx.popups = fx.popups.filter((p) => now - p.born < 1.1)
  fx.tracers = fx.tracers.filter((t) => now - t.born < 0.12)
  fx.shake *= Math.exp(-dt * 14)
  fx.bloom *= Math.exp(-dt * 9)
  if (fx.banner && now - fx.banner.at > 1.4) fx.banner = null
}

