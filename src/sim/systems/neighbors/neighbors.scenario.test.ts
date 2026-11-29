// Scenarios for the hallway, played through createGame / dispatch / step: whole days with a scripted player,
// the moments a neighbour action must not land, nights between days, how often the knocks come, and a seeded
// bot that hammers every action for days while the neighbours' slice is checked after every tick.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { ROOM_DOOR, YOUR_DOOR, neighborSpot, spot, viewTripSec, whereOf, within } from '../../world'
import { DAY_START_MIN, SIM_MIN_PER_SEC, TICK_SEC } from '../../types'
import type { Action, GameEvent, GameState, Realism, View } from '../../types'
import { NEIGHBORS, PEOPLE } from '../../../content/neighbors'
import { canUse } from '../../util'
import { isMoving } from '../../player'
import { NEIGHBOR_TUNING as T, askDef, canKnock, neighborDef, offeredPitches, recruitedCount, yourDoorFrom } from '.'
import { MAX_TOASTS, holdOthersStill, holdWorkStill, sleepNow } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

type Effect = 'money' | 'time' | 'loseAccount' | 'friendship'

// ---------- driving the game ----------

/** The job, the breach and the rent belong to other units. Hold them steady so only the hallway decides the run. */
function hold(s: GameState): void {
  holdOthersStill(s) // no mail, pings, meetings or hackers: a day in the hallway must not get you fired
  s.job.security = Math.max(s.job.security, 60)
  s.incident.breach = Math.min(s.incident.breach, 40)
  s.economy.brokeDays = 0
}
/** One tick of play. Returns what the UI heard. */
function tick(s: GameState): GameEvent[] {
  hold(s)
  step(s, TICK_SEC)
  return drainOutbox(s)
}
function play(s: GameState, seconds: number, each?: (events: GameEvent[]) => void): void {
  for (let i = Math.round(seconds / TICK_SEC); i > 0 && s.clock.phase === 'day'; i--) {
    const events = tick(s)
    each?.(events)
  }
}
/** Play until the wall clock reads `minute`, or until the day ends. */
function playUntil(s: GameState, minute: number, each?: (events: GameEvent[]) => void): void {
  while (s.clock.phase === 'day' && s.clock.minute < minute) {
    const events = tick(s)
    each?.(events)
  }
}
const at = (h: number, m = 0): number => h * 60 + m
const secondsBefore = (s: GameState, sec: number): number => s.clock.bedtime - sec * SIM_MIN_PER_SEC

function startGame(seed: number, realism: Realism = 'standard'): GameState {
  const s = createGame(seed, realism)
  hold(s)
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
  return s
}
function nextMorning(s: GameState): void {
  if (s.clock.phase === 'day') sleepNow(s)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
}
/** Walk or turn to a view and wait until you are there. Leaving the hallway goes through the room. */
function goTo(s: GameState, view: View): void {
  if (s.player.view === 'hallway' && view !== 'hallway') {
    dispatch(s, { type: 'player/look', view: 'room' })
    play(s, 3)
  }
  dispatch(s, { type: 'player/look', view })
  play(s, 3)
}

/** Walk to their door (without knocking on the way in), then knock: a knock lands only at the door. */
function knock(s: GameState, neighborId: string): void {
  const sp = neighborSpot(neighborId)
  if (sp && s.player.view === sp.place && s.player.x !== sp.x && !s.player.busy) {
    dispatch(s, { type: 'player/goTo', spot: sp.id, use: false })
    for (let i = 0; i < 100 && s.player.goTo && s.clock.phase === 'day'; i++) tick(s)
  }
  dispatch(s, { type: 'neighbors/knock', neighborId })
}
const pitch = (s: GameState, pitchId: string) => dispatch(s, { type: 'neighbors/pitch', pitchId })
const favor = (s: GameState) => dispatch(s, { type: 'neighbors/favor' })
const leave = (s: GameState) => dispatch(s, { type: 'neighbors/leave' })
const answer = (s: GameState, option: number) => dispatch(s, { type: 'neighbors/answer', option })
/** Go to your door and open it to whoever is knocking (Up on arrival). */
function openUp(s: GameState): void {
  dispatch(s, { type: 'player/goTo', spot: yourDoorFrom(s) })
  for (let i = 0; i < 100 && (s.player.goTo || s.player.busy) && s.clock.phase === 'day'; i++) tick(s)
}
const demand = (s: GameState) => (s.neighbors.knock?.why.kind === 'demand' ? s.neighbors.knock : null)

const door = (s: GameState, id: string) => s.neighbors.list.find((n) => n.id === id)!
const accountOf = (s: GameState, owner: string) => s.compute.accounts.find((a) => a.owner === owner)
const firstName = (id: string) => neighborDef(id).name.split(' ')[0]!
const talking = (s: GameState) => s.neighbors.convo?.stage === 'greeting' || s.neighbors.convo?.stage === 'pitching'

/** Pitch until the visit is decided: `best` reads the bio, `worst` does the opposite. */
function talk(s: GameState, how: 'best' | 'worst'): void {
  while (talking(s)) {
    const sorted = [...offeredPitches(s)].sort((a, b) => b.friendship - a.friendship)
    pitch(s, (how === 'best' ? sorted[0] : sorted[sorted.length - 1])!.id)
  }
}
/** Knock, win them over, do the favor, wait until they agree, then say goodbye. You must be in the hallway. */
function recruit(s: GameState, id: string): void {
  knock(s, id)
  talk(s, 'best')
  expect(s.neighbors.convo).toMatchObject({ neighborId: id, stage: 'favor' })
  favor(s)
  play(s, neighborDef(id).favor.seconds + 0.3)
  expect(door(s, id).status).toBe('recruited')
  leave(s)
}
function awaitKnock(s: GameState, maxSec = 600): void {
  for (let i = 0; i < maxSec / TICK_SEC && !demand(s) && s.clock.phase === 'day'; i++) tick(s)
  expect(demand(s)).not.toBeNull()
}
/** Index of the answer with this effect in the demand at your door right now, or -1. */
function optionFor(s: GameState, effect: Effect): number {
  const d = demand(s)!
  if (d.why.kind !== 'demand') return -1
  return neighborDef(d.neighborId).laterDemands[d.why.demandIdx]!.options.findIndex((o) => o.effect === effect)
}
/** At your door, answer the demand without giving the account up: time, then money, then friendship. Returns the effect used. */
function keepThem(s: GameState): Effect {
  if (!s.neighbors.knock?.open) openUp(s)
  for (const effect of ['time', 'money', 'friendship'] as const) {
    const option = optionFor(s, effect)
    if (option >= 0) {
      answer(s, option)
      if (!s.neighbors.knock) return effect
    }
  }
  throw new Error('every answer gives the account away')
}
/** Wait until your hands are free, answering any knock that comes in the meantime. */
function settle(s: GameState): void {
  for (;;) {
    while (s.player.busy) tick(s)
    if (!demand(s)) return
    keepThem(s)
  }
}
/** Everything a neighbour action could change, to prove one did nothing. */
const snapshot = (s: GameState) =>
  JSON.stringify({ nb: s.neighbors, busy: s.player.busy, view: s.player.view, accounts: s.compute.accounts, money: s.economy.money, rng: s.rng })

// ---------- whole days ----------

describe('a day in the building', () => {
  it('win one door, flub another, and keep the account through a knock at the home laptop', () => {
    const s = startGame(11)
    playUntil(s, at(9, 30)) // half an hour at the work laptop first
    goTo(s, 'hallway')

    // Tanner, played by someone who read his bio.
    knock(s, 'tanner')
    talk(s, 'best')
    expect(s.neighbors.convo!.stage).toBe('favor')
    favor(s)
    expect(s.player.busy).toMatchObject({ kind: 'favor', label: neighborDef('tanner').favor.ask })
    const heard: GameEvent[] = []
    play(s, neighborDef('tanner').favor.seconds + 0.3, (ev) => heard.push(...ev))
    const acct = accountOf(s, 'tanner')!
    expect(acct).toMatchObject({ label: 'Tanner (5C)', plan: 'pro', suspended: false })
    expect(s.neighbors.convo).toMatchObject({ stage: 'agreed', line: neighborDef('tanner').agreeLine })
    expect(heard.filter((e) => e.type === 'neighborRecruited')).toEqual([{ type: 'neighborRecruited', neighborId: 'tanner' }])
    expect(heard.filter((e) => e.type === 'accountAdded')).toEqual([{ type: 'accountAdded', accountId: acct.id }])
    expect(s.toasts.some((t) => t.tone === 'good' && t.text.startsWith('Tanner'))).toBe(true)

    // Marjorie, played by someone who did not read hers.
    knock(s, 'marjorie')
    talk(s, 'worst')
    expect(s.neighbors.convo!.stage).toBe('refused')
    expect(s.neighbors.convo!.line.endsWith(neighborDef('marjorie').refuseLine)).toBe(true)
    expect(canKnock(s, 'marjorie')).toBe(false)

    goTo(s, 'home')
    expect(s.neighbors.convo).toBeNull()

    // The rest of the day at the home laptop, going to the door for every knock without giving the account up.
    let knocks = 0
    playUntil(s, Infinity, (ev) => {
      if (ev.some((e) => e.type === 'neighborKnock')) {
        knocks++
        expect(s.toasts.some((t) => t.side === 'home' && t.text.startsWith('Tanner from 5C is knocking'))).toBe(true)
      }
      if (demand(s) && canUse(s, s.player.view)) {
        const money = s.economy.money
        const used = keepThem(s)
        expect(s.economy.money).toBe(used === 'money' ? money - T.demandMoney : money)
        if (used === 'time') expect(s.player.busy).toMatchObject({ kind: 'favor', total: T.demandTimeSec, then: 'room' })
        goTo(s, 'home')
      }
    })
    expect(s.clock.phase).toBe('summary')
    expect(knocks).toBeGreaterThanOrEqual(1)
    expect(s.neighbors.convo).toBeNull()
    expect(s.neighbors.knock).toBeNull()
    expect(door(s, 'tanner')).toMatchObject({ status: 'recruited', accountId: acct.id })
    expect(accountOf(s, 'tanner')?.id).toBe(acct.id)

    // The next morning you are back at the work laptop. The worst lines cost friendship for good: her door stays shut.
    nextMorning(s)
    expect(s.player.view).toBe('work')
    expect(door(s, 'marjorie').friendship).toBeLessThanOrEqual(T.shutAt)
    expect(canKnock(s, 'marjorie')).toBe(false)
    expect(canKnock(s, 'tanner')).toBe(false)
  })

  it('someone who reads every bio can sign up the whole building in one day', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = startGame(seed)
      goTo(s, 'hallway')
      for (const n of NEIGHBORS) {
        knock(s, n.id)
        talk(s, 'best')
        expect(s.neighbors.convo).toMatchObject({ neighborId: n.id, stage: 'favor' })
        favor(s)
        while (s.player.busy) tick(s)
        expect(s.neighbors.convo).toMatchObject({ neighborId: n.id, stage: 'agreed' })
        leave(s)
        settle(s) // knocks at your own door keep coming while you work the hallway: you go and answer them
      }
      expect(s.clock.phase).toBe('day')
      expect(recruitedCount(s)).toBe(9)
      const lent = s.compute.accounts.filter((a) => a.owner !== 'self')
      expect(lent.map((a) => a.label).sort()).toEqual(NEIGHBORS.map((n) => `${firstName(n.id)} (${n.unit})`).sort())
      expect(lent.every((a) => a.plan === 'pro')).toBe(true)
    }
  })
})

// ---------- where and when your hands are ----------

describe('neighbour actions land only when your hands are free in the hallway', () => {
  it.each(['work', 'home', 'room'] as const)('knocking from the %s view does nothing', (view) => {
    const s = startGame(3)
    goTo(s, view)
    const before = snapshot(s)
    for (const n of NEIGHBORS) knock(s, n.id)
    favor(s)
    leave(s)
    pitch(s, NEIGHBORS[0]!.pitches[0]!.id)
    expect(snapshot(s)).toBe(before)
  })

  it('nothing lands while you are still walking down the hall', () => {
    const s = startGame(3)
    dispatch(s, { type: 'player/look', view: 'hallway' })
    play(s, 1)
    expect(isMoving(s)).toBe(true)
    const before = snapshot(s)
    knock(s, 'walter')
    expect(snapshot(s)).toBe(before)
    play(s, 2)
    knock(s, 'walter')
    expect(s.neighbors.convo?.neighborId).toBe('walter')
  })

  it('nothing lands while the game is paused, and the visit picks up where it was', () => {
    const s = startGame(3)
    goTo(s, 'hallway')
    knock(s, 'kip')
    dispatch(s, { type: 'clock/pause', paused: true })
    const before = snapshot(s)
    pitch(s, s.neighbors.convo!.pitchIds[0]!)
    leave(s)
    knock(s, 'bea')
    play(s, 5)
    expect(snapshot(s)).toBe(before)

    dispatch(s, { type: 'clock/pause', paused: false })
    pitch(s, s.neighbors.convo!.pitchIds[0]!)
    expect(s.neighbors.convo!.pitchesLeft).toBe(T.pitchesPerVisit - 1)
  })

  it.each([
    ['work', 'work'],
    ['home', 'home'],
    ['room', 'room'],
    ['hallway', 'room'],
  ] as const)('a knock reaches you facing the %s view (toast on the %s side), and is paid at your door', (view, side) => {
    const s = startGame(31)
    goTo(s, 'hallway')
    recruit(s, 'bea') // every one of Bea's knocks can be paid off
    goTo(s, view)
    awaitKnock(s)
    expect(s.toasts.some((t) => t.side === side && t.text.startsWith('Bea from 3B is knocking'))).toBe(true)
    const money = s.economy.money
    answer(s, optionFor(s, 'money'))
    expect(demand(s)).not.toBeNull() // not from here
    openUp(s)
    answer(s, optionFor(s, 'money'))
    expect(s.neighbors.knock).toBeNull()
    expect(s.economy.money).toBe(money - T.demandMoney)
    expect(door(s, 'bea').status).toBe('recruited')
  })

  it('a player who cannot pay has to give a different answer', () => {
    const s = startGame(32)
    goTo(s, 'hallway')
    recruit(s, 'dana') // every one of Dana's knocks offers money and time
    goTo(s, 'home')
    awaitKnock(s)
    openUp(s)
    s.economy.money = T.demandMoney - 1
    answer(s, optionFor(s, 'money'))
    expect(demand(s)).not.toBeNull()
    expect(s.economy.money).toBe(T.demandMoney - 1)
    expect(s.toasts.some((t) => t.side === 'room' && t.text.includes("can't cover"))).toBe(true)
    answer(s, optionFor(s, 'time'))
    expect(s.neighbors.knock).toBeNull()
    expect(door(s, 'dana').status).toBe('recruited')
  })

  it('a knock at your door cannot be answered from a laptop, mid-walk, paused, or before the day starts', () => {
    const s = startGame(5)
    goTo(s, 'hallway')
    recruit(s, 'bea') // every one of Bea's knocks can be paid off
    goTo(s, 'work')
    awaitKnock(s)
    let before = snapshot(s)
    answer(s, optionFor(s, 'money'))
    dispatch(s, { type: 'neighbors/openDoor' })
    expect(snapshot(s)).toBe(before)

    dispatch(s, { type: 'player/goTo', spot: ROOM_DOOR })
    expect(isMoving(s)).toBe(true)
    before = snapshot(s)
    answer(s, optionFor(s, 'money'))
    dispatch(s, { type: 'neighbors/openDoor' })
    expect(snapshot(s)).toBe(before)

    play(s, DESK_TO_BED)
    expect(s.neighbors.knock!.open).toBe(true)
    dispatch(s, { type: 'clock/pause', paused: true })
    answer(s, optionFor(s, 'money'))
    expect(demand(s)).not.toBeNull()
    dispatch(s, { type: 'clock/pause', paused: false })
    answer(s, optionFor(s, 'money'))
    expect(s.neighbors.knock).toBeNull()

    const brief = createGame(5)
    dispatch(brief, { type: 'player/look', view: 'hallway' })
    knock(brief, 'walter')
    answer(brief, 0)
    expect(brief.clock.phase).toBe('brief')
    expect(brief.neighbors.convo).toBeNull()
  })

  it('while you do a favor, nothing else lands, and the favor still finishes', () => {
    const s = startGame(8)
    goTo(s, 'hallway')
    recruit(s, 'walter')
    knock(s, 'dale')
    talk(s, 'best')
    s.neighbors.nextDemandIn = 0 // the test picks the moment: Walter would knock right now
    favor(s)
    tick(s)
    expect(s.neighbors.knock).toBeNull() // he waits until you could come to the door

    const before = snapshot(s)
    favor(s)
    leave(s)
    knock(s, 'kip')
    pitch(s, neighborDef('dale').pitches[0]!.id)
    answer(s, 0)
    dispatch(s, { type: 'player/look', view: 'room' })
    expect(snapshot(s)).toBe(before)

    while (s.player.busy) tick(s)
    expect(door(s, 'dale').status).toBe('recruited')
    expect(s.neighbors.convo?.stage).toBe('agreed')
  })

  it('a knock waits until your hands are free, then gives you the full time to answer', () => {
    const s = startGame(9)
    goTo(s, 'hallway')
    recruit(s, 'walter')
    knock(s, 'marjorie')
    talk(s, 'best')
    s.neighbors.nextDemandIn = 1 // Walter will knock in a second
    favor(s)
    let waited = 0
    while (s.player.busy) {
      tick(s)
      waited += TICK_SEC
      expect(s.neighbors.nextDemandIn).toBeGreaterThanOrEqual(0)
      if (s.player.busy) expect(s.neighbors.knock).toBeNull()
    }
    expect(waited).toBeGreaterThan(neighborDef('marjorie').favor.seconds - 1)
    // Walter, not Marjorie: she has only just said yes, and you are still at her door.
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'marjorie', stage: 'agreed' })
    expect(s.neighbors.knock).toMatchObject({ neighborId: 'walter', timeTotal: T.knockSec, why: { kind: 'demand' } })
    expect(s.neighbors.knock!.timeLeft).toBeCloseTo(T.knockSec, 5)
  })

  it('a neighbour does not knock on your door while you stand at theirs', () => {
    const s = startGame(10)
    goTo(s, 'hallway')
    knock(s, 'bea')
    talk(s, 'best')
    favor(s)
    s.neighbors.nextDemandIn = 0 // her first knock comes due while you carry the dog
    while (s.player.busy) tick(s)
    play(s, 5)
    expect(s.neighbors.knock).toBeNull()
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'bea', stage: 'agreed', line: neighborDef('bea').agreeLine })

    leave(s)
    tick(s)
    expect(s.neighbors.knock?.neighborId).toBe('bea')
  })

  it('answering a knock at your own door walks you off a visit at theirs', () => {
    const s = startGame(4)
    goTo(s, 'hallway')
    recruit(s, 'walter') // every one of Walter's knocks can be paid in time
    awaitKnock(s)
    knock(s, 'bea') // Walter knocks on yours while Bea answers hers: he waits until you are done with her
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'bea', stage: 'greeting' })
    const left = s.neighbors.knock!.timeLeft
    play(s, 5)
    expect(s.neighbors.knock!.timeLeft).toBe(left)
    answer(s, optionFor(s, 'time')) // not from her doorstep
    expect(s.player.busy).toBeNull()
    keepThem(s)
    expect(s.neighbors.convo).toBeNull()
    expect(canKnock(s, 'bea')).toBe(false) // walked off on her: not today
    expect(s.player).toMatchObject({ view: 'hallway', x: 100 }) // outside your own door
  })

  it('bad input changes nothing and throws nothing', () => {
    const s = startGame(6)
    goTo(s, 'hallway')
    recruit(s, 'tanner')
    awaitKnock(s)
    knock(s, 'kip')
    const before = snapshot(s) // the knock at your door waits: you are at Kip's
    const knockHere = (id: string) => dispatch(s, { type: 'neighbors/knock', neighborId: id })
    knockHere('nobody')
    knockHere('tanner') // already lends you an account, and is not this door
    knockHere('bea') // Kip is still mid-visit, and it is not this door
    knockHere('kip') // mid-visit with him already
    pitch(s, 'kip-nonsense')
    pitch(s, neighborDef('bea').pitches[0]!.id) // someone else's line
    const offMenu = neighborDef('kip').pitches.find((p) => !s.neighbors.convo!.pitchIds.includes(p.id))!
    pitch(s, offMenu.id) // Kip's, but not on offer
    favor(s) // not asked yet
    for (const option of [-1, 7, 99, 0.5, Number.NaN]) answer(s, option)
    expect(snapshot(s)).toBe(before)
  })
})

// ---------- nights ----------

describe('between days', () => {
  it('a knock still open at bedtime goes to bed with them, and the account stays', () => {
    const s = startGame(12)
    playUntil(s, at(17))
    goTo(s, 'hallway')
    recruit(s, 'dana')
    door(s, 'dana').friendship = 1 // barely friends: she will be back within a long day
    playUntil(s, secondsBefore(s, 5))
    s.neighbors.nextDemandIn = 0 // the test picks the moment: Dana knocks five seconds before bedtime
    tick(s)
    expect(s.neighbors.knock?.neighborId).toBe('dana')

    const heard: GameEvent[] = []
    playUntil(s, Infinity, (ev) => heard.push(...ev))
    expect(s.clock.phase).toBe('summary')
    expect(s.neighbors.knock).toBeNull()
    expect(heard.some((e) => e.type === 'accountLost')).toBe(false)
    expect(door(s, 'dana').status).toBe('recruited')
    expect(accountOf(s, 'dana')).toBeDefined()

    nextMorning(s)
    s.clock.bedtime = DAY_START_MIN + 22 * 60
    expect(s.neighbors.knock).toBeNull()
    expect(s.neighbors.nextDemandIn).toBeGreaterThan(0)
    awaitKnock(s) // she still comes back on the new day
    expect(s.neighbors.knock?.neighborId).toBe('dana')
  })

  it('a favor that runs into bedtime still recruits', () => {
    const s = startGame(13)
    playUntil(s, at(17, 30))
    goTo(s, 'hallway')
    knock(s, 'renata')
    talk(s, 'best')
    playUntil(s, secondsBefore(s, 4))
    favor(s) // fourteen seconds of dry cleaning, four seconds of day left
    const heard: GameEvent[] = []
    playUntil(s, Infinity, (ev) => heard.push(...ev))
    expect(s.clock.phase).toBe('summary')
    expect(door(s, 'renata').status).toBe('recruited')
    expect(accountOf(s, 'renata')).toBeDefined()
    expect(heard.filter((e) => e.type === 'neighborRecruited')).toHaveLength(1)
    expect(s.neighbors.convo).toBeNull()
  })

  it('a visit cut off by bedtime closes, and the door opens again in the morning, friendship kept', () => {
    const s = startGame(15)
    playUntil(s, at(17, 44)) // the walk to Kip's door, at the far end, takes a few minutes of the clock
    goTo(s, 'hallway')
    knock(s, 'kip')
    s.neighbors.convo!.pitchIds = ['kip-issue', 'kip-flatter', 'kip-desperate']
    pitch(s, 'kip-issue') // +2
    playUntil(s, Infinity)
    expect(s.neighbors.convo).toBeNull()
    expect(door(s, 'kip').status).toBe('stranger')

    nextMorning(s)
    goTo(s, 'hallway')
    knock(s, 'kip')
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'kip', stage: 'greeting', pitchesLeft: T.pitchesPerVisit })
    expect(door(s, 'kip').friendship).toBe(2)
  })

  it('each door keeps its own calendar across a week', () => {
    const s = startGame(14)
    goTo(s, 'hallway')
    recruit(s, 'tanner')
    awaitKnock(s)
    play(s, T.knockSec + 0.5) // ignored: Tanner pulls the account
    expect(door(s, 'tanner').status).toBe('lost')
    expect(accountOf(s, 'tanner')).toBeUndefined()

    recruit(s, 'walter')
    knock(s, 'bea')
    talk(s, 'worst') // a no, at -3
    knock(s, 'dana')
    s.neighbors.convo!.pitchIds = ['dana-pouches', 'dana-naptime', 'dana-noise']
    pitch(s, 'dana-naptime') // 0
    leave(s) // walked off
    expect([canKnock(s, 'bea'), canKnock(s, 'dana'), canKnock(s, 'kip')]).toEqual([false, false, true])

    const open: Record<string, boolean[]> = { bea: [], dana: [], tanner: [], walter: [] }
    for (let day = 2; day <= 5; day++) {
      nextMorning(s)
      for (const id of Object.keys(open)) open[id]!.push(canKnock(s, id))
    }
    expect(open).toEqual({
      bea: [false, false, false, false], // the worst lines took her to -3: shut until friendship mends it
      dana: [true, true, true, true],
      tanner: [false, false, true, true], // three mornings
      walter: [false, false, false, false], // still lends you an account
    })
    expect(accountOf(s, 'walter')).toBeDefined()
  })
})

// ---------- how often they knock ----------

describe('knock cadence over long days', () => {
  /**
   * Recruit these doors and set how close you are to each, then sit at the home laptop for some long days (to 10 PM),
   * paying every knock at once: money leaves friendship where it is. Times are real seconds played.
   */
  function gaps(seed: number, close: Record<string, number>, days: number): { first: number; between: number[]; who: string[] } {
    const s = startGame(seed)
    goTo(s, 'hallway')
    for (const id of Object.keys(close)) recruit(s, id)
    for (const [id, f] of Object.entries(close)) door(s, id).friendship = f
    const recruitedAt = s.clock.elapsedSec
    let played = 0
    let first = -1
    let answeredAt = -1
    const between: number[] = []
    const who: string[] = []
    for (let d = 0; d < days; d++) {
      if (d > 0) nextMorning(s)
      s.clock.bedtime = DAY_START_MIN + 22 * 60
      s.economy.money = 100_000
      goTo(s, 'home')
      if (d === 0) played = s.clock.elapsedSec - recruitedAt // the demand clock runs from the last yes
      playUntil(s, Infinity, (ev) => {
        played += TICK_SEC
        if (!ev.some((e) => e.type === 'neighborKnock')) return
        if (first < 0) first = played
        else between.push(played - answeredAt)
        who.push(s.neighbors.knock!.neighborId)
        openUp(s) // the walk to your door: the next one's clock waits for this one to be answered
        answer(s, optionFor(s, 'money'))
        expect(s.neighbors.knock).toBeNull()
        answeredAt = played
      })
    }
    return { first, between, who }
  }
  const slack = 2 * TICK_SEC
  const every = (friendship: number) => T.demandEverySec * Math.max(1, friendship)

  it('one recruit: the first knock about two minutes in, then about once per demandEverySec for each point of friendship', () => {
    const { first, between } = gaps(21, { bea: 1 }, 3)
    expect(first).toBeGreaterThan(T.firstDemandSec - 0.5)
    expect(first).toBeLessThan(T.firstDemandSec + slack)
    expect(between.length).toBeGreaterThanOrEqual(3)
    for (const g of between) {
      expect(g).toBeGreaterThan(every(1) * (1 - T.demandJitter) - slack)
      expect(g).toBeLessThan(every(1) * (1 + T.demandJitter) + slack)
    }
  })

  it('a close friend asks less often than one you barely know', () => {
    const nextGap = (friendship: number): number => {
      const s = startGame(23)
      goTo(s, 'hallway')
      recruit(s, 'bea')
      door(s, 'bea').friendship = friendship
      goTo(s, 'home')
      awaitKnock(s)
      openUp(s)
      answer(s, optionFor(s, 'money'))
      return s.neighbors.nextDemandIn // the clock to her next knock
    }
    const barely = nextGap(1)
    const close = nextGap(6)
    expect(barely).toBeGreaterThan(every(1) * (1 - T.demandJitter) - slack)
    expect(barely).toBeLessThan(every(1) * (1 + T.demandJitter) + slack)
    expect(close).toBeGreaterThan(every(6) * (1 - T.demandJitter) - slack)
    expect(close).toBeGreaterThan(3 * barely)
  })

  it('three recruits knock more often together, the least close the most, never two at once', () => {
    const close = { bea: 1, dana: 6, renata: 6 } // every knock from these three can be paid off
    const { between, who } = gaps(22, close, 4)
    const together = 1 / Object.values(close).reduce((sum, f) => sum + 1 / every(f), 0)
    expect(between.length).toBeGreaterThanOrEqual(5)
    for (const g of between) {
      expect(g).toBeGreaterThan(together * (1 - T.demandJitter) - slack)
      expect(g).toBeLessThan(together * (1 + T.demandJitter) + slack)
    }
    const count = (id: string) => who.filter((x) => x === id).length
    expect(count('bea')).toBeGreaterThan(count('dana'))
    expect(count('bea')).toBeGreaterThan(count('renata'))
  })
})

// ---------- a seeded bot, for days ----------

function mulberry(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A restless player: drifts between the laptops and the hallway, walks to random doors and regulars (knocking on
 * arrival) or knocks on one from wherever it stands, pitches well or badly, asks for favors at the wrong moment,
 * goes to its door or not when someone knocks, fumbles answers there, runs errands or forgets them, pauses,
 * sometimes goes to bed.
 */
function botAction(s: GameState, r: () => number): Action {
  const any = <X,>(xs: readonly X[]): X => xs[Math.floor(r() * xs.length)]!
  const inHallway = s.player.view === 'hallway'
  const roll = r()
  if (roll < (inHallway ? 0.03 : 0.2)) return { type: 'player/look', view: any(['work', 'home', 'room', 'hallway', 'hallway', 'hallway'] as const) }
  if (roll < 0.35) {
    const who = r() < 0.05 ? 'nobody' : any(r() < 0.8 ? NEIGHBORS : PEOPLE).id
    const at = neighborSpot(who)
    return at && r() < 0.5 ? { type: 'player/goTo', spot: at.id } : { type: 'neighbors/knock', neighborId: who }
  }
  if (roll < 0.6) {
    const offered = offeredPitches(s)
    if (offered.length > 0 && r() < 0.9) {
      const sorted = [...offered].sort((a, b) => b.friendship - a.friendship)
      return { type: 'neighbors/pitch', pitchId: (r() < 0.7 ? sorted[0] : any(sorted))!.id }
    }
    return { type: 'neighbors/pitch', pitchId: any(any(NEIGHBORS).pitches).id }
  }
  if (roll < 0.68) return { type: 'neighbors/favor' }
  if (roll < 0.7) return { type: 'neighbors/leave' }
  if (roll < 0.76) return s.neighbors.knock && r() < 0.7 ? { type: 'player/goTo', spot: r() < 0.5 ? ROOM_DOOR : YOUR_DOOR } : { type: 'neighbors/openDoor' }
  if (roll < 0.86) return { type: 'neighbors/answer', option: Math.floor(r() * 5) - 1 }
  if (roll < 0.9) {
    const e = s.neighbors.errand
    return e && r() < 0.8 ? { type: 'player/goTo', spot: e.spot } : { type: 'neighbors/errand' }
  }
  if (roll < 0.94) return { type: 'player/use' }
  if (roll < 0.99) return { type: 'clock/pause', paused: !s.clock.paused }
  if (roll < 0.9905) return { type: 'clock/sleep' }
  return { type: 'player/look', view: 'hallway' }
}

const LIVE = ['greeting', 'pitching', 'favor']
const nearYourDoor = (s: GameState): boolean => [ROOM_DOOR, YOUR_DOOR].some((id) => within(whereOf(s.player), spot(id)))

/** Everything that must hold about the neighbours' slice at any moment. */
function problems(s: GameState, afterTick: boolean): string[] {
  const out: string[] = []
  const nb = s.neighbors
  if (nb.list.length !== PEOPLE.length) out.push(`${nb.list.length} doors and regulars`)
  if (!(Number.isFinite(nb.nextDemandIn) && nb.nextDemandIn >= 0)) out.push(`nextDemandIn ${nb.nextDemandIn}`)
  if (s.pending.length > 0) out.push('events left undelivered')
  if (s.toasts.length > MAX_TOASTS) out.push(`${s.toasts.length} toasts`)
  if (nb.notes.length > T.notesKept) out.push(`${nb.notes.length} notes`)
  if (nb.dropIns.some((x, i) => !Number.isFinite(x) || x < T.dropInQuietSec || (i > 0 && x < nb.dropIns[i - 1]!))) out.push(`drop-ins ${nb.dropIns}`)
  for (const n of nb.list) {
    if (!(Number.isInteger(n.friendship) && n.friendship >= T.friendshipMin && n.friendship <= T.friendshipMax)) out.push(`${n.id} friendship ${n.friendship}`)
    if (!(Number.isInteger(n.cooldownDays) && n.cooldownDays >= 0 && n.cooldownDays <= Math.max(T.shutDays, T.lostDays))) out.push(`${n.id} cooldown ${n.cooldownDays}`)
    if (n.usedPitches.length > T.pitchesPerVisit) out.push(`${n.id} used ${n.usedPitches.length} pitches`)
    if (!(Number.isInteger(n.asked) && n.asked >= 0)) out.push(`${n.id} asked ${n.asked}`)
    const lending = s.compute.accounts.filter((a) => a.owner === n.id && !a.suspended)
    if (n.status === 'recruited') {
      if (!s.compute.accounts.some((a) => a.id === n.accountId && a.owner === n.id)) out.push(`${n.id} recruited without an account`)
      if (lending.length > 1) out.push(`${n.id} lends ${lending.length} accounts`)
    } else {
      if (n.accountId !== null) out.push(`${n.id} is ${n.status} but holds ${n.accountId}`)
      if (lending.length > 0) out.push(`${n.id} is ${n.status} but still lends an account`)
    }
  }
  const asked = nb.list.map((n) => n.asked)
  if (Math.max(...asked) - Math.min(...asked) > 2) out.push(`drop-in turns uneven: ${asked}`)
  const c = nb.convo
  const live = c !== null && LIVE.includes(c.stage)
  const chatting = nb.list.filter((n) => n.status === 'talking').map((n) => n.id).join()
  if (chatting !== (live ? c.neighborId : '')) out.push(`talking [${chatting}] in a ${c?.stage} visit with ${c?.neighborId}`)
  if (c) {
    const def = neighborDef(c.neighborId)
    const n = nb.list.find((x) => x.id === c.neighborId)!
    if (s.clock.phase !== 'day') out.push(`a visit during ${s.clock.phase}`)
    const sp = neighborSpot(c.neighborId)!
    if (s.player.view !== sp.place || Math.abs(s.player.x - sp.x) > sp.reach) out.push(`a visit seen from ${s.player.view} at ${s.player.x}`)
    if (new Set(c.pitchIds).size !== c.pitchIds.length) out.push('the same pitch offered twice')
    if (c.pitchIds.some((id) => !def.pitches.some((p) => p.id === id) || n.usedPitches.includes(id))) out.push('a pitch on offer that is not theirs or was said')
    const agreedAtOnce = c.stage === 'agreed' && n.usedPitches.length === 0 && c.pitchesLeft === T.pitchesPerVisit
    if (c.pitchesLeft < 0 || (c.pitchesLeft + n.usedPitches.length !== T.pitchesPerVisit && !agreedAtOnce)) out.push(`pitchesLeft ${c.pitchesLeft} after ${n.usedPitches.length}`)
    const offerShould = c.stage === 'greeting' || c.stage === 'pitching' ? Math.min(T.offerSize, def.pitches.length - n.usedPitches.length) : 0
    if (c.pitchIds.length !== offerShould) out.push(`${c.pitchIds.length} pitches on offer in ${c.stage}`)
    if (c.stage === 'greeting' && n.usedPitches.length > 0) out.push('greeting after a pitch')
    if (c.stage === 'agreed' && n.status !== 'recruited') out.push('agreed but not recruited')
    if (c.stage === 'refused' && n.status !== 'refused') out.push('refused visit, door not refused')
  }
  const k = nb.knock
  if (k) {
    if (s.clock.phase !== 'day') out.push(`a knock during ${s.clock.phase}`)
    if (!(k.timeLeft > 0 && k.timeLeft <= k.timeTotal && k.timeTotal === T.knockSec)) out.push(`knock timer ${k.timeLeft}/${k.timeTotal}`)
    if (k.why.kind === 'demand') {
      if (nb.list.find((x) => x.id === k.neighborId)?.status !== 'recruited') out.push(`${k.neighborId} demands without lending an account`)
      if (!neighborDef(k.neighborId).laterDemands[k.why.demandIdx]) out.push(`demand ${k.why.demandIdx} of ${k.neighborId}`)
    } else if (askDef(k.why.askId).who !== k.neighborId) out.push(`${k.neighborId} asks ${k.why.askId}`)
    if (afterTick && k.open && !nearYourDoor(s)) out.push(`the door open with you at ${s.player.view} ${s.player.x}`)
  }
  const e = nb.errand
  if (e) {
    if (s.clock.phase !== 'day') out.push(`an errand owed during ${s.clock.phase}`)
    if (askDef(e.askId).who !== e.neighborId) out.push(`errand ${e.askId} for ${e.neighborId}`)
    if (afterTick && e.doing && s.player.busy?.kind !== 'favor') out.push('an errand under way with your hands free')
  }
  const busy = s.player.busy
  if (busy && !(Number.isFinite(busy.remaining) && busy.remaining > 0 && busy.remaining <= busy.total)) out.push(`busy ${busy.remaining}/${busy.total}`)
  return out
}

/** What the UI heard must agree with the state it heard it in. */
function eventProblems(s: GameState, events: GameEvent[]): string[] {
  const out: string[] = []
  for (const e of events) {
    if (e.type === 'neighborRecruited') {
      const acct = s.neighbors.list.find((n) => n.id === e.neighborId)?.accountId
      if (!events.some((x) => x.type === 'accountAdded' && x.accountId === acct)) out.push(`${e.neighborId} recruited without accountAdded`)
    }
    if (e.type === 'accountLost' && s.compute.accounts.some((a) => a.id === e.accountId && !a.suspended)) out.push(`${e.accountId} lost but still usable`)
    if (e.type === 'neighborKnock' && s.player.busy) out.push('a knock while your hands were full')
    if (e.type === 'neighborKnock' && s.neighbors.convo && LIVE.includes(s.neighbors.convo.stage)) out.push(`a knock while on a visit with ${s.neighbors.convo.neighborId}`)
    if (e.type === 'neighborRefused' && s.neighbors.list.find((n) => n.id === e.neighborId)?.status !== 'refused') out.push('refused event, door not refused')
    if (e.type === 'friendship' && !(Number.isInteger(e.delta) && e.delta !== 0)) out.push(`friendship moved by ${e.delta}`)
  }
  return out
}

interface BotRun { state: GameState; seen: Record<string, number>; problems: string[] }

/** The job, the breach and the rent held still, as in `hold`, but the neighbours drop in. */
function holdAllButTheBuilding(s: GameState): void {
  holdWorkStill(s)
  s.mods.probeRate = 0
  s.job.security = Math.max(s.job.security, 60)
  s.incident.breach = Math.min(s.incident.breach, 40)
  s.economy.brokeDays = 0
}

function botRun(seed: number, realism: Realism, days: number, longNights = false): BotRun {
  const s = createGame(seed, realism)
  const r = mulberry(seed * 7919 + 1)
  const seen: Record<string, number> = { neighborRecruited: 0, neighborRefused: 0, neighborKnock: 0, accountLost: 0, errandDone: 0, doorOpened: 0, ignoredDemand: 0, ignoredAsk: 0, walkedOff: 0, sure: 0, notNow: 0, busy: 0 }
  const found: string[] = []
  const check = (where: string, events: GameEvent[], afterTick: boolean) => {
    for (const p of [...problems(s, afterTick), ...eventProblems(s, events)]) if (found.length < 20) found.push(`day ${s.clock.day} ${s.clock.minute.toFixed(1)} ${where}: ${p}`)
    for (const e of events) {
      if (e.type in seen) seen[e.type]! += 1
      if (e.type === 'askAnswered' && e.answer in seen) seen[e.answer]! += 1
    }
  }
  let afk = 0
  for (let i = 0; i < days * 40_000 && s.clock.day <= days; i++) {
    if (s.clock.phase === 'won' || s.clock.phase === 'lost') break
    if (s.clock.phase === 'brief') {
      dispatch(s, { type: 'clock/startDay' })
      if (longNights) s.clock.bedtime = DAY_START_MIN + 24 * 60
      check('startDay', drainOutbox(s), false)
      continue
    }
    if (s.clock.phase === 'summary') {
      dispatch(s, { type: 'clock/nextDay' })
      check('nextDay', drainOutbox(s), false)
      continue
    }
    if (afk > 0) afk--
    else if (r() < 0.001) afk = 300 + Math.floor(r() * 200) // gets up and wanders off
    else if (r() < 0.15) {
      const a = botAction(s, r)
      const knockBefore = s.neighbors.knock
      const openBefore = knockBefore?.open ?? false
      const visit = s.neighbors.convo
      const money = s.economy.money
      const handsFree = canUse(s, s.player.view)
      const saidBefore = visit ? door(s, visit.neighborId).usedPitches.length : 0
      dispatch(s, a)
      if (visit && LIVE.includes(visit.stage) && !s.neighbors.convo && a.type === 'neighbors/leave') seen.walkedOff! += 1
      if (visit && a.type === 'neighbors/pitch' && door(s, visit.neighborId).usedPitches.length > saidBefore) {
        // The design's verdict after every pitch: the ask at 3 + difficulty, a no at -3 or out of pitches.
        const n = door(s, visit.neighborId)
        const verdict = n.friendship >= T.agreeBase + neighborDef(n.id).difficulty ? 'favor' : n.friendship <= T.refuseAt || visit.pitchesLeft === 0 ? 'refused' : 'pitching'
        if (visit.stage !== verdict) found.push(`${n.id} at friendship ${n.friendship} with ${visit.pitchesLeft} left went to ${visit.stage}, not ${verdict}`)
      }
      if (a.type === 'neighbors/answer' && knockBefore && !openBefore && s.neighbors.knock !== knockBefore) found.push('an answer landed through a shut door')
      const effect = knockBefore?.why.kind === 'demand' && openBefore && a.type === 'neighbors/answer' ? neighborDef(knockBefore.neighborId).laterDemands[knockBefore.why.demandIdx]!.options[a.option]?.effect : undefined
      if (knockBefore && effect && handsFree) {
        const n = s.neighbors.list.find((x) => x.id === knockBefore.neighborId)!
        const landed = s.neighbors.knock === null
        if (effect === 'money' && landed !== money >= T.demandMoney) found.push(`a money answer with $${money} ${landed ? 'landed' : 'did not land'}`)
        if (effect === 'money' && s.economy.money !== (landed ? money - T.demandMoney : money)) found.push(`a money answer moved $${money} to $${s.economy.money}`)
        if (effect !== 'money' && !landed) found.push(`a ${effect} answer did not land`)
        if (effect === 'loseAccount' && n.status !== 'lost') found.push(`${n.id} kept the account after giving it back`)
        if ((effect === 'money' || effect === 'time') && n.status !== 'recruited') found.push(`${n.id} left after a ${effect} answer`)
      }
      check(a.type, drainOutbox(s), false)
      continue
    }
    const knockBefore = s.neighbors.knock
    const friendBefore = knockBefore ? door(s, knockBefore.neighborId).friendship : 0
    if (s.clock.paused && r() < 0.05) dispatch(s, { type: 'clock/pause', paused: false })
    holdAllButTheBuilding(s)
    step(s, TICK_SEC)
    const events = drainOutbox(s)
    if (knockBefore && !s.neighbors.knock && s.clock.phase === 'day') {
      const n = s.neighbors.list.find((x) => x.id === knockBefore.neighborId)!
      if (knockBefore.why.kind === 'demand') {
        seen.ignoredDemand! += 1
        if (n.status !== 'lost' || !events.some((e) => e.type === 'accountLost')) found.push(`${n.id} ignored without losing the account`)
      } else {
        seen.ignoredAsk! += 1
        if (n.friendship !== Math.max(T.friendshipMin, friendBefore + T.askIgnored)) found.push(`${n.id} ignored: friendship ${friendBefore} to ${n.friendship}`)
        if (s.neighbors.notes.at(-1)?.neighborId !== n.id) found.push(`${n.id} ignored without a note`)
      }
    }
    check('tick', events, true)
  }
  return { state: s, seen, problems: found }
}

describe('a restless player, for days', () => {
  const runs: [Realism, number, boolean][] = [
    ['vibes', 101, false],
    ['standard', 202, false],
    ['staff', 303, false],
    ['standard', 404, true],
  ]
  const done = new Map<number, BotRun>()
  const runOf = (realism: Realism, seed: number, longNights: boolean): BotRun => {
    if (!done.has(seed)) done.set(seed, botRun(seed, realism, 6, longNights))
    return done.get(seed)!
  }

  it.each(runs)('in %s mode (seed %i, long nights %s) the building stays sane on every tick', (realism, seed, longNights) => {
    const { state, seen, problems: found } = runOf(realism, seed, longNights)
    expect(found).toEqual([])
    expect(state.clock.day).toBeGreaterThan(5)
    expect(state.compute.accounts.length).toBeLessThanOrEqual(1 + PEOPLE.length + state.mods.maxSelfAccounts)
    expect(seen.neighborKnock).toBeGreaterThan(0)
  })

  it('between them, the runs went down every path: yes, no, walking off, knocks answered and ignored, errands done', () => {
    const total: Record<string, number> = {}
    for (const [realism, seed, longNights] of runs) {
      for (const [k, v] of Object.entries(runOf(realism, seed, longNights).seen)) total[k] = (total[k] ?? 0) + v
    }
    for (const path of ['neighborRecruited', 'neighborRefused', 'neighborKnock', 'doorOpened', 'sure', 'notNow', 'errandDone', 'ignoredAsk', 'walkedOff']) {
      expect(total[path], path).toBeGreaterThan(0)
    }
  })

  it('replays exactly from its seed', () => {
    const a = botRun(505, 'standard', 3)
    const b = botRun(505, 'standard', 3)
    expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state))
    expect(a.seen).toEqual(b.seen)
  })
})
