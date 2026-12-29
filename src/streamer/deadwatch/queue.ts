// The citizens' office (office.ts) and its rules. Forty of the dead sit and wait, each with a ticket. A board says whose
// turn it is, and he, and nobody else, gets up and comes to window 3. They keep to it in everything: whoever is shot before
// his number is up has it noted, and falls over when it is. A wave is a list of calls. First one number at a time, then two,
// then everybody with a letter; now and then somebody jumps the queue, and the others will not have it; and in a match's last
// round the lunch break ends. Pure, and stepped by the engine.
import { GHOULS } from './bodies'
import type { Ghoul, GhoulKind } from './bodies'
import { between, pick, rand } from './dice'
import type { Rolls } from './dice'
import { bruteCount, hardness, mostIn, runnerShare, sizeNow } from './engine'
import type { DeadwatchEvent, DeadwatchState } from './engine'
import { SEATS } from './office'
import { groundOf } from './places'

/** Seconds the board's flaps turn before it stands still and rings. */
export const FLIP_SEC = 0.5
/** Tiles on the board. */
export const FLAPS = 7

export interface Board {
  /** What it says, or will once the flaps stand still, and what it said before. */
  text: string
  was: string
  /** When the flaps began to turn. */
  at: number
}

/** `n`: how many of the wave it brings. */
export interface Call {
  kind: 'numbers' | 'letter' | 'sly' | 'lunch'
  n: number
}

export interface Queue {
  waiting: Ghoul[]
  board: Board
  /** What this wave has still to call, in order. */
  calls: Call[]
  /** Whose numbers the flaps are turning to: they get up when it rings. */
  coming: number[]
  /** Who got up without being called and has not been seen, and how many will be up in arms about it. */
  sly: { id: number; crowd: number } | null
  /** When he last was seen, or shot in time: the room has a view on both. */
  seenAt: number
  caughtAt: number
  /** When the shutters began to go up: window 3's as the match begins, and the others' after lunch. */
  openAt: number
  lunchAt: number
}

const LETTERS = 'ABCDEFGH'

/** A letter as few as possible have, and two digits nobody has. */
function deal(s: Rolls, waiting: readonly Ghoul[]): string {
  const has = (l: string): number => waiting.filter((g) => g.ticket!.no[0] === l).length
  const least = Math.min(...[...LETTERS].map(has))
  const letter = pick(s, [...LETTERS].filter((l) => has(l) === least))
  for (;;) {
    const no = `${letter}${Math.floor(between(s, 10, 100))}`
    if (!waiting.some((g) => g.ticket!.no.slice(1) === no.slice(1))) return no
  }
}

function sitter(s: Rolls & { nextId: number }, seat: number, kind: GhoulKind, waiting: readonly Ghoul[]): Ghoul {
  const { x, z, yaw } = SEATS[seat]!
  const { pace, hp } = GHOULS[kind]
  return {
    ...{ id: s.nextId++, kind, hp, x, z, px: x, pz: z, yaw, pace: between(s, pace[0], pace[1]) },
    ...{ act: 'sit' as const, actAt: -99, actEnd: Infinity, gait: 0, kx: 0, kz: 0, opening: -1, outward: false, sill: 0 },
    ...{ toX: x, toZ: z, lookAt: 0, clear: false, hitAt: -99, look: rand(s), diedAt: null, headshot: false },
    ticket: { no: deal(s, waiting), seat, up: null, sly: false },
  }
}

/** Seconds into the count-in one looks at a shutter and hears them breathe. */
const OPEN_SEC = 1

/** Everybody in his seat. */
export function newQueue(s: Rolls & { nextId: number }, t: number): Queue {
  const waiting: Ghoul[] = []
  for (const seat of SEATS) waiting.push(sitter(s, seat.id, 'walker', waiting))
  return { waiting, board: { text: 'CLOSED', was: 'CLOSED', at: t - 9 }, calls: [], coming: [], sly: null, seenAt: -99, caughtAt: -99, openAt: t + OPEN_SEC, lunchAt: -99 }
}

/** A wave leaves a few on their benches, however many it is. */
const MOST = 34

/** What the round-th wave of a match calls, `n` of them in all. */
function programme(round: number, n: number): Call[] {
  const out: Call[] = []
  let left = n
  const add = (kind: Call['kind'], k: number): void => {
    const m = Math.min(left, k)
    if (m > 0) out.push({ kind, n: m })
    left -= m
  }
  if (round === 1) {
    while (left > 3) add('numbers', 1)
    add('numbers', 2)
    add('numbers', 1)
  } else if (round === 2) {
    add('numbers', 2)
    add('numbers', 1)
    add('sly', 4)
    while (left > 0) add('numbers', 2)
  } else {
    add('letter', Math.min(5, Math.ceil(n / 2)))
    while (left > 6) add('numbers', 2)
    add('lunch', left)
  }
  return out
}

/** A wave begins: its calls, and everybody back in his seat that it needs. */
export function startCalls(s: DeadwatchState, q: Queue): void {
  s.ground = 'office'
  q.calls = programme(s.round - s.opens.round + 1, Math.min(MOST, sizeNow(s)))
  q.coming = []
  q.sly = null
  for (const seat of SEATS)
    if (!q.waiting.some((g) => g.ticket!.seat === seat.id)) q.waiting.push(sitter(s, seat.id, rand(s) < runnerShare(hardness(s)) ? 'runner' : 'walker', q.waiting))
  // The big one is among them from the start, for everybody to see.
  for (let i = q.waiting.filter((g) => g.kind === 'brute').length; i < bruteCount(hardness(s)); i++) {
    const g = pick(s, q.waiting.filter((x) => x.kind === 'walker' && x.hp === GHOULS.walker.hp))
    Object.assign(g, { kind: 'brute', hp: GHOULS.brute.hp, pace: GHOULS.brute.pace[0] } satisfies Partial<Ghoul>)
  }
  count(s, q)
}

/** Those of the wave who are not up yet. */
function count(s: DeadwatchState, q: Queue): void {
  s.toCome = q.calls.reduce((n, c) => n + c.n, 0) + q.coming.length + (q.sly?.crowd ?? 0)
}

function show(s: DeadwatchState, q: Queue, text: string, events: DeadwatchEvent[], ding = false): void {
  q.board = { text, was: q.board.text, at: s.t }
  events.push({ type: 'board', text, ding })
}

const RISE_SEC: Record<GhoulKind, number> = { walker: 1.5, runner: 0.95, brute: 2.3 }

/** Off his seat and among those who are after the player. */
function getUp(s: DeadwatchState, q: Queue, id: number, events: DeadwatchEvent[], how: { quick?: number; sly?: boolean } = {}): Ghoul {
  const g = q.waiting.find((x) => x.id === id)!
  q.waiting = q.waiting.filter((x) => x !== g)
  Object.assign(g, { act: 'rise', actAt: s.t, actEnd: s.t + RISE_SEC[g.kind] * (how.quick ?? 1) } satisfies Partial<Ghoul>)
  Object.assign(g.ticket!, { up: s.t, sly: how.sly ?? false })
  s.ghouls.push(g)
  events.push({ type: 'spawn', id: g.id, kind: g.kind, opening: -1 })
  return g
}

/** `n` of those who wait: the big one in his turn, and nobody the first calls bring from where one cannot see him. */
function choose(s: DeadwatchState, q: Queue, n: number): number[] {
  const out: number[] = []
  const last = q.calls.length <= 1
  // The first of a round are in the middle of the picture, whichever way one stands at the window.
  const plain = s.t - s.roundAt < 6
  for (let i = 0; i < n; i++) {
    const free = q.waiting.filter((g) => !out.includes(g.id) && (!plain || (Math.abs(g.x - 11.5) < 4.6 && g.z > 3)))
    const big = s.brutes > 0 && last ? free.find((g) => g.kind === 'brute') : undefined
    if (big) s.brutes--
    out.push((big ?? pick(s, free.filter((g) => g.kind !== 'brute'))).id)
  }
  return out
}

/** How fast the numbers follow one another, in seconds. */
const callGap = (hard: number): number => Math.max(1.5, 3.2 - 0.25 * hard)
/** With nobody up it does not wait: the room is quiet for this long and it rings again. */
const LULL_SEC = 1.1

/** Seconds after which somebody has seen him who jumps the queue, however far he got; and how near the windows he is seen at once. */
const SEEN_SEC = 9
const SEEN_Z = 9.6

export function callStep(s: DeadwatchState, q: Queue, events: DeadwatchEvent[]): void {
  if (s.phase !== 'play' && s.phase !== 'down') return
  slyStep(s, q, events)
  if (q.coming.length > 0) {
    if (s.t < q.board.at + FLIP_SEC) return
    for (const id of q.coming) getUp(s, q, id, events)
    q.coming = []
    count(s, q)
    return
  }
  const call = q.calls[0]
  if (!call || q.sly || s.phase !== 'play') return
  const quiet = s.ghouls.length === 0 && s.t >= Math.max(q.board.at + FLIP_SEC, s.killTimes.at(-1) ?? 0) + LULL_SEC
  if (!quiet && (s.t < s.nextSpawnAt || s.ghouls.length + (call.kind === 'numbers' ? call.n : 2) > mostIn(hardness(s)))) return
  q.calls.shift()
  s.nextSpawnAt = s.t + callGap(hardness(s)) * between(s, 0.8, 1.2)
  if (call.kind === 'numbers') {
    q.coming = choose(s, q, call.n)
    show(s, q, q.coming.map((id) => q.waiting.find((g) => g.id === id)!.ticket!.no).join(' '), events, true)
  } else if (call.kind === 'letter') {
    // The letter as many of them have as the wave has room for.
    const of = (l: string): Ghoul[] => q.waiting.filter((g) => g.ticket!.no[0] === l && g.kind !== 'brute')
    const letter = [...LETTERS].sort((a, b) => Math.abs(of(a).length - call.n) - Math.abs(of(b).length - call.n))[0]!
    q.coming = of(letter).map((g) => g.id)
    show(s, q, `ALL ${letter}`, events, true)
  } else if (call.kind === 'sly') {
    // From an outer seat, along the wall.
    const quiet = q.waiting.filter((g) => g.kind === 'walker' && g.hp > 0)
    const at = quiet.sort((a, b) => Math.abs(b.x - 11.5) - Math.abs(a.x - 11.5))[Math.floor(between(s, 0, Math.min(8, quiet.length)))] ?? q.waiting[0]!
    const g = getUp(s, q, at.id, events, { sly: true })
    g.pace = 1.15
    q.sly = { id: g.id, crowd: call.n - 1 }
    events.push({ type: 'sly', what: 'up' })
  } else lunch(s, q, call.n, events)
  count(s, q)
}

function slyStep(s: DeadwatchState, q: Queue, events: DeadwatchEvent[]): void {
  if (!q.sly) return
  const g = s.ghouls.find((x) => x.id === q.sly!.id)
  const { crowd } = q.sly
  if (!g) {
    // Shot in time: they are called as they should be.
    q.sly = null
    q.caughtAt = s.t
    s.nextSpawnAt = s.t + 2.2
    if (crowd > 2) q.calls.unshift({ kind: 'numbers', n: crowd - 2 })
    q.calls.unshift({ kind: 'numbers', n: Math.min(2, crowd) })
    events.push({ type: 'sly', what: 'caught' })
    return count(s, q)
  }
  if (g.act === 'rise' || (g.z < SEEN_Z && s.t - g.ticket!.up! < SEEN_SEC)) return
  q.sly = null
  q.seenAt = s.t
  g.ticket!.sly = false
  g.pace = 2.7
  show(s, q, 'HEY!', events)
  const near = [...q.waiting].filter((x) => x.kind !== 'brute').sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z))
  for (const x of near.slice(0, crowd)) getUp(s, q, x.id, events, { quick: 0.6 }).pace *= 1.2
  events.push({ type: 'sly', what: 'seen' })
  count(s, q)
}

/** The lunch break is over: every window opens, the colleagues come back from the canteen, and all are called at once. */
function lunch(s: DeadwatchState, q: Queue, n: number, events: DeadwatchEvent[]): void {
  s.ground = 'lunch'
  q.lunchAt = s.t
  s.wayFrom = -1
  const doors = groundOf(s).openings.filter((o) => o.dz < 0)
  const back = Math.floor(n / 2)
  for (let i = 0; i < back; i++) {
    const o = doors[i % doors.length]!
    const g = sitter(s, 0, 'walker', [])
    const x = o.out.x
    const z = o.out.z + 0.9 * Math.floor(i / doors.length)
    Object.assign(g, {
      ...{ x, z, px: x, pz: z, yaw: Math.atan2(o.dx, -o.dz), act: 'climb', actAt: s.t, actEnd: s.t + 1.6 + 0.8 * Math.floor(i / doors.length) },
      ...{ opening: o.id, sill: 0, toX: o.in.x, toZ: o.in.z, ticket: undefined, staff: true },
    } satisfies Partial<Ghoul>)
    s.ghouls.push(g)
    events.push({ type: 'spawn', id: g.id, kind: g.kind, opening: o.id })
  }
  q.coming = choose(s, q, n - back)
  show(s, q, 'LUNCH', events)
  events.push({ type: 'lunch' })
}

/** One who still waits is hit. It is noted, and he goes when his number is up. */
export function fileIt(s: DeadwatchState, q: Queue, id: number, damage: number, head: boolean, at: { x: number; y: number; z: number }, events: DeadwatchEvent[]): void {
  const g = q.waiting.find((x) => x.id === id)!
  g.hp -= damage
  g.hitAt = s.t
  if (g.hp <= 0 && head) g.headshot = true
  events.push({ type: 'filed', id, done: g.hp <= 0, at })
}
