// A person's hands on Deadwatch, for the sim's bot and tests: they see what the picture shows, react, turn the view
// over a travel time and click with a miss, walk backwards from what gets close, and forget to reload. (user,
// 2026-12-19) "we could have issues where the scripted players are either like perfect aimbots or really, really,
// really bad": so a hand is never told where anyone is. What it knows of the dead is what is inside the picture, in the
// clear and not under the facecam at its last look; what is behind it, only from the warnings the HUD draws (the mark
// for one close and out of sight, the red edge a blow came from). Six of them, careless to pro. Their numbers were set
// so each plays Deadwatch as well, by the report's perf, as the hand of its name played the gallery shooter this one
// replaced (notes/build-fps-w3s.md has both tables). Seeded: a hand's match replays like any other.
import { poseOf } from '../../../deadwatch/bodies'
import { dice } from '../../../deadwatch/bot'
import { PLAYER_R, STILL, eyeOf, wrap } from '../../../deadwatch/engine'
import type { DeadwatchInput, DeadwatchState, Point3 } from '../../../deadwatch/engine'
import { createHudMemory, hudOf, toPicture } from '../../../deadwatch/hud'
import type { HudMemory } from '../../../deadwatch/hud'
import { fovFor } from '../../../deadwatch/look'
import { cellOf, inTheClear } from '../../../deadwatch/map'
import { groundOf } from '../../../deadwatch/places'

export type HandKind = 'careless' | 'ordinary' | 'good' | 'practised' | 'sharp' | 'pro'
/** Slowest to fastest. */
export const HAND_KINDS: readonly HandKind[] = ['careless', 'ordinary', 'good', 'practised', 'sharp', 'pro']

/** The picture a hand plays in: Deadwatch's window on the desk as it opens on stream, 700 x 792 px. */
const VIEW = { w: 700, h: 792 }
const FOV_Y = fovFor(VIEW.w, VIEW.h)
/** Radians of the view in a pixel at its middle. */
const PX = (2 * Math.tan(FOV_Y / 2)) / VIEW.h

export interface Aim {
  /** How far off a click lands from where the hand meant it, about one standard deviation, in radians. */
  err: number
  /** Seconds from someone showing to the hand moving to them. */
  react: number
  /** Seconds a turn of the view takes: `move` at the least, and `far` more for each radian of it. */
  move: number
  far: number
  /** How much of what will move by the click, the one aimed at and its own feet, it allows for: 0 to 1. */
  lead: number
  /** The fewest seconds between two clicks. */
  gap: number
  /** The share of clicks meant for the head. */
  head: number
  /** Metres it lets the nearest come before it walks backwards from them; 0 stands its ground. */
  keep: number
  /** Reloads before the gun is empty: in a quiet moment, with this many rounds or fewer left. */
  topUp: number
  /** Goes and gets a gun it sees on the floor. */
  loots: boolean
  /** Seconds a look at the screen takes, where these eyes are quicker than EYES'. */
  look?: number
}

export const HANDS: Record<HandKind, Aim> = {
  careless: { err: 75 * PX, react: 0.8, move: 0.32, far: 0.3, lead: 0.2, gap: 0.9, head: 0.2, keep: 1.2, topUp: 0, loots: false },
  ordinary: { err: 27 * PX, react: 0.5, move: 0.24, far: 0.25, lead: 0.45, gap: 0.6, head: 0.4, keep: 2.5, topUp: 0, loots: false },
  good: { err: 23 * PX, react: 0.42, move: 0.22, far: 0.22, lead: 0.55, gap: 0.5, head: 0.5, keep: 3, topUp: 3, loots: false },
  practised: { err: 14 * PX, react: 0.32, move: 0.17, far: 0.18, lead: 0.75, gap: 0.38, head: 0.55, keep: 3.5, topUp: 5, loots: false },
  sharp: { err: 6 * PX, react: 0.2, move: 0.09, far: 0.13, lead: 0.92, gap: 0.16, head: 0.8, keep: 4, topUp: 6, loots: true, look: 0.05 },
  pro: { err: 4 * PX, react: 0.16, move: 0.07, far: 0.1, lead: 0.96, gap: 0.13, head: 0.9, keep: 4, topUp: 6, loots: true, look: 0.04 },
}

/**
 * What every hand shares, the eyes and the loop of looking and acting: a look at the screen takes `look` seconds and
 * the next follows `rest` after the last thing done; a click lands `lag` after the view arrives and is held `click`;
 * with nobody in sight the view is turned about every `sweepEvery`. The facecam covers the picture's top right, from
 * `camX` across and above `camY` (228 x 164 px of the 700): nothing under it is seen.
 */
export const EYES = { look: 0.07, rest: 0.03, lag: 0.02, click: 0.05, sweepEvery: 0.7, camX: VIEW.w - 234, camY: 170 }

export interface DeadwatchHand {
  readonly kind: HandKind
  input(s: DeadwatchState): DeadwatchInput
}

/** One of the dead as the picture shows it. */
interface Seen {
  id: number
  head: Point3 | null
  body: Point3 | null
  /** Where it stands: how it is walking is judged by this, not by the lean of a swing. */
  foot: Point3
  dist: number
}

const eyeNow = (s: DeadwatchState) => ({ ...eyeOf(s.player), yaw: s.player.yaw, pitch: s.player.pitch, fovY: FOV_Y })

/** Whether a point is in the picture, off the facecam and with nothing of the place before it. */
function shows(s: DeadwatchState, p: Point3): boolean {
  const at = toPicture(eyeNow(s), p, VIEW.w, VIEW.h)
  if (!at || at.x < 0 || at.x > VIEW.w || at.y < 0 || at.y > VIEW.h) return false
  if (at.x >= EYES.camX && at.y <= EYES.camY) return false
  return inTheClear(groundOf(s), eyeOf(s.player), p)
}

/** The dead in sight, nearest first. */
export function look(s: DeadwatchState): Seen[] {
  const out: Seen[] = []
  for (const g of s.ghouls) {
    const p = poseOf(g, s.t)
    const chest = { x: (p.hips.x + p.neck.x) / 2, y: p.hips.y + 0.6 * (p.neck.y - p.hips.y), z: (p.hips.z + p.neck.z) / 2 }
    const head = shows(s, p.head) ? p.head : null
    const body = shows(s, chest) ? chest : null
    if (head || body) out.push({ id: g.id, head, body, foot: p.feet, dist: Math.hypot(g.x - s.player.x, g.z - s.player.z) })
  }
  return out.sort((a, b) => a.dist - b.dist)
}

/** How far the view must turn to have `p` in its middle. */
function turnTo(s: DeadwatchState, p: Point3): { yaw: number; pitch: number } {
  const o = eyeOf(s.player)
  const dx = p.x - o.x
  const dz = p.z - o.z
  return { yaw: wrap(Math.atan2(dx, -dz) - s.player.yaw), pitch: Math.atan2(p.y - o.y, Math.hypot(dx, dz)) - s.player.pitch }
}

/** Metres free to walk from the player along a yaw, up to `far`: the hand knows the place it plays in. */
function roomAlong(s: DeadwatchState, yaw: number, far: number): number {
  const m = groundOf(s)
  for (let d = PLAYER_R; d < far; d += 0.4)
    if (!m.open[cellOf(m, s.player.x + Math.sin(yaw) * d, s.player.z - Math.cos(yaw) * d)]) return d
  return far
}

export function createHand(kind: HandKind, seed = 1): DeadwatchHand {
  const k = HANDS[kind]
  const E = { ...EYES, look: k.look ?? EYES.look }
  const r = dice(seed)
  const gauss = (): number => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r())
  const jit = (sec: number, f = 0.25): number => sec * (1 - f + 2 * f * r())

  /**
   * The turn under way: from when to when, how much is done, and how far there is to go now, asked anew at every step.
   */
  let turn: { t0: number; t1: number; done: number; left: (s: DeadwatchState) => { yaw: number; pitch: number } } | null = null
  let clickAt: number | null = null
  let clickTill = -1
  let busyUntil = 0
  let nextLook = 0
  let target: number | null = null
  /** Each one in sight: when it was first seen, and where it was at the last look but one and the last. */
  const known = new Map<number, { since: number; at: number; p: Point3; v: Point3 }>()
  let lastClick = -99
  let nextSweep = 0
  let warnedAt: number | null = null
  let walk = { fwd: 0, side: 0 }
  let sideWay = 1
  let run = false
  let reload = false
  let swap = false
  let lastSwap = -99
  /** What the HUD needs to remember, so a hand reads the warnings a person would. */
  const memory: HudMemory = createHudMemory()

  const turnSec = (d: { yaw: number; pitch: number }): number => k.move * (0.7 + 0.6 * r()) + k.far * Math.hypot(d.yaw, d.pitch)

  /** A turn of so much, wherever it is by then: a look round, a warning answered. */
  const turnBy = (s: DeadwatchState, d: { yaw: number; pitch: number }, t: number): void => {
    const yaw = s.player.yaw + d.yaw
    const pitch = s.player.pitch + d.pitch
    const sec = turnSec(d)
    turn = { t0: t, t1: t + sec, done: 0, left: (now) => ({ yaw: wrap(yaw - now.player.yaw), pitch: pitch - now.player.pitch }) }
    clickAt = null
    busyUntil = t + sec
  }

  /**
   * A turn onto someone seen at `p`, moving by `v`. The eye stays on them all the way: the hand follows how they were
   * going (`lead` of it) and what its own feet do to the picture, and lands off by its error, clicking there.
   */
  const turnOnto = (s: DeadwatchState, p: Point3, v: Point3, t: number, click: boolean): void => {
    const sec = turnSec(turnTo(s, p))
    const seenAt = s.t
    const from = { x: s.player.x, z: s.player.z }
    const off = { yaw: gauss() * k.err, pitch: gauss() * k.err }
    const left = (now: DeadwatchState): { yaw: number; pitch: number } => {
      const dt = (now.t - seenAt) * k.lead
      const slip = 1 - k.lead
      const at = { x: p.x + v.x * dt + (now.player.x - from.x) * slip, y: p.y, z: p.z + v.z * dt + (now.player.z - from.z) * slip }
      const d = turnTo(now, at)
      return { yaw: d.yaw + off.yaw, pitch: d.pitch + off.pitch }
    }
    turn = { t0: t, t1: t + sec, done: 0, left }
    clickAt = click ? t + sec + E.lag : null
    busyUntil = t + sec + (click ? E.lag + E.click : 0)
  }

  /** Takes in who is in sight and how they are moving. */
  function know(seen: Seen[], now: number): void {
    for (const id of known.keys()) if (!seen.some((x) => x.id === id) && now - known.get(id)!.at > 1) known.delete(id)
    for (const x of seen) {
      const p = x.foot
      const was = known.get(x.id)
      const dt = was ? now - was.at : 0
      // The eye makes one steady way of a limp: most of what it took it for, a little of what it just saw.
      const v = was && dt > 0 && dt < 0.8 ? { x: 0.7 * was.v.x + (0.3 * (p.x - was.p.x)) / dt, y: 0, z: 0.7 * was.v.z + (0.3 * (p.z - was.p.z)) / dt } : { x: 0, y: 0, z: 0 }
      known.set(x.id, { since: was?.since ?? now, at: now, p, v })
    }
  }

  /** Where the feet go: away from what is close, along the side with room; else to a gun on the floor, or nowhere. */
  function feet(s: DeadwatchState, seen: Seen[]): void {
    walk = { fwd: 0, side: 0 }
    run = false
    const near = seen[0]
    if (near && k.keep > 0 && near.dist < k.keep) {
      const back = roomAlong(s, s.player.yaw + Math.PI, 3)
      const left = roomAlong(s, s.player.yaw - Math.PI / 2, 3)
      const right = roomAlong(s, s.player.yaw + Math.PI / 2, 3)
      if (Math.abs(left - right) > 1) sideWay = right > left ? 1 : -1
      walk = { fwd: back > 1 ? -1 : 0, side: back > 2 && r() < 0.6 ? 0 : sideWay }
      return
    }
    const gun = k.loots && s.loot.find((l) => shows(s, { x: l.x, y: 0.1, z: l.z }))
    if (!gun || (near && near.dist < 5)) return
    const { yaw } = turnTo(s, { x: gun.x, y: 0, z: gun.z })
    walk = { fwd: Math.cos(yaw), side: Math.sin(yaw) }
  }

  /** One look at the screen and what the hand does about it. */
  function decide(s: DeadwatchState): void {
    const now = s.t
    const at = now + E.look // what it does starts once the look is taken in
    busyUntil = at
    if (s.phase === 'down') {
      target = null
      walk = { fwd: 0, side: 0 }
      return
    }
    const pl = s.player
    const hud = hudOf(s, memory, { focused: true, locked: true, scripted: true, mouseSpeed: 1, cover: null })
    const seen = look(s)
    feet(s, seen)
    const mag = pl.mag[pl.gun]
    if (pl.reloadUntil === null && (mag === 0 || (mag <= k.topUp && (seen.length === 0 || seen[0]!.dist > 7)))) reload = true
    // Something close behind, or a blow from out of sight: turned to once it is taken in, before what is far in front.
    const warning = hud.behind ?? (hud.hurt && Math.abs(hud.hurt.from) > 0.6 && hud.hurt.age < 0.6 ? hud.hurt.from : null)
    warnedAt = warning === null ? null : (warnedAt ?? now)
    if (warning !== null && now - warnedAt! >= k.react && !(seen[0] && seen[0].dist < 3)) {
      warnedAt = null
      target = null
      turnBy(s, { yaw: warning + gauss() * 0.15, pitch: -pl.pitch }, at)
      return
    }
    if (seen.length === 0) {
      target = null
      if (now < nextSweep) return
      nextSweep = now + jit(E.sweepEvery)
      // Nobody in sight: a look round, on the same way until it changes its mind.
      if (r() < 0.15) sideWay = -sideWay
      turnBy(s, { yaw: sideWay * (0.8 + 0.5 * r()), pitch: -pl.pitch }, at)
      return
    }
    know(seen, now)
    // It stays on the one it is shooting at, unless something much nearer has come up.
    let t = seen.find((x) => x.id === target)
    if (!t || (seen[0]!.dist < 0.6 * t.dist && seen[0]!.dist < 4)) t = seen[0]!
    target = t.id
    const { since, v } = known.get(t.id)!
    if (k.loots && now - lastSwap > 2 && pl.mag.shotgun + pl.shells > 0 && pl.reloadUntil === null) {
      const want = seen[0]!.dist < 6 ? 'shotgun' : seen[0]!.dist > 9 ? 'pistol' : pl.gun
      if (want !== pl.gun) {
        swap = true
        lastSwap = now
        return
      }
    }
    if (now - since < k.react) return
    if (now - lastClick < k.gap || pl.reloadUntil !== null) {
      // Between shots it follows the one it means to shoot next.
      const p = (t.body ?? t.head)!
      const d = turnTo(s, p)
      if (Math.hypot(d.yaw, d.pitch) > 0.12) turnOnto(s, p, v, at, false)
      return
    }
    const want = (r() < k.head && pl.gun === 'pistol' ? (t.head ?? t.body) : (t.body ?? t.head))!
    turnOnto(s, want, v, at, true)
  }

  return {
    kind,
    input(s) {
      const now = s.t
      const out: DeadwatchInput = { ...STILL, turn: { yaw: 0, pitch: 0 }, walk, run }
      if (now >= busyUntil && now >= nextLook) {
        decide(s)
        nextLook = Math.max(busyUntil, now + E.look) + E.rest
        out.walk = walk
      }
      if (turn && now >= turn.t0) {
        const u = turn.t1 > turn.t0 ? Math.min(1, (now - turn.t0) / (turn.t1 - turn.t0)) : 1
        const ease = u * u * (3 - 2 * u)
        const left = turn.left(s)
        const part = turn.done >= 1 ? 1 : (ease - turn.done) / (1 - turn.done)
        out.turn = { yaw: left.yaw * part, pitch: left.pitch * part }
        turn.done = ease
        if (u >= 1) turn = null
      }
      if (clickAt !== null && now >= clickAt) {
        clickAt = null
        clickTill = now + E.click
        lastClick = now
      }
      out.trigger = now < clickTill
      out.reload = reload
      out.swap = swap
      reload = swap = false
      return out
    },
  }
}

/** Whether a scripted Deadwatch player is one of these hands. */
export const isHand = (kind: string): kind is HandKind => (HAND_KINDS as readonly string[]).includes(kind)
