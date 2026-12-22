// Deadwatch's engine: a first-person gallery shooter (stream.md section 11). It is pure and seeded: no DOM, no timers,
// no Math.random. The same seed and the same inputs give the same match, step for step, so a test can replay one and a
// bot can play one with no browser. The view (DeadwatchView.tsx) steps it at DT and draws it; the simulation reads only
// the report (report.ts).
//
// The world: you crouch behind a low wall on a rooftop. The Padlock Gang hides behind crates, barriers and pillars,
// pops out, locks on (the keyhole in its padlock head glows) and fires. Shoot them first, or hold cover until the shot
// is spent. Six rounds, then reload.

/** One engine step, in seconds. The view steps at this rate whatever the display's refresh. */
export const DT = 1 / 60

// ---- The camera and the frame ----

/** The safe frame, in frame units, centred on the origin with y down. Everything that can be shot is inside it. */
export const FRAME_W = 1600
export const FRAME_H = 900
export const FOCAL = 1000
/** Where the horizon sits on screen: above the middle, so the floor where the gang stands gets more of the frame. */
export const HORIZON_Y = -70
export const EYE_STAND = 1.55
/** Low enough that the wall hides every enemy, high enough to keep the sky and the city in view while you wait. */
export const EYE_COVER = 0.92
/** The player's own cover: a low wall just in front of the camera, across the whole view, `d` metres thick. */
export const WALL = { z: 1, h: 1.12, d: 0.25 }

/** Where the wall's top edge is on screen: its far edge while you look over it, its near edge while you are down. */
export function wallTopY(cam: Camera): number {
  return project(cam, 0, WALL.h, cam.y > WALL.h ? WALL.z + WALL.d : WALL.z).y
}

export interface Camera {
  x: number
  y: number
}

export interface Projected {
  x: number
  y: number
  /** Frame units per metre at this depth. */
  s: number
}

export function project(cam: Camera, x: number, y: number, z: number): Projected {
  const s = FOCAL / z
  return { x: (x - cam.x) * s, y: HORIZON_Y - (y - cam.y) * s, s }
}

export const smooth = (u: number): number => u * u * (3 - 2 * u)
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v)
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u

export function cameraOf(s: DeadwatchState): Camera {
  return { x: 0, y: lerp(EYE_STAND, EYE_COVER, smooth(s.player.cover)) }
}

// ---- The arena ----

export type SpotLook = 'crate' | 'barrier' | 'pillar' | 'unit'

/** A piece of cover the gang hides behind: a box from (x - w/2, 0, z) to (x + w/2, h, z + d). */
export interface Spot {
  x: number
  z: number
  w: number
  d: number
  h: number
  look: SpotLook
}

/** Low cover (under this height) is ducked behind; tall cover is stood behind and stepped out of. */
export const LOW_COVER = 2

export const SPOTS: readonly Spot[] = [
  { x: -1.2, z: 6, w: 1.8, d: 1, h: 1, look: 'unit' },
  { x: -4.4, z: 8.5, w: 1.7, d: 1, h: 1.1, look: 'crate' },
  { x: 3.6, z: 10, w: 2.4, d: 0.7, h: 1, look: 'barrier' },
  { x: -1.4, z: 13, w: 1.1, d: 1.1, h: 3.4, look: 'pillar' },
  { x: 6.2, z: 14.5, w: 2, d: 1.4, h: 1.3, look: 'unit' },
  { x: -6.8, z: 17, w: 1.9, d: 1.2, h: 2.5, look: 'crate' },
  { x: 2.9, z: 19, w: 3, d: 0.7, h: 1.05, look: 'barrier' },
  { x: -3.4, z: 23, w: 1.2, d: 1.2, h: 3.6, look: 'pillar' },
]

/** The far parapet: shots that miss everything end here. */
export const BACK_Z = 28

// ---- The gang ----

export type EnemyKind = 'latch' | 'pin' | 'deadbolt'

export interface KindDef {
  name: string
  /** Metres, to the top of the padlock's shackle. */
  height: number
  hp: number
  /** Seconds from the keyhole lighting up to the shot. */
  windup: number
  damage: number
  /** Metres a second when it runs between cover. */
  speed: number
  score: number
}

// A body hit takes 1, a head hit 2: a Latch falls to 2 body hits or 1 head hit (stream.md 11).
export const KINDS: Record<EnemyKind, KindDef> = {
  latch: { name: 'Latch', height: 2, hp: 2, windup: 1.5, damage: 15, speed: 3.4, score: 100 },
  pin: { name: 'Pin', height: 1.7, hp: 1, windup: 1.05, damage: 8, speed: 6, score: 150 },
  deadbolt: { name: 'Deadbolt', height: 2.4, hp: 4, windup: 2, damage: 25, speed: 1.3, score: 300 },
}

/** Where an enemy stands: its feet, and how far it is ducked (0 standing, 1 hidden behind low cover). */
export interface Place {
  x: number
  z: number
  crouch: number
}

/** How much a full crouch shrinks a figure: enough to hide a Latch behind a 1 m barrier. */
export const CROUCH_SQUASH = 0.58

export type Act = 'lurk' | 'emerge' | 'aim' | 'recover' | 'hide' | 'dash' | 'walk' | 'flinch'

/** One stretch of an enemy's plan. Its place is a function of time: from `from` at t0 to `to` at t1. */
export interface Leg {
  act: Act
  t0: number
  t1: number
  from: Place
  to: Place
}

export type Part = 'head' | 'body'

export interface Enemy {
  id: number
  kind: EnemyKind
  hp: number
  /** The cover it uses, or null for one that walks in the open. */
  spot: number | null
  /** The plan, drawn with the run's dice: legs[0] is under way. */
  legs: Leg[]
  hitAt: number
  diedAt: number | null
  headshot: boolean
}

// ---- The player and the match ----

export const MAG = 6
export const RELOAD_SEC = 1.2
/** The fewest seconds between two shots: the trigger is semi-automatic, and an autoclicker gains nothing. */
export const SHOT_GAP = 0.11
export const COVER_SEC = 0.16
/** Shots can be fired only while this far out of cover, and enemy shots land only while this far out. */
export const FIRE_COVER_MAX = 0.35
export const SAFE_COVER_MIN = 0.5
export const MAX_HP = 100
export const REGEN_DELAY = 3
export const REGEN_PER_SEC = 5
/**
 * (user, 2026-12-14) "if you're just sitting around in Overlock or if you're just playing on autopilot, people are
 * just going to be so annoyed." Sitting around, not a breath between squads.
 * No play for this long reads as idle: no input, no cover held, no call-out, and the game not holding the player
 * (Player.stillSec). (play-w3f) It was 3 s, the length of a respawn's wait, and a player behind cover between
 * squads read idle. Six is twice that wait, and over four times the longest stretch a scripted player who rests the
 * mouse whenever nobody is out of cover goes without input in play (1.4 s over 20 seeds of 120 s each:
 * .drafts/streamer/notes/build-playfix-w3g/overlock-gaps.ts). A hand off the game that long has left it.
 */
export const IDLE_SEC = 6
export const RESPAWN_SEC = 3
export const RESPAWN_GRACE = 1.5
export const INTRO_SEC = 2
/** In the 'over' phase, a shot starts the next round after this long, so the last panicked click does not. */
export const RESTART_AFTER = 1.2
export const MULTIKILL_SEC = 5
/** Each 4 hits in a row raise the multiplier by one, up to this. A miss drops it a level, damage resets it. */
export const MAX_MULT = 5
export const HITS_PER_MULT = 4
/** The report's window is 8 s (stream.md 11), kept in half-second buckets. */
export const BUCKET_SEC = 0.5
export const BUCKETS = 16

export type Phase = 'intro' | 'play' | 'down' | 'over'

export interface Player {
  hp: number
  ammo: number
  reloadUntil: number | null
  /** 0 standing up and able to shoot, 1 fully down behind the wall. */
  cover: number
  coverHeld: boolean
  aim: { x: number; y: number }
  nextShotAt: number
  lastHurtAt: number
  invulnUntil: number
  /**
   * Seconds of the match since the player last played: any input, the cover key held, or a call-out. The seconds the
   * game holds the player (down, waiting to respawn; the intro's countdown) do not count. Idle is judged by it
   * (IDLE_SEC).
   */
  stillSec: number
  /** When the last shot left the barrel, for the view's recoil. */
  firedAt: number
}

/** What happened in one half second: the raw evidence the report sums over its 8 s window. */
export interface Bucket {
  at: number
  shots: number
  /** Shots fired at someone: landing within AIMED_RADIUS of an enemy out of cover, hit or miss. */
  aimed: number
  hits: number
  kills: number
  /** How far the crosshair travelled, in frame units. */
  travel: number
  /** Seconds at least one enemy was out of cover while the player was alive. */
  up: number
  /** Seconds of input: a step counts when the aim moved, the trigger or reload was pressed, or cover changed. */
  input: number
}

export interface Totals {
  kills: number
  headshots: number
  shots: number
  hits: number
  damageTaken: number
  deaths: number
}

export type MomentKind = 'headshot' | 'multikill' | 'death'

/** Something viewers would react to (stream.md 6): a headshot +1, a multikill +2, a death -1. */
export interface DeadwatchMoment {
  at: number
  kind: MomentKind
  valence: 1 | -1
  size: number
}

export interface DeadwatchState {
  seed: number
  rng: number
  /** Engine seconds since the state was made. Rounds follow one another on this one clock. */
  t: number
  steps: number
  /** Round length in seconds of play after the intro; 0 plays forever. */
  matchSec: number
  round: number
  roundAt: number
  phase: Phase
  phaseAt: number
  player: Player
  enemies: Enemy[]
  nextId: number
  /** The squad on its way: who comes out next, and when. */
  pending: { at: number; kind: EnemyKind }[]
  /** No new squad before this; a new one even with the last still fighting after squadDue. */
  nextSquadAt: number
  squadDue: number
  /** When the last Deadbolt walked in: the big one is an event, not a regular. */
  bigAt: number
  /** Which enemy holds each spot, by SPOTS index. */
  claims: (number | null)[]
  score: number
  streak: number
  mult: number
  bestMult: number
  /** This round's counts. */
  roundTotals: Totals
  /** Every round's counts, for the report. */
  totals: Totals
  best: number
  killTimes: number[]
  moments: DeadwatchMoment[]
  buckets: Bucket[]
}

export interface DeadwatchInput {
  /** Where the crosshair is, in frame units from the frame's centre, y down. */
  aim: { x: number; y: number }
  /** The trigger was pulled this step. */
  fire: boolean
  /** The cover key is held. */
  cover: boolean
  /** The reload key was pressed this step. */
  reload: boolean
  /** The player called out (T) this step: talking over the game is playing it. */
  talk?: boolean
}

// ---- What the view hears about ----

export interface Point3 {
  x: number
  y: number
  z: number
}

export type ShotHit =
  | { kind: 'enemy'; id: number; part: Part; at: Point3 }
  | { kind: 'shield'; id: number; at: Point3 }
  | { kind: 'cover'; spot: number; at: Point3 }
  | { kind: 'wall'; at: Point3 }
  | { kind: 'floor'; at: Point3 }
  | { kind: 'sky' }

export type DeadwatchEvent =
  | { type: 'shot'; aim: { x: number; y: number }; hit: ShotHit }
  | { type: 'dry' }
  | { type: 'reload' }
  | { type: 'reloaded' }
  | { type: 'hit'; id: number; part: Part; points: number }
  | { type: 'kill'; id: number; kind: EnemyKind; headshot: boolean; points: number; at: Point3 }
  | { type: 'multikill'; count: number; points: number }
  | { type: 'spawn'; id: number; kind: EnemyKind }
  | { type: 'enemyFire'; id: number; from: Point3; hurt: boolean; damage: number }
  | { type: 'death' }
  | { type: 'respawn' }
  | { type: 'phase'; phase: Phase }
  | { type: 'cover'; down: boolean }

// ---- Dice: mulberry32 with its state in the match, so a match replays from its seed ----

function rand(s: DeadwatchState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = s.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const between = (s: DeadwatchState, lo: number, hi: number): number => lo + rand(s) * (hi - lo)

// ---- Making a match ----

const zeroTotals = (): Totals => ({ kills: 0, headshots: 0, shots: 0, hits: 0, damageTaken: 0, deaths: 0 })

export function createDeadwatch(opts: { seed: number; matchSec?: number }): DeadwatchState {
  const s: DeadwatchState = {
    seed: opts.seed,
    rng: opts.seed | 0,
    t: 0,
    steps: 0,
    matchSec: opts.matchSec ?? 90,
    round: 0,
    roundAt: 0,
    phase: 'intro',
    phaseAt: 0,
    player: freshPlayer(0),
    enemies: [],
    nextId: 1,
    pending: [],
    nextSquadAt: 0,
    squadDue: 0,
    bigAt: -99,
    claims: SPOTS.map(() => null),
    score: 0,
    streak: 0,
    mult: 1,
    bestMult: 1,
    roundTotals: zeroTotals(),
    totals: zeroTotals(),
    best: 0,
    killTimes: [],
    moments: [],
    buckets: [emptyBucket(0)],
  }
  startRound(s)
  return s
}

function freshPlayer(t: number): Player {
  return {
    hp: MAX_HP,
    ammo: MAG,
    reloadUntil: null,
    cover: 0,
    coverHeld: false,
    // Where the view's and the scripted players' crosshair rests before a hand moves it: their first step is no move.
    aim: { x: 0, y: -40 },
    nextShotAt: t,
    lastHurtAt: -99,
    invulnUntil: t,
    stillSec: 0,
    firedAt: -99,
  }
}

const emptyBucket = (at: number): Bucket => ({ at, shots: 0, aimed: 0, hits: 0, kills: 0, travel: 0, up: 0, input: 0 })

function startRound(s: DeadwatchState): void {
  const aim = s.player.aim
  const stillSec = s.player.stillSec
  s.round++
  s.roundAt = s.t
  s.phase = 'intro'
  s.phaseAt = s.t
  s.player = { ...freshPlayer(s.t), aim, stillSec }
  s.enemies = []
  s.claims = SPOTS.map(() => null)
  s.pending = []
  s.nextSquadAt = s.t + INTRO_SEC + 0.3
  s.squadDue = s.nextSquadAt
  s.bigAt = -99
  s.score = 0
  s.streak = 0
  s.mult = 1
  s.bestMult = 1
  s.roundTotals = zeroTotals()
  s.killTimes = []
}

/**
 * The letter a round earns, set against the scripted players over 90 s (balance.ts): skilled earns S, casual A or B,
 * novice C. A shorter round is judged at the same rate.
 */
export function rankOf(score: number, matchSec = 90): 'S' | 'A' | 'B' | 'C' | 'D' {
  const rate = (score * 90) / Math.max(15, matchSec > 0 ? matchSec : 90)
  return rate >= 120000 ? 'S' : rate >= 60000 ? 'A' : rate >= 25000 ? 'B' : rate >= 5000 ? 'C' : 'D'
}

/** Seconds of play left in this round, or null in an endless match. */
export function timeLeft(s: DeadwatchState): number | null {
  if (s.matchSec <= 0) return null
  return Math.max(0, s.matchSec - Math.max(0, s.t - s.roundAt - INTRO_SEC))
}

/** How far into the round's difficulty ramp: 0 at the start, 1 at the end (or after 90 s of an endless match). */
function pace(s: DeadwatchState): number {
  const played = Math.max(0, s.t - s.roundAt - INTRO_SEC)
  return clamp01(played / (s.matchSec > 0 ? s.matchSec : 90))
}

// ---- Where things are ----

export function placeAt(e: Enemy, t: number): Place {
  const leg = e.legs[0]!
  const span = leg.t1 - leg.t0
  const raw = span <= 0 ? 1 : clamp01((t - leg.t0) / span)
  // Runs and walks keep a steady speed; ducking and stepping out ease in and out.
  const u = leg.act === 'dash' || leg.act === 'walk' ? raw : smooth(raw)
  return {
    x: lerp(leg.from.x, leg.to.x, u),
    z: lerp(leg.from.z, leg.to.z, u),
    crouch: lerp(leg.from.crouch, leg.to.crouch, u),
  }
}

/** Out of cover: the player can see it and it can be shot. A lurking enemy is behind its cover. */
export function exposed(e: Enemy): boolean {
  return e.diedAt === null && e.legs[0]!.act !== 'lurk'
}

/** Seconds until this enemy fires, or null if it is not locking on. */
export function fireIn(e: Enemy, t: number): number | null {
  const leg = e.legs[0]!
  return e.diedAt === null && leg.act === 'aim' ? leg.t1 - t : null
}

export interface Box2 {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** An enemy as the camera sees it: its depth, and its head, body and (Deadbolt) shield as frame-unit boxes. */
export interface EnemyShape {
  z: number
  feet: Projected
  /** Metres from the feet to the top of the shackle, after crouching. */
  tall: number
  head: Box2
  body: Box2
  shield: Box2 | null
}

// Proportions in units of the kind's height: the padlock head is the top 30%, the body under it.
const HEAD_LO = 0.7
const HEAD_HALF_W = 0.115
const BODY_HALF_W = 0.16
const SHIELD_HALF_W = 0.22
const SHIELD_TOP = 0.72

export function enemyShape(cam: Camera, e: Enemy, t: number): EnemyShape {
  const p = placeAt(e, t)
  const H = KINDS[e.kind].height
  const tall = H * (1 - CROUCH_SQUASH * p.crouch)
  const feet = project(cam, p.x, 0, p.z)
  const at = (y: number) => project(cam, p.x, y, p.z).y
  const box = (halfW: number, lo: number, hi: number): Box2 => ({
    x0: feet.x - halfW * H * feet.s,
    x1: feet.x + halfW * H * feet.s,
    y0: at(hi),
    y1: at(lo),
  })
  const shield =
    e.kind === 'deadbolt'
      ? (() => {
          const z = p.z - 0.35
          const f = project(cam, p.x, 0, z)
          return {
            x0: f.x - SHIELD_HALF_W * H * f.s,
            x1: f.x + SHIELD_HALF_W * H * f.s,
            y0: project(cam, p.x, SHIELD_TOP * tall, z).y,
            y1: project(cam, p.x, 0.04 * tall, z).y,
          }
        })()
      : null
  const head = box(HEAD_HALF_W, HEAD_LO * tall, tall)
  return { z: p.z, feet, tall, head, body: box(BODY_HALF_W, 0, HEAD_LO * tall), shield }
}

const inBox = (b: Box2, x: number, y: number): boolean => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1

/** The eight corners of a spot's box, projected, wrapped in their convex hull: what of the frame it hides. */
export function spotOutline(cam: Camera, sp: Spot): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = []
  for (const dx of [-0.5, 0.5])
    for (const y of [0, sp.h])
      for (const z of [sp.z, sp.z + sp.d]) {
        const p = project(cam, sp.x + dx * sp.w, y, z)
        pts.push({ x: p.x, y: p.y })
      }
  return hull(pts)
}

function hull(pts: { x: number; y: number }[]): { x: number; y: number }[] {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const lower: { x: number; y: number }[] = []
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0) lower.pop()
    lower.push(q)
  }
  const upper: { x: number; y: number }[] = []
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0) upper.pop()
    upper.push(q)
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1))
}

function inHull(poly: { x: number; y: number }[], x: number, y: number): boolean {
  // Convex, in a consistent winding: the point is inside when it is on the same side of every edge.
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!
    const b = poly[(i + 1) % poly.length]!
    const c = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)
    if (c === 0) continue
    if (sign === 0) sign = Math.sign(c)
    else if (Math.sign(c) !== sign) return false
  }
  return true
}

/** The point at depth z that the crosshair covers. */
function unproject(cam: Camera, aim: { x: number; y: number }, z: number): Point3 {
  const s = FOCAL / z
  return { x: cam.x + aim.x / s, y: cam.y - (aim.y - HORIZON_Y) / s, z }
}

/** What a shot at this crosshair would hit now: the nearest thing under it. */
export function traceShot(s: DeadwatchState, aim: { x: number; y: number }): ShotHit {
  const cam = cameraOf(s)
  if (aim.y >= wallTopY(cam)) return { kind: 'wall', at: unproject(cam, aim, WALL.z) }
  type Cand = { z: number; hit: () => ShotHit | null }
  const cands: Cand[] = []
  SPOTS.forEach((sp, i) =>
    cands.push({
      z: sp.z,
      hit: () =>
        inHull(spotOutline(cam, sp), aim.x, aim.y) ? { kind: 'cover', spot: i, at: unproject(cam, aim, sp.z) } : null,
    }),
  )
  for (const e of s.enemies) {
    if (!exposed(e)) continue
    const sh = enemyShape(cam, e, s.t)
    if (sh.shield) {
      const shield = sh.shield
      const z = sh.z - 0.35
      const hit = (): ShotHit | null =>
        inBox(shield, aim.x, aim.y) ? { kind: 'shield', id: e.id, at: unproject(cam, aim, z) } : null
      cands.push({ z, hit })
    }
    cands.push({
      z: sh.z,
      hit: () =>
        inBox(sh.head, aim.x, aim.y)
          ? { kind: 'enemy', id: e.id, part: 'head', at: unproject(cam, aim, sh.z) }
          : inBox(sh.body, aim.x, aim.y)
            ? { kind: 'enemy', id: e.id, part: 'body', at: unproject(cam, aim, sh.z) }
            : null,
    })
  }
  cands.sort((a, b) => a.z - b.z)
  for (const c of cands) {
    const h = c.hit()
    if (h) return h
  }
  // Nothing in the way: the floor if the shot points down, else the far parapet or the sky over it.
  if (aim.y > HORIZON_Y) {
    const z = (FOCAL * cam.y) / (aim.y - HORIZON_Y)
    if (z < BACK_Z) return { kind: 'floor', at: unproject(cam, aim, z) }
  }
  const back = unproject(cam, aim, BACK_Z)
  return back.y < 1.4 ? { kind: 'floor', at: back } : { kind: 'sky' }
}

/** A shot counts as aimed when it lands within this many of an enemy's heights from its middle. */
export const AIMED_RADIUS = 0.75

/** Was a shot at this crosshair meant for someone? A struggling player's misses are; a sprayer's are not. */
function aimedAt(s: DeadwatchState, aim: { x: number; y: number }): boolean {
  const cam = cameraOf(s)
  return s.enemies.some((e) => {
    if (!exposed(e)) return false
    const sh = enemyShape(cam, e, s.t)
    const tall = sh.body.y1 - sh.head.y0
    const mid = { x: (sh.body.x0 + sh.body.x1) / 2, y: (sh.head.y0 + sh.body.y1) / 2 }
    return Math.hypot(aim.x - mid.x, aim.y - mid.y) < AIMED_RADIUS * tall
  })
}

// ---- Plans: each enemy's next cycle, drawn with the run's dice ----

function hiddenPlace(sp: Spot): Place {
  const z = sp.z + sp.d + 0.45
  // On the line from the camera through the cover's middle, so the cover hides it whole.
  return { x: (sp.x * z) / sp.z, z, crouch: sp.h < LOW_COVER ? 1 : 0 }
}

function sidePlace(s: DeadwatchState, sp: Spot): Place {
  // Spots near the edge of the frame are stepped out of toward the middle, so nobody shoots from off screen.
  const dir = Math.abs(sp.x) > 3 ? -Math.sign(sp.x) : rand(s) < 0.5 ? -1 : 1
  return { x: sp.x + dir * (sp.w / 2 + 0.55), z: sp.z + sp.d / 2, crouch: 0 }
}

function peekPlace(s: DeadwatchState, e: Enemy, sp: Spot): Place {
  // Popping up over low cover shows only the chest and head: the headshot is the point of it.
  if (sp.h < LOW_COVER && rand(s) < (e.kind === 'pin' ? 0.25 : 0.6)) return { ...hiddenPlace(sp), crouch: 0 }
  return sidePlace(s, sp)
}

const leg = (act: Act, t0: number, sec: number, from: Place, to: Place = from): Leg => ({
  act,
  t0,
  t1: t0 + sec,
  from,
  to,
})

function dist(a: Place, b: Place): number {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

/** A free spot near this one in depth, for a run between cover; null if none. */
function nearSpot(s: DeadwatchState, from: number): number | null {
  const z = SPOTS[from]!.z
  const free = SPOTS.map((_, i) => i).filter((i) => i !== from && s.claims[i] === null && Math.abs(SPOTS[i]!.z - z) < 6)
  return free.length ? free[Math.floor(rand(s) * free.length)]! : null
}

function claim(s: DeadwatchState, e: Enemy, spot: number | null): void {
  if (e.spot !== null && s.claims[e.spot] === e.id) s.claims[e.spot] = null
  e.spot = spot
  if (spot !== null) s.claims[spot] = e.id
}

function windupOf(s: DeadwatchState, e: Enemy): number {
  // The lock-on shortens a little as the round goes on.
  return KINDS[e.kind].windup * lerp(1.08, 0.88, pace(s))
}

/**
 * The next cycle for an enemy standing at `from` at time t: duck behind its cover, wait, come out, lock on, fire, and
 * duck back or run for other cover. After a stagger (`resume`) it sometimes locks on again where it stands.
 */
function planCycle(
  s: DeadwatchState,
  e: Enemy,
  t: number,
  from: Place,
  opts: { firstLurk?: number; resume?: boolean } = {},
): Leg[] {
  const k = KINDS[e.kind]
  if (e.spot === null) {
    // In the open (Deadbolt): walk up the middle behind the shield, stop, lock on, fire, and come on again.
    const x = Math.max(-0.3, Math.min(0.6, from.x + between(s, -0.6, 0.6)))
    const to: Place = { x, z: Math.max(11, from.z - between(s, 2.5, 4)), crouch: 0 }
    const walk = leg('walk', t, Math.max(0.6, dist(from, to) / k.speed), from, to)
    const aim = leg('aim', walk.t1, windupOf(s, e), to)
    return [walk, aim, leg('recover', aim.t1, 0.6, to)]
  }
  const sp = SPOTS[e.spot]!
  const hidden = hiddenPlace(sp)
  const legs: Leg[] = []
  const add = (l: Leg): number => (legs.push(l), l.t1)
  let at = t
  let peek = from
  if (!(opts.resume && rand(s) < 0.45)) {
    if (dist(from, hidden) > 0.05 || from.crouch !== hidden.crouch) at = add(leg('hide', at, 0.25, from, hidden))
    const lurk = opts.firstLurk ?? (e.kind === 'pin' ? between(s, 0.3, 0.8) : between(s, 0.55, 1.4))
    at = add(leg('lurk', at, lurk, hidden))
    peek = peekPlace(s, e, sp)
    at = add(leg('emerge', at, e.kind === 'pin' ? 0.2 : 0.28, hidden, peek))
  }
  at = add(leg('aim', at, windupOf(s, e), peek))
  at = add(leg('recover', at, e.kind === 'pin' ? 0.2 : 0.35, peek))
  // Now and then it runs for other cover instead of ducking back: a moving target, in the open the whole way.
  const next = rand(s) < (e.kind === 'pin' ? 0.6 : 0.25) ? nearSpot(s, e.spot) : null
  if (next === null) {
    add(leg('hide', at, 0.25, peek, hidden))
    return legs
  }
  const dest = sidePlace(s, SPOTS[next]!)
  claim(s, e, next)
  at = add(leg('dash', at, Math.max(0.35, dist(peek, dest) / k.speed), peek, dest))
  add(leg('hide', at, 0.25, dest, hiddenPlace(SPOTS[next]!)))
  return legs
}

/**
 * The gang comes in squads, the members a beat apart, so their lock-ons overlap: the player has to choose whom to shoot
 * first and when to duck. A squad is called when the last one is nearly gone, or when it has had long enough.
 */
function callSquad(s: DeadwatchState): void {
  const p = pace(s)
  const alive = s.enemies.filter((e) => e.diedAt === null).length
  const room = Math.min(maxAlive(s) - alive, SPOTS.filter((_, i) => s.claims[i] === null).length)
  const want = p < 0.15 ? 2 : p < 0.45 ? 2 + Math.floor(rand(s) * 2) : p < 0.75 ? 3 : 3 + Math.floor(rand(s) * 2)
  const size = Math.min(room, want)
  const bigUp = s.enemies.some((e) => e.kind === 'deadbolt' && e.diedAt === null)
  let at = s.t
  // Now and then the big one walks in, with fewer beside it.
  if (p >= 0.35 && !bigUp && s.t - s.bigAt >= 18 && rand(s) < 0.25) {
    s.bigAt = s.t
    s.pending.push({ at, kind: 'deadbolt' })
    at += 0.8
  }
  for (let i = 0; i < size - (s.pending.length > 0 ? 1 : 0); i++) {
    s.pending.push({ at, kind: p >= 0.12 && rand(s) < 0.2 + 0.3 * p ? 'pin' : 'latch' })
    at += between(s, 0.25, 0.6)
  }
  s.nextSquadAt = at + 1
  s.squadDue = at + lerp(6, 4, p)
}

function spawn(s: DeadwatchState, kind: EnemyKind, events: DeadwatchEvent[]): void {
  const free = SPOTS.map((_, i) => i).filter((i) => s.claims[i] === null)
  if (kind !== 'deadbolt' && free.length === 0) return
  const e: Enemy = {
    id: s.nextId++,
    kind,
    hp: KINDS[kind].hp,
    spot: null,
    legs: [],
    hitAt: -99,
    diedAt: null,
    headshot: false,
  }
  if (kind === 'deadbolt') {
    const from: Place = { x: between(s, -0.3, 0.6), z: 26, crouch: 0 }
    e.legs = planCycle(s, e, s.t, from)
  } else {
    const spot = free[Math.floor(rand(s) * free.length)]!
    claim(s, e, spot)
    const sp = SPOTS[spot]!
    if (kind === 'pin') {
      // A Pin sprints in from the side of the roof to its cover.
      const side = sp.x < 0 ? -1 : 1
      const from: Place = { x: side * (sp.z * 0.82 + 0.8), z: sp.z + sp.d / 2, crouch: 0 }
      const to = sidePlace(s, sp)
      const run = leg('dash', s.t, dist(from, to) / KINDS.pin.speed, from, to)
      e.legs = [run, ...planCycle(s, e, run.t1, to)]
    } else {
      e.legs = planCycle(s, e, s.t, hiddenPlace(sp), { firstLurk: 0.3 })
    }
  }
  s.enemies.push(e)
  events.push({ type: 'spawn', id: e.id, kind })
}

function maxAlive(s: DeadwatchState): number {
  const p = pace(s)
  return p < 0.15 ? 2 : p < 0.45 ? 3 : p < 0.75 ? 4 : 5
}

// ---- One step ----

const sameAim = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5

/** Advances the match by DT. Shots are tested first, against what the player saw at the end of the last step. */
export function step(s: DeadwatchState, input: DeadwatchInput): DeadwatchEvent[] {
  const events: DeadwatchEvent[] = []
  const pl = s.player
  const moved = !sameAim(input.aim, pl.aim)
  const travel = Math.hypot(input.aim.x - pl.aim.x, input.aim.y - pl.aim.y)
  const acted = moved || input.fire || input.reload || input.cover !== pl.coverHeld
  pl.aim = { x: input.aim.x, y: input.aim.y }
  // (play-w3f) A player behind cover between squads, or calling out with the mouse at rest, read idle after 3 s, and
  // idle is worse than an empty frame on stream. Holding cover and a call-out are play; a respawn's wait and the
  // intro's countdown, when the game holds the player, are no lull of theirs.
  if (acted || input.cover || input.talk) pl.stillSec = 0
  else if (s.phase !== 'down' && s.phase !== 'intro') pl.stillSec += DT

  const bucket = currentBucket(s)
  bucket.travel += travel
  if (acted) bucket.input += DT

  if (s.phase === 'over') {
    if (input.fire && s.t - s.phaseAt >= RESTART_AFTER) {
      startRound(s)
      events.push({ type: 'phase', phase: 'intro' })
    }
  } else {
    playerStep(s, input, events, bucket)
  }

  s.t += DT
  s.steps++
  enemiesStep(s, events, bucket)
  phaseStep(s, events)
  return events
}

function currentBucket(s: DeadwatchState): Bucket {
  const at = Math.floor(s.t / BUCKET_SEC + 1e-9) * BUCKET_SEC
  let b = s.buckets[s.buckets.length - 1]!
  if (b.at < at - 1e-9) {
    b = emptyBucket(at)
    s.buckets.push(b)
    if (s.buckets.length > BUCKETS) s.buckets.shift()
  }
  return b
}

function playerStep(s: DeadwatchState, input: DeadwatchInput, events: DeadwatchEvent[], bucket: Bucket): void {
  const pl = s.player
  const alive = s.phase === 'intro' || s.phase === 'play'
  if (input.cover !== pl.coverHeld && alive) events.push({ type: 'cover', down: input.cover })
  pl.coverHeld = input.cover
  const target = alive && input.cover ? 1 : 0
  const stepC = DT / COVER_SEC
  pl.cover = pl.cover < target ? Math.min(target, pl.cover + stepC) : Math.max(target, pl.cover - stepC)

  if (!alive) return
  if (pl.reloadUntil !== null && s.t >= pl.reloadUntil) {
    pl.reloadUntil = null
    pl.ammo = MAG
    events.push({ type: 'reloaded' })
  }
  if (input.reload && pl.reloadUntil === null && pl.ammo < MAG) {
    pl.reloadUntil = s.t + RELOAD_SEC
    events.push({ type: 'reload' })
  }
  if (input.fire && s.phase === 'play') {
    if (pl.reloadUntil !== null || pl.cover > FIRE_COVER_MAX || s.t < pl.nextShotAt) return
    if (pl.ammo <= 0) {
      events.push({ type: 'dry' })
      return
    }
    pl.ammo--
    pl.nextShotAt = s.t + SHOT_GAP
    pl.firedAt = s.t
    s.roundTotals.shots++
    s.totals.shots++
    bucket.shots++
    if (aimedAt(s, pl.aim)) bucket.aimed++
    const hit = traceShot(s, pl.aim)
    events.push({ type: 'shot', aim: { ...pl.aim }, hit })
    if (hit.kind === 'enemy') landHit(s, hit.id, hit.part, hit.at, events, bucket)
    else missed(s)
  }
}

function missed(s: DeadwatchState): void {
  // A miss drops the multiplier one level, not to nothing: one slip should not erase a good run.
  s.streak = Math.max(0, (s.mult - 2) * HITS_PER_MULT)
  s.mult = 1 + Math.floor(s.streak / HITS_PER_MULT)
}

function landHit(s: DeadwatchState, id: number, part: Part, at: Point3, events: DeadwatchEvent[], bucket: Bucket): void {
  const e = s.enemies.find((x) => x.id === id)!
  s.roundTotals.hits++
  s.totals.hits++
  bucket.hits++
  s.streak++
  s.mult = Math.min(MAX_MULT, 1 + Math.floor(s.streak / HITS_PER_MULT))
  s.bestMult = Math.max(s.bestMult, s.mult)
  e.hp -= part === 'head' ? 2 : 1
  e.hitAt = s.t
  if (e.hp > 0) {
    const points = 10 * s.mult
    s.score += points
    events.push({ type: 'hit', id, part, points })
    // A hit staggers it, and a stagger spends its lock-on: shooting first is a defence as good as cover.
    const here = placeAt(e, s.t)
    const back: Place = { ...here, z: here.z + 0.12 }
    e.legs = [leg('flinch', s.t, 0.32, here, back)]
    return
  }
  const k = KINDS[e.kind]
  const head = part === 'head'
  const points = Math.round(k.score * (head ? 1.5 : 1)) * s.mult
  s.score += points
  e.diedAt = s.t
  e.headshot = head
  claim(s, e, null)
  s.roundTotals.kills++
  s.totals.kills++
  bucket.kills++
  if (head) {
    s.roundTotals.headshots++
    s.totals.headshots++
    s.moments.push({ at: s.t, kind: 'headshot', valence: 1, size: 1 })
  }
  events.push({ type: 'kill', id, kind: e.kind, headshot: head, points, at })
  s.killTimes = s.killTimes.filter((t) => s.t - t <= MULTIKILL_SEC).concat(s.t)
  const n = s.killTimes.length
  if (n >= 3) {
    const bonus = 100 * (n - 2) * s.mult
    s.score += bonus
    events.push({ type: 'multikill', count: n, points: bonus })
    // Chat sees the third kill as the moment; more in the same burst add score, not another moment.
    if (n === 3) s.moments.push({ at: s.t, kind: 'multikill', valence: 1, size: 2 })
  }
}

function enemiesStep(s: DeadwatchState, events: DeadwatchEvent[], bucket: Bucket): void {
  const pl = s.player
  const live = s.phase === 'play' || s.phase === 'down'
  // The dead fall for a moment, then leave the state.
  s.enemies = s.enemies.filter((e) => e.diedAt === null || s.t - e.diedAt < 1)
  let anyUp = false
  for (const e of s.enemies) {
    if (e.diedAt !== null) continue
    for (let guard = 0; guard < 8 && e.legs[0]!.t1 <= s.t; guard++) {
      const done = e.legs.shift()!
      if (done.act === 'aim') {
        const k = KINDS[e.kind]
        const muzzle = enemyMuzzle(e, done.to)
        const canHurt = s.phase === 'play' && pl.cover < SAFE_COVER_MIN && s.t >= pl.invulnUntil
        events.push({ type: 'enemyFire', id: e.id, from: muzzle, hurt: canHurt, damage: canHurt ? k.damage : 0 })
        if (canHurt) hurt(s, k.damage, events)
      }
      if (e.legs.length === 0) {
        if (s.phase === 'over') e.legs = [leg('lurk', s.t, 999, done.to)]
        else e.legs = planCycle(s, e, done.t1, done.to, { resume: done.act === 'flinch' })
      }
    }
    if (live && exposed(e)) anyUp = true
  }
  if (anyUp && s.phase === 'play') bucket.up += DT

  if (s.phase !== 'play') return
  while (s.pending.length > 0 && s.pending[0]!.at <= s.t) spawn(s, s.pending.shift()!.kind, events)
  const alive = s.enemies.filter((e) => e.diedAt === null).length
  if (s.pending.length === 0 && s.t >= s.nextSquadAt && (alive <= 1 || s.t >= s.squadDue)) callSquad(s)
}

/** Where an enemy's shot comes from: its gun, held at the chest. */
function enemyMuzzle(e: Enemy, at: Place): Point3 {
  return { x: at.x - 0.12, y: KINDS[e.kind].height * (1 - CROUCH_SQUASH * at.crouch) * 0.55, z: at.z - 0.3 }
}

function hurt(s: DeadwatchState, damage: number, events: DeadwatchEvent[]): void {
  const pl = s.player
  pl.hp = Math.max(0, pl.hp - damage)
  pl.lastHurtAt = s.t
  s.roundTotals.damageTaken += damage
  s.totals.damageTaken += damage
  s.streak = 0
  s.mult = 1
  if (pl.hp > 0) return
  s.phase = 'down'
  s.phaseAt = s.t
  s.roundTotals.deaths++
  s.totals.deaths++
  pl.reloadUntil = null
  s.moments.push({ at: s.t, kind: 'death', valence: -1, size: 1 })
  events.push({ type: 'death' })
  // Every lock-on in progress is dropped: a respawn should not walk into a shot already on its way.
  for (const e of s.enemies) {
    if (e.diedAt !== null || e.legs[0]!.act !== 'aim') continue
    const here = placeAt(e, s.t)
    e.legs = [leg('recover', s.t, 0.4, here)]
  }
}

function phaseStep(s: DeadwatchState, events: DeadwatchEvent[]): void {
  const pl = s.player
  if (s.phase === 'intro' && s.t - s.phaseAt >= INTRO_SEC) {
    s.phase = 'play'
    s.phaseAt = s.t
    events.push({ type: 'phase', phase: 'play' })
  }
  if (s.phase === 'down' && s.t - s.phaseAt >= RESPAWN_SEC) {
    s.phase = 'play'
    s.phaseAt = s.t
    pl.hp = MAX_HP
    pl.ammo = MAG
    pl.reloadUntil = null
    pl.invulnUntil = s.t + RESPAWN_GRACE
    events.push({ type: 'respawn' })
  }
  if (s.phase === 'play' && s.t - pl.lastHurtAt >= REGEN_DELAY) pl.hp = Math.min(MAX_HP, pl.hp + REGEN_PER_SEC * DT)
  const left = timeLeft(s)
  if (left !== null && left <= 0 && (s.phase === 'play' || s.phase === 'down')) {
    if (s.phase === 'down') pl.hp = MAX_HP
    s.phase = 'over'
    s.phaseAt = s.t
    s.best = Math.max(s.best, s.score)
    s.pending = []
    // The gang ducks out of sight and stays there.
    for (const e of s.enemies) {
      if (e.diedAt !== null) continue
      const here = placeAt(e, s.t)
      const sp = e.spot === null ? null : SPOTS[e.spot]!
      const to = sp ? hiddenPlace(sp) : here
      e.legs = [leg('hide', s.t, 0.3, here, to), leg('lurk', s.t + 0.3, 999, to)]
    }
    events.push({ type: 'phase', phase: 'over' })
  }
  s.moments = s.moments.filter((m) => s.t - m.at <= 12)
}
