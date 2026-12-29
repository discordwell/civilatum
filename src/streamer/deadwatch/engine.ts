// Deadwatch's engine: a basic first-person shooter against waves of the dead (user, 2026-12-21: "It should behave more
// like an actual first-person shooter"; "maybe it looks kind of like Call of Duty Zombies. But really I was thinking
// just like a basic first-person shooter"). You walk, turn and shoot in a place with walls (places.ts); the dead climb in,
// or get up when their number is called (queue.ts), find their way to you and swing; each round is a wave of them, more
// than the last. It is pure and seeded: no DOM, no
// timers, no Math.random. The same seed and the same inputs give the same match, step for step, so a test can replay
// one and a scripted hand can play one with no browser. The view (DeadwatchView.tsx) steps it at DT and draws it; the
// simulation reads only the report (report.ts). Step for step means in one JavaScript engine: the last digits of
// Math.sin differ between Node and Chrome, and a long match drifts apart over them.
import { onWater } from './baths'
import { CORPSE_SEC, GHOULS, RISE_M, hitGhoul, poseOf, rayToRod } from './bodies'
import type { Ghoul, GhoulKind, Part } from './bodies'
import { between, rand } from './dice'
import { castRay, cellOf, distances, hatchOn, inTheClear, pushOut, squareOf, straightWalk, wayOn } from './map'
import type { Ground, GroundId, Opening, Point3, Solid } from './map'
import { groundOf } from './places'
import { callStep, fileIt, hitBoard, letIn, newQueue, startCalls } from './queue'
import type { Queue } from './queue'
import { GULPS, bathStep, floatStep, hitDuck, newPool, slides, slipStep, startSwim, swimStep } from './swim'
import type { Pool } from './swim'

export type { Ghoul, GhoulKind, Part, Pose } from './bodies'
export type { Point3 } from './map'

/** One engine step, in seconds. The view steps at this rate whatever the display's refresh. */
export const DT = 1 / 60

// ---- The player ----

export const EYE = 1.62
export const WALK = 4.3
export const RUN = 6.3
/** Walking back or sideways, as a share of walking forward. */
const BACK = 0.82
export const PLAYER_R = 0.32
export const PITCH_MAX = 1.45
export const MAX_HP = 100
/** Unhurt this long, health comes back at this rate. */
export const REGEN_DELAY = 4
export const REGEN_PER_SEC = 20
export const DOWN_SEC = 3
/**
 * Up again: nothing hurts for this long, and the dead within BLAST_M are thrown back, the nearest of them hurt by
 * BLAST_HURTS. So a round has an end for hands that are down more than they hit.
 */
export const GRACE_SEC = 2
const BLAST_M = 5
const BLAST_HURTS = 100
const HEAD_BLOW = 1.6
/** A blow in this many lands on the player's head. */
const HEAD_SHARE = 0.25

export type GunId = 'pistol' | 'shotgun'

export interface GunDef {
  name: string
  mag: number
  /** The fewest seconds between two shots: a pull of the trigger is a shot, and an autoclicker gains nothing. */
  gap: number
  reload: number
  damage: number
  headDamage: number
  pellets: number
  /** Radians a pellet strays, at most. The pistol shoots where the crosshair is, always. */
  spread: number
  /** Seconds to have it up after a swap. */
  draw: number
}

export const GUNS: Record<GunId, GunDef> = {
  pistol: { name: 'Pistol', mag: 10, gap: 0.12, reload: 1.3, damage: 36, headDamage: 110, pellets: 1, spread: 0, draw: 0.25 },
  shotgun: { name: 'Shotgun', mag: 5, gap: 0.7, reload: 1.9, damage: 26, headDamage: 40, pellets: 9, spread: 0.065, draw: 0.35 },
}
/** Shells in a shotgun found on the floor, those in it included. */
export const SHELLS = 15
/** Seconds it lies there. */
export const LOOT_SEC = 30

/** A click this soon before the gun can fire again still fires it. */
const CLICK_KEEPS = 0.12

/**
 * (user, 2026-12-14) "if you're just sitting around in Overlock or if you're just playing on autopilot, people are
 * just going to be so annoyed." Sitting around, not a breath between waves.
 * No play for this long reads as idle: nothing the hands did changed anything, no call-out, and the game not holding
 * the player (Player.stillSec). A key held against a wall and a weight on the mouse button change nothing. Six seconds
 * is twice the wait to get up again: a hand off the game that long has left it.
 */
export const IDLE_SEC = 6
/** Long enough to read the keys and try them (hud.ts keysOf) before anybody comes. */
export const INTRO_SEC = 5
/** Between waves: the scoreboard, a breath and a reload. */
export const BREAK_SEC = 4
/** What is left of it at least once a rest is over. */
const RESTED_SEC = 3

/**
 * The match. (user, 2026-12-22) "Deadwatch it's winning a Victory Royale or some key match; the game shows fireworks and
 * your character dancing. Normally games don't have big "you lose" animations but we'll make an exception here."
 * Clear `rounds` rounds and it is won; go down `downs` times in one round and it is lost. Each win in a row starts the
 * next match `climb` rounds further on, so a streak ends in the rounds that are too much for the hands on it. The ending
 * plays for `endingSec` and the next match begins.
 */
export const MATCH = { rounds: 3, downs: 5, climb: 2, endingSec: 15 }
export const MULTIKILL_SEC = 3
/**
 * The count of shots gone astray stops here, and a hit pays off this many of them: from the most there can be, one hit
 * is enough to play again (report.ts SPRAY_ASTRAY).
 */
export const ASTRAY_MOST = 10
const HIT_PAYS = 3
/** The report's window is 8 s (stream.md 11), kept in half-second buckets. */
export const BUCKET_SEC = 0.5
export const BUCKETS = 16

/**
 * intro: the count-in. play: the wave. down: out of health, getting up. over: the wave is cleared, the next on its way.
 * ended: the match is won or lost, and its ending plays (Ending).
 */
export type Phase = 'intro' | 'play' | 'down' | 'over' | 'ended'

/**
 * How a match ended, while the scene of it plays. The match's own clock (t) stands still for it, as when the stream is
 * paused: nothing in the match moves, and what the audience is told of the play stays what it was.
 */
export interface Ending {
  won: boolean
  /** Won: matches in a row now, this one with them. Lost: the ones in a row that this loss ended, 0 for none. */
  streak: number
  /** Seconds into it. */
  sec: number
}

export interface Player {
  x: number
  z: number
  px: number
  pz: number
  /** Metres a second. */
  vx: number
  vz: number
  /** Radians: 0 north, growing to the right; up is positive. */
  yaw: number
  pitch: number
  running: boolean
  /** Metres walked, for the footsteps and the gun's sway. */
  stride: number
  hp: number
  gun: GunId
  /** Rounds in each gun, and shells carried for the shotgun; the pistol's never run out. */
  mag: Record<GunId, number>
  shells: number
  reloadUntil: number | null
  readyAt: number
  /** When the hands last swapped guns. */
  drawnAt: number
  triggerHeld: boolean
  /** Engine seconds a pull of the trigger waits for the gun until. */
  wantUntil: number
  firedAt: number
  /** When a shot of theirs last hit. */
  hitAt: number
  lastHurtAt: number
  /** Where the last blow came from, in the player's yaw, and what it hit. */
  hurtFrom: number
  hurtPart: Part
  invulnUntil: number
  /**
   * Seconds of the match since the player last played: turned, walked, pulled the trigger, reloaded or called out. The
   * seconds the game holds the player (down; the count-in and the breather between waves) do not count. Idle is
   * judged by it (IDLE_SEC).
   */
  stillSec: number
  /** Seconds of play with someone to shoot since the last shot (owed): what shows a player who never fires. */
  owedSec: number
  /**
   * How far the shots fired while a wave was on have gone astray: one up for a shot at nobody with somebody there to
   * shoot (owed), a quarter down for a miss near one of the dead (aimedWithin), HIT_PAYS down for a hit, and all of it
   * gone with a hit in the head; from 0 to ASTRAY_MOST. What shows a player who shoots at nobody, however slowly. A shot
   * at the wall of an empty hall is a player trying the gun.
   */
  astray: number
}

/** What happened in one half second: the raw evidence the report sums over its 8 s window. */
export interface Bucket {
  at: number
  /** Shots fired while a wave was on. */
  shots: number
  hits: number
  kills: number
  /** Radians the view turned, all of it added up. */
  travel: number
  /** Seconds of play with someone to shoot: a ghoul in the clear, in the picture or close by (owed). */
  up: number
  /** Seconds the hands did something that changed something. */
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

export type MomentKind = 'headshot' | 'multikill' | 'death' | 'victory' | 'defeat' | OfficeMoment
/**
 * What only the office has (queue.ts): somebody jumps the queue and is seen, or is shot in time; the plant is called; the lunch
 * break is over; one who was shot before his turn falls over when it comes. And the baths (swim.ts): the whistle, and you ran.
 */
export type OfficeMoment = 'sly' | 'caught' | 'plant' | 'lunch' | 'noted' | 'whistle' | 'slip' | 'duck'

/** Something viewers would react to (stream.md 6): a headshot +1, a multikill +2, a death -1, a match won or lost 5; the office's own +1. */
export interface DeadwatchMoment {
  at: number
  kind: MomentKind
  valence: 1 | -1
  size: number
}

export interface Loot {
  id: number
  x: number
  z: number
  until: number
}

/** Where a match is played and how it begins: the later the day, the later the round, with the gun that belongs to it. */
export interface Opener {
  ground: GroundId
  round: number
  gun: GunId
}

export interface DeadwatchState {
  seed: number
  rng: number
  /** Where it is played now (places.ts). */
  ground: GroundId
  /** How today's matches begin. */
  opens: Opener
  /** The office's own: who sits, and what the board says. */
  queue: Queue | null
  /** The baths' own. */
  pool: Pool | null
  /**
   * Day 1's first match, with the lessons between its waves: no blow takes the last of the player's health, its waves are
   * short, and there is always somebody to shoot at.
   */
  mercy: boolean
  /** Between two waves the next does not come before this second; Infinity while he is to be told something first (rest). */
  restUntil: number
  /** Engine seconds since the state was made. Rounds and matches follow one another on this one clock. */
  t: number
  steps: number
  /** The round of this match, MATCH.rounds of them from opens.round on; how hard it is, hardness says. */
  round: number
  /** Matches won in a row. */
  streak: number
  ending: Ending | null
  /** When this round's wave began to come. */
  roundAt: number
  phase: Phase
  phaseAt: number
  player: Player
  ghouls: Ghoul[]
  /** The killed, falling and lying, for the picture alone. */
  corpses: Ghoul[]
  loot: Loot[]
  nextId: number
  /** How many of this wave have still to climb in, and how many of those are the big ones. */
  toCome: number
  brutes: number
  nextSpawnAt: number
  /** How far each square is from the player on foot (map.ts distances), and the square it was measured from. */
  way: number[]
  wayFrom: number
  /** The same for whoever has a key to every door; null while nobody has. */
  wayOpen: number[] | null
  score: number
  /** This round's counts. */
  roundTotals: Totals
  /** Every round's counts, for the report. */
  totals: Totals
  /** The kills of the matches before this one. */
  killsBefore: number
  killTimes: number[]
  moments: DeadwatchMoment[]
  buckets: Bucket[]
}

/** What a pair of hands does in one step. */
export interface DeadwatchInput {
  /** Forward 1, back -1; right 1, left -1. */
  walk: { fwd: number; side: number }
  /** Radians the view turns: right and up are positive. */
  turn: { yaw: number; pitch: number }
  /** The trigger is held down. Each pull fires once. */
  trigger: boolean
  run: boolean
  /** Pressed this step. */
  reload: boolean
  swap: boolean
  /** The player called out (T) this step: talking over the game is playing it. */
  talk?: boolean
}

/** Hands that do nothing. */
export const STILL: DeadwatchInput = {
  walk: { fwd: 0, side: 0 },
  turn: { yaw: 0, pitch: 0 },
  trigger: false,
  run: false,
  reload: false,
  swap: false,
}

// ---- What the view hears about ----

/** Where one pellet ended, and what it met. */
export type ShotHit =
  | { kind: 'ghoul'; id: number; part: Part; at: Point3 }
  | { kind: 'solid'; solid: Solid | null; at: Point3; normal: Point3 }
  /** It leaves a splash and no hole. */
  | { kind: 'water'; at: Point3 }

export type DeadwatchEvent =
  | { type: 'shot'; gun: GunId; from: Point3; hits: ShotHit[] }
  | { type: 'dry' }
  | { type: 'reload'; gun: GunId }
  | { type: 'reloaded'; gun: GunId }
  | { type: 'swap'; gun: GunId }
  | { type: 'hit'; id: number; part: Part; points: number; at: Point3 }
  | { type: 'kill'; id: number; kind: GhoulKind; headshot: boolean; points: number; at: Point3 }
  | { type: 'multikill'; count: number; points: number }
  | { type: 'spawn'; id: number; kind: GhoulKind; opening: number }
  /** The board shows something else; `ding`: it calls somebody. */
  | { type: 'board'; text: string; ding: boolean }
  /** One who still waits was hit: he does not go before it is his turn. `done`: when it is, he will. */
  | { type: 'filed'; id: number; done: boolean; at: Point3 }
  /** Somebody jumps the queue: he gets up; the others see it; he did not get far, and they are pleased. */
  | { type: 'sly'; what: 'up' | 'seen' | 'caught' }
  | { type: 'lunch' }
  /** The baths: everybody out; one has done his lengths; you ran, and the floor is wet. */
  | { type: 'whistle' }
  | { type: 'out'; id: number; at: Point3 }
  | { type: 'slip' }
  | { type: 'duck'; at: Point3 }
  | { type: 'swing'; id: number; kind: GhoulKind; at: Point3 }
  | { type: 'hurt'; id: number; damage: number; part: Part; from: number }
  | { type: 'death' }
  | { type: 'respawn' }
  | { type: 'loot'; at: Point3 }
  | { type: 'pickup'; gun: GunId }
  | { type: 'match' }
  | { type: 'wave'; round: number }
  | { type: 'cleared'; round: number }
  | { type: 'footstep'; running: boolean }

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)
/** An angle in -PI to PI. */
export const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))

// ---- Waves ----

/**
 * How many come in a wave, and how many may be in at once. A wave is a number of them and no clock, so a player who is
 * slow stays in the easy ones: the first rounds are for finding the keys (user, 2026-12-21: "a noob being able to try,
 * make mistakes, and still recover").
 */
export const waveSize = (round: number): number => Math.min(48, 4 + 2 * round)
export const mostIn = (round: number): number => Math.min(16, 2 + round)
/** Seconds between two climbing in; the first few of a wave come together, so nobody waits for it to begin. */
const spawnGap = (round: number): number => Math.max(0.5, 1.8 - 0.15 * round)
export const runnerShare = (round: number): number => clamp(0.12 * (round - 1), 0, 0.55)
/** The big ones: one from the wave of hardness 3, two from 8. */
export const bruteCount = (round: number): number => (round < 3 ? 0 : round < 8 ? 1 : 2)

/** Day 1's first match: 4, 5, 6, so that three waves and what they teach are a few minutes. */
export const sizeNow = (s: DeadwatchState): number => (s.mercy ? 3 + s.round : waveSize(hardness(s)))

/** Which wave of the numbers above this round's is: 0 for a match's first with no streak, further on with one. */
export const hardness = (s: DeadwatchState): number => s.round - 1 + MATCH.climb * s.streak

function startWave(s: DeadwatchState, events: DeadwatchEvent[]): void {
  s.phase = 'play'
  s.phaseAt = s.t
  s.roundAt = s.t
  s.toCome = sizeNow(s)
  s.brutes = bruteCount(hardness(s))
  s.nextSpawnAt = s.t
  s.roundTotals = zeroTotals()
  events.push({ type: 'wave', round: s.round })
  if (s.queue) startCalls(s, s.queue)
  if (s.pool) startSwim(s, s.pool)
}

/** The last round of this match. */
export const lastRound = (s: DeadwatchState): number => s.opens.round + MATCH.rounds - 1

/** Seconds until the next wave, between waves and in the count-in; null while one is on, and while nobody knows. */
export function nextWaveIn(s: DeadwatchState): number | null {
  const at = s.phase === 'intro' ? s.phaseAt + INTRO_SEC : s.phase === 'over' ? Math.max(s.phaseAt + BREAK_SEC, s.restUntil) : Infinity
  return at === Infinity ? null : Math.max(0, at - s.t)
}

/** No wave comes while this is on, and after it the next is counted in. */
export function rest(s: DeadwatchState, on: boolean): void {
  if (on) s.restUntil = Infinity
  else if (s.restUntil === Infinity) s.restUntil = s.t + RESTED_SEC
}

/** How many of this wave are left: in the building and still to come. */
export const waveLeft = (s: DeadwatchState): number => s.ghouls.length + s.toCome

/** Times the player can still go down in this round before the match is lost. */
export const downsLeft = (s: DeadwatchState): number => Math.max(0, MATCH.downs - s.roundTotals.deaths)

// ---- Making a match ----

const zeroTotals = (): Totals => ({ kills: 0, headshots: 0, shots: 0, hits: 0, damageTaken: 0, deaths: 0 })
const emptyBucket = (at: number): Bucket => ({ at, shots: 0, hits: 0, kills: 0, travel: 0, up: 0, input: 0 })
/** When the half second that holds engine second `t` began. */
const bucketAt = (t: number): number => Math.floor(t / BUCKET_SEC + 1e-9) * BUCKET_SEC

/** The player as a match begins: at the start, whole, with a full pistol. */
const freshPlayer = (t: number, { ground, gun }: Opener): Player => {
  const { x, z, yaw } = groundOf({ ground }).start
  const shells = gun === 'shotgun' ? GUNS.shotgun.mag : 0
  return {
    ...{ x, z, px: x, pz: z, vx: 0, vz: 0, yaw, pitch: 0, running: false, stride: 0 },
    ...{ hp: MAX_HP, gun, mag: { pistol: GUNS.pistol.mag, shotgun: shells }, shells: shells && SHELLS - shells, reloadUntil: null, readyAt: 0, drawnAt: t - 99 },
    ...{ triggerHeld: false, wantUntil: t - 1, firedAt: t - 99, hitAt: t - 99 },
    ...{ lastHurtAt: t - 99, hurtFrom: 0, hurtPart: 'body', invulnUntil: 0, stillSec: 0, owedSec: 0, astray: 0 },
  }
}

/** A place with nobody in it but who waits there, and the ways through it measured anew at the next step. */
const emptyPlace = (s: { rng: number; nextId: number }, opens: Opener, t: number) => ({
  ...{ ground: opens.ground, ghouls: [], corpses: [], loot: [], toCome: 0, brutes: 0, wayFrom: -1 },
  queue: opens.ground === 'office' ? newQueue(s, t) : null,
  pool: opens.ground === 'baths' ? newPool() : null,
})

/** How a run's first days begin. */
export const FIRST_OPENER: Opener = { ground: 'depot', round: 1, gun: 'pistol' }

/** `streak`: matches already won in a row, for a run carried on from a save. */
export function createDeadwatch(opts: { seed: number; streak?: number; opens?: Opener }): DeadwatchState {
  const opens = opts.opens ?? FIRST_OPENER
  const m = groundOf(opens)
  const from = cellOf(m, m.start.x, m.start.z)
  const dice = { rng: opts.seed | 0, nextId: 1 }
  const place = emptyPlace(dice, opens, 0)
  return {
    seed: opts.seed,
    ...place,
    ...dice,
    opens,
    mercy: false,
    restUntil: 0,
    t: 0,
    steps: 0,
    round: opens.round,
    streak: opts.streak ?? 0,
    ending: null,
    roundAt: 0,
    phase: 'intro',
    phaseAt: 0,
    player: freshPlayer(0, opens),
    nextSpawnAt: 0,
    way: distances(m, from),
    wayFrom: from,
    wayOpen: null,
    score: 0,
    roundTotals: zeroTotals(),
    totals: zeroTotals(),
    killsBefore: 0,
    killTimes: [],
    moments: [],
    buckets: [emptyBucket(0)],
  }
}

/** Something of the office's own that viewers talk about. */
export const tell = (s: DeadwatchState, kind: OfficeMoment): void => void s.moments.push({ at: s.t, kind, valence: 1, size: 1 })

/** The match is won or lost, now: the streak grows or ends, and the ending begins. */
export function endMatch(s: DeadwatchState, won: boolean): void {
  if (won) s.streak++
  s.ending = { won, streak: s.streak, sec: 0 }
  if (!won) s.streak = 0
  s.phase = 'ended'
  s.phaseAt = s.t
  s.moments.push({ at: s.t, kind: won ? 'victory' : 'defeat', valence: won ? 1 : -1, size: 5 })
  // Nothing is between two steps while the clock stands still.
  for (const x of [s.player, ...s.ghouls]) Object.assign(x, { px: x.x, pz: x.z })
}

/**
 * The round again from its start, for hands that were taken off it (day 1's lesson about your face): the player whole and
 * where a match begins, nobody else in the building, and the wave due at the next step. What was earned stays. How he
 * played before it is no evidence of how he plays now: the report called the first second back a frozen aim.
 */
export function restartRound(s: DeadwatchState): void {
  Object.assign(s, {
    ...{ phase: 'intro', phaseAt: s.t - INTRO_SEC, player: { ...freshPlayer(s.t, s.opens), triggerHeld: true } },
    ...{ ...emptyPlace(s, s.opens, s.t), buckets: [emptyBucket(bucketAt(s.t))] },
  } satisfies Partial<DeadwatchState>)
}

/** Between two rounds he stands where a match begins, looking down the aisle: a lesson took him off the match, and he had been left facing a wall. */
export function backToStart(s: DeadwatchState): void {
  s.player = { ...freshPlayer(s.t, s.opens), triggerHeld: true }
}

/**
 * The next match, on the same clock and dice, with a breather's count-in. Who sat still, never fired or sprayed still did
 * (a new match is no clean slate for a mouse waved about), and a trigger held through the ending is no shot.
 */
function nextMatch(s: DeadwatchState): void {
  const { stillSec, owedSec, astray } = s.player
  Object.assign(s, {
    ...{ round: s.opens.round, ending: null, roundAt: s.t, phase: 'intro', phaseAt: s.t + BREAK_SEC - INTRO_SEC },
    ...{ player: { ...freshPlayer(s.t, s.opens), stillSec, owedSec, astray, triggerHeld: true }, ...emptyPlace(s, s.opens, s.t) },
    ...{ score: 0, roundTotals: zeroTotals(), killsBefore: s.totals.kills, killTimes: [] },
  } satisfies Partial<DeadwatchState>)
}

/**
 * A new stream: yesterday's stray shots and stillness are nobody's business today. The match goes on where it stood, but on a
 * day that begins somewhere else or later on, which begins a match of its own; the streak stays.
 */
export function newDay(s: DeadwatchState, opens: Opener): void {
  if (opens.ground !== s.opens.ground || opens.round !== s.opens.round) {
    s.opens = opens
    nextMatch(s)
    s.phaseAt = s.t
  }
  Object.assign(s.player, { stillSec: 0, owedSec: 0, astray: 0 })
  // In the middle of a wave the day would begin as the last one broke off: with somebody's teeth in him before the first key.
  if (s.phase !== 'play' && s.phase !== 'down') return
  restartRound(s)
  s.phaseAt = s.t + BREAK_SEC - INTRO_SEC
}

/** So long elsewhere, and the dead make room for him when he comes back; so seldom; and the least health he has then. */
export const AWAY = { sec: 2.5, gap: 15, hp: 60 }
/**
 * His hands were elsewhere and are back on the gun: whoever stands over him is thrown off, and he has a moment to look round. Two
 * newcomers of two came back to a zombie in the face and next to no health, five times (2026-12-29).
 */
export function takeUp(s: DeadwatchState): void {
  if (s.phase !== 'play') return
  const p = s.player
  p.hp = Math.max(p.hp, AWAY.hp)
  p.invulnUntil = Math.max(p.invulnUntil, s.t + GRACE_SEC)
  for (const g of s.ghouls) {
    const [dx, dz] = [g.x - p.x, g.z - p.z], d = Math.hypot(dx, dz) || 1
    if (!moves(g) && d < BLAST_M) throwBack(s, g, dx / d, dz / d, 13, 1.3)
  }
}

// ---- Aiming ----

export const eyeOf = (p: Player): Point3 => ({ x: p.x, y: EYE, z: p.z })

/** The unit vector a yaw and a pitch look along. */
export function lookAlong(yaw: number, pitch: number): Point3 {
  const c = Math.cos(pitch)
  return { x: Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }
}

/** The nearest thing a shot from `o` along `d` meets now. */
export function traceShot(s: DeadwatchState, o: Point3, d: Point3): ShotHit {
  const wall = castRay(groundOf(s), o, d)
  let far = wall?.t ?? 60
  let hit: { id: number; part: Part } | null = null
  for (const g of s.ghouls) {
    // Too far to the side for any part of it to be met.
    const bx = g.x - o.x
    const bz = g.z - o.z
    const along = bx * d.x + bz * d.z
    if (along < -1 || along - 1.5 > far || Math.abs(bx * d.z - bz * d.x) > 1.6) continue
    const h = hitGhoul(poseOf(g, s.t), o, d)
    if (h === null || h.t >= far) continue
    far = h.t
    hit = { id: g.id, part: h.part }
  }
  // Whoever still waits stops no bullet that has somebody to go to.
  if (!hit && s.queue)
    for (const g of s.queue.waiting) {
      const h = hitGhoul(poseOf(g, s.t), o, d)
      if (h === null || h.t >= far) continue
      far = h.t
      hit = { id: g.id, part: h.part }
    }
  const at = { x: o.x + d.x * far, y: o.y + d.y * far, z: o.z + d.z * far }
  if (hit) return { kind: 'ghoul', ...hit, at }
  if (wall?.solid?.kind === 'pool' && wall.ny > 0 && onWater(at.x, at.z)) return { kind: 'water', at }
  return { kind: 'solid', solid: wall?.solid ?? null, at, normal: { x: wall?.nx ?? 0, y: wall?.ny ?? 1, z: wall?.nz ?? 0 } }
}

/** A shot is owed to a ghoul in the clear that the player can see, and half of one to one this close behind him. */
const NEAR_M = 7
const IN_VIEW = 0.6
function owed(p: Player, g: Ghoul): number {
  if (!g.clear) return 0
  const dx = g.x - p.x
  const dz = g.z - p.z
  if (Math.abs(wrap(Math.atan2(dx, -dz) - p.yaw)) < IN_VIEW) return 1
  return Math.hypot(dx, dz) < NEAR_M ? 0.5 : 0
}

/** There is somebody to shoot, and how surely: 1 in view, half of one close by, 0 nobody. */
const somebody = (s: DeadwatchState): number => s.ghouls.reduce((most, g) => Math.max(most, owed(s.player, g)), 0)

/**
 * How near a shot must pass to a ghoul's head, body or legs, `t` metres off, to be meant for it: 0.7 m, up to 30
 * degrees of one at arm's length (backed into a corner and side-stepping, an honest hand misses by that), and more down
 * the hall, where a poor hand's miss is wide.
 */
const aimedWithin = (t: number): number => Math.max(Math.min(0.7, 0.55 * t), 0.11 * t)

/** The crosshair is on someone in the clear, or near enough that a shot now is meant for them. */
export function aimingAt(s: DeadwatchState): boolean {
  const o = eyeOf(s.player)
  const d = lookAlong(s.player.yaw, s.player.pitch)
  return s.ghouls.some((g) => {
    if (!g.clear) return false
    const p = poseOf(g, s.t)
    const { off, t } = rayToRod(o, d, p.feet, p.head)
    return t > 0 && off < aimedWithin(t)
  })
}

// ---- One step ----

/** Advances the match by DT. The view turns first, then a shot is tested against what the player saw, then all move. */
export function step(s: DeadwatchState, input: DeadwatchInput): DeadwatchEvent[] {
  if (s.ending) {
    s.ending.sec += DT
    if (s.ending.sec < MATCH.endingSec) return []
    nextMatch(s)
    return [{ type: 'match' }]
  }
  const events: DeadwatchEvent[] = []
  const pl = s.player
  const bucket = currentBucket(s)
  const turned = Math.hypot(input.turn.yaw, input.turn.pitch)
  let acted = turned > 1e-4
  if (acted) {
    pl.yaw = wrap(pl.yaw + input.turn.yaw)
    pl.pitch = clamp(pl.pitch + input.turn.pitch, -PITCH_MAX, PITCH_MAX)
    bucket.travel += turned
  }
  if (s.phase !== 'down') {
    if (shootStep(s, input, events, bucket)) acted = true
    if (walkStep(s, input, events)) acted = true
  } else {
    pl.px = pl.x
    pl.pz = pl.z
  }
  pl.triggerHeld = input.trigger
  if (acted) bucket.input += DT
  if (acted || input.talk) pl.stillSec = 0
  else if (s.phase === 'play') pl.stillSec += DT

  s.t += DT
  s.steps++
  ghoulsStep(s, events)
  const due = s.phase === 'play' ? somebody(s) : 0
  if (due > 0) bucket.up += DT
  pl.owedSec += due * DT
  lootStep(s, events)
  phaseStep(s, events)
  return events
}

function currentBucket(s: DeadwatchState): Bucket {
  const at = bucketAt(s.t)
  let b = s.buckets[s.buckets.length - 1]!
  if (b.at < at - 1e-9) {
    b = emptyBucket(at)
    s.buckets.push(b)
    if (s.buckets.length > BUCKETS) s.buckets.shift()
  }
  return b
}

/** Walks the player; true if they got anywhere by it. */
function walkStep(s: DeadwatchState, input: DeadwatchInput, events: DeadwatchEvent[]): boolean {
  const pl = s.player
  pl.px = pl.x
  pl.pz = pl.z
  let { fwd, side } = slides(s) ? { fwd: 0, side: 0 } : input.walk
  const len = Math.hypot(fwd, side)
  if (len > 1) {
    fwd /= len
    side /= len
  }
  pl.running = input.run && fwd > 0.5 && pl.reloadUntil === null
  const speed = pl.running ? RUN : WALK * (fwd > 0 ? 1 : BACK)
  const sin = Math.sin(pl.yaw)
  const cos = Math.cos(pl.yaw)
  const wantX = (sin * fwd + cos * side) * speed
  const wantZ = (-cos * fwd + sin * side) * speed
  // Up to speed in about a tenth of a second and as quick to stop: it answers the keys and does not skate.
  const k = Math.min(1, DT * (slides(s) ? 1.1 : 18))
  pl.vx += (wantX - pl.vx) * k
  pl.vz += (wantZ - pl.vz) * k
  const from = { x: pl.x, z: pl.z }
  const to = { x: pl.x + pl.vx * DT, z: pl.z + pl.vz * DT }
  for (const g of s.ghouls) {
    if (moves(g)) continue
    const dx = to.x - g.x
    const dz = to.z - g.z
    const d = Math.hypot(dx, dz)
    const min = PLAYER_R + GHOUL_R[g.kind] - 0.05
    if (d >= min || d < 1e-6) continue
    to.x = g.x + (dx / d) * min
    to.z = g.z + (dz / d) * min
  }
  pushOut(groundOf(s), to, PLAYER_R)
  pl.x = to.x
  pl.z = to.z
  const went = Math.hypot(to.x - from.x, to.z - from.z)
  // What a wall took from the speed is gone, not saved up for the corner.
  pl.vx = (to.x - from.x) / DT
  pl.vz = (to.z - from.z) / DT
  const foot = Math.floor(pl.stride / STRIDE)
  pl.stride += went
  if (Math.floor(pl.stride / STRIDE) !== foot) events.push({ type: 'footstep', running: pl.running })
  if (s.pool) slipStep(s, s.pool, events)
  return len > 0 && went > 0.3 * WALK * DT
}

/** Metres between two footsteps. */
export const STRIDE = 1.7

/** The gun; true if the hands did something with it that did something. */
function shootStep(s: DeadwatchState, input: DeadwatchInput, events: DeadwatchEvent[], bucket: Bucket): boolean {
  const pl = s.player
  let acted = false
  if (pl.reloadUntil !== null && s.t >= pl.reloadUntil) {
    pl.reloadUntil = null
    const g = GUNS[pl.gun]
    if (pl.gun === 'shotgun') {
      const load = Math.min(g.mag - pl.mag.shotgun, pl.shells)
      pl.mag.shotgun += load
      pl.shells -= load
    } else pl.mag.pistol = g.mag
    events.push({ type: 'reloaded', gun: pl.gun })
  }
  if (input.swap && pl.mag.shotgun + pl.shells > 0) {
    draw(s, pl.gun === 'pistol' ? 'shotgun' : 'pistol', events)
    acted = true
  }
  if (input.reload && reload(s, events)) acted = true
  const pulled = input.trigger && !pl.triggerHeld
  if (pulled) {
    acted = true
    pl.wantUntil = s.t + CLICK_KEEPS
  }
  // Shots are fired at any time but when down: the breather between waves is no reason for a gun that does nothing.
  if (s.t > pl.wantUntil || pl.reloadUntil !== null || s.t < pl.readyAt) return acted
  pl.wantUntil = -1
  if (pl.mag[pl.gun] <= 0) {
    events.push({ type: 'dry' })
    if (!reload(s, events)) draw(s, 'pistol', events)
    return acted
  }
  fire(s, events, bucket)
  // The last shell gone, the pistol comes back up by itself.
  if (pl.gun === 'shotgun' && pl.mag.shotgun + pl.shells === 0) draw(s, 'pistol', events)
  return acted
}

function draw(s: DeadwatchState, gun: GunId, events: DeadwatchEvent[]): void {
  const pl = s.player
  pl.gun = gun
  pl.reloadUntil = null
  pl.readyAt = Math.max(pl.readyAt, s.t + GUNS[gun].draw)
  pl.drawnAt = s.t
  events.push({ type: 'swap', gun })
}

function reload(s: DeadwatchState, events: DeadwatchEvent[]): boolean {
  const pl = s.player
  const g = GUNS[pl.gun]
  if (pl.reloadUntil !== null || pl.mag[pl.gun] >= g.mag || (pl.gun === 'shotgun' && pl.shells === 0)) return false
  pl.reloadUntil = s.t + g.reload
  events.push({ type: 'reload', gun: pl.gun })
  return true
}

function fire(s: DeadwatchState, events: DeadwatchEvent[], bucket: Bucket): void {
  const pl = s.player
  const gun = GUNS[pl.gun]
  pl.mag[pl.gun]--
  pl.readyAt = s.t + gun.gap
  pl.firedAt = s.t
  pl.owedSec = 0
  // What goes into the wall once the round is won spoils nobody's hits (a newcomer's 54% became 47%, 2026-12-29).
  if (s.phase === 'play') {
    s.roundTotals.shots++
    s.totals.shots++
  }
  const near = aimingAt(s)
  const o = eyeOf(pl)
  const hits: ShotHit[] = []
  for (let i = 0; i < gun.pellets; i++) {
    let { yaw, pitch } = pl
    if (gun.spread > 0) {
      const a = between(s, 0, 2 * Math.PI)
      const r = gun.spread * Math.sqrt(rand(s))
      yaw += Math.cos(a) * r
      pitch += Math.sin(a) * r
    }
    hits.push(traceShot(s, o, lookAlong(yaw, pitch)))
  }
  events.push({ type: 'shot', gun: pl.gun, from: o, hits })
  if (s.queue) hitBoard(s, s.queue, o, lookAlong(pl.yaw, pl.pitch), hits[0] ? Math.hypot(hits[0].at.x - o.x, hits[0].at.y - o.y, hits[0].at.z - o.z) : 60, events)
  if (s.pool) hitDuck(s, s.pool, o, hits, events)
  // A ghoul met by several pellets is hit once by all of them, in the head if any was.
  const hurt = new Map<number, { damage: number; part: Part; at: Point3 }>()
  for (const h of hits) {
    if (h.kind !== 'ghoul') continue
    const was = hurt.get(h.id)
    const damage = (was?.damage ?? 0) + (h.part === 'head' ? gun.headDamage : gun.damage)
    if (was && (was.part === 'head' || h.part === 'body')) was.damage = damage
    else hurt.set(h.id, { damage, part: h.part, at: h.at })
  }
  // A hole in somebody who still waits is a note in his file, and no hit.
  if (s.queue)
    for (const [id, h] of hurt)
      if (!s.ghouls.some((g) => g.id === id)) {
        hurt.delete(id)
        fileIt(s, s.queue, id, h.damage, h.part === 'head', h.at, events)
      }
  if (hurt.size > 0) {
    pl.hitAt = s.t
    s.roundTotals.hits++
    s.totals.hits++
    bucket.hits++
  }
  // A shot at the wall between waves is nobody's autopilot: the evidence is of the waves.
  if (s.phase === 'play') {
    bucket.shots++
    const head = [...hurt.values()].some((h) => h.part === 'head')
    const went = head ? -ASTRAY_MOST : hurt.size > 0 ? -HIT_PAYS : near ? -0.25 : somebody(s) ? 1 : 0
    pl.astray = clamp(pl.astray + went, 0, ASTRAY_MOST)
  }
  for (const [id, h] of hurt) landHit(s, id, h, events, bucket)
}

/** Seconds a hit walker stands reeling, and how hard it is thrown back. */
const REEL_SEC = 0.32
const REEL_PUSH = 1.6
/** A brute reels each time it has lost this much. */
const BRUTE_REELS_AT = 160

function landHit(
  s: DeadwatchState,
  id: number,
  hit: { damage: number; part: Part; at: Point3 },
  events: DeadwatchEvent[],
  bucket: Bucket,
): void {
  const g = s.ghouls.find((x) => x.id === id)!
  const pl = s.player
  const before = g.hp
  g.hp -= hit.damage * (g.act === 'swim' ? GULPS : 1)
  g.hitAt = s.t
  const dx = g.x - pl.x
  const dz = g.z - pl.z
  const d = Math.hypot(dx, dz) || 1
  if (g.hp > 0) {
    s.score += 10
    events.push({ type: 'hit', id, part: hit.part, points: 10, at: hit.at })
    const reels = g.kind !== 'brute' || Math.floor(before / BRUTE_REELS_AT) !== Math.floor(g.hp / BRUTE_REELS_AT)
    // A hit spends its swing: shooting first is the defence.
    if (reels && !moves(g)) throwBack(s, g, dx / d, dz / d, REEL_PUSH, REEL_SEC)
    return
  }
  g.headshot = hit.part === 'head'
  fell(s, g, hit.at, events, bucket)
}

/** One of them is done for: he falls, and it is a kill, a headshot if his last wound was one. */
function fell(s: DeadwatchState, g: Ghoul, at: Point3, events: DeadwatchEvent[], bucket: Bucket): void {
  const { id, headshot } = g
  const points = Math.round(GHOULS[g.kind].score * (headshot ? 1.5 : 1))
  s.score += points
  g.diedAt = s.t
  s.ghouls = s.ghouls.filter((x) => x !== g)
  s.corpses.push({ ...g, px: g.x, pz: g.z })
  s.roundTotals.kills++
  s.totals.kills++
  bucket.kills++
  if (headshot) {
    s.roundTotals.headshots++
    s.totals.headshots++
    s.moments.push({ at: s.t, kind: 'headshot', valence: 1, size: 1 })
  }
  events.push({ type: 'kill', id, kind: g.kind, headshot, points, at })
  if (g.kind === 'brute') {
    s.loot.push({ id: s.nextId++, x: g.x, z: g.z, until: s.t + LOOT_SEC })
    events.push({ type: 'loot', at: { x: g.x, y: 0, z: g.z } })
  }
  s.killTimes = s.killTimes.filter((t) => s.t - t <= MULTIKILL_SEC).concat(s.t)
  const n = s.killTimes.length
  if (n < 3) return
  const bonus = 50 * (n - 2)
  s.score += bonus
  events.push({ type: 'multikill', count: n, points: bonus })
  // Chat sees the third kill as the moment; more in the same burst add score, not another moment.
  if (n === 3) s.moments.push({ at: s.t, kind: 'multikill', valence: 1, size: 2 })
}

// ---- The dead ----

/** How much room each takes. */
const GHOUL_R: Record<GhoulKind, number> = { walker: 0.3, runner: 0.28, brute: 0.45 }
const CLIMB_SEC: Record<GhoulKind, number> = { walker: 1.5, runner: 0.8, brute: 2.2 }
/** Radians a second it can turn. */
const TURN: Record<GhoulKind, number> = { walker: 4, runner: 7, brute: 2.6 }

function act(g: Ghoul, what: Ghoul['act'], t: number, sec = Infinity): void {
  g.act = what
  g.actAt = t
  g.actEnd = t + sec
}

function throwBack(s: DeadwatchState, g: Ghoul, dx: number, dz: number, push: number, sec: number): void {
  act(g, 'reel', s.t, sec)
  g.kx = dx * push
  g.kz = dz * push
}

/** On his way over a sill or off his seat: nothing pushes him, and no hit throws him back. */
const moves = (g: Ghoul): boolean => g.act === 'climb' || g.act === 'rise' || g.act === 'stand' || g.act === 'come' || g.act === 'swim'

/** Over the sill of a hole or a hatch, in or out. */
function climb(s: DeadwatchState, g: Ghoul, o: Opening, outward: boolean): void {
  const to = outward ? o.out : o.in
  act(g, 'climb', s.t, CLIMB_SEC[g.kind])
  Object.assign(g, { opening: o.id, outward, sill: o.sill, toX: to.x, toZ: to.z, yaw: Math.atan2(outward ? -o.dx : o.dx, outward ? o.dz : -o.dz) })
}

/** How far off the middle of the player's view a point is, and whether he sees a hole. */
const offView = (p: Player, at: { x: number; z: number }): number => Math.abs(wrap(Math.atan2(at.x - p.x, p.z - at.z) - p.yaw))
const inSight = (s: DeadwatchState, { in: at }: Opening): boolean =>
  offView(s.player, at) < IN_VIEW && inTheClear(groundOf(s), eyeOf(s.player), { x: at.x, y: EYE, z: at.z })

/** The open hole nearest the middle of what the player sees; undefined when he sees none. */
const holeInSight = (s: DeadwatchState, odds: readonly number[]): Opening | undefined =>
  groundOf(s)
    .openings.filter((o, i) => odds[i]! > 0 && inSight(s, o))
    .sort((a, b) => offView(s.player, a.in) - offView(s.player, b.in))[0]

/** In by a hole a walk of 6 m or more away, the nearer the likelier: they keep coming, and never at your back at once. While day 1 teaches, by one he sees, if he sees any. */
function holeOdds(s: DeadwatchState): number[] {
  const m = groundOf(s)
  const odds = m.openings.map((o) => s.way[cellOf(m, o.in.x, o.in.z)]! / 10).map((d) => (d < 6 ? 0 : 1 / (d * d)))
  if (!s.mercy) return odds
  const seen = odds.map((x, i) => (x > 0 && inSight(s, m.openings[i]!) ? x : 0))
  return seen.some((x) => x > 0) ? seen : odds
}

/** `here`: by this hole, and not by one that is drawn. */
function spawn(s: DeadwatchState, events: DeadwatchEvent[], here?: Opening): void {
  const odds = holeOdds(s)
  let pick = rand(s) * odds.reduce((a, b) => a + b, 0)
  const drawn = groundOf(s).openings[Math.max(0, odds.findIndex((o) => (pick -= o) <= 0 && o > 0))]!
  const opening = here ?? drawn
  const brute = s.brutes > 0 && s.toCome <= Math.ceil(sizeNow(s) * 0.6)
  if (brute) s.brutes--
  const kind: GhoulKind = brute ? 'brute' : rand(s) < runnerShare(hardness(s)) ? 'runner' : 'walker'
  const { pace, hp } = GHOULS[kind]
  // Later waves walk faster, up to the top of a kind's pace by round 8.
  const quick = clamp((hardness(s) - 1) / 7, 0, 1)
  const g: Ghoul = {
    ...{ id: s.nextId++, kind, hp, x: opening.out.x, z: opening.out.z, px: opening.out.x, pz: opening.out.z },
    ...{ yaw: Math.atan2(opening.dx, -opening.dz), pace: between(s, pace[0], pace[0] + (pace[1] - pace[0]) * (0.5 + 0.5 * quick)) },
    ...{ act: 'climb' as const, actAt: s.t, actEnd: s.t + CLIMB_SEC[kind], gait: 0, kx: 0, kz: 0, opening: opening.id, outward: false, sill: opening.sill },
    ...{ toX: opening.in.x, toZ: opening.in.z, lookAt: 0, clear: false, hitAt: -99, look: rand(s), diedAt: null, headshot: false },
  }
  s.toCome--
  s.ghouls.push(g)
  events.push({ type: 'spawn', id: g.id, kind, opening: opening.id })
}

/**
 * While day 1 teaches nobody comes from behind: whoever is behind a wall at his back goes round, and comes in where he looks. The last
 * of a stranger's first wave had walked up to his back while the hall before him was empty (2026-12-29).
 */
function goRound(s: DeadwatchState): void {
  const unseen = s.ghouls.filter((g) => !g.clear && g.hitAt < 0 && g.kind !== 'brute' && offView(s.player, g) > 1)
  if (unseen.length === 0 || !holeInSight(s, holeOdds(s))) return
  s.ghouls = s.ghouls.filter((g) => !unseen.includes(g))
  s.toCome += unseen.length
}

function ghoulsStep(s: DeadwatchState, events: DeadwatchEvent[]): void {
  const pl = s.player
  const m = groundOf(s)
  const here = squareOf(m, pl.x, pl.z)
  if (here !== s.wayFrom) {
    s.wayFrom = here
    s.way = distances(m, here)
    s.wayOpen = s.ghouls.some((g) => g.staff) ? distances(m, here, m.open) : null
  }
  if (s.corpses.length > 0 && s.t - s.corpses[0]!.diedAt! > CORPSE_SEC) s.corpses.shift()
  if (s.mercy && s.phase === 'play') goRound(s)
  // While day 1 teaches, whoever sees nobody to shoot gets one at once where he looks, and the nearest of the others hurries: a
  // stranger stood before an empty hall for ten seconds, and the first of them came from behind.
  const alone = s.mercy && s.phase === 'play' && !s.ghouls.some((g) => owed(pl, g) === 1 || (g.act === 'climb' && s.t - g.actAt < 0.6))
  const hole = alone && s.toCome > 0 ? holeInSight(s, holeOdds(s)) : undefined
  if (s.queue) callStep(s, s.queue, events)
  else if (s.pool) bathStep(s, s.pool, events)
  else if (s.phase === 'play' && s.toCome > 0 && (hole || s.t >= s.nextSpawnAt) && s.ghouls.length < mostIn(hardness(s)) + (hole ? 1 : 0)) {
    spawn(s, events, hole)
    const first = sizeNow(s) - s.toCome < mostIn(hardness(s)) / 2
    s.nextSpawnAt = s.t + (first ? 0.3 : spawnGap(hardness(s))) * between(s, 0.6, 1.4)
  }
  // The last of a wave hurry: nobody walks the hall looking for one straggler.
  const hurry = s.toCome === 0 && s.ghouls.length <= 2 ? 1.35 : 1
  const away = (g: Ghoul): number => s.way[cellOf(m, g.x, g.z)]!
  const next = alone ? s.ghouls.reduce<Ghoul | null>((a, g) => (a && away(a) <= away(g) ? a : g), null) : null
  const eye = eyeOf(pl)
  for (const g of s.ghouls) ghoulStep(s, g, eye, g === next ? 2.6 : hurry, events)
  for (let i = 0; i < s.ghouls.length; i++) {
    const a = s.ghouls[i]!
    if (moves(a)) continue
    for (let j = i + 1; j < s.ghouls.length; j++) {
      const b = s.ghouls[j]!
      const dx = b.x - a.x
      const dz = b.z - a.z
      const min = GHOUL_R[a.kind] + GHOUL_R[b.kind] + 0.06
      const d2 = dx * dx + dz * dz
      if (moves(b) || d2 >= min * min || d2 < 1e-9) continue
      const d = Math.sqrt(d2)
      const push = ((min - d) / d) * 0.25
      a.x -= dx * push
      a.z -= dz * push
      b.x += dx * push
      b.z += dz * push
    }
    const dx = a.x - pl.x
    const dz = a.z - pl.z
    const min = GHOUL_R[a.kind] + PLAYER_R + 0.15
    const d = Math.hypot(dx, dz)
    if (d < min && d > 1e-6) {
      a.x = pl.x + (dx / d) * min
      a.z = pl.z + (dz / d) * min
    }
    pushOut(m, a, GHOUL_R[a.kind])
  }
}

function ghoulStep(s: DeadwatchState, g: Ghoul, eye: Point3, hurry: number, events: DeadwatchEvent[]): void {
  const pl = s.player
  const m = groundOf(s)
  const k = GHOULS[g.kind]
  g.px = g.x
  g.pz = g.z
  // Ten looks a second each, a few of them each step.
  if ((s.steps + g.id) % 6 === 0) {
    const p = poseOf(g, s.t)
    g.clear = inTheClear(m, eye, p.head) || inTheClear(m, eye, p.hips)
  }
  if (g.act === 'climb') {
    const left = g.actEnd - s.t
    const u = left > DT ? DT / left : 1
    g.x += (g.toX - g.x) * u
    g.z += (g.toZ - g.z) * u
    if (left <= 0) act(g, g.swim && g.swim.left > 0 ? 'swim' : 'walk', s.t)
    return
  }
  if (swimStep(s, g, events)) return
  if (g.act === 'rise') {
    // Off the bench and one step forward, the last third of the way.
    const u = clamp((s.t - g.actAt) / (g.actEnd - g.actAt), 0, 1)
    const { x, z } = m.seats[g.ticket!.seat]!
    const go = RISE_M * clamp((u - 0.5) / 0.5, 0, 1)
    g.x = x + Math.sin(g.yaw) * go
    g.z = z - Math.cos(g.yaw) * go
    if (u >= 1) act(g, 'walk', s.t)
    return
  }
  // What was noted while he waited counts now that it is his turn.
  if (g.hp <= 0 && s.t - g.actAt > FILED_SEC) {
    tell(s, 'noted')
    return fell(s, g, poseOf(g, s.t).head, events, currentBucket(s))
  }
  const dx = pl.x - g.x
  const dz = pl.z - g.z
  const dist = Math.hypot(dx, dz)
  if (g.act !== 'walk' && s.t >= g.actEnd) {
    if (g.act === 'swing') {
      blow(s, g, dist, events)
      act(g, 'recover', s.t, k.recover)
    } else act(g, 'walk', s.t)
  }
  if (g.kx !== 0 || g.kz !== 0) {
    g.x += g.kx * DT
    g.z += g.kz * DT
    g.kx *= 0.9
    g.kz *= 0.9
    if (Math.hypot(g.kx, g.kz) < 0.05) g.kx = g.kz = 0
  }
  if (g.act === 'reel' || g.act === 'recover' || g.act === 'stand') return
  const way = (g.staff && s.wayOpen) || s.way
  if (s.t >= g.lookAt) {
    g.lookAt = s.t + 0.2
    const near = dist < 1.2 || straightWalk(m, g.x, g.z, pl.x, pl.z)
    // To the window by a way of his own, or they would all come down the middle.
    const own = near ? null : laneOf(m, way, g)
    const to = near ? { x: pl.x, z: pl.z } : own && straightWalk(m, g.x, g.z, own.out.x, own.out.z) ? own.out : wayOn(m, way, g.x, g.z, g.staff ? m.open : m.walkable)
    g.toX = to.x
    g.toZ = to.z
  }
  const want = Math.atan2(g.toX - g.x, -(g.toZ - g.z))
  const off = wrap(want - g.yaw)
  const most = TURN[g.kind] * DT
  g.yaw = wrap(g.yaw + clamp(off, -most, most))
  if (g.act === 'swing') return
  const facing = Math.abs(wrap(Math.atan2(dx, -dz) - g.yaw))
  if (dist < k.reach && facing < 0.7 && (g.clear || !s.queue)) {
    // Over a player who is down they stand and sway; no blow is owed there.
    if (s.phase === 'down') return
    act(g, 'swing', s.t, k.windup)
    events.push({ type: 'swing', id: g.id, kind: g.kind, at: { x: g.x, y: 1.4, z: g.z } })
    return
  }
  const own = laneOf(m, way, g)
  const through = hatchOn(m, way, g.x, g.z, own && straightWalk(m, g.x, g.z, own.out.x, own.out.z) ? own : null)
  if (through) return climb(s, g, through.hatch, through.outward)
  const go = g.pace * hurry * DT * Math.max(0.15, Math.cos(Math.min(Math.PI / 2, Math.abs(off))))
  g.x += Math.sin(g.yaw) * go
  g.z -= Math.cos(g.yaw) * go
  g.gait += go
}

/** The hatch he makes for from the hall while the player is behind the windows; null for everybody else. */
function laneOf(m: Ground, way: readonly number[], g: Ghoul): Opening | null {
  if (!g.ticket) return null
  const h = m.hatches[Math.floor(((g.look * 13) % 1) * m.hatches.length)]!
  return g.z < h.out.z + 0.55 && way[cellOf(m, h.in.x, h.in.z)]! < way[cellOf(m, h.out.x, h.out.z)]! ? h : null
}

/** Seconds on his feet before what was noted takes effect. */
const FILED_SEC = 0.45

/** The end of a swing: it lands if the player is still in front of it and in reach, on the head one time in four. */
function blow(s: DeadwatchState, g: Ghoul, dist: number, events: DeadwatchEvent[]): void {
  const pl = s.player
  const k = GHOULS[g.kind]
  const part: Part = rand(s) < HEAD_SHARE ? 'head' : 'body'
  const from = Math.atan2(g.x - pl.x, -(g.z - pl.z))
  const facing = Math.abs(wrap(from + Math.PI - g.yaw))
  if (s.phase === 'down' || s.t < pl.invulnUntil || dist > k.reach + 0.3 || facing > 1) return
  const damage = Math.min(s.mercy ? pl.hp - 1 : pl.hp, Math.round(k.damage * (part === 'head' ? HEAD_BLOW : 1)))
  pl.hp -= damage
  pl.lastHurtAt = s.t
  pl.hurtFrom = from
  pl.hurtPart = part
  s.roundTotals.damageTaken += damage
  s.totals.damageTaken += damage
  events.push({ type: 'hurt', id: g.id, damage, part, from })
  if (pl.hp > 0) return
  s.phase = 'down'
  s.phaseAt = s.t
  s.roundTotals.deaths++
  s.totals.deaths++
  Object.assign(pl, { reloadUntil: null, vx: 0, vz: 0, running: false, wantUntil: -1 })
  s.moments.push({ at: s.t, kind: 'death', valence: -1, size: 1 })
  events.push({ type: 'death' })
  // The shotgun is gone with the fall, and every arm drawn back comes down.
  pl.gun = 'pistol'
  pl.mag.shotgun = 0
  pl.shells = 0
  for (const x of s.ghouls) if (x.act === 'swing') act(x, 'recover', s.t, 0.4)
}

/** Metres from which a gun on the floor is picked up. */
const PICKUP_M = 1.1

function lootStep(s: DeadwatchState, events: DeadwatchEvent[]): void {
  if (s.loot.length === 0) return
  if (s.pool) s.loot.forEach(floatStep)
  const pl = s.player
  const near = (l: Loot): boolean => s.phase !== 'down' && Math.hypot(l.x - pl.x, l.z - pl.z) < PICKUP_M
  if (s.loot.some(near)) {
    pl.shells = SHELLS - GUNS.shotgun.mag
    pl.mag.shotgun = GUNS.shotgun.mag
    events.push({ type: 'pickup', gun: 'shotgun' })
    if (pl.gun !== 'shotgun') draw(s, 'shotgun', events)
  }
  s.loot = s.loot.filter((l) => l.until > s.t && !near(l))
}

function phaseStep(s: DeadwatchState, events: DeadwatchEvent[]): void {
  const pl = s.player
  if (s.phase === 'intro' && s.t - s.phaseAt >= INTRO_SEC) startWave(s, events)
  if (s.phase === 'down' && downsLeft(s) === 0) return endMatch(s, false)
  if (s.phase === 'down' && s.t - s.phaseAt >= DOWN_SEC) {
    s.phase = 'play'
    s.phaseAt = s.t
    pl.hp = MAX_HP
    pl.mag.pistol = GUNS.pistol.mag
    pl.invulnUntil = s.t + GRACE_SEC
    events.push({ type: 'respawn' })
    const far = (g: Ghoul): number => Math.hypot(g.x - pl.x, g.z - pl.z)
    const close = s.ghouls.filter((g) => !moves(g) && far(g) < BLAST_M).sort((a, b) => far(a) - far(b))
    if (close[0]) close[0].hp -= BLAST_HURTS
    for (const g of close) {
      const d = far(g) || 1
      if (g.hp > 0) throwBack(s, g, (g.x - pl.x) / d, (g.z - pl.z) / d, 13, 1.3)
      else s.corpses.push({ ...g, px: g.x, pz: g.z, diedAt: s.t })
    }
    s.ghouls = s.ghouls.filter((g) => g.hp > 0)
  }
  if (s.phase === 'play' && s.toCome === 0 && s.ghouls.length === 0) {
    if (s.round >= lastRound(s)) return endMatch(s, true)
    s.phase = 'over'
    s.phaseAt = s.t
    events.push({ type: 'cleared', round: s.round })
    if (s.queue) letIn(s, s.queue, events)
  }
  if (s.phase === 'over' && nextWaveIn(s) === 0) {
    s.round++
    startWave(s, events)
  }
  if (s.phase !== 'down' && s.t - pl.lastHurtAt >= REGEN_DELAY) pl.hp = Math.min(MAX_HP, pl.hp + REGEN_PER_SEC * DT)
  s.moments = s.moments.filter((m) => s.t - m.at <= 12)
}
