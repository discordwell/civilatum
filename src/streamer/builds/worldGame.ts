import { mend } from '../world/saved'
import { placeAt } from '../world/land/where'
import type { Game, Input, Moment as Happened, State, World } from '../world/types'
import { DT, GOAL_LINGER, driveTime, end, glimpse, moment, newTest, reachGoal } from './core'
import { isObj, shorter } from './json'
import { BUILDS, PIVOT } from './ladder'
import type { BugId, BuildConfig, EndBeat, PlaytestInput, WorldTest } from './types'

// A game on the open world's engine as a playtest: the thin layer between any Game (src/streamer/world/types.ts) and the
// stream. It starts the build's game with the bugs that are on, tells the stream what happens in it, counts the bugs one
// sees, and ends the playtest. The game knows nothing of any of it. The engine comes with worldLoad.ts, by import(), so
// nothing here may name it but as a type (what world/saved.ts takes of it is a die).

/** A game ready to be played: its map built, and the engine that runs it. */
export interface Loaded {
  /** Each has rules of its own, and nobody here looks into them. */
  game: Game<any>
  w: World
  create(w: World, o: { seed: number; bugs: readonly string[]; ride: Game['ride']; at?: State['safe']; found?: readonly string[] }): State
  step(w: World, s: State, input: Input): void
}

/** Nobody who plays is ever out of time. The autopilot gives up here, should it be stuck. */
const GIVES_UP_SEC = 300
/** Seconds between two things that have no name for the stream. */
const WOW_SEC = 8
/** Moments a playtest keeps: a person's has no end, and is saved every two seconds. */
const KEPT = 120
/** How often a game is asked what it wants to have again, and the most it may say, as JSON. */
const MEMORY_TICKS = 60
const MEMORY_MOST = 1024
/** How often the run is told where he stands, if that is so many metres from where he stood. */
const STANDS_TICKS = 180
const STANDS_OFF = 3
/**
 * Whoever is in it cannot go on, or sees nothing: the menu without a way out, the man who sells barrels until the wagon stands, the camera in the cheese, the picture
 * upside down, the wall of fog.
 */
const HOLDS: readonly BugId[] = ['pauseSoftlock', 'stopEverySecond', 'cameraInside', 'controlsFlip', 'fogWall']
/** The autopilot looks at a title this long, and presses something. */
const TITLE_SEC = 3

/** All of a playtest but the game's own state. */
export const blank = (cfg: BuildConfig, input: PlaytestInput): Omit<WorldTest, 'world'> => ({
  ...newTest(cfg.id, input.seed, input.bugs, input.known ?? []),
  progress: { have: 0, need: 0 },
  falls: 0,
  longestFall: 0,
  falling: null,
  been: [],
  forgot: 0,
  wowAt: -WOW_SEC,
  memory: JSON.stringify(input.memory) ?? '',
})

export function createWorldTest(cfg: BuildConfig, input: PlaytestInput, g: Loaded): WorldTest {
  const test = blank(cfg, input)
  return { ...test, world: begin(test.bugs, input, g) }
}

function begin(bugs: readonly BugId[], input: PlaytestInput, { game, w, create }: Loaded): State {
  const s = create(w, { seed: input.seed, bugs, ride: game.ride, at: input.at ?? undefined, found: input.hats })
  if (input.names) s.names = [...input.names]
  if (input.unasked) s.unasked = { n: input.unasked }
  s.finish = input.finish
  s.game = game.begin(s, w, input.level ?? 0, input.memory)
  return s
}

/** Over before it was loaded: Esc, or a game that would not come. */
export const neverPlayed = (cfg: BuildConfig, input: PlaytestInput): WorldTest => {
  const s = { ...blank(cfg, input), world: null as unknown as State }
  end(s, 'quit')
  return s
}

/**
 * One tick. `capped`: the autopilot's playtest ends when it has taken far too long; a person's ends at the goal, with Esc, or
 * never. What shows is counted before the goal is: a bug on screen at the goal keeps its stamp away.
 */
export function stepWorldTest(s: WorldTest, { game, w, step }: Loaded, input: Input, capped: boolean): void {
  if (s.phase === 'over') return
  s.tick++
  s.t += DT
  const { world } = s
  const last = world.moments.at(-1)
  // Reporting it is the way out, and only these ones': every other bug stays until Claude has mended it.
  if (world.bugs.some((b) => HOLDS.includes(b as BugId) && s.found.includes(b as BugId))) world.bugs = world.bugs.filter((b) => !HOLDS.includes(b as BugId) || !s.found.includes(b as BugId))
  // A title or a pause stops the playtest's clock and nothing else: what is broken in them can be reported.
  if (game.holds?.(world.game, world)) s.driveStart += DT
  else step(w, world, game.input?.(world.game, world, w, input) ?? input)
  game.step(world.game, world, w, input)
  for (let i = last ? world.moments.lastIndexOf(last) + 1 : 0; i < world.moments.length; i++) tell(s, world.moments[i]!, w)
  watchFall(s, w)
  for (const b of game.showing(world.game, world, w)) if (s.bugs.includes(b as BugId)) glimpse(s, b as BugId)
  for (const n = game.marks?.(world.game, world) ?? 0; (s.marks ?? 0) < n; s.marks = (s.marks ?? 0) + 1) moment(s, { kind: 'mark', t: s.t, weight: 0 })
  const { done, ...progress } = game.goal(world.game, world)
  s.progress = progress
  if (s.tick % MEMORY_TICKS === 0 || (done && !s.goalReached)) remember(s, game.keep?.(world.game, world))
  if (s.tick % STANDS_TICKS === 0 && BUILDS[s.build].tier > PIVOT) stands(s)
  if (done && !s.goalReached) {
    reachGoal(s)
    // The goal is the end of it. A few seconds there, to enjoy it and to report what is still on screen.
    s.closing = { tick: s.tick + Math.round((game.linger ?? GOAL_LINGER) / DT), why: 'goal', bug: null }
  }
  if (s.moments.length > 2 * KEPT) s.forgot += s.moments.splice(0, s.moments.length - KEPT).length
  if (s.closing) {
    if (game.ends) s.closing.runs = game.ends(world.game, world)
    if (s.closing.runs) s.closing.tick++
    if (s.tick >= s.closing.tick) end(s, s.closing.why)
  } else if (capped && driveTime(s) >= GIVES_UP_SEC) end(s, 'time')
}

/** What the game wants to have again goes to the run as it changes, so that no end of a playtest can lose it. */
function remember(s: WorldTest, memory: unknown): void {
  const now = JSON.stringify(memory) ?? ''
  if (now === s.memory || now.length > MEMORY_MOST) return
  s.memory = now
  moment(s, { kind: 'memory', t: s.t, memory, weight: 0 })
}

/** The finished game goes on where he left it, whatever ended it (sim/systems/shop). */
function stands(s: WorldTest): void {
  const { at, yaw } = s.world.safe
  const was = s.stood
  if (was && Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2]) < STANDS_OFF) return
  s.stood = [...at]
  moment(s, { kind: 'stands', t: s.t, at: { at: [...at], yaw }, got: { ...s.progress }, weight: 0 })
}

/** Tell the stream what the game says happened. What is only to be heard (weight 1) is the game's own. */
function tell(s: WorldTest, m: Happened, w: World): void {
  const { t } = s
  const { weight } = m
  switch (m.kind) {
    case 'fall': // once he is down, by watchFall
    case 'thrown':
      return
    case 'save':
      return moment(s, { kind: 'save', t, weight: 2 })
    case 'ending':
      return moment(s, { kind: 'beat', t, beat: m.what as EndBeat, weight: 0 })
    case 'bell':
      return moment(s, { kind: 'bell', t, bell: m.what ?? '', weight: Math.max(3, weight) })
    case 'hat':
      return moment(s, { kind: 'hat', t, hat: m.what ?? '', weight: Math.max(3, weight) })
    case 'place': {
      const file = w.map.places.find((p) => p.id === m.what)?.file ?? m.what ?? ''
      if (s.been.includes(file)) return
      s.been.push(file)
      if (t < 1) return // he begins there
      return moment(s, { kind: 'place', t, file, ...(m.what && { where: m.what }), at: s.world.safe, weight: Math.max(2, weight) })
    }
  }
  if (weight < 2) return
  switch (m.kind) {
    case 'climb': // in the climb on top of the island he falls by its own rules: `power` has the metres (places/heap/gate.ts)
      if (m.what !== 'fall') return
      s.falls++
      s.longestFall = Math.max(s.longestFall, Math.round(m.power))
      return moment(s, { kind: 'fall', t, metres: Math.round(m.power * 10) / 10, weight })
    case 'act': {
      const act = `act ${m.what}`
      if (s.been.includes(act)) return
      s.been.push(act)
      return moment(s, { kind: 'act', t, act: m.what ?? '', weight })
    }
    case 'edge': { // over the edge of the way up the mountain, and something has caught him already (places/heap/way/thrown.ts), and `power` has the metres
      const metres = Math.round(m.power * 10) / 10
      s.falls++
      s.longestFall = Math.max(s.longestFall, Math.round(metres))
      return moment(s, { kind: 'fall', t, metres, act: m.what, weight })
    }
    case 'thunk':
      return moment(s, { kind: 'thunk', t, weight: 3 })
    case 'bump':
      return s.world.ride.kind === 'car' ? moment(s, { kind: 'crash', t, weight }) : undefined
    case 'trick':
      return moment(s, { kind: 'trick', t, name: m.what ?? 'flip', points: Math.round(m.power), weight })
    case 'nearMiss':
      return moment(s, { kind: 'nearMiss', t, weight })
  }
  // There is something every few steps, and viewers do not gasp at all of it.
  if (weight < 3 || (weight < 5 && t - s.wowAt < WOW_SEC)) return
  s.wowAt = t
  moment(s, { kind: 'wow', t, weight })
}

/** His middle over his feet, as a fall has it (ride/fall.ts). */
const MIDDLE = 0.6

/** A fall is told when he is down, with the metres from where he stood to where he lies; out of a car it is a crash. */
function watchFall(s: WorldTest, w: World): void {
  const { fall, ride, tick } = s.world
  if (!fall) {
    s.falling = null
    return
  }
  if (s.falling?.tick !== fall.tick) s.falling = { tick: fall.tick, low: Infinity, told: false }
  const f = s.falling
  if (f.told) return
  f.low = Math.min(f.low, fall.him.at[1] - MIDDLE)
  if (tick < fall.up) return
  f.told = true
  s.falls++
  if (ride.kind === 'car') return moment(s, { kind: 'crash', t: s.t, weight: 4 })
  const metres = Math.max(0, Math.round((fall.from.at[1] - f.low) * 10) / 10)
  s.longestFall = Math.max(s.longestFall, Math.round(metres))
  const place = w.map.places[placeAt(w.map, fall.from.at[0], fall.from.at[2])]
  moment(s, { kind: 'fall', t: s.t, metres, weight: metres < 1 ? 2 : metres < 5 ? 3 : metres < 12 ? 4 : 5, ...(place && { where: place.id }) })
}

/** The autopilot's hands. */
export function botWorld(s: WorldTest, { game, w }: Loaded): Input {
  const { world } = s
  if (game.holds?.(world.game, world)) {
    if (s.tick % Math.round(TITLE_SEC / DT) === 0) game.key?.(world.game, 'Enter', world, w)
    return {}
  }
  return game.bot(world.game, world, w)
}

/** Held keys: the same in every game. */
export function worldKeys(held: ReadonlySet<string>): Input {
  const down = (...keys: string[]): number => Number(keys.some((k) => held.has(k)))
  return {
    drive: down('w', 'ArrowUp') - down('s', 'ArrowDown'),
    lean: down('d', 'ArrowRight') - down('a', 'ArrowLeft'),
    jump: held.has(' '),
    squeak: held.has('e'),
  }
}

/** Did this tick's input do something in the game as it stands (played.ts has the old car's)? */
export const worldPlays = (s: WorldTest, i: Input, { game }: Loaded): boolean =>
  s.phase === 'drive' && !s.closing && !s.world.fall && !game.holds?.(s.world.game, s.world) && (i.drive !== 0 || i.lean !== 0 || i.jump === true)

// ---------- saved and back ----------

/** The stream and the ears have long heard of the older ones when a playtest is saved. */
const SAVED = 20

/**
 * As it is saved, every two seconds: a millimetre is as good as thirteen digits, and a quarter of their room. Big Cheese is 30 kB
 * after some minutes, half of it the climb in its basket, and 63 with all 262 loose things knocked about and everybody awake at
 * once (2026-12-28).
 */
export function packed(s: WorldTest): WorldTest {
  const old = Math.max(0, s.moments.length - SAVED)
  const world = { ...s.world, moments: s.world.moments.slice(-SAVED) }
  return shorter({ ...s, world, moments: s.moments.slice(old), forgot: s.forgot + old }, 1e3) as WorldTest
}

/** The saved playtest, if it is this one. Whether its world still plays is known once its game is loaded (takeUp). */
export function savedTest(d: unknown, cfg: BuildConfig, input: PlaytestInput): WorldTest | null {
  if (!isObj(d) || d.seed !== input.seed || d.build !== cfg.id || d.phase === 'over' || !isObj(d.world)) return null
  return { ...blank(cfg, input), ...(d as unknown as WorldTest) }
}

/**
 * A playtest as it was left, maybe by an older version of the game: what the world has got since begins in it as in a new one. The owner has every
 * new version at once, in the middle of a playtest too. Where it does not play for a second all the same, he begins anew.
 */
export function takeUp(d: WorldTest, cfg: BuildConfig, input: PlaytestInput, g: Loaded): WorldTest {
  if (d.world.map === g.w.map.id) {
    const t = structuredClone(d)
    try {
      mend(g.w, t.world, begin(t.bugs, input, g))
      if (plays(structuredClone(t), g)) return t
    } catch {
      // It is another game by now.
    }
  }
  return anew(d, cfg, input, g)
}

function plays(t: WorldTest, g: Loaded): boolean {
  for (let i = 0; i < 60 && t.phase !== 'over'; i++) stepWorldTest(t, g, {}, false)
  return t.world.ride.at.every(Number.isFinite)
}

/** The same playtest in a new world: what he has done and found stays, and on the island, with `there`, he goes on where he last stood. */
export function anew(d: WorldTest, cfg: BuildConfig, input: PlaytestInput, g: Loaded, there = true): WorldTest {
  const { map, safe, found } = d.world
  const at = there && cfg.tier > PIVOT && map === g.w.map.id && safe?.at.every(Number.isFinite) ? { at: safe.at, yaw: safe.yaw } : null
  const memory: unknown = d.memory ? JSON.parse(d.memory) : input.memory
  return { ...structuredClone(d), falling: null, world: begin(d.bugs, { ...input, at, memory, hats: found ?? input.hats }, g) }
}
