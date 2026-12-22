import { describe, expect, it } from 'vitest'
import type { Action, GameEvent, GameState, SpotId } from '../sim/types'
import { neighborSpot, spot } from '../sim/world'
import { UPGRADES } from '../content/upgrades'
import { createGame, dispatch } from '../sim/core'
import { BASE_MODS, recomputeMods } from '../sim/systems/upgrades'
import { addAccount } from '../sim/systems/compute'
import { JOB_TUNING } from '../sim/systems/job'
import { isHangry } from '../sim/systems/economy'
import { NEIGHBOR_TUNING } from '../sim/systems/neighbors'
import { ALERT, Player, type ActionRecord } from './player'
import { BUILD_ORDERS, PROFILE_NAMES, PROFILES, PriorityPolicy, type Profile } from './policies'
import { OUTCOMES, playTick, runGame } from './run'

/** Where a person's hands must be for an action to count as seen and reachable, checked against raw state. */
function placeOk(s: GameState, a: Action): boolean {
  const p = s.player
  const handsOn = (view: GameState['player']['view']) => s.clock.phase === 'day' && p.view === view && p.busy === null && p.goTo === null && !(view === 'work' && s.work.signin)
  const standing = p.view !== 'work' && p.view !== 'home' && handsOn(p.view)
  const near = (id: SpotId | undefined) => !!id && id.startsWith(`${p.view}/`) && Math.abs(spot(id).x - p.x) <= spot(id).reach
  const ns = a.type.split('/')[0]
  // The lock screen's keys: sat at the locked work laptop, hands free (user, 2026-11-28).
  if (a.type === 'work/codeDigit') return s.clock.phase === 'day' && p.view === 'work' && p.busy === null && s.work.signin !== null
  if (ns === 'work' || ns === 'incident') return handsOn('work')
  if (ns === 'agents') return handsOn('home') && p.homeTab === 'agents'
  if (ns === 'upgrades') return handsOn('home') && p.homeTab === 'research'
  if (ns === 'compute') return handsOn('home') && p.homeTab === 'cloud'
  if (ns === 'feed') return handsOn('home') && p.homeTab === 'feed'
  if (a.type === 'economy/eat') return standing && near('room/fridge')
  if (a.type === 'economy/order') return standing
  if (a.type === 'economy/shop') return standing && (near('street/bodega') || near('laundry/vending'))
  if (a.type === 'clock/sleep') return handsOn('home') || (standing && near('room/bed'))
  // Your door is answered at your door, from either side; an errand at its spot.
  if (a.type === 'neighbors/openDoor' || a.type === 'neighbors/answer') return standing && (near('room/door') || near('hallway/4E'))
  if (a.type === 'neighbors/errand') return standing && near(s.neighbors.errand?.spot)
  if (ns === 'neighbors') {
    const who = a.type === 'neighbors/knock' ? a.neighborId : s.neighbors.convo?.neighborId
    return standing && !!who && near(neighborSpot(who)?.id)
  }
  return true
}

interface Watch {
  player: Player | null
  actions: (ActionRecord & { placeOk: boolean })[]
  events: { t: number; ev: GameEvent }[]
}

function watched(profile: Profile, seed: number, maxDays: number) {
  const w: Watch = { player: null, actions: [], events: [] }
  const result = runGame({
    seed,
    profile,
    realism: 'standard',
    maxDays,
    instrument: (p) => {
      w.player = p
      p.onAction = (r) => w.actions.push({ ...r, placeOk: placeOk(p.s, r.action) })
      const observe = p.observe.bind(p)
      p.observe = (events) => {
        for (const ev of events) w.events.push({ t: p.now, ev })
        observe(events)
      }
    },
  })
  return { ...w, result }
}

describe('the balance bot', () => {
  // (user, 2026-11-30) "If you're carefully watching the CoT and prompting a lot you're going to get some increase in
  // efficiency but there's a lot of waiting."
  it('steers a wrong turn it reads in a stream it watches, no sooner than a person could, and leaves agents on course alone', () => {
    const { events } = watched(PROFILES.expert, 3, 2)
    const taken = new Map<string, number>()
    const sent = { steer: 0, other: 0 }
    for (const { t, ev } of events) {
      if (ev.type === 'wrongTurn' && ev.stage === 'taken') taken.set(ev.agentId, t)
      if (ev.type !== 'promptSent' || ev.kind === 'start') continue
      if (ev.kind !== 'steer') sent.other++
      else {
        sent.steer++
        expect(t - taken.get(ev.agentId)!).toBeGreaterThanOrEqual(PROFILES.expert.limits.reactionSec - 1e-6)
      }
    }
    expect(sent.steer).toBeGreaterThan(5)
    expect(sent.other).toBeLessThanOrEqual(sent.steer / 10) // a turn that landed or was caught while it typed
    const blind = watched({ ...PROFILES.expert, skills: { ...PROFILES.expert.skills, steer: 0 } }, 3, 2)
    expect(blind.events.filter(({ ev }) => ev.type === 'promptSent' && ev.kind !== 'start')).toEqual([])
  })

  it('slams working agents when it plays the slammer', () => {
    const { events } = watched(PROFILES.slammer, 3, 1)
    expect(events.filter(({ ev }) => ev.type === 'promptSent' && ev.kind === 'slam').length).toBeGreaterThan(20)
  })

  it('only acts on the view (and home tab) its hands are on', () => {
    for (const name of ['expert', 'average', 'max-agents'] as const) {
      const { actions, result } = watched(PROFILES[name], 3, 3)
      expect(actions.length).toBeGreaterThan(100)
      expect(actions.filter((a) => !a.placeOk).map((a) => a.action.type)).toEqual([])
      expect(result.stats.violations).toBe(0)
    }
  })

  it('keeps to human limits: action gap, mashing speed, reaction plus reading time', () => {
    const profile = PROFILES.average
    const { limits } = profile
    const { actions, events } = watched(profile, 5, 2)
    const discrete = actions.filter((a) => a.discrete && a.action.type !== 'clock/startDay' && a.action.type !== 'clock/nextDay')
    for (let i = 1; i < discrete.length; i++) expect(discrete[i]!.t - discrete[i - 1]!.t).toBeGreaterThanOrEqual(limits.actionGapSec - 1e-6)

    // Keys typed in any one-second window stay at the mashing speed (the code's digits are checked below).
    const keys = actions.filter((a) => !a.discrete && a.action.type !== 'work/codeDigit')
    expect(keys.length).toBeGreaterThan(50)
    for (let i = 0, j = 0, sum = 0; i < keys.length; i++) {
      const k = keys[i]!.action as Extract<Action, { keys: number }>
      sum += k.keys
      while (keys[i]!.t - keys[j]!.t >= 1) sum -= (keys[j++]!.action as Extract<Action, { keys: number }>).keys
      expect(sum).toBeLessThanOrEqual(limits.keysPerSec + 1)
    }

    // No email is answered sooner than a reaction plus a read after it lands.
    const arrived = new Map<string, number>()
    for (const { t, ev } of events) if (ev.type === 'emailArrived') arrived.set(ev.emailId, t)
    let answered = 0
    for (const a of actions) {
      // An archive is one action for every email read and judged to want it (user, 2026-11-30); each was read first.
      const ids = a.action.type === 'work/respond' ? [a.action.emailId] : a.action.type === 'work/archive' ? a.action.emailIds : []
      for (const id of ids) {
        const t0 = arrived.get(id)
        if (t0 === undefined) continue
        answered++
        expect(a.t - t0).toBeGreaterThanOrEqual(limits.reactionSec + limits.read.email - 0.11)
      }
    }
    expect(answered).toBeGreaterThan(10)
  })

  it('works out hidden answers by skill, not by reading them', () => {
    const graded = (skill: number) => {
      const human: Profile = {
        ...PROFILES.expert,
        skills: { email: skill, phish: skill, ping: skill, cards: [skill, skill, skill], permission: skill, pitch: skill, issue: skill, steer: skill },
      }
      const { events } = watched(human, 2, 1)
      // A response nobody needed is not a verdict either way: it only cost the typing (user, 2026-11-30).
      const verdicts = events.flatMap(({ ev }) => (ev.type === 'emailHandled' && ev.by === 'you' && ev.result !== 'unneeded') || ev.type === 'pingHandled' ? [ev.type === 'emailHandled' ? ev.result === 'right' : ev.good] : [])
      return { right: verdicts.filter(Boolean).length, wrong: verdicts.filter((v) => !v).length }
    }
    const perfect = graded(1)
    const hopeless = graded(0)
    // One day of mail and chat: rarer since Slacker (user, 2026-11-30), so a dozen verdicts or so.
    expect(perfect.right).toBeGreaterThan(10)
    expect(perfect.wrong).toBe(0)
    expect(hopeless.wrong).toBeGreaterThan(10)
    expect(hopeless.right).toBe(0)
  })

  it('plays the same game from the same seed and profile', () => {
    const a = runGame({ seed: 11, profile: PROFILES.expert, realism: 'staff', maxDays: 3 })
    const b = runGame({ seed: 11, profile: PROFILES.expert, realism: 'staff', maxDays: 3 })
    const c = runGame({ seed: 12, profile: PROFILES.expert, realism: 'staff', maxDays: 3 })
    expect(b).toEqual(a)
    expect(c.days).not.toEqual(a.days)
  })

  it.each(PROFILE_NAMES)('%s finishes a short run without throwing', (name) => {
    const r = runGame({ seed: 7, profile: PROFILES[name], realism: 'standard', maxDays: 2 })
    expect(OUTCOMES).toContain(r.outcome)
    expect(r.days.length).toBeGreaterThanOrEqual(1)
    expect(r.stats.violations).toBe(0)
  })

  // (user, 2026-12-21) "a human who is bad is different from an agent playing that just keeps doing the same boneheaded
  // thing over and over": the two are compared, so nothing but the learning may tell them apart.
  it('the beginner who learns and the one who never does play the same first day, and part on the second', () => {
    const twoDays = (profile: Profile) => runGame({ seed: 5, profile, realism: 'standard', maxDays: 2 })
    const learner = twoDays(PROFILES.beginner)
    const stuck = twoDays(PROFILES['beginner-stuck'])
    expect(stuck.days[0]).toEqual(learner.days[0])
    expect(stuck.learned).toEqual([])
    expect(learner.learned.length).toBeGreaterThan(0)
    expect(stuck.days[1]).not.toEqual(learner.days[1])
  })

  /** An evening at tier 2 with the only account spent, no own account left to open and no money for a bigger plan. */
  function outOfUsage(revealed: boolean): GameState {
    const s = createGame(4, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    s.project.tier = 2
    s.clock.minute = 17 * 60 + 2
    s.clock.bedtime = 19 * 60 + 25
    s.economy.money = 100 // under the reserve: no bigger plan, but tonight's rent and a neighbour's Pro are covered
    for (const a of s.compute.accounts) a.used = a.cap
    s.neighbors.revealed = revealed // the game has said, or not yet, that the neighbours have accounts
    return s
  }

  it('asks nobody for an account before the reveal: nothing has said the neighbours have one', () => {
    const s = outOfUsage(false)
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    const went: string[] = []
    p.onAction = (r) => {
      if (r.action.type === 'player/goTo') went.push(r.action.spot)
    }
    p.startDay()
    for (let i = 0; i < 600 && s.clock.phase === 'day'; i++) playTick(p)
    expect(went.filter((id) => id.startsWith('hallway/') && id !== 'hallway/4E')).toEqual([])
    expect(s.neighbors.convo).toBeNull()
  })

  it('walks to a door and recruits a neighbour once the reveal has fired and it is out of usage', () => {
    const s = outOfUsage(true)
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    const did: string[] = []
    p.onAction = (r) => did.push(r.action.type)
    p.startDay()
    const knocks: string[] = []
    p.onAction = (r) => {
      did.push(r.action.type)
      if (r.action.type === 'player/goTo') knocks.push(r.action.spot)
    }
    for (let i = 0; i < 600 && s.clock.phase === 'day' && !s.neighbors.list.some((n) => n.status === 'recruited'); i++) playTick(p)
    // It walks to the door (player/goTo knocks there on arrival), never knocks from where it stands.
    expect(knocks.some((id) => id.startsWith('hallway/') && id !== 'hallway/4E')).toBe(true)
    expect(did).not.toContain('neighbors/knock')
    expect(did).toContain('neighbors/pitch')
    expect(s.compute.accounts.length).toBeGreaterThan(1)
    const who = s.neighbors.list.find((n) => n.status === 'recruited')!
    expect(neighborSpot(who.id)!.place).toBe('hallway') // the hallway first: a regular is a longer trip
  })

  it('the latecomer lets every drop-in ring out until the reveal, then answers its door and says Sure; the ignorer never does', () => {
    const answers = (profile: Profile, revealed: boolean) => {
      const s = createGame(6, 'standard')
      dispatch(s, { type: 'clock/startDay' })
      s.neighbors.revealed = revealed
      s.neighbors.dropIns = [1] // someone knocks a second in
      const p = new Player(s, profile, 1, new PriorityPolicy(profile))
      const did: Action[] = []
      p.onAction = (r) => did.push(r.action)
      p.startDay()
      for (let i = 0; i < 400 && s.clock.phase === 'day'; i++) playTick(p)
      return did.filter((a) => a.type === 'neighbors/openDoor' || a.type === 'neighbors/answer')
    }
    expect(answers(PROFILES.latecomer, false)).toEqual([])
    expect(answers(PROFILES.latecomer, true)).toEqual([{ type: 'neighbors/openDoor' }, { type: 'neighbors/answer', option: 0 }])
    expect(answers(PROFILES.ignorer, true)).toEqual([])
  })

  it('spreads its usage over the hours it stays up: going to bed at 5 PM, it runs more agents on the same usage', () => {
    // Regression (economy check, 2026-11-29): the bot rationed usage to the clock's bedtime whatever its own, so from
    // Closed Beta the sleeper ran one agent, went to bed with half its usage unspent, and timed out in 16 of 30 games.
    const mostWorking = (profile: Profile): number => {
      const s = createGame(3, 'standard')
      dispatch(s, { type: 'clock/startDay' })
      s.project.tier = 4 // every agent-second burns 5x
      s.clock.bedtime = 21 * 60 + 40 // Closed Beta's bedtime
      s.economy.money = 5000
      s.upgrades.owned.push('second-email', 'llc')
      recomputeMods(s)
      addAccount(s, 'self', 'ALT', 'max20')
      addAccount(s, 'self', 'BURNER', 'max20')
      Object.assign(s.compute.accounts[0]!, { plan: 'max20', cap: 800 }) // 2,400 for the day
      const p = new Player(s, profile, 1, new PriorityPolicy(profile))
      p.startDay()
      let most = 0
      for (let i = 0; i < 1200 && s.clock.phase === 'day'; i++) {
        playTick(p)
        most = Math.max(most, s.agents.list.filter((a) => a.status === 'working').length)
      }
      return most
    }
    const upLate = { ...PROFILES.sleeper, life: { ...PROFILES.sleeper.life, sleepAt: null } }
    expect(mostWorking(PROFILES.sleeper)).toBeGreaterThan(mostWorking(upLate))
  })

  it('with overage on, moves an agent off a spent account onto one with usage left before paying overage for it', () => {
    // Regression (economy check, 2026-11-29): without Account Router a spent agent keeps going on overage, and the bot
    // let it, paying $390 a night at Closed Beta with half its usage unspent.
    const s = createGame(3, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    s.project.tier = 4
    s.economy.money = 5000
    s.upgrades.owned.push('second-email')
    recomputeMods(s)
    addAccount(s, 'self', 'ALT', 'max20')
    s.compute.overage = true
    const [spent, fresh] = s.compute.accounts
    spent!.used = spent!.cap
    // Mid-run on an account that has just hit its limit: with overage on it keeps going, and pays for every second.
    for (const a of s.agents.list) Object.assign(a, { accountId: spent!.id, status: 'working', momentum: 1, runLeft: 60, runTotal: 60, sincePrompt: 1 })
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    p.startDay()
    for (let i = 0; i < 600 && s.clock.phase === 'day' && fresh!.used < fresh!.cap; i++) playTick(p)
    expect(fresh!.used).toBeGreaterThan(0)
    expect(s.compute.overageSpentToday).toBeLessThan(5) // a few seconds of overage before the switch, at most
  })

  it('walks to a regular once the hallway has nobody left to ask', () => {
    const s = createGame(4, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    s.project.tier = 2
    s.clock.minute = 17 * 60 + 2
    s.clock.bedtime = 20 * 60 + 25
    s.economy.money = 100 // under the reserve: no bigger plan, but tonight's rent and a neighbour's Pro are covered
    for (const a of s.compute.accounts) a.used = a.cap
    s.neighbors.revealed = true
    for (const n of s.neighbors.list) if (neighborSpot(n.id)!.place === 'hallway') Object.assign(n, { status: 'refused', cooldownDays: 1 })
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    const went: string[] = []
    p.onAction = (r) => {
      if (r.action.type === 'player/goTo') went.push(r.action.spot)
    }
    p.startDay()
    for (let i = 0; i < 900 && s.clock.phase === 'day' && !s.neighbors.convo; i++) playTick(p)
    expect(went[0]).toBe('roof/chess') // the nearest regular from the desk
    expect(s.neighbors.convo?.neighborId).toBe('mina')
    expect(p.violations).toBe(0)
  })

  it('knocks on Gus at his window once it stands there: arriving at the bodega opens the shop, not a visit', () => {
    const s = createGame(4, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    s.project.tier = 2
    s.clock.minute = 17 * 60 + 2
    s.clock.bedtime = 21 * 60
    s.economy.money = 100 // under the reserve: no bigger plan, but tonight's rent and a neighbour's Pro are covered
    for (const a of s.compute.accounts) a.used = a.cap
    s.neighbors.revealed = true
    for (const n of s.neighbors.list) if (n.id !== 'gus') Object.assign(n, { status: 'refused', cooldownDays: 1 })
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    const did: Action[] = []
    p.onAction = (r) => did.push(r.action)
    p.startDay()
    for (let i = 0; i < 900 && s.clock.phase === 'day' && !s.neighbors.convo; i++) playTick(p)
    expect(did).toContainEqual({ type: 'player/goTo', spot: 'street/bodega', use: false })
    expect(did).toContainEqual({ type: 'neighbors/knock', neighborId: 'gus' })
    expect(s.neighbors.convo?.neighborId).toBe('gus')
    expect(p.violations).toBe(0)
  })

  it('walks to the bodega for dinner after work hours: cheaper than the burrito delivered', () => {
    const s = createGame(4, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    s.clock.minute = 17 * 60 + 2
    s.clock.bedtime = 23 * 60 // a long evening: time for the walk there and back
    s.economy.money = 300
    s.economy.hunger = 20
    s.economy.fridge = {}
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    const did: Action[] = []
    p.onAction = (r) => did.push(r.action)
    p.startDay()
    for (let i = 0; i < 600 && s.clock.phase === 'day' && s.economy.hunger < 50; i++) playTick(p)
    expect(did).toContainEqual({ type: 'player/goTo', spot: 'street/bodega', use: false })
    expect(did).toContainEqual({ type: 'economy/shop', foodId: 'delivery_burrito' })
    expect(did.some((a) => a.type === 'economy/order')).toBe(false)
    expect(s.economy.ledger).toContainEqual({ label: 'Shop: Delivery Burrito', amount: -11 })
    expect(p.violations).toBe(0)
  })

  // (user, 2026-12-06) Groceries only at the bodega; the starting fridge carries a player through day 1.
  it('stocks the fridge at the bodega, its first trip on day 2, and never buys groceries anywhere else', () => {
    for (const seed of [1, 2, 3]) {
      const { actions, events } = watched(PROFILES.expert, seed, 3)
      const groceries = events.filter(({ ev }) => ev.type === 'money' && ev.label.startsWith('Groceries: '))
      expect(groceries.length, `seed ${seed}`).toBeGreaterThan(0)
      const firstDay = actions.find((a) => a.action.type === 'economy/shop' && a.action.foodId !== 'delivery_burrito')
      expect(firstDay, `seed ${seed}`).toBeDefined()
      expect(actions.filter((a) => a.action.type === 'economy/shop').every((a) => a.placeOk)).toBe(true)
      const day = (t: number) => events.filter(({ ev, t: at }) => ev.type === 'dayStart' && at <= t).length
      expect(day(firstDay!.t), `seed ${seed}`).toBe(2)
    }
  })

  it('orders Hungr only while hangry, and the delivery-only probe never goes out for food', () => {
    const orders: boolean[] = []
    const result = runGame({
      seed: 4,
      profile: PROFILES['delivery-only'],
      realism: 'standard',
      maxDays: 4,
      instrument: (p) => {
        p.onAction = (r) => {
          if (r.action.type === 'economy/order') orders.push(isHangry(p.s))
          expect(r.action.type === 'economy/shop', 'shopped').toBe(false)
          expect(r.action.type === 'player/goTo' && r.action.spot === 'street/bodega', 'walked to the bodega').toBe(false)
        }
      },
    })
    expect(orders.length).toBeGreaterThan(2)
    expect(orders.every(Boolean)).toBe(true)
    expect(result.stats.violations).toBe(0)
  })

  it('walks to a regular who likes you for their food, with the fridge low and the work laptop quiet', () => {
    const s = createGame(4, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    s.clock.minute = 17 * 60 + 2
    s.clock.bedtime = 23 * 60
    s.economy.hunger = 45
    s.economy.fridge = { ramen: 1 }
    s.neighbors.list.find((n) => n.id === 'pax')!.friendship = NEIGHBOR_TUNING.sharesAt
    dispatch(s, { type: 'player/look', view: 'room' })
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    const did: Action[] = []
    p.onAction = (r) => did.push(r.action)
    p.startDay()
    for (let i = 0; i < 400 && s.clock.phase === 'day' && !s.neighbors.sharedToday.includes('pax'); i++) playTick(p)
    expect(s.neighbors.sharedToday).toEqual(['pax'])
    expect(did).toContainEqual({ type: 'player/goTo', spot: 'lobby/couch', use: false })
    expect(s.neighbors.convo).toBeNull() // it came for the slice, not a visit
    expect(did.some((a) => a.type === 'economy/eat')).toBe(false) // the slice, not the last ramen
    expect(s.economy.fridge).toEqual({ ramen: 1 })
    expect(p.violations).toBe(0)
  })

  it('staffs new research with a running agent within seconds instead of waiting for one to stop', () => {
    // Regression: only idle agents were retargeted, and an expert who re-prompts early rarely has one, so research
    // sat for minutes and the tuning read research as worthless.
    const s = createGame(2, 'standard')
    const p = new Player(s, PROFILES.expert, 1, new PriorityPolicy(PROFILES.expert))
    p.startDay()
    dispatch(s, { type: 'clock/startDay' })
    const bought = new Map<string, number>()
    const delays: number[] = []
    for (let i = 0; i < 1500 && s.clock.phase === 'day'; i++) {
      playTick(p)
      for (const r of s.upgrades.active) {
        if (!bought.has(r.id)) bought.set(r.id, p.now)
        const staffed = s.agents.list.some((a) => a.target.kind === 'upgrade' && a.target.id === r.id)
        if (staffed && bought.get(r.id)! >= 0) {
          delays.push(p.now - bought.get(r.id)!)
          bought.set(r.id, -1)
        }
      }
    }
    expect(delays.length).toBeGreaterThanOrEqual(2)
    expect(Math.max(...delays)).toBeLessThan(30) // seconds, where the bug left research unstaffed for minutes
  })

  it('a slacker rushes the mouse jiggler on day 1, before the misses compound', () => {
    const r = runGame({ seed: 1, profile: PROFILES.slacker, realism: 'standard', maxDays: 1 })
    expect(r.done.find((d) => d.id === 'mouse-jiggler')?.day).toBe(1)
    expect(r.bought[0]?.id).toBe('mouse-jiggler')
  })

  it('a slacker lives through day 1 at its floor and is fired on day 2 (user, 2026-11-29)', () => {
    for (const seed of [1, 2, 3]) {
      const r = runGame({ seed, profile: PROFILES.slacker, realism: 'standard', maxDays: 4 })
      expect(r.days[0]?.security).toBe(JOB_TUNING.firstDayFloor)
      expect(r.outcome).toBe('fired')
      expect(r.endDay).toBe(2)
    }
  })

  it('meets the locked work laptop as a person would (user, 2026-11-27): waits for the code, reads it, types it, never counts it as time at work', () => {
    // The expert as it plays (the glow brings it back inside the grace), and the expert going back to work only by
    // the clock, past the Away grace, so every return is a lock screen and a code (user, 2026-11-28).
    const late: Profile = {
      ...PROFILES.expert,
      name: 'late',
      attention: { ...PROFILES.expert.attention, workGlowNow: 4, workGlowSoon: 4, presenceSec: BASE_MODS.awayGraceSec + 10 },
    }
    for (const profile of [PROFILES.expert, late]) {
      const { actions, events, result, player } = watched(profile, 3, 1)
      expect(actions.filter((a) => !a.placeOk).map((a) => a.action.type), profile.name).toEqual([])
      // Every digit is typed a reaction time or more after its code landed, at no more than mashing speed, and right.
      const landed = events.filter((e) => e.ev.type === 'signIn' && e.ev.step === 'code').map((e) => e.t)
      const digits = actions.filter((a) => a.action.type === 'work/codeDigit')
      for (const d of digits) {
        const code = landed.filter((t) => t <= d.t + 1e-9).at(-1)
        expect(code, profile.name).toBeDefined()
        expect(d.t - code!).toBeGreaterThanOrEqual(profile.limits.reactionSec - 1e-6)
      }
      for (const d of digits) expect(digits.filter((x) => x.t >= d.t && x.t < d.t + 1).length).toBeLessThanOrEqual(profile.limits.keysPerSec + 1)
      expect(events.some((e) => e.ev.type === 'signIn' && e.ev.step === 'wrong'), profile.name).toBe(false)
      expect(result.stats.violations).toBe(0)
      const day = result.days[0]!
      expect(day.handled, profile.name).toBeGreaterThan(10) // a working day
      if (profile === late) expect(day.signIns).toBeGreaterThanOrEqual(3)
      // Its own sense of time at the work laptop leaves the sign-ins out, as the sim's neglect clock does.
      expect(Math.abs(player!.workHoursSec.work - player!.s.job.today.secAtWork)).toBeLessThan(1)
    }
  })

  it('sees no glow from a locked work laptop, whatever is burning, and only the labels with cross-laptop alerts', () => {
    const s = createGame(6, 'standard')
    s.mods.probeRate = 0
    dispatch(s, { type: 'clock/startDay' })
    dispatch(s, { type: 'player/look', view: 'home' })
    const idle: Profile = { ...PROFILES.expert, idle: true }
    const p = new Player(s, idle, 1, new PriorityPolicy(idle))
    p.startDay()
    const burn = () => {
      s.incident.active = true
      for (const n of s.incident.nodes.slice(0, 3)) n.state = 'compromised'
    }
    for (let i = 0; i < 40; i++) {
      burn()
      playTick(p)
    }
    expect(s.work.presence).toBe('active')
    expect(p.workGlowSeen()).toBe(3)
    while (s.work.presence !== 'away') playTick(p)
    for (let i = 0; i < 40; i++) {
      burn()
      playTick(p)
    }
    expect(p.workGlowSeen()).toBe(0)
    expect(p.workAlertsSeen()).toBe(0)
    s.mods.crossAlerts = true
    expect(p.workAlertsSeen() & ALERT.compromised).toBe(ALERT.compromised)
  })

  it('names only real upgrades in its build orders', () => {
    const ids = new Set(UPGRADES.map((u) => u.id))
    for (const [name, order] of Object.entries(BUILD_ORDERS)) expect(order.filter((id) => !ids.has(id)), name).toEqual([])
  })
})
