// The check that the picture and the count agree. A playtest files a report only for a bug the engine counts as on
// screen (core.ts glimpse), and the player reports what the picture shows. Five defects in three verification rounds
// were the two disagreeing for a stretch of time (fallThrough, cloudsFall twice, gatesShuffled, scoreNegative), each
// because the scene and the engine worked out what is in view on their own. The engine now counts from the camera,
// fog and boxes the scene draws (picture.ts, shapes.ts, hudText.ts); this holds it to that. It runs playtests tick by
// tick, builds each tick's real frame (the scene's marked boxes, camera and fog, the renderer's mirror, the HUD's
// markup) at the 590x400 Roblox window the verifiers use, judges from that frame alone how plainly each bug's proof
// shows, and lists every tick where the engine's count says otherwise. What a box shows is what is left of it once
// everything the scene draws in front of it (the ground, the storm, a ramp) is drawn too: picture.ts's raster over the
// whole scene, the ground's blocks among its boxes, where the engine walks the ground's grid instead.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { botInput } from './bot'
import { BUGS } from './bugs'
import { chaseAim } from './camera'
import { REPORT_WINDOW, bugsOnScreen, driveTime, reportable } from './core'
import { step } from './engine'
import { Hud } from './Hud'
import { buildOfTier } from './ladder'
import { reportBug, startPlaytest } from './playtest'
import { BoxList, holeShapes, pictureOf, shownPx, type Boxes, type Picture } from './picture'
import { STRIDE, buildScene, type Scene } from './render/scene'
import type { MarkTag } from './shapes'
import { nightAt } from './run'
import type { BugId, Cover, DriveInput, DriveState, Tier } from './types'

/** The window a case is drawn in, and the engine reckons in (DriveInput.screen): by default the verifiers' 590x400. */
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
  /** The facecam over the picture, in the window's pixels. */
  cover?: Cover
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
  /** Every box the scene draws, as what may stand in front of a thing. */
  boxes: Boxes
  /** The bugs the HUD's markup marks (data-bug), each with where. */
  hud: Map<BugId, string>
  /** The scene's picture at 590x400: its cameras and fog, as the renderer draws them. */
  pic: Picture
}

function frameOf(s: DriveState): Frame {
  // Decoration moves with the game's clock. The ground in the view's own 3 m blocks: a hill hides what is behind it,
  // and coarser blocks stand higher or lower than the ones drawn.
  const scene = buildScene(s, s.t)
  const size = s.screen
  const canvas = { width: size.w, height: size.h } as HTMLCanvasElement
  const html = renderToStaticMarkup(createElement(Hud, { s, camera: scene.camera, canvas, onChoice: () => {} }))
  const hud = new Map<BugId, string>()
  for (const m of html.matchAll(/<(\w+)((?: [\w-]+="[^"]*")*) data-bug="([^"]+)"/g)) {
    const cls = /class="([^" ]+)/.exec(m[2]!)?.[1]
    for (const b of m[3]!.split(' ')) if (!hud.has(b as BugId)) hud.set(b as BugId, `HUD ${cls ? `.${cls}` : `<${m[1]}>`}`)
  }
  const fog = { near: scene.look.fogNear, far: scene.look.fogFar }
  const boxes: Boxes = { a: scene.boxes, n: scene.count, stride: STRIDE }
  return { scene, boxes, hud, pic: pictureOf(size.w, size.h, scene.camera, scene.mirror, fog, size.covers) }
}

/** A thing is plain from 144 square pixels (12x12) of it showing through under 60% fog. */
const CLEAR_PX2 = 144
const CLEAR_FOG = 0.6
/** Under 4 square pixels, or under 95% fog, nothing of it reads. */
const NONE_PX2 = 4
const NONE_FOG = 0.95

/**
 * How plainly the frame shows slot 0 of `things`, over every box the scene draws, the ground's blocks among them. The
 * engine samples a thing over its own outline (picture.ts shownPx), so each thing is judged as the engine judges it:
 * on the same samples, the two can differ only in what they take to stand in front.
 */
function sightOfThings(f: Frame, things: BoxList, slots = 1): Sight {
  const blockers = () => ({ boxes: f.boxes })
  if (shownPx(f.pic, things, slots, blockers, NONE_FOG)[0]! < NONE_PX2) return 'none'
  return shownPx(f.pic, things, slots, blockers, CLEAR_FOG)[0]! >= CLEAR_PX2 ? 'clear' : 'faint'
}

const THINGS = new BoxList()

const best = (a: Sight, b: Sight): Sight => (a === 'clear' || b === 'clear' ? 'clear' : a === 'faint' || b === 'faint' ? 'faint' : 'none')

/** Put the scene's boxes from..to in `slot` of THINGS. */
function take(f: Frame, from: number, to: number, slot: (i: number) => number): void {
  const a = f.scene.boxes
  for (let i = from; i < to; i++) {
    const o = i * STRIDE
    THINGS.add([a[o]!, a[o + 1]!, a[o + 2]!], [a[o + 3]!, a[o + 4]!, a[o + 5]!], [a[o + 6]!, a[o + 7]!, a[o + 8]!, a[o + 9]!], slot(i))
  }
}

/**
 * How plainly the boxes the scene marked with `tag` show, in the main picture or the rear-view mirror: each thing
 * marked on its own (a cloud, a box of cargo, a wheel), and the car's parts as part of the car, as the engine looks.
 */
function markSight(f: Frame, tag: MarkTag): Sight {
  const car = tag === 'car' ? undefined : f.scene.marks.find((mk) => mk.tag === 'car')
  const marks = f.scene.marks.filter((mk) => mk.tag === tag)
  const onCar = marks.filter((mk) => car && mk.from >= car.from && mk.to <= car.to)
  let out: Sight = 'none'
  if (car && onCar.length > 0) {
    THINGS.n = 0
    take(f, car.from, car.to, (i) => (onCar.some((mk) => i >= mk.from && i < mk.to) ? 0 : 1))
    out = sightOfThings(f, THINGS, 2)
  }
  for (const mk of marks) {
    if (out === 'clear') break
    if (onCar.includes(mk)) continue
    THINGS.n = 0
    take(f, mk.from, mk.to, () => 0)
    out = best(out, sightOfThings(f, THINGS))
  }
  return out
}

/** fallThrough's hole: the blocks left out round the car, seen as the void where the floor should be. */
function holeSight(f: Frame): Sight {
  THINGS.n = 0
  holeShapes(f.scene.ground, THINGS.of(0))
  return THINGS.n === 0 ? 'none' : sightOfThings(f, THINGS)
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
      const fall = f.scene.ground.hole?.under || s.glitch.fromSky ? car : 'none'
      return { sight: best(hole, fall), why: `hole ${hole}, car falling ${fall}` }
    }
    case 'cloudsFall': {
      const sight = markSight(f, 'cloudsFall')
      return fromHud(sight, `fallen cloud ${sight}`)
    }
    case 'cargoYeet': {
      const sight = markSight(f, 'cargoYeet')
      return fromHud(sight, `cargo on the road ${sight}`)
    }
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

type Flag = { bug: BugId; kind: Disagreement['kind']; why: string }

/** How plainly this tick's frame shows each bug that is on, and whether the engine counts it. */
function sightsOf(s: DriveState, mem: Memory): { bug: BugId; sight: Sight; why: string; oneWay?: boolean; counted: boolean }[] {
  const f = frameOf(s)
  const counted = bugsOnScreen(s)
  return s.bugs.map((bug) => ({ bug, ...sightOf(s, f, bug, mem), counted: counted.includes(bug) }))
}

const flagsOf = (sights: ReturnType<typeof sightsOf>): Flag[] =>
  sights.flatMap(({ bug, sight, why, oneWay, counted }): Flag[] =>
    counted && sight === 'none' ? [{ bug, kind: 'counted', why }] : !counted && sight === 'clear' && !oneWay ? [{ bug, kind: 'drawn', why }] : [],
  )

/** This tick's disagreements: the frame drawn from `s`, in its window, against the bugs the engine counts on screen. */
export function checkTick(s: DriveState, mem: Memory = newMemory()): Flag[] {
  return flagsOf(sightsOf(s, mem))
}

/**
 * The one-tick rule. A frame lasts 1/60 s. A thing drawn for one frame alone, or counted a frame early or late at the
 * edge of a sighting (a cloud passing through the camera, a sliver of the 8x car: 12 such ticks in 9.75 million on
 * seeds 901 to 980), cannot be seen and answered on that frame. What a player gets is B's answer, and B files a bug
 * when the engine counted it in the last 3 s (core.ts REPORT_WINDOW). So a disagreement on one tick, with the ticks
 * either side agreeing, passes when B's answer on it is the one the picture supports: it files the bug if and only if
 * the frames of the last 3 s showed it (or show it faintly, where either answer is fair). The check works that out
 * on every such tick; a disagreement two ticks running, or one where B is wrong, always fails.
 */
export interface Excused extends Disagreement {
  /** What B does on the tick, and why that is right by the picture. */
  b: string
}

export interface CheckOptions {
  /** The window the playtest is drawn in (default the verifiers' 590x400). */
  size?: Size
  /** One-tick disagreements on which B gives the answer the picture supports. */
  excused?: (d: Excused) => void
  /** Called after each tick's step, before it is judged: a test makes the engine slip with it. */
  meddle?: (s: DriveState) => void
}

/**
 * Run one playtest for `secs` seconds of drive (or to its end) and pass each disagreement to `report`; one-tick
 * disagreements B answers right go to `excused` instead.
 */
export function checkCase(c: Case, secs: number, report: (d: Disagreement) => void, opts: CheckOptions = {}): number {
  const { size = VERIFIER_SIZE, excused = () => {}, meddle } = opts
  const s = startPlaytest(c)
  const drive = c.driver === 'wild' ? wild(c.seed) : botInput
  const mem = newMemory()
  const screen = { w: size.w, h: size.h, covers: c.cover ? [c.cover] : [] }
  /** When the frame last showed each bug, plainly or faintly. */
  const shownAt: Partial<Record<BugId, number>> = {}
  /** Last tick's disagreements, waiting to see whether the next tick repeats them, with B's answer on them. */
  let waiting: { d: Disagreement; right: string | null }[] = []
  let ticks = 0
  const settle = (now: Flag[]) => {
    for (const w of waiting) {
      const again = now.some((x) => x.bug === w.d.bug && x.kind === w.d.kind)
      if (!again && w.right !== null) excused({ ...w.d, b: w.right })
      else report(w.d)
    }
  }
  // Title and packing come before the drive; bound the ticks generously.
  for (let i = 0; i < 60 * (secs + 130); i++) {
    step(s, { ...drive(s), screen })
    // Once the end card is up nothing can be reported, and nothing is counted.
    if (s.phase === 'over' || (s.phase === 'drive' && driveTime(s) > secs)) break
    ticks++
    meddle?.(s)
    const sights = sightsOf(s, mem)
    for (const x of sights) if (x.sight !== 'none') shownAt[x.bug] = s.t
    const flags = flagsOf(sights)
    const repeated = waiting.filter((w) => flags.some((x) => x.bug === w.d.bug && x.kind === w.d.kind))
    settle(flags)
    const filable = reportable(s)
    waiting = flags.map((x) => {
      const d: Disagreement = { tier: c.tier, seed: c.seed, bugs: c.bugs, driver: c.driver, tick: s.tick, t: round2(s.t), drive: round2(driveTime(s)), ...x }
      // A disagreement that carries on from last tick is no longer one tick: it fails as it stands.
      if (repeated.some((w) => w.d.bug === x.bug && w.d.kind === x.kind)) return { d, right: null }
      const files = filable.includes(x.bug) || s.found.includes(x.bug)
      const shown = shownAt[x.bug] !== undefined && s.t - shownAt[x.bug]! <= REPORT_WINDOW
      const right = files === shown ? (files ? `B files it; the frames showed it ${round2(s.t - shownAt[x.bug]!)} s ago` : 'B files nothing; nothing of it showed in the last 3 s') : null
      return { d, right }
    })
  }
  settle([])
  return ticks
}

const round2 = (x: number) => Math.round(x * 100) / 100
