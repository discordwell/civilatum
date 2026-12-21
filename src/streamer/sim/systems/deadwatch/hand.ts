// A person's hands on Deadwatch, for the sim's bot and tests: they see what the screen shows, react, move the mouse
// over a travel time and click with a miss, as the play-test's driver did in Chrome (play3-climb hand.mjs, driver v2:
// the Padlock Gang found by their suits and red keyholes, a reaction time, a hand's travel, an aim error, a gap between
// clicks, ducking on a red keyhole). Deadwatch's own scripted players (deadwatch/bot.ts) are aimbots: they read where
// every head is from the state, behind cover and under the facecam, and whether a shot will reach it, and kill 20 to
// 52 a minute. These kill 5 to 30: the careless, ordinary and good hands about 5, 8 and 9, as the play-test's runs did
// (build-comeback-w3j calibrates them), and three practised hands about 15, 25 and 29 (build-aim-w3k), the last the
// fastest the loop of looking and acting allows with the facecam over the frame's top right. Seeded: a hand's match
// replays like any other.
import { FRAME_H, MAG, RELOAD_SEC, cameraOf, enemyShape, exposed, fireIn, traceShot } from '../../../deadwatch/engine'
import type { Box2, DeadwatchInput, DeadwatchState } from '../../../deadwatch/engine'

export type HandKind = 'careless' | 'ordinary' | 'good' | 'practised' | 'sharp' | 'pro'
/** Slowest to fastest. */
export const HAND_KINDS: readonly HandKind[] = ['careless', 'ordinary', 'good', 'practised', 'sharp', 'pro']

/** Frame units in a CSS pixel of the play-test's screen (Deadwatch's canvas: 700 px for 1,600 units). */
const PX = 1600 / 700

interface Aim {
  /** How far off a click lands from where the hand meant it, about one standard deviation, in frame units. */
  err: number
  /** Seconds from a target showing to the hand moving to it. */
  react: number
  /** Seconds a long move of the mouse takes; a short one (under 40 px) takes 0.4 of it. */
  move: number
  /** The fewest seconds between two clicks. */
  gap: number
  /** The share of clicks aimed at the padlock head. */
  head: number
  /** Seconds past the reaction that a red keyhole is watched before ducking for it; null: never ducks. */
  duck: number | null
  /** A practised shooter's habits (PRACTICE); without, the play-test driver's ways. */
  practised?: boolean
  /** Where this hand's eyes are quicker or surer than EYES'. */
  eyes?: Partial<Pick<typeof EYES, 'look' | 'rest' | 'seeErr' | 'moveOver'>>
}

/**
 * The three hands the play-test measured (play3-climb, CSS px at 1440x900): careless 14 px / 450 ms / 180 ms / 350 ms,
 * a fifth of the clicks at the head, no ducking; ordinary 8 px / 300 ms / 120 ms / 250 ms, half at the head, ducking a
 * red keyhole seen 250 ms past the reaction; good 4 px / 220 ms / 80 ms / 180 ms, four in five at the head, 150 ms.
 * The misses are fitted (build-comeback-w3j, 8 seeds, two days from the floor): with the driver's own 14 and 8 px the
 * careless hand killed 33 a day where the person's killed 28 and 29, and the ordinary 38 where it killed 42 and 51; at
 * 16 and 6 px they kill 29 and 47 (perf 0.15 and 0.27, the runs' 0.14 and 0.27). The good hand matched at its 4 px.
 */
export const HANDS: Record<HandKind, Aim> = {
  careless: { err: 16 * PX, react: 0.45, move: 0.18, gap: 0.35, head: 0.2, duck: null },
  ordinary: { err: 6 * PX, react: 0.3, move: 0.12, gap: 0.25, head: 0.5, duck: 0.25 },
  good: { err: 4 * PX, react: 0.22, move: 0.08, gap: 0.18, head: 0.8, duck: 0.15 },
  // Three hands past the play-test's (build-aim-w3k, 8 seeds of a 360-s day on the engine): what a practised shooter
  // would have, each quicker and surer than the last, with PRACTICE's habits, ducking for a lock-on later (it shoots
  // the one locking on first, and times the duck to the windup). The practised hand is the good hand's numbers with
  // those habits: about 15 kills a minute. The sharp one about 25, its eyes surer. The pro about 29, its look quicker:
  // the top of the range. 40 is past what the loop allows: even at 120 ms to react, 1 px and 20 ms looks a hand kills
  // 31 a minute, held by the facecam over the frame's top right (36 to 38 with it gone: those who stand there are
  // neither seen nor shot, and shoot back), by the reaction to each new one and its settling after it steps out, and
  // by the reloads and ducks. The aimbots kill 52 because they see through cover and the facecam and never miss.
  practised: { err: 4 * PX, react: 0.22, move: 0.08, gap: 0.18, head: 0.8, duck: 0.5, practised: true },
  sharp: {
    ...{ err: 2.5 * PX, react: 0.18, move: 0.06, gap: 0.13, head: 0.9, duck: 0.6, practised: true },
    eyes: { seeErr: 8 },
  },
  pro: {
    ...{ err: 2 * PX, react: 0.15, move: 0.05, gap: 0.12, head: 0.95, duck: 0.7, practised: true },
    eyes: { look: 0.04, rest: 0.02, seeErr: 5, moveOver: 0.04 },
  },
}

/**
 * What a practised shooter does that the play-test's driver did not (the careless, ordinary and good hands keep the
 * driver's ways, as they were calibrated): it sees a padlock head over low cover, not only once its keyhole glows red;
 * one it already saw while it shot another needs no new reaction when its turn comes; it holds fire on one that moved
 * more than `steady` frame units since its last look and follows it instead, until it stops; nobody in sight, the
 * crosshair waits `preAimSec` where the last one went out of sight before it drifts; and with nobody in sight and
 * `reloadAt` rounds fired it reloads, and makes no click while it does.
 */
export const PRACTICE = { steady: 12, preAimSec: 1.2, reloadAt: 3 }

/**
 * What every hand shares, the eyes and the loop of looking and acting: a look at the screen takes `look` seconds and
 * the next follows `rest` after the last thing done; where it sees a target is off by `seeErr` (frame units, about one
 * standard deviation); a move of the mouse takes `moveOver` more than the aim's own travel; a click lands `lag` after
 * the mouse arrives (the next frame) and is held `click`; nobody in sight, the mouse drifts over the cover (`drift` seconds of travel about every
 * `driftEvery`) and after `wake` seconds the hand clicks to see if a new round wants it; a ducked hand comes up after
 * `upMin` once no gun is locked on, or after `upMax` whatever; a hit target is kept through its flash for `memo`
 * seconds. The facecam covers the frame's top right, from `camX` across and above `camY` (frame units; 228 x 164 px of
 * the play-test's 700 px canvas): nothing there is seen, and a click there would land on the camera, so none is made.
 */
export const EYES = {
  look: 0.06,
  rest: 0.03,
  lag: 0.02,
  seeErr: 12,
  moveOver: 0.06,
  click: 0.035,
  drift: 0.2,
  driftEvery: 0.8,
  wake: 3,
  upMin: 0.45,
  upMax: 1.6,
  memo: 0.6,
  overWait: 0.9,
  camX: 800 - 234 * PX,
  camY: -450 + 170 * PX,
}

const underCam = (p: { x: number; y: number }): boolean => p.x >= EYES.camX && p.y <= EYES.camY

export interface DeadwatchHand {
  readonly kind: HandKind
  input(s: DeadwatchState): DeadwatchInput
}

const center = (b: Box2) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 })

/** What the hand sees of one gang member: where to click on its head and its body, if they show. */
interface Seen {
  id: number
  head: { x: number; y: number } | null
  body: { x: number; y: number } | null
  red: boolean // its keyhole glows: it is locking on
  near: number // depth: the nearest looks biggest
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

/** The gang members in sight: a suit that shows, or a red keyhole over low cover; `heads`: or a padlock head. */
function look(s: DeadwatchState, heads: boolean): Seen[] {
  const cam = cameraOf(s)
  const out: Seen[] = []
  for (const e of s.enemies) {
    if (!exposed(e)) continue
    const sh = enemyShape(cam, e, s.t)
    const shows = (p: { x: number; y: number }): boolean => {
      if (underCam(p)) return false
      const h = traceShot(s, p)
      return h.kind === 'enemy' && h.id === e.id
    }
    const head = center(sh.head)
    const body = { x: (sh.body.x0 + sh.body.x1) / 2, y: sh.body.y0 + 0.35 * (sh.body.y1 - sh.body.y0) }
    const seenBody = shows(body) ? body : null
    const seenHead = shows(head) ? head : null
    const red = seenHead !== null && fireIn(e, s.t) !== null
    if (seenBody || red || (heads && seenHead)) out.push({ id: e.id, head: seenHead, body: seenBody, red, near: sh.z })
  }
  return out.sort((a, b) => a.near - b.near)
}

export function createHand(kind: HandKind, seed = 1): DeadwatchHand {
  const k = HANDS[kind]
  const E = { ...EYES, ...k.eyes }
  const P = k.practised ? PRACTICE : null
  const r = dice(seed)
  const gauss = (): number => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r())
  const jit = (sec: number, f = 0.25): number => sec * (1 - f + 2 * f * r())

  let aim = { x: 0, y: -40 }
  let move: { from: { x: number; y: number }; to: { x: number; y: number }; t0: number; t1: number } | null = null
  let fireAt: number | null = null // a click that lands at the end of the move
  let busyUntil = 0
  let nextLook = 0
  let cover = false
  let duckedAt = 0
  let clearLooks = 0 // looks in a row with no gun locked on, while ducked
  let target: { id: number; seenAt: number } | null = null
  let lastTarget: { id: number; at: number; seenAt: number } | null = null
  const redSince = new Map<number, number>()
  const firstSeen = new Map<number, number>() // practised: when each one in sight was first seen
  const lastAt = new Map<number, { x: number; y: number }>() // practised: where each one was at the last look
  let lastGone: { x: number; y: number } | null = null // practised: where the last one aimed at was last seen
  let reloadingTill = -1
  let lastClick = -99
  let lastSeen = 0
  let lastDrift = 0
  let shots = 0
  let reload = false
  let overSince: number | null = null

  const moveTo = (to: { x: number; y: number }, sec: number, t: number, click: boolean): void => {
    move = { from: aim, to, t0: t, t1: t + sec }
    fireAt = click && !underCam(to) ? t + sec + E.lag : null
    busyUntil = t + sec + (click ? E.lag + E.click : 0)
  }

  /** One look at the screen and what the hand does about it. */
  function decide(s: DeadwatchState): void {
    const now = s.t
    const at = now + E.look // what it does starts once the look is taken in
    busyUntil = at
    if (cover) {
      const locked = s.enemies.some((e) => fireIn(e, now) !== null)
      clearLooks = locked ? 0 : clearLooks + 1
      if ((now - duckedAt > E.upMin && clearLooks >= 2) || now - duckedAt > E.upMax) cover = false
      else if (r() < 0.3) moveTo({ x: aim.x + (r() - 0.5) * 60 * PX, y: aim.y + (r() - 0.5) * 20 * PX }, 0.12, at, false)
      return
    }
    if (s.phase === 'over') {
      overSince ??= now
      if (now - overSince >= jit(E.overWait)) moveTo({ x: 0, y: FRAME_H * 0.05 }, 0.15, at, true)
      target = null
      return
    }
    overSince = null
    const seen = look(s, P !== null)
    const was = new Map(lastAt)
    if (P) {
      for (const id of [...firstSeen.keys()]) if (!seen.some((x) => x.id === id)) firstSeen.delete(id)
      for (const x of seen) if (!firstSeen.has(x.id)) firstSeen.set(x.id, now)
      lastAt.clear()
      for (const x of seen) lastAt.set(x.id, (x.head ?? x.body)!)
    }
    if (seen.length === 0) {
      target = null
      // Practised: for a moment the crosshair waits where the last one went out of sight; then it drifts as any hand's.
      if (P && lastGone && now - lastSeen > P.preAimSec) lastGone = null
      if (lastGone && Math.hypot(lastGone.x - aim.x, lastGone.y - aim.y) > 4 * PX) {
        moveTo(lastGone, k.move + E.moveOver, at, false)
      } else if (!lastGone && now - lastDrift > jit(E.driftEvery)) {
        lastDrift = now
        moveTo({ x: (r() - 0.5) * 260 * PX, y: -FRAME_H / 2 + FRAME_H * (0.42 + r() * 0.1) }, E.drift, at, false)
      } else if (now - lastSeen > E.wake) {
        lastSeen = now
        moveTo(aim, 0, at, true)
        if (shots > 0) reload = true
      } else if (P && shots >= P.reloadAt && now >= reloadingTill) {
        reload = true
      }
      return
    }
    lastSeen = now
    // Red keyholes: when each was first seen. One noticed goes first; one still red past react + duck, the hand ducks.
    let redNow: Seen | null = null
    if (k.duck !== null) {
      for (const id of [...redSince.keys()]) if (!seen.some((x) => x.id === id && x.red)) redSince.delete(id)
      for (const x of seen) if (x.red && !redSince.has(x.id)) redSince.set(x.id, now)
      const oldest = [...redSince.entries()].sort((a, b) => a[1] - b[1])[0]
      if (oldest && now - oldest[1] >= k.react + k.duck) {
        cover = true
        duckedAt = now
        clearLooks = 0
        target = null
        redSince.clear()
        return
      }
      if (oldest && now - oldest[1] >= k.react) redNow = seen.find((x) => x.id === oldest[0]) ?? null
    }
    // Keep on the one aimed at while it shows (through a hit's flash for a moment); else a red one noticed; else the
    // biggest in sight, newly noticed.
    let t = (redNow && seen.find((x) => x.id === redNow.id)) || (target && seen.find((x) => x.id === target!.id)) || null
    if (redNow && target?.id !== redNow.id) target = { id: redNow.id, seenAt: now - k.react }
    if (!t && lastTarget && now - lastTarget.at < E.memo) {
      t = seen.find((x) => x.id === lastTarget!.id) ?? null
      if (t) target = { id: t.id, seenAt: lastTarget.seenAt }
    }
    if (!t) {
      t = seen[0]!
      target = { id: t.id, seenAt: P ? (firstSeen.get(t.id) ?? now) : now }
    }
    lastTarget = { id: t.id, at: now, seenAt: target!.seenAt }
    const here = (t.head ?? t.body)!
    if (P) lastGone = here
    if (now - target!.seenAt < k.react || now - lastClick < k.gap) return
    if (P && now < reloadingTill) return
    const before = was.get(t.id)
    if (P && (!before || Math.hypot(here.x - before.x, here.y - before.y) > P.steady)) {
      // Still moving, or seen for the first time: it follows and waits for it to stop.
      moveTo(here, k.move * 0.4 + E.moveOver, at, false)
      return
    }
    const want = (r() < k.head ? t.head ?? t.body : t.body ?? t.head)!
    const off = Math.hypot(k.err, E.seeErr)
    const to = { x: want.x + gauss() * off, y: want.y + gauss() * off }
    const far = Math.hypot(to.x - aim.x, to.y - aim.y) > 40 * PX
    moveTo(to, (far ? k.move : k.move * 0.4) + E.moveOver, at, true)
  }

  return {
    kind,
    input(s) {
      const now = s.t
      if (move) {
        const u = move.t1 > move.t0 ? Math.min(1, (now - move.t0) / (move.t1 - move.t0)) : 1
        if (now >= move.t0) aim = { x: move.from.x + (move.to.x - move.from.x) * u, y: move.from.y + (move.to.y - move.from.y) * u }
        if (u >= 1) move = null
      }
      let fire = false
      if (fireAt !== null && now >= fireAt) {
        fire = true
        fireAt = null
        lastClick = now
        if (s.phase === 'play' && ++shots >= MAG) reload = true
      }
      const pressR = reload
      if (reload) {
        reload = false
        shots = 0
        reloadingTill = now + RELOAD_SEC
      }
      if (now >= busyUntil && now >= nextLook) {
        decide(s)
        nextLook = Math.max(busyUntil, now + E.look) + E.rest
      }
      return { aim, fire, cover, reload: pressR }
    },
  }
}

/** Whether a scripted Deadwatch player is one of these hands. */
export const isHand = (kind: string): kind is HandKind => (HAND_KINDS as readonly string[]).includes(kind)
