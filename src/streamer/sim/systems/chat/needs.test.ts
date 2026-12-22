// Chat says a line that claims or asks something only while it holds (content/chat.ts LINE_NEEDS, chat/needs.ts).
import { describe, expect, it } from 'vitest'
import { FEATURE_IDS } from '../../../builds'
import * as CONTENT from '../../../content/chat'
import { ASKS, BURSTS, DONATIONS, LINE_NEEDS } from '../../../content/chat'
import type { LineNeed } from '../../../content/chat'
import { createGame, dispatch, step } from '../../core'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { reachTier } from '../../testkit'
import { TOTAL_POINTS, ensureProject } from '../build'
import { earn } from '../money'
import { termState } from '../../../ui/windows/terminal/view'
import { canSay, claudeWaits, needsOf } from './needs'

const WAITING = ["IT'S WAITING FOR U LOL", 'CLAUDE IS WAITING ON U'] // verbatim: chat.md, logs 12-09 03:18:51, 12-11 04:58:08

/**
 * Every list of lines content/chat.ts holds, by where it is, but the bursts' tokens and the asks (a cue and an ask's
 * want each choose among several).
 */
function everyPool(): Map<string, readonly string[]> {
  const out = new Map<string, readonly string[]>()
  const walk = (x: unknown, where: string): void => {
    if (Array.isArray(x) && x.every((y) => typeof y === 'string')) out.set(where, x as readonly string[])
    else if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${where}[${i}]`))
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, `${where}.${k}`)
  }
  for (const [name, value] of Object.entries(CONTENT)) if (name !== 'BURSTS' && name !== 'ASKS') walk(value, name)
  return out
}

/** Day 2 live with money to spare (day 1 streamed with nothing on). */
function day2(seed: number): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/goLive' })
  while (s.clock.phase === 'live') step(s, TICK_SEC)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  s.money.balance = 1e6
  return s
}

/** Day 2, the code filling the stream. */
function boredAtTheCode(seed: number): GameState {
  const s = day2(seed)
  dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  dispatch(s, { type: 'desk/focus', pane: 'term:1' })
  return s
}

/**
 * Play `sec` seconds with `hands` acting each tick; each line chat says, with what `judge` read off the state as chat
 * drew it (chat runs before the agents in a tick, so it sees the state as it was before the tick).
 */
function said(
  s: GameState,
  sec: number,
  hands: (s: GameState) => void,
  interest = 40,
  judge: (s: GameState) => boolean = claudeWaits,
): { text: string; waits: boolean }[] {
  const out: { text: string; waits: boolean }[] = []
  for (let i = 0; i < Math.round(sec / TICK_SEC) && s.clock.phase === 'live'; i++) {
    hands(s)
    s.audience.interest = interest
    const waits = judge(s)
    const last = s.chat.log.at(-1)?.id ?? -1
    step(s, TICK_SEC)
    for (const l of s.chat.log) if (l.id > last && l.kind === 'msg') out.push({ text: l.text, waits })
  }
  return out
}

/** A ball a second by hand. */
const spinning = (s: GameState): void => {
  const last = s.gacha.machine.lastRelease
  if (last === null || s.clock.sec - last >= 1) dispatch(s, { type: 'gacha/spin', count: 1 })
}

/** What chat said over 40 s at each of its moods (leaving, bored, fine, hyped) with `hands` at work. */
function everyMood(s: GameState, hands: (s: GameState) => void): string[] {
  return [15, 40, 60, 90].flatMap((at) => said(s, 40, hands, at).map((l) => l.text))
}

/** The messages read aloud with `n` donations of `amount` dollars, a tick apart, `hands` acting before each. */
function readAloud(s: GameState, amount: number, n = 40, hands: (s: GameState) => void = () => {}): string[] {
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    const last = s.chat.log.at(-1)?.id ?? -1
    hands(s)
    earn(s, amount, 'donations')
    step(s, TICK_SEC)
    for (const l of s.chat.log) if (l.id > last && l.kind === 'alert' && l.alert === 'donation') out.push(l.message)
  }
  return out
}

/** Lines in `texts` that need `need`. */
const needing = (texts: string[], need: LineNeed): string[] => texts.filter((x) => needsOf(x).includes(need))

/** Keys that keep a job at work on terminal 1: a prompt typed and sent whenever none runs, every Allow card answered. */
function working(s: GameState): void {
  const t = s.agents.terminals[0]!
  const ask = t.job?.pass?.ask
  if (ask?.state === 'asking') dispatch(s, { type: 'agents/answer', term: t.id, allow: !ask.risky })
  else if (!t.job) {
    if (t.prompt.at >= t.prompt.text.length) dispatch(s, { type: 'agents/send', term: t.id })
    else dispatch(s, { type: 'agents/mash', term: t.id, keys: 3 })
  }
}

describe('what chat says needs to be true', () => {
  it('names only lines that exist, and leaves every pool, cue and want something to say whatever holds', () => {
    const pools = everyPool()
    const said = new Set([...pools.values()].flat())
    for (const b of BURSTS) b.tokens.forEach((x) => said.add(x))
    for (const a of ASKS) said.add(a.text)
    for (const d of DONATIONS) said.add(d.tts)
    for (const text of Object.keys(LINE_NEEDS)) expect(said.has(text), text).toBe(true)
    const free = (x: string): boolean => !Object.hasOwn(LINE_NEEDS, x)
    for (const [where, pool] of pools) if (pool.length > 0) expect(pool.some(free), where).toBe(true)
    for (const size of new Set(DONATIONS.map((d) => d.size)))
      expect(DONATIONS.some((d) => d.size === size && free(d.tts)), `${size} donation`).toBe(true)
    for (const cue of new Set(BURSTS.flatMap((b) => b.cues)))
      expect(BURSTS.some((b) => b.cues.includes(cue) && b.tokens.some(free)), `cue ${cue}`).toBe(true)
    for (const want of new Set(ASKS.map((a) => a.wants ?? null)))
      if (want !== 'bet') expect(ASKS.some((a) => (a.wants ?? null) === want && free(a.text)), `want ${want}`).toBe(true)
    for (const x of WAITING) expect(LINE_NEEDS[x]).toBe<LineNeed>('waits')
  })

  // play-first10 D11, play3-first: "CLAUDE IS WAITING ON U" and "IT'S WAITING FOR U LOL" while claude 1 read Working.
  // verify-busy-w3l-r1: and while the player was already typing the next prompt into the idle terminal. The judge
  // reads the terminals as the screen shows them, not claudeWaits: the terminal window's state (an Allow card, a wrong
  // turn to steer), and the top bar's rule that an idle terminal waits until someone starts its next prompt
  // (ui/live/Waiting.tsx).
  it('says Claude is waiting only while a terminal waits on the player', () => {
    const waitsOnPlayer = (x: GameState): boolean =>
      x.agents.terminals.some((t) => {
        const st = termState(x, t)
        return st === 'ask' || st === 'steer' || (st === 'idle' && !t.auto && t.prompt.at === 0)
      })
    for (const seed of [1, 2, 3]) {
      const s = boredAtTheCode(seed)
      const lines = said(s, 300, working, 40, waitsOnPlayer)
      expect(lines.length, `seed ${seed}: chat talks`).toBeGreaterThan(200)
      expect(lines.filter((l) => !l.waits).length, `seed ${seed}: the terminals busy`).toBeGreaterThan(200)
      for (const l of lines) if (WAITING.includes(l.text)) expect(l.waits, `seed ${seed}: "${l.text}"`).toBe(true)
    }
  })

  it('and not while the player types the next prompt into the idle terminal', () => {
    const typing = (x: GameState): void => {
      const p = x.agents.terminals[0]!.prompt
      if (Math.round(x.clock.sec * 10) % 3 !== 0) return
      if (p.at >= p.text.length) dispatch(x, { type: 'agents/back', term: 1, to: 1 }) // read back, start over: the line is never empty
      else dispatch(x, { type: 'agents/mash', term: 1, keys: 1 })
    }
    for (const seed of [1, 2]) {
      const s = boredAtTheCode(seed)
      const lines = everyMood(s, typing)
      expect(s.agents.terminals[0]!.job, 'never sent').toBeNull()
      expect(lines.filter((x) => WAITING.includes(x)), `seed ${seed}`).toEqual([])
    }
  })

  it('and says it then: a terminal idle with the money to start a job, or a job at an Allow card', () => {
    const idle = boredAtTheCode(1)
    expect(claudeWaits(idle)).toBe(true) // nothing running, a ticket and the money for it
    const lines = said(idle, 300, () => {})
    expect(lines.filter((l) => WAITING.includes(l.text)).length).toBeGreaterThan(2)

    idle.money.balance = 0
    idle.money.credit = 0
    expect(claudeWaits(idle)).toBe(false) // no money to start one: Claude waits on nobody

    const s = boredAtTheCode(2)
    for (let i = 0; i < 3000 && !s.agents.terminals[0]!.job?.pass?.ask; i++) {
      const t = s.agents.terminals[0]!
      if (!t.job) working(s)
      step(s, TICK_SEC)
    }
    const ask = s.agents.terminals[0]!.job?.pass?.ask
    expect(ask, 'a job that asks for permission').toBeTruthy()
    for (let i = 0; i < 3000 && ask!.state !== 'asking'; i++) step(s, TICK_SEC)
    expect(ask!.state).toBe('asking')
    expect(claudeWaits(s)).toBe(true)
  })

  // play-first10 D8, play3-first: "MAX BET", "raise the bet", "bet more or leave", "why not bet bigger" at $20 with no
  // bigger bet open; "SWARM IT" with no Swarm bought.
  it('asks for a bigger bet only once one can be chosen', () => {
    for (const seed of [1, 2]) {
      const s = day2(seed)
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      expect(s.gacha.open, 'only the first bet is open on day 2').toBe(1)
      expect(needing(everyMood(s, spinning), 'biggerBet'), `seed ${seed}`).toEqual([])
      s.audience.fans = 60_000 // the second bet opens
      const after = everyMood(s, spinning)
      expect(s.gacha.open).toBe(2)
      expect(needing(after, 'biggerBet').length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  // verify-busy-w3l-r2: the big donation "big bet. one ball. I want to see it." was read aloud at $20 with no bigger bet
  // open, 4 times on day 1 of the page and 39-166 times in four natural runs of each profile.
  it('reads no donation that asks for a bigger bet before one can be chosen', () => {
    const bigBet = /\b(big bet|max bet|bet bigger|raise the bet)\b/i
    for (const seed of [1, 2]) {
      const s = day2(seed)
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      expect(s.gacha.open, 'only the first bet is open on day 2').toBe(1)
      const read = readAloud(s, 300)
      expect(read.length, `seed ${seed}: every big donation read aloud`).toBe(40)
      expect(read.filter((x) => bigBet.test(x)), `seed ${seed}`).toEqual([])
      s.audience.fans = 60_000 // the second bet opens
      step(s, TICK_SEC)
      expect(s.gacha.open).toBe(2)
      expect(readAloud(s, 300).filter((x) => bigBet.test(x)).length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  // verify-busy-w3l-r2: "turn off fast mode. love, your accountant" read aloud with fast mode off, the default (41-1,336
  // times in four natural runs of a profile), and "put the gacha back up, I am begging" beside the machine on air. The
  // spin and wheel demands are the same class, found reading every donation (fix-busy-w3l-r2).
  it('reads no donation that demands what the player cannot do', () => {
    const broke = (x: GameState): void => {
      x.money.balance = 0 // a $5 donation pays no $20 ball
      x.money.credit = 0
    }
    const cases: { demand: RegExp; amount: number; cannot: (s: GameState) => void; can: (s: GameState) => void }[] = [
      {
        demand: /^turn off fast mode/,
        amount: 50,
        cannot: (s) => dispatch(s, { type: 'desk/show', pane: 'deadwatch' }), // fast mode off, as a run starts
        can: (s) => dispatch(s, { type: 'agents/fast', on: true }),
      },
      {
        demand: /^put the gacha back up/,
        amount: 10,
        cannot: (s) => dispatch(s, { type: 'desk/show', pane: 'gacha' }),
        can: (s) => dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' }), // the code fills the stream
      },
      {
        demand: /\bspin\b|^jackpot or bust/,
        amount: 5,
        cannot: (s) => dispatch(s, { type: 'desk/show', pane: 'gacha' }),
        can: (s) => void (s.money.balance = 1e6),
      },
      {
        demand: /fix the wheels/,
        amount: 50,
        cannot: (s) => {
          ensureProject(s) // the Baseplate: no car, no wheels
          dispatch(s, { type: 'desk/show', pane: 'roblox' })
        },
        can: (s) => reachTier(s, 1),
      },
    ]
    for (const c of cases)
      for (const seed of [1, 2]) {
        const s = day2(seed)
        c.cannot(s)
        const hands = c.amount === 5 ? broke : () => {}
        const read = readAloud(s, c.amount, 120, hands)
        expect(read.length, `${c.demand} seed ${seed}: every donation read aloud`).toBe(120)
        expect(read.filter((x) => c.demand.test(x)), `${c.demand} seed ${seed}`).toEqual([])
        c.can(s)
        expect(readAloud(s, c.amount, 120).filter((x) => c.demand.test(x)).length, `${c.demand} seed ${seed}`).toBeGreaterThan(0)
      }
  })

  // verify-busy-w3l-r2: "promote the judge", "this one is for the tester card. give it a raise.", "for the swarm. send
  // them to war." and "for the sweatshop. fill every cubicle." went out without the card (or The Cubicles).
  it('reads no message about a card or an upgrade before the player owns it', () => {
    const owned: { text: RegExp; amount: number; buy: (s: GameState) => void }[] = [
      { text: /^promote the judge$/, amount: 50, buy: (s) => void s.agents.cards.push('judge') },
      { text: /the tester card/, amount: 50, buy: (s) => void s.agents.cards.push('tester') },
      { text: /^for the swarm\./, amount: 300, buy: (s) => void s.agents.cards.push('swarm') },
      { text: /every cubicle/, amount: 1000, buy: (s) => void s.mods.owned.push('workers8') },
    ]
    for (const o of owned)
      for (const seed of [1, 2]) {
        const s = boredAtTheCode(seed)
        expect(readAloud(s, o.amount, 120).filter((x) => o.text.test(x)), `${o.text} seed ${seed}`).toEqual([])
        o.buy(s)
        expect(readAloud(s, o.amount, 120).filter((x) => o.text.test(x)).length, `${o.text} seed ${seed}`).toBeGreaterThan(0)
      }

    // The resub messages are read aloud too: an alert a tick, as many as the subs money would bring in a long day.
    const resubs = (s: GameState, ticks: number): string[] => {
      const out: string[] = []
      for (let i = 0; i < ticks; i++) {
        s.chat.subsNext = 0
        s.chat.subAlertAt = -1e9
        const last = s.chat.log.at(-1)?.id ?? -1
        step(s, TICK_SEC)
        for (const l of s.chat.log) if (l.id > last && l.kind === 'alert' && l.message) out.push(l.message)
      }
      return out
    }
    const judge = 'tell the judge im proud of him'
    for (const seed of [1, 2]) {
      const s = boredAtTheCode(seed)
      s.money.today.income.subs = 1
      const before = resubs(s, 2000)
      expect(before.length, `seed ${seed}: resub messages read`).toBeGreaterThan(100)
      expect(before.filter((x) => x === judge), `seed ${seed}`).toEqual([])
      s.agents.cards.push('judge')
      expect(resubs(s, 2000).filter((x) => x === judge).length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  it('asks to swarm only once the Swarm is bought', () => {
    for (const seed of [1, 2]) {
      const s = boredAtTheCode(seed)
      expect(s.agents.cards).not.toContain('swarm')
      const lines = everyMood(s, working)
      expect(needing(lines, 'swarm'), `seed ${seed}`).toEqual([])
      // verify-busy-w3l-r1: "SWARM", "SWARMING", "u swarmed every prompt lol" with no Swarm bought.
      expect(lines.filter((x) => /^(SWARM|SWARMING|u swarmed every prompt lol)$/.test(x)), `seed ${seed}`).toEqual([])
      s.agents.cards.push('swarm')
      expect(needing(everyMood(s, working), 'swarm').length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  it('asks for a ball only while the money pays one', () => {
    for (const seed of [1, 2]) {
      const s = day2(seed)
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      const broke = (x: GameState): void => {
        x.money.balance = x.gacha.bet - 1 // what the stream earns goes as it comes
        x.money.credit = 0
      }
      broke(s)
      expect(canSay(s, 'SPIN')).toBe(false)
      const lines = everyMood(s, broke)
      expect(needing(lines, 'ball'), `seed ${seed}`).toEqual([])
      // verify-busy-w3l-r1: SPIN went, and "GAMBA", the same demand, stayed (77-101 times in 160 s).
      const spinAsks = /^(@\{ch\} )?(GAMBA|SPIN|DROP ONE|press the button|drop a ball buddy)\b/
      expect(lines.filter((x) => spinAsks.test(x)), `seed ${seed}`).toEqual([])
      s.money.balance = 1e6
      expect(needing(everyMood(s, () => {}), 'ball').length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  // verify-busy-w3l-r1: at Last Exit 1.0 with 10,000 points and features unstamped, "PUBLISH", "SHIP IT", "just publish
  // it" and "publish or im out" 72-97 times a stream while the Publish key refused.
  it('asks him to publish only once the Publish key works', () => {
    // The Publish key's own rule, read off the build: 10,000 points and no feature without a clean stamp.
    const canPublish = (x: GameState): boolean =>
      x.build.points >= TOTAL_POINTS && FEATURE_IDS.every((f) => x.build.features[f].stamped)
    const testing = (x: GameState): void => {
      if (x.build.playtest === null) dispatch(x, { type: 'build/playtest' })
      if (Math.round(x.clock.sec * 10) % 5 === 0) dispatch(x, { type: 'stream/played' })
    }
    for (const seed of [1, 2]) {
      const s = day2(seed)
      reachTier(s, 6) // Last Exit 1.0: 10,000 points, its features not yet stamped by a clean playtest
      dispatch(s, { type: 'desk/show', pane: 'roblox' })
      expect(canPublish(s)).toBe(false)
      const lines = [15, 40, 60, 90].flatMap((at) => said(s, 40, testing, at, canPublish))
      expect(lines.length, `seed ${seed}: chat talks`).toBeGreaterThan(100)
      for (const l of lines)
        if (needsOf(l.text).includes('publish')) expect(l.waits, `seed ${seed}: "${l.text}"`).toBe(true)
      for (const f of FEATURE_IDS) s.build.features[f].stamped = true
      expect(canPublish(s)).toBe(true)
      expect(needing(everyMood(s, testing), 'publish').length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  it('and no donation asks him to ship the game before it can be', () => {
    const ship = DONATIONS.find((d) => needsOf(d.tts).includes('publish'))!
    expect(ship, 'a donation that asks to ship').toBeTruthy()
    /** 40 huge donations while the build is on stream: [how many were read aloud, how many asked to ship]. */
    const read = (s: GameState): [number, number] => {
      let all = 0
      let n = 0
      for (let i = 0; i < 40; i++) {
        const last = s.chat.log.at(-1)?.id ?? -1
        earn(s, 5000, 'donations')
        step(s, TICK_SEC)
        for (const l of s.chat.log)
          if (l.id > last && l.kind === 'alert' && l.alert === 'donation') {
            all++
            if (l.message === ship.tts) n++
          }
      }
      return [all, n]
    }
    const s = day2(1)
    reachTier(s, 6)
    dispatch(s, { type: 'desk/show', pane: 'roblox' })
    expect(read(s)).toEqual([40, 0])
    for (const f of FEATURE_IDS) s.build.features[f].stamped = true
    expect(read(s)[1]).toBeGreaterThan(0)
  })

  // verify-busy-w3l-r1: through a 12 s prompt typed over a machine spun by hand, chat said "idle slot machine Cinema"
  // and "the balls are on strike", while the stream held it as paused.
  it('calls a game idle only once it is left, not while a short trip of the hands pauses it', () => {
    const IDLE = [
      'idle slot machine Cinema',
      'the balls are on strike',
      'not even gambling Aware',
      'idle gacha stream LOL',
      'he forgot to spin',
    ]
    const typing = (x: GameState): void => {
      const p = x.agents.terminals[0]!.prompt
      if (Math.round(x.clock.sec * 10) % 3 !== 0) return
      if (p.at >= p.text.length) dispatch(x, { type: 'agents/back', term: 1, to: 0 })
      else dispatch(x, { type: 'agents/mash', term: 1, keys: 1 })
    }
    for (const seed of [1, 2]) {
      const s = day2(seed)
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      const trip: string[] = []
      const left: string[] = []
      for (const at of [15, 40, 60, 90])
        for (let k = 0; k < 4; k++) {
          dispatch(s, { type: 'desk/focus', pane: 'gacha' })
          said(s, 8, spinning, at)
          dispatch(s, { type: 'desk/focus', pane: 'term:1' }) // Alt+4: a prompt typed for 12 s
          trip.push(...said(s, 12, typing, at).map((l) => l.text))
          left.push(...said(s, 25, () => {}, at).map((l) => l.text)) // the keys sit in the terminal: the game is left
        }
      expect(trip.filter((x) => IDLE.includes(x)), `seed ${seed}`).toEqual([])
      expect(left.filter((x) => IDLE.includes(x)).length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  it('asks to see the cars only once the build has one', () => {
    for (const seed of [1, 2]) {
      const s = day2(seed)
      ensureProject(s) // the first work landed: the Roblox window shows the Baseplate
      dispatch(s, { type: 'desk/show', pane: 'roblox' })
      expect(s.build.tier).toBe(0)
      expect(s.audience.share.roblox).toBeGreaterThan(0.5)
      expect(needing(everyMood(s, () => {}), 'car'), `seed ${seed}`).toEqual([])
      reachTier(s, 1)
      expect(needing(everyMood(s, () => {}), 'car').length, `seed ${seed}`).toBeGreaterThan(0)
    }
  })
})
