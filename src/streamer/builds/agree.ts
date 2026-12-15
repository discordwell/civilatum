// The check that the picture and the count agree. A playtest files a report only for a bug the engine counts as on
// screen (core.ts glimpse), and the player reports what the picture shows. Five defects in three verification rounds
// were the two disagreeing for a stretch of time (fallThrough, cloudsFall twice, gatesShuffled, scoreNegative), each
// because the scene and the engine worked out what is in view on their own. The engine now counts from the camera,
// fog and boxes the scene draws (picture.ts, shapes.ts, hudText.ts); this holds it to that. It runs playtests tick by
// tick, builds each tick's real frame (the scene's marked boxes, camera and fog, the renderer's mirror, the HUD's
// markup) at the 590x400 Roblox window the verifiers use, judges from that frame alone how plainly each bug's proof
// shows, and lists every tick where the engine's count says otherwise.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { botInput } from './bot'
import { BUGS } from './bugs'
import { chaseAim } from './camera'
import { bugsOnScreen, driveTime } from './core'
import { step } from './engine'
import { Hud } from './Hud'
import { buildOfTier } from './ladder'
import type { Quat, Vec3 } from './math'
import { reportBug, startPlaytest } from './playtest'
import { footprint, pictureOf, type Picture } from './picture'
import { STRIDE, buildScene, type Scene } from './render/scene'
import type { MarkTag } from './shapes'
import { nightAt } from './run'
import type { BugId, DriveInput, DriveState, Tier } from './types'

/** The window the frame is judged at: the verifiers' 590x400, the size the engine reckons in (picture.ts PICTURE). */
export interface Size {
  w: number
  h: number
}
export const VERIFIER_SIZE: Size = { w: 590, h: 400 }

/**
 * How plainly the frame shows a bug. `clear`: a player looking would see it, so a report must count. `none`: nothing
 * of it is drawn, so the engine must not count it. In between (a sliver at the edge, a thing deep in the fog) either
 * answer is fair.
 */
export type Sight = 'clear' | 'faint' | 'none'

export interface Case {
  tier: Tier
  seed: number
  bugs: BugId[]
  /** Who drives: the bot, or the bot with a player's habits thrown in (wild). */
  driver?: 'bot' | 'wild'
}

export interface Disagreement {
  tier: Tier
  seed: number
  bugs: BugId[]
  driver?: 'bot' | 'wild'
  tick: number
  /** Seconds since the playtest started, and since the drive did. */
  t: number
  drive: number
  bug: BugId
  /** `drawn`: the frame shows it clearly and the engine does not count it; `counted`: the reverse. */
  kind: 'drawn' | 'counted'
  /** What in the frame decided it. */
  why: string
}

// ---------------------------------------------------------------------------------------------------------------
// The frame, as a player at the window sees it

interface Frame {
  scene: Scene
  /** The bugs the HUD's markup marks (data-bug), each with where. */
  hud: Map<BugId, string>
  /** The scene's picture at 590x400: its cameras and fog, as the renderer draws them. */
  pic: Picture
}

function frameOf(s: DriveState, size: Size): Frame {
  // Decoration moves with the game's clock. The highway's ground in 12 m blocks: it marks nothing, and 3 m blocks cost
  // four fifths of the scene's time.
  const scene = buildScene(s, s.t, { tile: 12 })
  const canvas = { width: size.w, height: size.h } as HTMLCanvasElement
  const html = renderToStaticMarkup(createElement(Hud, { s, camera: scene.camera, canvas, onChoice: () => {} }))
  const hud = new Map<BugId, string>()
  for (const m of html.matchAll(/<(\w+)((?: [\w-]+="[^"]*")*) data-bug="([^"]+)"/g)) {
    const cls = /class="([^" ]+)/.exec(m[2]!)?.[1]
    for (const b of m[3]!.split(' ')) if (!hud.has(b as BugId)) hud.set(b as BugId, `HUD ${cls ? `.${cls}` : `<${m[1]}>`}`)
  }
  const fog = { near: scene.look.fogNear, far: scene.look.fogFar }
  return { scene, hud, pic: pictureOf(size.w, size.h, scene.camera, scene.mirror, fog) }
}

/** A box is plain from 12x12 px, under 60% fog, at most half of it under the mirror. */
const CLEAR_PX = 12
const CLEAR_FOG = 0.6
/** Under 4 square pixels, or under 95% fog, nothing of it reads. */
const NONE_PX2 = 4
const NONE_FOG = 0.95

function sightOfBox(pic: Picture, c: Vec3, h: Vec3, q: Quat): Sight {
  const f = footprint(pic, c, h, q)
  if (f.px < NONE_PX2 || f.fog >= NONE_FOG) return 'none'
  return f.side >= CLEAR_PX && f.fog <= CLEAR_FOG && f.covered <= f.px ? 'clear' : 'faint'
}

const best = (a: Sight, b: Sight): Sight => (a === 'clear' || b === 'clear' ? 'clear' : a === 'faint' || b === 'faint' ? 'faint' : 'none')

/** How plainly the boxes the scene marked with `tag` show, in the main picture or the rear-view mirror. */
function markSight(f: Frame, tag: MarkTag): Sight {
  const a = f.scene.boxes
  let out: Sight = 'none'
  for (const mk of f.scene.marks) {
    if (mk.tag !== tag) continue
    for (let i = mk.from; i < mk.to && out !== 'clear'; i++) {
      const o = i * STRIDE
      out = best(out, sightOfBox(f.pic, [a[o]!, a[o + 1]!, a[o + 2]!], [a[o + 3]!, a[o + 4]!, a[o + 5]!], [a[o + 6]!, a[o + 7]!, a[o + 8]!, a[o + 9]!]))
    }
  }
  return out
}

/** fallThrough's hole: the ground left out round the car, seen as the void where the floor should be. */
function holeSight(f: Frame): Sight {
  const h = f.scene.hole
  if (!h) return 'none'
  const k = h.r * 0.7
  return sightOfBox(f.pic, [h.x, h.floor, h.z], [k, 0.01, k], [0, 0, 0, 1])
}

// ---------------------------------------------------------------------------------------------------------------
// What each bug's proof is in the frame

/**
 * Bugs that are the way the car moves (it steers backwards, slides, floats). The frame cannot tell a wrong move from
 * a right one, so the check holds only the half it can see: the engine counts them only while the car is in view.
 */
const MOTION: ReadonlySet<BugId> = new Set<BugId>([
  'steerInverted',
  'reverseOnly',
  'iceRoad',
  'spinForever',
  'gravityQuits',
  'bounceDoubles',
  'treeTrampoline',
  'riverFloor',
])

/** What the check remembers across ticks of one playtest: a gauge that climbs is proof only over time. */
export interface Memory {
  fuel: number | null
  fuelRoseAt: number
  cardOpen: boolean
  /** When the HUD last showed the horn's HONK, which blinks: it is on screen through its dark third of a second. */
  honkAt: number
}

/**
 * How plainly this frame shows `bug`, and why. `oneWay` when the frame can say only whether what the bug happens to is
 * in view, not whether it is happening.
 */
function sightOf(s: DriveState, f: Frame, bug: BugId, mem: Memory): { sight: Sight; why: string; oneWay?: boolean } {
  const hud = f.hud.get(bug)
  const fromHud = (sight: Sight, why: string) => (hud ? { sight: 'clear' as Sight, why: hud } : { sight, why })
  const look = f.scene.look
  switch (bug) {
    case 'fallThrough': {
      const hole = holeSight(f)
      const car = markSight(f, 'car')
      const fall = f.scene.hole?.under || s.glitch.fromSky ? car : 'none'
      return { sight: best(hole, fall), why: `hole ${hole}, car falling ${fall}` }
    }
    case 'cloudsFall':
      return fromHud(markSight(f, 'cloudsFall'), `fallen cloud ${markSight(f, 'cloudsFall')}`)
    case 'cargoYeet':
      return fromHud(markSight(f, 'cargoYeet'), `cargo on the road ${markSight(f, 'cargoYeet')}`)
    case 'hugeCar':
    case 'wheelsOff':
    case 'landingExplodes':
    case 'tapeBall':
    case 'familyCubes':
    case 'dogDriving':
    case 'grandmaRoof':
    case 'familyInTrunk': {
      const sight = markSight(f, bug)
      return fromHud(sight, `${bug} boxes ${sight}`)
    }
    case 'fogWall': {
      const wall = look.fogFar <= 11 && s.phase === 'drive'
      return { sight: wall ? 'clear' : 'none', why: `fog ${look.fogNear}-${look.fogFar} m` }
    }
    case 'rainUp': {
      const drops = f.scene.marks.filter((m) => m.tag === 'rainUp').reduce((n, m) => n + m.to - m.from, 0)
      return { sight: drops >= 24 ? 'clear' : drops === 0 ? 'none' : 'faint', why: `${drops} drops rising` }
    }
    case 'nightNeverEnds': {
      const d = s.phase === 'drive' ? look.night - nightAt(driveTime(s)) : 0
      return { sight: d >= 0.4 ? 'clear' : d <= 0.1 ? 'none' : 'faint', why: `sky ${d.toFixed(2)} darker than the clock says` }
    }
    case 'headlightsOff': {
      const off = s.phase === 'drive' && look.headlights === null
      const sight = !off || look.night <= 0.3 ? 'none' : look.night >= 0.5 ? 'clear' : 'faint'
      return { sight, why: `night ${look.night.toFixed(2)}, lights ${off ? 'off' : 'on'}` }
    }
    case 'fuelBackwards': {
      // The gauge reads over 100%, or it climbed while driving in the last second (packing fills the tank before the
      // drive, and a card that adds fuel is no proof).
      const pct = Math.round(s.fuel * 100)
      if (mem.fuel !== null && pct > mem.fuel && !mem.cardOpen && !s.card) mem.fuelRoseAt = s.t
      mem.fuel = s.phase === 'drive' ? pct : null
      mem.cardOpen = s.card !== null
      // A frozen frame does not show a gauge climbing.
      const rose = s.phase === 'drive' && !s.paused && s.t - mem.fuelRoseAt <= 1
      return fromHud(rose ? 'clear' : 'none', rose ? 'fuel gauge climbing' : `fuel gauge ${pct}%`)
    }
    case 'hornStuck': {
      // Its dark third is 20 ticks.
      if (hud) mem.honkAt = s.t
      const blinking = s.phase === 'drive' && s.t - mem.honkAt <= 1 / 3 + 1e-6
      return { sight: blinking ? 'clear' : 'none', why: hud ?? (blinking ? 'HONK between blinks' : 'no HONK') }
    }
    case 'cameraStuck': {
      const aim = chaseAim(s)
      const stuck = s.phase === 'drive' && f.scene.camera.eye.every((v, i) => Math.abs(v - aim.eye[i]!) < 1e-6)
      return { sight: stuck ? 'clear' : 'none', why: stuck ? 'camera at the spawn' : 'camera follows', oneWay: true }
    }
    default: {
      if (MOTION.has(bug)) {
        // A toast can name it too (BOING  45 m).
        const car = markSight(f, 'car')
        return { ...fromHud(car, `car ${car}`), oneWay: true }
      }
      // Proof that is a line of the HUD: a readout, a toast, a card, the stuck sign, a subtitle, the horn's bubble.
      return { sight: hud ? 'clear' : 'none', why: hud ?? 'no line of the HUD' }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Runs

/** The builds with a car, by tier, and the bugs each can show. */
export function bugsOfTier(tier: Tier): BugId[] {
  const features = buildOfTier(tier).features
  return (Object.keys(BUGS) as BugId[]).filter((b) => features.includes(BUGS[b].feature))
}

export type CaseSet = 'single' | 'all' | 'half' | 'wild'

/**
 * The playtests to run for these tiers and seeds: each bug alone, every bug at once, and two halves picked by the seed,
 * so each bug is seen on its own and among the bugs that change what is in view (cameraStuck, fogWall, fallThrough);
 * and every bug at once under a wilder driver.
 */
export function casesFor(tiers: readonly Tier[], seeds: readonly number[], sets: readonly CaseSet[] = ['single', 'all', 'half']): Case[] {
  const out: Case[] = []
  for (const tier of tiers) {
    const all = bugsOfTier(tier)
    for (const seed of seeds) {
      if (sets.includes('single')) for (const b of all) out.push({ tier, seed, bugs: [b] })
      if (sets.includes('all')) out.push({ tier, seed, bugs: all })
      if (sets.includes('half')) {
        for (const k of [1, 2]) out.push({ tier, seed, bugs: all.filter((_, i) => ((seed * 7 + i * 13 + k * 5) & 3) < 2) })
      }
      if (sets.includes('wild')) out.push({ tier, seed, bugs: all, driver: 'wild' })
    }
  }
  return out
}

/**
 * A player who does not drive like the bot. Every second or so, for a moment: a hard turn, the brakes into reverse,
 * full throttle with the wheel turned, the horn, a pause (on the release), or B. Seeded by the playtest's seed, so a
 * run repeats, and kept in ticks, since a pause stops the game's clock.
 */
function wild(seed: number): (s: DriveState) => DriveInput {
  let n = (seed * 2654435761) >>> 0
  const roll = () => {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    return n / 2 ** 32
  }
  let until = 0
  let move: Partial<DriveInput> = {}
  let unpause = -1
  return (s) => {
    const base = botInput(s)
    if (s.phase !== 'drive' || s.card) return base
    if (s.tick === unpause) return { ...base, pause: true }
    if (s.tick >= until) {
      until = s.tick + Math.round(20 + roll() * 70)
      const k = Math.floor(roll() * 8)
      move = [{}, {}, { steer: 1 }, { steer: -1 }, { throttle: -1 }, { throttle: 1, steer: roll() * 2 - 1 }, { horn: true }, {}][k]!
      if (k === 7 && roll() < 0.5) {
        // A pause held a moment, then let go; or B.
        unpause = s.tick + Math.round(20 + roll() * 40)
        return { ...base, pause: true }
      }
      if (k === 7) reportBug(s)
    }
    return { ...base, ...move }
  }
}

/** What the check remembers across the ticks of one playtest. */
export const newMemory = (): Memory => ({ fuel: null, fuelRoseAt: -9, cardOpen: false, honkAt: -9 })

/** This tick's disagreements: the frame drawn from `s` against the bugs the engine counts on screen. */
export function checkTick(s: DriveState, mem: Memory = newMemory(), size = VERIFIER_SIZE): { bug: BugId; kind: Disagreement['kind']; why: string }[] {
  const f = frameOf(s, size)
  const counted = bugsOnScreen(s)
  const out: { bug: BugId; kind: Disagreement['kind']; why: string }[] = []
  for (const bug of s.bugs) {
    const { sight, why, oneWay } = sightOf(s, f, bug, mem)
    const isCounted = counted.includes(bug)
    if (isCounted && sight === 'none') out.push({ bug, kind: 'counted', why })
    else if (!isCounted && sight === 'clear' && !oneWay) out.push({ bug, kind: 'drawn', why })
  }
  return out
}

/** Run one playtest for `secs` seconds of drive (or to its end) and pass each disagreement to `report`. */
export function checkCase(c: Case, secs: number, report: (d: Disagreement) => void, size = VERIFIER_SIZE): number {
  const s = startPlaytest(c)
  const drive = c.driver === 'wild' ? wild(c.seed) : botInput
  const mem = newMemory()
  let ticks = 0
  // Title and packing come before the drive; bound the ticks generously.
  for (let i = 0; i < 60 * (secs + 130); i++) {
    step(s, drive(s))
    // Once the end card is up nothing can be reported, and nothing is counted.
    if (s.phase === 'over' || (s.phase === 'drive' && driveTime(s) > secs)) break
    ticks++
    for (const d of checkTick(s, mem, size)) {
      report({ tier: c.tier, seed: c.seed, bugs: c.bugs, driver: c.driver, tick: s.tick, t: round2(s.t), drive: round2(driveTime(s)), ...d })
    }
  }
  return ticks
}

const round2 = (x: number) => Math.round(x * 100) / 100
