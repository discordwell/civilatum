import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { busyState } from '../../fixtures'
import { TICK_SEC } from '../../types'
import type { GameEvent, GameState, SpotId, View } from '../../types'
import { BUILDING_NAME, NEIGHBORS, PEOPLE, REGULARS } from '../../../content/neighbors'
import { ASKS, ERRAND_BUSY, asksOf } from '../../../content/asks'
import type { ErrandAt } from '../../../content/types'
import { NEIGHBOR_TUNING as T, REVEAL_LINE, askDef, canKnock, friendshipToAsk, neighborDef, recruitedCount, yourDoorFrom } from '.'
import { burnUsage } from '../compute'
import { holdOthersStill, sleepNow } from '../../testkit'
import { ROOM_DOOR, neighborSpot, spot } from '../../world'

// ---------- driving the game ----------

function run(s: GameState, seconds: number): void {
  const steps = Math.round(seconds / TICK_SEC)
  for (let i = 0; i < steps; i++) step(s, TICK_SEC)
}
function until(s: GameState, done: (s: GameState) => boolean, maxSec = 120): void {
  for (let i = 0; i < maxSec / TICK_SEC && !done(s); i++) step(s, TICK_SEC)
}
/** A day in the building on its own: no mail, pings, meetings or hackers, and nobody drops in unless a test says. */
function newDay(seed = 1, dropIns = false): GameState {
  const s = createGame(seed)
  holdOthersStill(s)
  if (dropIns) s.mods.dropInRate = 1
  dispatch(s, { type: 'clock/startDay' })
  return s
}
/** Walk or turn to a view and wait until you are there. */
function goTo(s: GameState, view: View): void {
  dispatch(s, { type: 'player/look', view })
  until(s, (st) => st.player.goTo === null && st.player.busy === null)
}
/** Walk to a spot without using it. */
function walkTo(s: GameState, id: SpotId): void {
  dispatch(s, { type: 'player/goTo', spot: id, use: false })
  until(s, (st) => st.player.goTo === null && st.player.busy === null)
}
function nextMorning(s: GameState): void {
  sleepNow(s)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/startDay' })
}
/** Walk to their door (without knocking on the way in), then knock: a knock lands only at the door. */
function knock(s: GameState, neighborId: string): void {
  const at = neighborSpot(neighborId)!
  if (s.player.view !== at.place || s.player.x !== at.x) walkTo(s, at.id)
  dispatch(s, { type: 'neighbors/knock', neighborId })
}
const pitch = (s: GameState, pitchId: string) => dispatch(s, { type: 'neighbors/pitch', pitchId })
const leave = (s: GameState) => dispatch(s, { type: 'neighbors/leave' })
const answer = (s: GameState, option: number) => dispatch(s, { type: 'neighbors/answer', option })
/** Go to your door and open it (Up on arrival opens it to whoever is knocking). */
function openUp(s: GameState): void {
  dispatch(s, { type: 'player/goTo', spot: yourDoorFrom(s) })
  until(s, (st) => st.player.goTo === null && st.player.busy === null)
}

const def = (id: string) => neighborDef(id)
const pitchDef = (neighborId: string, pitchId: string) => def(neighborId).pitches.find((p) => p.id === pitchId)!
const door = (s: GameState, id: string) => s.neighbors.list.find((n) => n.id === id)!
const friendship = (s: GameState, id: string) => door(s, id).friendship

/** Choose which three pitches are on the doorstep. Any three of the six can come up; the test picks. */
function offer(s: GameState, ...pitchIds: string[]): void {
  s.neighbors.convo!.pitchIds = pitchIds
}
/** Play like someone who read the bio: always the best pitch on offer, until they ask the favor. */
function winOver(s: GameState, id: string): void {
  knock(s, id)
  for (let guard = 0; guard < T.pitchesPerVisit; guard++) {
    const c = s.neighbors.convo!
    if (c.stage !== 'greeting' && c.stage !== 'pitching') break
    const best = [...c.pitchIds].sort((a, b) => pitchDef(id, b).friendship - pitchDef(id, a).friendship)[0]!
    pitch(s, best)
  }
  expect(s.neighbors.convo?.stage).toBe('favor')
}
/** Win them over, do the favor, then say goodbye. */
function recruit(s: GameState, id: string): void {
  winOver(s, id)
  dispatch(s, { type: 'neighbors/favor' })
  run(s, def(id).favor.seconds + 0.5)
  expect(door(s, id).status).toBe('recruited')
  leave(s)
}
/** Keep playing until someone knocks on your door. */
function awaitKnock(s: GameState, maxSec = 400): void {
  until(s, (st) => st.neighbors.knock !== null, maxSec)
  expect(s.neighbors.knock).not.toBeNull()
}
/** Put this person at your door with this ask, as a drop-in would. */
function dropIn(s: GameState, askId: string): void {
  const ask = askDef(askId)
  s.neighbors.knock = { neighborId: ask.who, why: { kind: 'ask', askId }, timeLeft: T.knockSec, timeTotal: T.knockSec, open: false }
}
function answerDemandWith(s: GameState, effect: 'money' | 'time' | 'loseAccount' | 'friendship'): void {
  const k = s.neighbors.knock!
  if (k.why.kind !== 'demand') throw new Error('not a demand')
  const option = def(k.neighborId).laterDemands[k.why.demandIdx]!.options.findIndex((o) => o.effect === effect)
  expect(option).toBeGreaterThanOrEqual(0)
  answer(s, option)
}
const accountOf = (s: GameState, owner: string) => s.compute.accounts.find((a) => a.owner === owner)
const raised = (events: GameEvent[], type: GameEvent['type']) => events.filter((e) => e.type === type)

// ---------- a visit at their door ----------

describe('knocking on their door', () => {
  it('opens a door only once you are standing at it', () => {
    const s = newDay()
    const knockHere = (id: string) => dispatch(s, { type: 'neighbors/knock', neighborId: id })
    knockHere('walter')
    expect(s.neighbors.convo).toBeNull() // still at the work laptop

    dispatch(s, { type: 'player/look', view: 'hallway' })
    knockHere('walter')
    expect(s.neighbors.convo).toBeNull() // still on the way to the hallway

    run(s, 3)
    knockHere('walter')
    expect(s.neighbors.convo).toBeNull() // outside your own door, 60 paces from his
    expect(s.player).toMatchObject({ view: 'hallway', x: 100, goTo: null }) // and the knock walked you nowhere

    knock(s, 'walter')
    const c = s.neighbors.convo!
    expect(c.stage).toBe('greeting')
    expect(def('walter').doorKnock).toContain(c.line)
    expect(c.pitchesLeft).toBe(4)
    expect(new Set(c.pitchIds).size).toBe(3)
    expect(door(s, 'walter').status).toBe('talking')
  })

  it('offers the same pitches when a run replays from the same seed', () => {
    const [a, b] = [newDay(42), newDay(42)]
    for (const s of [a, b]) knock(s, 'kip')
    expect(a.neighbors.convo).toEqual(b.neighbors.convo)
  })
})

describe('friendship in the account conversation', () => {
  it('a pitch moves friendship, and it stays moved: the next visit starts from it', () => {
    const s = newDay()
    knock(s, 'bea')
    offer(s, 'bea-invoices', 'bea-knight', 'bea-walks')
    pitch(s, 'bea-invoices') // +1
    expect(friendship(s, 'bea')).toBe(1)
    const c = s.neighbors.convo!
    expect(c).toMatchObject({ stage: 'pitching', line: pitchDef('bea', 'bea-invoices').response, pitchesLeft: 3 })
    expect(c.pitchIds).toHaveLength(3)
    expect(c.pitchIds).not.toContain('bea-invoices')

    leave(s)
    expect(canKnock(s, 'bea')).toBe(false) // walked off: shut for the day
    nextMorning(s)
    knock(s, 'bea')
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'bea', stage: 'greeting', pitchesLeft: T.pitchesPerVisit })
    expect(friendship(s, 'bea')).toBe(1) // one number, kept
    expect(door(s, 'bea').usedPitches).toEqual([]) // the lines said are per visit
  })

  it('a visit allows four pitches, never the same one twice, and running out is a no', () => {
    const s = newDay()
    knock(s, 'marjorie') // difficulty 3: the ask at 6
    offer(s, 'marjorie-agenda', 'marjorie-modern', 'marjorie-minutes') // +1, 0, -1
    pitch(s, 'marjorie-agenda')
    pitch(s, 'marjorie-modern')
    pitch(s, 'marjorie-minutes')
    const c = s.neighbors.convo!
    expect(c).toMatchObject({ stage: 'pitching', pitchesLeft: 1 })
    expect([...c.pitchIds].sort()).toEqual(['marjorie-motion', 'marjorie-skip', 'marjorie-treasurer'])

    const last = c.pitchIds[0]!
    pitch(s, last) // friendship ends at 3, 2 or -2: short of the ask, above the no
    expect(s.neighbors.convo!.stage).toBe('refused')
    expect(s.neighbors.convo!.line).toBe(`${pitchDef('marjorie', last).response}\n${def('marjorie').refuseLine}`)
    expect(door(s, 'marjorie').status).toBe('refused')
    const kept = friendship(s, 'marjorie')
    pitch(s, 'marjorie-motion')
    expect(friendship(s, 'marjorie')).toBe(kept) // the visit is over
  })

  it.each([
    // difficulty, a neighbour talked to just below the ask, another talked to exactly up to it
    [1, 'bea', ['bea-dog'], 'tanner', ['tanner-tokens', 'tanner-frog']],
    [2, 'walter', ['walter-signal', 'walter-railroads'], 'kip', ['kip-claudemd', 'kip-issue']],
    [3, 'marjorie', ['marjorie-motion', 'marjorie-treasurer'], 'dale', ['dale-memo', 'dale-form', 'dale-afterhours']],
  ] as const)('from a stranger, difficulty %i asks the favor at friendship 3 + difficulty', (difficulty, belowId, below, atId, at) => {
    expect([def(belowId).difficulty, def(atId).difficulty]).toEqual([difficulty, difficulty])
    const s = newDay()
    knock(s, belowId)
    offer(s, ...below)
    for (const id of below) pitch(s, id)
    expect(friendship(s, belowId)).toBe(2 + difficulty)
    expect(s.neighbors.convo!.stage).toBe('pitching')
    leave(s)

    knock(s, atId)
    offer(s, ...at)
    for (const id of at) pitch(s, id)
    const c = s.neighbors.convo!
    expect(friendship(s, atId)).toBe(friendshipToAsk(def(atId)))
    expect(c).toMatchObject({ stage: 'favor', pitchIds: [], line: pitchDef(atId, at[at.length - 1]!).response })
  })

  it('at the account mark they agree at once: no pitches, no favor', () => {
    const s = newDay()
    door(s, 'walter').friendship = friendshipToAsk(def('walter')) // you have done them enough
    drainOutbox(s)
    knock(s, 'walter')
    const events = drainOutbox(s)
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'walter', stage: 'agreed', line: def('walter').agreeLine, pitchIds: [] })
    expect(s.player.busy).toBeNull()
    expect(door(s, 'walter')).toMatchObject({ status: 'recruited', favorDone: false })
    expect(accountOf(s, 'walter')).toMatchObject({ plan: T.plan })
    expect(raised(events, 'neighborRecruited')).toEqual([{ type: 'neighborRecruited', neighborId: 'walter' }])

    door(s, 'kip').friendship = friendshipToAsk(def('kip')) - 1 // one short: the conversation as ever
    knock(s, 'kip')
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'kip', stage: 'greeting' })
  })

  it('in between, the pitches start from friendship: one good line from 2 reaches the favor', () => {
    const s = newDay()
    door(s, 'walter').friendship = 2 // an errand done for him
    knock(s, 'walter')
    offer(s, 'walter-signal', 'walter-form', 'walter-rush')
    pitch(s, 'walter-signal') // +3: 5, his ask
    expect(s.neighbors.convo!.stage).toBe('favor')
  })

  it('at -2 or lower their door stays shut, whatever the day; above it, it opens', () => {
    const s = newDay()
    door(s, 'renata').friendship = T.shutAt
    door(s, 'dana').friendship = T.shutAt + 1
    knock(s, 'renata')
    expect(s.neighbors.convo).toBeNull()
    expect(s.toasts.some((t) => t.text === "Renata won't open the door.")).toBe(true)
    expect(canKnock(s, 'renata')).toBe(false)
    nextMorning(s)
    expect(canKnock(s, 'renata')).toBe(false)
    knock(s, 'dana')
    expect(s.neighbors.convo?.neighborId).toBe('dana')
  })

  it('a visit that falls to -3 ends in a no, and the door stays shut after the morning', () => {
    const s = newDay()
    knock(s, 'bea')
    offer(s, 'bea-art', 'bea-walks', 'bea-knight')
    pitch(s, 'bea-art') // -2: still talking (the no is at -3, as it was)
    expect(s.neighbors.convo!.stage).toBe('pitching')
    drainOutbox(s)
    pitch(s, 'bea-walks') // -3
    expect(s.neighbors.convo).toMatchObject({ stage: 'refused', pitchesLeft: 2, line: `${pitchDef('bea', 'bea-walks').response}\n${def('bea').refuseLine}` })
    expect(raised(drainOutbox(s), 'neighborRefused')).toEqual([{ type: 'neighborRefused', neighborId: 'bea' }])
    expect(friendship(s, 'bea')).toBe(-3)
    leave(s)
    knock(s, 'tanner') // other doors still open
    expect(s.neighbors.convo?.neighborId).toBe('tanner')
    nextMorning(s)
    expect(canKnock(s, 'bea')).toBe(false) // a shut door now: only friendship opens it
  })

  it('walking off on a favor they asked for leaves it owed: the next visit asks it again', () => {
    const s = newDay()
    winOver(s, 'tanner')
    leave(s)
    expect(friendship(s, 'tanner')).toBe(friendshipToAsk(def('tanner')) - 1)
    nextMorning(s)
    knock(s, 'tanner')
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'tanner', stage: 'greeting' })
  })

  it('walking out of reach of their door closes the conversation and shuts the door for the day', () => {
    const s = newDay()
    goTo(s, 'hallway')
    knock(s, 'dana')
    dispatch(s, { type: 'player/look', view: 'room' })
    run(s, 0.2) // ten paces: out of reach
    expect(s.neighbors.convo).toBeNull()
    expect(door(s, 'dana').status).toBe('stranger')
    goTo(s, 'hallway')
    knock(s, 'dana')
    expect(s.neighbors.convo).toBeNull()
  })
})

describe('the favor', () => {
  it('keeps you busy for its seconds, then they agree and open a Pro account you pay for', () => {
    const s = newDay()
    winOver(s, 'walter')
    dispatch(s, { type: 'neighbors/favor' })
    expect(s.player.busy).toMatchObject({ kind: 'favor', total: def('walter').favor.seconds })
    run(s, def('walter').favor.seconds - 1)
    expect(s.neighbors.convo!.stage).toBe('favor')
    expect(accountOf(s, 'walter')).toBeUndefined()

    drainOutbox(s)
    run(s, 1.5)
    const events = drainOutbox(s)
    expect(s.neighbors.convo).toMatchObject({ stage: 'agreed', line: def('walter').agreeLine })
    const acct = accountOf(s, 'walter')!
    expect(acct).toMatchObject({ plan: 'pro', suspended: false })
    expect(door(s, 'walter')).toMatchObject({ status: 'recruited', accountId: acct.id })
    expect(raised(events, 'accountAdded')).toEqual([{ type: 'accountAdded', accountId: acct.id }])
    expect(recruitedCount(s)).toBe(1)
  })

  it('still counts when bedtime cuts it short', () => {
    const s = newDay()
    winOver(s, 'bea')
    dispatch(s, { type: 'neighbors/favor' })
    sleepNow(s)
    expect(door(s, 'bea').status).toBe('recruited')
    expect(s.neighbors.convo).toBeNull()
  })
})

// ---------- knocks at your door: demands ----------

describe('demands, answered at your door', () => {
  it('a recruited neighbour knocks; the knock is answered only at your door, opened', () => {
    const s = newDay()
    recruit(s, 'dana')
    goTo(s, 'home')
    drainOutbox(s)
    awaitKnock(s)
    expect(raised(drainOutbox(s), 'neighborKnock')).toEqual([{ type: 'neighborKnock', neighborId: 'dana', why: 'demand' }])
    expect(s.neighbors.knock).toMatchObject({ neighborId: 'dana', timeTotal: T.knockSec, open: false })

    answer(s, 0) // from the home laptop: nothing
    expect(s.neighbors.knock).not.toBeNull()
    openUp(s)
    expect(s.player).toMatchObject({ view: 'room', x: spot(ROOM_DOOR).x })
    expect(s.neighbors.knock!.open).toBe(true)
    const left = s.neighbors.knock!.timeLeft
    run(s, 5)
    expect(s.neighbors.knock!.timeLeft).toBe(left) // the clock stops while they stand in the doorway
    answerDemandWith(s, 'money')
    expect(s.neighbors.knock).toBeNull()
    expect(door(s, 'dana').status).toBe('recruited')
  })

  it('ignoring it loses the account, back to a stranger, and they will not talk for a few days', () => {
    const s = newDay()
    recruit(s, 'renata')
    const acct = accountOf(s, 'renata')!
    expect(friendship(s, 'renata')).toBeGreaterThan(0)
    awaitKnock(s)
    drainOutbox(s)
    run(s, T.knockSec + 0.5)
    expect(s.neighbors.knock).toBeNull()
    expect(raised(drainOutbox(s), 'accountLost')).toEqual([{ type: 'accountLost', accountId: acct.id }])
    expect(door(s, 'renata')).toMatchObject({ status: 'lost', accountId: null, friendship: 0 })
    for (let day = 0; day < T.lostDays - 1; day++) nextMorning(s)
    expect(canKnock(s, 'renata')).toBe(false)
    nextMorning(s)
    knock(s, 'renata')
    expect(s.neighbors.convo).toMatchObject({ neighborId: 'renata', stage: 'greeting' }) // won over again from scratch
  })

  it('a time answer keeps you busy at your door; a friendship answer is free until their patience runs out', () => {
    const s = newDay()
    recruit(s, 'walter') // every one of Walter's demands can be paid in time
    awaitKnock(s)
    openUp(s)
    answerDemandWith(s, 'time')
    expect(s.player.busy).toMatchObject({ kind: 'favor', total: T.demandTimeSec, then: 'hallway' }) // at your door, from the hallway side
    run(s, T.demandTimeSec + 0.5)
    expect(s.player.busy).toBeNull()

    const m = newDay()
    recruit(m, 'marjorie') // every one of Marjorie's demands can be brushed off
    const before = friendship(m, 'marjorie')
    awaitKnock(m)
    openUp(m)
    answerDemandWith(m, 'friendship')
    expect(door(m, 'marjorie')).toMatchObject({ status: 'recruited', friendship: before - T.demandFriendshipCost })
    door(m, 'marjorie').friendship = T.pullAtFriendship + T.demandFriendshipCost
    m.neighbors.nextDemandIn = 0 // the test picks the moment: she knocks again now
    awaitKnock(m)
    openUp(m)
    answerDemandWith(m, 'friendship')
    expect(door(m, 'marjorie').status).toBe('lost')
    expect(accountOf(m, 'marjorie')).toBeUndefined()
  })
})

// ---------- drop-ins ----------

describe('drop-ins', () => {
  it('dropInsPerDay a day from day 1, never in the first minute, and the same from the same seed', () => {
    const knocksOf = (seed: number) => {
      const s = newDay(seed, true)
      const at: { day: number; sec: number; who: string }[] = []
      for (let day = 1; day <= 3; day++) {
        if (day > 1) {
          dispatch(s, { type: 'clock/nextDay' })
          dispatch(s, { type: 'clock/startDay' })
        }
        drainOutbox(s)
        while (s.clock.phase === 'day') {
          step(s, TICK_SEC)
          for (const e of drainOutbox(s)) if (e.type === 'neighborKnock') at.push({ day, sec: s.clock.elapsedSec, who: e.neighborId })
        }
      }
      return at
    }
    const a = knocksOf(7)
    for (const day of [1, 2, 3]) expect(a.filter((k) => k.day === day), `day ${day}`).toHaveLength(T.dropInsPerDay)
    for (const k of a) expect(k.sec).toBeGreaterThanOrEqual(T.dropInQuietSec)
    expect(knocksOf(7)).toEqual(a)
  })

  it('rings for 30 s, and one at a time: the next waits for the door to be free', () => {
    const s = newDay(3, true)
    s.neighbors.dropIns = [61, 62, 63]
    until(s, (st) => st.neighbors.knock !== null, 100)
    const first = s.neighbors.knock!
    expect(first).toMatchObject({ why: { kind: 'ask' }, timeLeft: expect.closeTo(T.knockSec, 0), open: false })
    run(s, 10)
    expect(s.neighbors.knock).toBe(first)
    expect(s.neighbors.dropIns).toEqual([62, 63])
  })

  it('everyone drops in once before anyone does twice, and someone lending you an account comes a turn later', () => {
    const s = newDay(5, true)
    recruit(s, 'bea')
    s.neighbors.nextDemandIn = 1e9 // her demands stay out of it
    const seen: string[] = []
    for (let day = 0; day < 4; day++) {
      nextMorning(s)
      // A crowd, to see the turns: one ignored knock after another.
      s.neighbors.dropIns = Array.from({ length: 12 }, (_, i) => 61 + i * (T.knockSec + 1))
      while (s.clock.phase === 'day' && s.neighbors.dropIns.length > 0) {
        step(s, TICK_SEC)
        for (const e of drainOutbox(s)) if (e.type === 'neighborKnock' && e.why === 'ask') seen.push(e.neighborId)
      }
    }
    const others = PEOPLE.map((p) => p.id).filter((id) => id !== 'bea')
    expect(new Set(seen.slice(0, others.length))).toEqual(new Set(others)) // everyone else, once
    expect(seen.slice(0, others.length)).not.toContain('bea')
    expect(seen.slice(others.length, others.length + PEOPLE.length)).toContain('bea') // then her turn comes
  })

  it('Sure is an errand, and done it is friendship and thanks', () => {
    const s = newDay()
    dropIn(s, 'walter-rerail') // his door
    openUp(s)
    drainOutbox(s)
    answer(s, 0)
    expect(s.neighbors.knock).toBeNull()
    expect(s.neighbors.errand).toEqual({ neighborId: 'walter', askId: 'walter-rerail', spot: 'hallway/2C', doing: false })
    expect(raised(drainOutbox(s), 'askAnswered')).toEqual([{ type: 'askAnswered', neighborId: 'walter', answer: 'sure' }])
    expect(s.toasts.some((t) => t.text === `Walter: ${askDef('walter-rerail').yes}`)).toBe(true)
    expect(friendship(s, 'walter')).toBe(0) // not yet

    dispatch(s, { type: 'player/goTo', spot: 'hallway/2C' }) // Up on arrival does the errand
    until(s, (st) => st.neighbors.errand?.doing === true)
    expect(s.player.busy).toMatchObject({ kind: 'favor', label: 'Rerail train', total: askDef('walter-rerail').errand.seconds })
    expect(s.neighbors.convo).toBeNull() // his door's Up is the errand, not a knock
    drainOutbox(s)
    until(s, (st) => st.neighbors.errand === null)
    expect(raised(drainOutbox(s), 'errandDone')).toEqual([{ type: 'errandDone', neighborId: 'walter', askId: 'walter-rerail' }])
    expect(friendship(s, 'walter')).toBe(T.errandDone)
    expect(s.toasts.some((t) => t.tone === 'good' && t.text === `Walter: ${askDef('walter-rerail').thanks}`)).toBe(true)
  })

  it('Not now changes nothing; a knock nobody answers costs friendship and leaves a note under your door', () => {
    const s = newDay()
    dropIn(s, 'kip-matcha')
    openUp(s)
    answer(s, 1)
    expect(s.neighbors.knock).toBeNull()
    expect(s.neighbors.errand).toBeNull()
    expect(friendship(s, 'kip')).toBe(0)
    expect(s.toasts.some((t) => t.text === `Kip: ${askDef('kip-matcha').no}`)).toBe(true)

    goTo(s, 'work')
    dropIn(s, 'dana-keys')
    drainOutbox(s)
    run(s, T.knockSec + 0.5)
    expect(s.neighbors.knock).toBeNull()
    expect(friendship(s, 'dana')).toBe(T.askIgnored)
    expect(s.neighbors.notes).toEqual([{ neighborId: 'dana', askId: 'dana-keys', day: 1 }])
    expect(raised(drainOutbox(s), 'askAnswered')).toEqual([{ type: 'askAnswered', neighborId: 'dana', answer: 'ignored' }])
    expect(s.toasts.some((t) => t.text.endsWith(askDef('dana-keys').ignored))).toBe(true)
    nextMorning(s)
    expect(s.neighbors.notes).toEqual([]) // swept up overnight
  })

  // One ask for each kind of place an errand names, and where it is done.
  const PLACES: [ErrandAt, string, SpotId | 'your door'][] = [
    ['yours', 'bea-look', 'your door'],
    ['theirs', 'renata-bell', 'hallway/4D'],
    ['mail', 'tanner-wallet', 'lobby/mail'],
    ['roof', 'kip-signal', 'roof/planters'],
    ['laundry', 'gus-aprons', 'laundry/washers'],
    ['vending', 'renata-dollar', 'laundry/vending'],
    ['bodega', 'dale-coffee', 'street/bodega'],
  ]
  it.each(PLACES)('an errand %s (%s) is done at %s, Up there, for its seconds', (at, askId, where) => {
    const ask = askDef(askId)
    expect(ask.errand.at).toBe(at)
    const s = newDay()
    dropIn(s, askId)
    openUp(s)
    answer(s, 0)
    const e = s.neighbors.errand!
    if (where === 'your door') {
      expect(e).toMatchObject({ spot: ROOM_DOOR, doing: true }) // right here, at once
      expect(s.player.busy).toMatchObject({ kind: 'favor', label: ask.errand.do, total: ask.errand.seconds })
    } else {
      expect(e).toMatchObject({ spot: where, doing: false })
      dispatch(s, { type: 'player/goTo', spot: where })
      until(s, (st) => st.neighbors.errand?.doing === true, 60)
      expect(s.player.busy).toMatchObject({ kind: 'favor', label: ask.errand.do, total: ask.errand.seconds })
    }
    until(s, (st) => st.neighbors.errand === null, 30)
    expect(friendship(s, ask.who)).toBe(T.errandDone)
  })

  it('Up at the errand comes before the spot: at the bodega the errand, then the shop', () => {
    const s = newDay()
    dropIn(s, 'walter-tin')
    openUp(s)
    answer(s, 0)
    walkTo(s, 'street/bodega')
    drainOutbox(s)
    dispatch(s, { type: 'player/use' })
    expect(s.neighbors.errand?.doing).toBe(true)
    expect(raised(drainOutbox(s), 'spotUsed')).toEqual([])
    until(s, (st) => st.player.busy === null)
    dispatch(s, { type: 'player/use' })
    expect(raised(drainOutbox(s), 'spotUsed')).toEqual([{ type: 'spotUsed', spot: 'street/bodega' }])
  })

  it('one errand at a time: a second Sure is refused in their voice', () => {
    const s = newDay()
    dropIn(s, 'tanner-wallet')
    openUp(s)
    answer(s, 0)
    const owed = s.neighbors.errand
    dropIn(s, 'pax-revenue')
    openUp(s)
    drainOutbox(s)
    answer(s, 0)
    expect(s.neighbors.errand).toBe(owed)
    expect(s.neighbors.knock).toBeNull()
    expect(raised(drainOutbox(s), 'askAnswered')).toEqual([{ type: 'askAnswered', neighborId: 'pax', answer: 'busy' }])
    expect(s.toasts.some((t) => t.text === `Pax: ${ERRAND_BUSY.pax}`)).toBe(true)
    expect(friendship(s, 'pax')).toBe(0)
  })

  it('a Sure not done by bedtime costs friendship; one under way at bedtime counts as done', () => {
    const s = newDay()
    dropIn(s, 'bea-bed')
    openUp(s)
    answer(s, 0)
    sleepNow(s)
    expect(friendship(s, 'bea')).toBe(T.errandBroken)
    expect(s.neighbors.errand).toBeNull()

    const t = newDay()
    dropIn(t, 'kip-playtest')
    openUp(t)
    answer(t, 0)
    dispatch(t, { type: 'player/goTo', spot: 'hallway/8C' })
    until(t, (st) => st.neighbors.errand?.doing === true)
    sleepNow(t)
    expect(friendship(t, 'kip')).toBe(T.errandDone)
  })

  it('walking off from the open door shuts it, and the knock rings on from where its clock stopped', () => {
    const s = newDay()
    dropIn(s, 'gus-cat')
    run(s, 4)
    openUp(s)
    const left = s.neighbors.knock!.timeLeft
    goTo(s, 'work')
    expect(s.neighbors.knock).toMatchObject({ open: false })
    expect(s.neighbors.knock!.timeLeft).toBeLessThan(left)
    expect(s.neighbors.knock!.timeLeft).toBeGreaterThan(left - 3)
    answer(s, 0) // from the desk: nothing
    expect(s.neighbors.errand).toBeNull()
    openUp(s)
    expect(s.neighbors.knock!.open).toBe(true)
  })

  // Regression (independent check, 2026-11-28): a drop-in knocked mid-visit, and the knock's 30 s ran on through a
  // 25 s favour, so the only way to answer it was to walk off the visit.
  it('nobody knocks on your door while you are on a visit at theirs: drop-ins and demands wait for it to end', () => {
    const s = newDay(1, true)
    recruit(s, 'dana')
    knock(s, 'marjorie')
    expect(s.neighbors.convo?.stage).toBe('greeting')
    s.neighbors.dropIns = [s.clock.elapsedSec + 0.5]
    s.neighbors.nextDemandIn = 0
    run(s, 10)
    expect(s.neighbors.knock).toBeNull()
    leave(s)
    run(s, 0.5)
    expect(s.neighbors.knock).not.toBeNull()
  })

  it('a knock already ringing when a visit starts waits it out: its clock stands still while you talk and do their favour', () => {
    const s = newDay()
    dropIn(s, 'walter-rerail')
    winOver(s, 'marjorie')
    const left = s.neighbors.knock!.timeLeft
    expect(left).toBeGreaterThan(T.knockSec - 5) // the walk to her door took a few seconds of it
    dispatch(s, { type: 'neighbors/favor' })
    run(s, def('marjorie').favor.seconds - 0.5)
    expect(s.player.busy?.kind).toBe('favor')
    expect(s.neighbors.knock).toMatchObject({ neighborId: 'walter', timeLeft: left, open: false })
    run(s, 1)
    expect(door(s, 'marjorie').status).toBe('recruited') // the visit is over; the clock runs again
    expect(s.neighbors.knock!.timeLeft).toBeLessThan(left)
    expect(friendship(s, 'walter')).toBe(0)
    leave(s)
    openUp(s)
    answer(s, 0)
    expect(s.neighbors.errand).toMatchObject({ neighborId: 'walter' })
  })

  it('from the hallway, Up at your door opens it to them; passing through on the way does not', () => {
    const s = newDay()
    goTo(s, 'hallway')
    dropIn(s, 'marjorie-notice')
    dispatch(s, { type: 'player/use' }) // outside your door, in reach
    expect(s.neighbors.knock!.open).toBe(true)
    expect(s.player.view).toBe('hallway')

    const t = newDay()
    goTo(t, 'room')
    dropIn(t, 'marjorie-notice')
    dispatch(t, { type: 'player/goTo', spot: 'hallway/1A', use: false })
    until(t, (st) => st.player.goTo === null && st.player.busy === null)
    expect(t.player.view).toBe('hallway')
    expect(t.neighbors.knock!.open).toBe(false)
  })
})

// ---------- the building feeds people who go out (user, 2026-12-06) ----------

describe('food from the building', () => {
  /** Say Sure to this ask at your door, then walk to its errand and do it. */
  function doErrand(s: GameState, askId: string): void {
    dropIn(s, askId)
    openUp(s)
    answer(s, 0)
    const at = s.neighbors.errand!.spot
    dispatch(s, { type: 'player/goTo', spot: at })
    until(s, (st) => st.neighbors.errand === null, 200)
    expect(s.neighbors.errand).toBeNull()
  }

  it('an errand that ends in food feeds you there and then: its thanks names it, hunger up, capped at 100', () => {
    const ask = askDef('dana-shush')
    expect(ask.fed).toEqual({ what: 'fruit pouch', hunger: 25 })
    const s = newDay()
    s.mods.hungerRate = 0
    s.economy.hunger = 40
    drainOutbox(s)
    doErrand(s, 'dana-shush')
    expect(s.economy.hunger).toBe(65)
    expect(raised(drainOutbox(s), 'fed')).toEqual([{ type: 'fed', neighborId: 'dana', hunger: 25 }])
    expect(s.toasts.some((x) => x.text === `Dana: ${ask.thanks}` && x.text.includes('fruit pouch'))).toBe(true)
    expect(s.player.busy).toBeNull() // eaten there and then: no time of its own

    const full = newDay()
    full.economy.hunger = 90
    doErrand(full, 'dana-shush')
    expect(full.economy.hunger).toBe(100)
  })

  it('an errand without food changes no hunger', () => {
    const s = newDay()
    expect(askDef('kip-matcha').fed).toBeUndefined()
    s.economy.hunger = 50
    drainOutbox(s)
    s.mods.hungerRate = 0
    doErrand(s, 'kip-matcha')
    expect(s.economy.hunger).toBe(50)
    expect(raised(drainOutbox(s), 'fed')).toEqual([])
  })

  /** Pax on the lobby couch, liking you this much, and you hungry this much, with hunger held still. */
  function lobby(friendshipWithPax: number, hunger: number): GameState {
    const s = newDay()
    s.mods.hungerRate = 0
    door(s, 'pax').friendship = friendshipWithPax
    s.economy.hunger = hunger
    drainOutbox(s)
    return s
  }
  const pax = REGULARS.find((r) => r.id === 'pax')!

  it('a regular at friendship 2 shares once a day, walking past: no visit, no friendship moved, only a line', () => {
    expect(T.sharesAt).toBe(2)
    expect(pax.shares.hunger).toBe(25)
    const s = lobby(T.sharesAt, 50)
    walkTo(s, 'street/entrance') // out through the lobby, past the couch, without stopping
    expect(s.economy.hunger).toBe(75)
    expect(raised(drainOutbox(s), 'fed')).toEqual([{ type: 'fed', neighborId: 'pax', hunger: 25 }])
    expect(s.toasts.filter((x) => x.text === `Pax: ${pax.shares.line}`)).toHaveLength(1)
    expect(s.toasts.some((x) => /\d/.test(x.text) && x.text.startsWith('Pax'))).toBe(false) // before the reveal: no number
    expect(s.neighbors.convo).toBeNull()
    expect(friendship(s, 'pax')).toBe(T.sharesAt)
    expect(door(s, 'pax').status).toBe('stranger')

    s.economy.hunger = 50
    walkTo(s, 'lobby/couch') // walking up to him, the same day
    expect(s.economy.hunger).toBe(50)
    expect(raised(drainOutbox(s), 'fed')).toEqual([])

    nextMorning(s) // tomorrow he shares again
    s.economy.hunger = 50
    walkTo(s, 'lobby/couch')
    expect(s.economy.hunger).toBe(75)
  })

  it('not at friendship 1, and not when the food would not fit under 100', () => {
    const cold = lobby(T.sharesAt - 1, 50)
    walkTo(cold, 'lobby/couch')
    expect(cold.economy.hunger).toBe(50)

    const full = lobby(T.sharesAt, 76)
    walkTo(full, 'lobby/couch')
    expect(full.economy.hunger).toBe(76)
    expect(raised(drainOutbox(full), 'fed')).toEqual([])
    full.economy.hunger = 75 // now it fits
    run(full, 0.2)
    expect(full.economy.hunger).toBe(100)
  })

  it('each regular shares their own food: Mina tomatoes, Pax a slice, Gus a day-old burrito', () => {
    expect(REGULARS.map((r) => [r.id, r.shares.hunger])).toEqual([
      ['mina', 15],
      ['pax', 25],
      ['gus', 40],
    ])
    for (const r of REGULARS) expect(r.shares.line.length).toBeGreaterThan(0)
    const s = newDay()
    s.mods.hungerRate = 0
    door(s, 'gus').friendship = 4
    s.economy.hunger = 30
    walkTo(s, 'street/bodega') // the shop's spot: the share comes, the shop and its keeper's visit do not
    expect(s.economy.hunger).toBe(70)
    expect(s.neighbors.convo).toBeNull()
    expect(friendship(s, 'gus')).toBe(4)
  })
})

// ---------- the reveal ----------

describe('the reveal', () => {
  /** Three accounts of your own, every identity you have: research raises the limit to them. */
  function threeOwn(s: GameState): void {
    s.mods.maxSelfAccounts = 3
    goTo(s, 'home')
    dispatch(s, { type: 'player/homeTab', tab: 'cloud' })
    dispatch(s, { type: 'compute/addAccount' })
    dispatch(s, { type: 'compute/addAccount' })
    expect(s.compute.accounts.filter((a) => a.owner === 'self')).toHaveLength(3)
  }
  const spendAll = (s: GameState, ids: string[]) => {
    for (const id of ids) burnUsage(s, id, 10_000)
    dispatch(s, { type: 'player/homeTab', tab: 'agents' }) // any action delivers the events
  }

  it('happens once, the moment every account you could open yourself is spent', () => {
    const s = newDay()
    threeOwn(s)
    const [a, b, c] = s.compute.accounts.map((x) => x.id)
    drainOutbox(s)
    spendAll(s, [a!, b!])
    expect(s.neighbors.revealed).toBe(false) // one still has usage
    expect(raised(drainOutbox(s), 'friendsRevealed')).toEqual([])
    spendAll(s, [c!])
    expect(s.neighbors.revealed).toBe(true)
    expect(raised(drainOutbox(s), 'friendsRevealed')).toHaveLength(1)
    expect(s.toasts.filter((t) => t.text === REVEAL_LINE)).toHaveLength(1)

    nextMorning(s)
    spendAll(s, s.compute.accounts.map((x) => x.id))
    expect(raised(drainOutbox(s), 'friendsRevealed')).toEqual([]) // once a run
    expect(s.neighbors.revealed).toBe(true)
  })

  it('not while research could still give you an account of your own, however spent the ones you hold', () => {
    const s = newDay()
    spendAll(s, s.compute.accounts.map((x) => x.id)) // one of one, spent
    s.mods.maxSelfAccounts = 2
    goTo(s, 'home')
    dispatch(s, { type: 'player/homeTab', tab: 'cloud' })
    dispatch(s, { type: 'compute/addAccount' })
    spendAll(s, s.compute.accounts.map((x) => x.id)) // two of two
    expect(s.neighbors.revealed).toBe(false)
  })

  it('is one sentence', () => {
    expect(REVEAL_LINE.match(/[.!?]/g)).toHaveLength(1)
    expect(REVEAL_LINE.endsWith('.')).toBe(true)
  })
})

// ---------- content and fixture ----------

describe('content', () => {
  it('has nine doors in the building, and each one can be won in a single visit from a stranger', () => {
    expect(BUILDING_NAME).not.toBe('')
    expect(NEIGHBORS).toHaveLength(9)
    const ids = NEIGHBORS.flatMap((n) => [n.id, ...n.pitches.map((p) => p.id)])
    expect(new Set(ids).size).toBe(ids.length)
    for (const n of NEIGHBORS) {
      expect(n.pitches).toHaveLength(6)
      const bestVisit = n.pitches
        .map((p) => p.friendship)
        .sort((a, b) => b - a)
        .slice(0, T.pitchesPerVisit)
        .reduce((a, b) => a + b, 0)
      expect(bestVisit).toBeGreaterThanOrEqual(friendshipToAsk(n))
    }
  })

  it('has three asks for each of the twelve, each errand at a place the map has, its prompt two words at most', () => {
    expect(ASKS).toHaveLength(36)
    expect(new Set(ASKS.map((a) => a.id)).size).toBe(36)
    for (const p of PEOPLE) {
      expect(asksOf(p.id), p.id).toHaveLength(3)
      expect(ERRAND_BUSY[p.id], p.id).toBeTruthy()
    }
    for (const a of ASKS) {
      expect(PEOPLE.map((p) => p.id)).toContain(a.who)
      expect(a.errand.do.split(/\s+/).length, a.errand.do).toBeLessThanOrEqual(2)
      expect(a.errand.seconds).toBeGreaterThan(0)
      if (a.errand.at === 'theirs') expect(neighborSpot(a.who)).toBeDefined()
      for (const line of [a.text, a.yes, a.thanks, a.no, a.ignored]) expect(line.length).toBeGreaterThan(0)
    }
  })

  it('about a third of the asks end in food, one each, out in the building and never in your doorway, the thanks naming it', () => {
    const feeding = ASKS.filter((a) => a.fed)
    expect(feeding).toHaveLength(ASKS.length / 3)
    expect(new Set(feeding.map((a) => a.who))).toEqual(new Set(PEOPLE.map((p) => p.id)))
    for (const a of feeding) {
      expect(a.errand.at, a.id).not.toBe('yours')
      expect(a.fed!.hunger, a.id).toBeGreaterThanOrEqual(25)
      expect(a.fed!.hunger, a.id).toBeLessThanOrEqual(40)
      expect(a.thanks.toLowerCase(), a.id).toContain(a.fed!.what.toLowerCase())
    }
  })

  it('the busy fixture shows a recruited neighbour holding a real account', () => {
    const s = busyState()
    const recruited = s.neighbors.list.filter((n) => n.status === 'recruited')
    expect(recruited).toHaveLength(1)
    const n = recruited[0]!
    expect(s.compute.accounts.find((a) => a.id === n.accountId)?.owner).toBe(n.id)
  })
})

describe('determinism', () => {
  it('two days of drop-ins, answered and ignored by the same script, replay exactly', () => {
    const play = () => {
      const s = newDay(77, true)
      for (let day = 0; day < 2; day++) {
        while (s.clock.phase === 'day') {
          const k = s.neighbors.knock
          if (k && !k.open && k.neighborId.length % 2 === 0) {
            openUp(s)
            answer(s, 0)
          }
          const e = s.neighbors.errand
          if (e && !e.doing && s.player.goTo === null && s.player.busy === null) dispatch(s, { type: 'player/goTo', spot: e.spot })
          step(s, TICK_SEC)
        }
        dispatch(s, { type: 'clock/nextDay' })
        dispatch(s, { type: 'clock/startDay' })
      }
      return s
    }
    const [a, b] = [play(), play()]
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    expect(a.neighbors.list.some((n) => n.friendship !== 0)).toBe(true)
  })
})
