// Scripted players for Deadwatch: the part page's `script=` mode and the tests' players. Each reads the match state and
// answers with an input. skilled, casual and novice are aimbots: they read where every gang member is from the state,
// behind cover and under the desk's facecam, trace each shot before they fire, and kill about 52, 41 and 20 a minute
// with 99%, 81% and 39% hits, nearly every kill a headshot and almost no deaths (build-aim-w3k handperf.ts). No
// person plays like that: the sim's bots play Deadwatch with a person's hands (sim/systems/deadwatch/hand.ts), and
// these stay for the part page and as an upper bound in tests. frozen, spray and idle are the ways of not playing. They
// are seeded, so a bot's match replays like any other.
import { DT, MAG, SPOTS, cameraOf, enemyShape, exposed, fireIn, project, traceShot } from './engine'
import type { Box2, Enemy, DeadwatchInput, DeadwatchState } from './engine'

export type BotKind = 'skilled' | 'casual' | 'novice' | 'frozen' | 'spray' | 'idle'
export const BOT_KINDS: readonly BotKind[] = ['skilled', 'casual', 'novice', 'frozen', 'spray', 'idle']

export interface DeadwatchBot {
  readonly kind: BotKind
  input(s: DeadwatchState): DeadwatchInput
}

function dice(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createBot(kind: BotKind, seed = 1): DeadwatchBot {
  if (kind === 'skilled' || kind === 'casual' || kind === 'novice') return player(kind, seed)
  const r = dice(seed)
  let aim = { x: 0, y: -40 }
  let lastFire = -99
  let lastJump = -99
  return {
    kind,
    input(s) {
      const pl = s.player
      const reload = pl.ammo === 0 && pl.reloadUntil === null
      if (kind === 'idle') return { aim, fire: false, cover: false, reload: false }
      if (kind === 'spray' && s.t - lastJump >= 0.25) {
        aim = { x: (r() - 0.5) * 1500, y: (r() - 0.5) * 700 }
        lastJump = s.t
      }
      // Frozen: the crosshair parked mid-screen, the trigger pulled now and then.
      const gap = kind === 'spray' ? 0.14 : 0.45
      const fire = s.phase === 'play' && s.t - lastFire >= gap
      if (fire) lastFire = s.t
      return { aim, fire, cover: false, reload }
    },
  }
}

const center = (b: Box2) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 })

interface Skill {
  /** Seconds from an enemy stepping out to the player noticing it. */
  react: number
  /** How fast the hand swings the crosshair, in frame units a second. */
  speed: number
  /** How far off a shot lands from where the player meant it, in frame units (about one standard deviation). */
  error: number
  /** The fewest seconds between two clicks. */
  clickGap: number
  /** Seconds of fine adjustment on the mark before the click. */
  settle: number
  /** How long before an enemy's shot the player ducks for it. */
  duckLead: number
  /** The chance it sees a lock-on coming at all. */
  notice: number
}

type Player = 'skilled' | 'casual' | 'novice'

const SKILLS: Record<Player, Skill> = {
  skilled: { react: 0.25, speed: 2600, error: 7, clickGap: 0.18, settle: 0.08, duckLead: 0.3, notice: 0.95 },
  casual: { react: 0.42, speed: 1400, error: 14, clickGap: 0.26, settle: 0.16, duckLead: 0.2, notice: 0.7 },
  // Trying hard and missing a lot: slow to notice, a shaky hand, often forgets to duck.
  novice: { react: 0.6, speed: 900, error: 32, clickGap: 0.3, settle: 0.12, duckLead: 0.15, notice: 0.45 },
}

/**
 * An aimbot with a human's pace: notices an enemy a reaction time after it steps out (read from the state, wherever it
 * is), swings the crosshair over at a human speed,
 * shoots at the head with some error, takes whoever is about to fire first, ducks for a shot it cannot stop, reloads
 * behind the wall, and keeps the crosshair on the cover where the next one will come out.
 */
function player(kind: Player, seed: number): DeadwatchBot {
  const k = SKILLS[kind]
  const r = dice(seed)
  const seen = new Map<number, number>()
  /** Lock-ons it noticed, by enemy and the time the shot is due. */
  const noticed = new Map<string, boolean>()
  let aim = { x: 0, y: -40 }
  let lastFire = -99
  let onMarkSince = -99
  let miss = { x: 0, y: 0 }
  const drawMiss = () => {
    // The sum of two uniforms: most shots land near the mark, a few wide.
    const g = () => (r() + r() - 1) * k.error * 1.7
    miss = { x: g(), y: g() }
  }
  drawMiss()

  /** Where to shoot this enemy now, if any of it is in the clear: the head first. */
  const markOn = (s: DeadwatchState, e: Enemy): { x: number; y: number } | null => {
    const sh = enemyShape(cameraOf(s), e, s.t)
    for (const p of [center(sh.head), center(sh.body)]) {
      const h = traceShot(s, p)
      if (h.kind === 'enemy' && h.id === e.id) return p
    }
    return null
  }

  const swing = (to: { x: number; y: number }, speed: number) => {
    const dx = to.x - aim.x
    const dy = to.y - aim.y
    const d = Math.hypot(dx, dy)
    const len = Math.min(d, speed * DT)
    if (d > 0) aim = { x: aim.x + (dx / d) * len, y: aim.y + (dy / d) * len }
  }

  return {
    kind,
    input(s) {
      const pl = s.player
      for (const e of s.enemies) if (exposed(e) && !seen.has(e.id)) seen.set(e.id, s.t)
      for (const id of seen.keys()) if (!s.enemies.some((e) => e.id === id && exposed(e))) seen.delete(id)
      if (s.phase !== 'play') return { aim, fire: false, cover: false, reload: false }

      // Targets it has had time to notice, the most urgent first: whoever fires soonest, then whoever is nearest.
      const cam = cameraOf(s)
      const ready = s.enemies.filter((e) => exposed(e) && s.t - (seen.get(e.id) ?? s.t) >= k.react)
      const urgency = (e: Enemy) => fireIn(e, s.t) ?? 5 + enemyShape(cam, e, s.t).z / 10
      ready.sort((a, b) => urgency(a) - urgency(b))
      let mark: { x: number; y: number } | null = null
      let target: Enemy | null = null
      for (const e of ready) {
        mark = markOn(s, e)
        if (mark) {
          target = e
          break
        }
      }

      // A shot it cannot stop in time is waited out behind the wall.
      const danger = s.enemies.some((e) => {
        const f = fireIn(e, s.t)
        if (f === null || f > k.duckLead) return false
        const key = `${e.id}@${(s.t + f).toFixed(3)}`
        if (!noticed.has(key)) noticed.set(key, r() < k.notice)
        if (!noticed.get(key)) return false
        const lethal = e.kind !== 'deadbolt' || e.hp <= 2
        const onIt = target === e && mark !== null && Math.hypot(mark.x + miss.x - aim.x, mark.y + miss.y - aim.y) < 10
        return !(onIt && lethal && pl.ammo > 0 && pl.reloadUntil === null && f > 0.1)
      })
      const reloading = pl.reloadUntil !== null
      const empty = pl.ammo === 0
      const cover = danger || (reloading && ready.length > 0) || (empty && !reloading)
      const reload = !reloading && (empty || (pl.ammo <= 2 && ready.length === 0)) && pl.ammo < MAG

      let fire = false
      if (mark) {
        const want = { x: mark.x + miss.x, y: mark.y + miss.y }
        swing(want, k.speed)
        const near = Math.hypot(want.x - aim.x, want.y - aim.y) < 3
        if (!near) onMarkSince = s.t
        const settled = near && s.t - onMarkSince >= k.settle
        fire = settled && !cover && pl.ammo > 0 && !reloading && s.t - lastFire >= k.clickGap
      } else {
        // Nothing to shoot: rest the crosshair on the cover someone is hiding behind, as players do.
        const lurker = s.enemies.find((e) => e.diedAt === null && e.spot !== null && !exposed(e))
        const sp = lurker && lurker.spot !== null ? SPOTS[lurker.spot]! : null
        const rest = sp ? project(cam, sp.x, sp.h + 0.4, sp.z) : { x: Math.sin(s.t * 0.7) * 200, y: -40 }
        swing(rest, k.speed * 0.35)
      }
      if (fire) {
        lastFire = s.t
        drawMiss()
      }
      return { aim, fire, cover, reload }
    },
  }
}
