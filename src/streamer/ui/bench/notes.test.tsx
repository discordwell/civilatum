// What the bench says on the days play3's holes part found its words untrue (play3-holes-findings.json): a guest day at
// $0, a terminal held on an Allow card, nothing built by day 30, a strap bought and left empty, a guest missed.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { dispatch } from '../../sim/core'
import { buildTo } from '../../sim/systems/build'
import { act, goLive, newGame, playUntil, talking } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { keyCap } from '../KeyCap'
import { benchNotes, noteLine } from './notes'
import { PacePanel } from './Panels'
import { benchBack, wayBackLine } from './wayBack'

const text = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')

/** A keys player's run to the bench of `day`. */
function benchOf(day: number, seed = 4131): GameState {
  const s = newGame(seed)
  const bot = makeBot(PROFILES.keys, seed)
  while (!(s.clock.phase === 'bench' && s.clock.day === day)) {
    if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    else playDay(s, bot)
  }
  return s
}

describe('a guest day at $0', () => {
  // play3-holes (d3-broke-keys-4131/4132: day 3's bench, the money set to $0, the first guest's invite due): the bench
  // said "The money is gone: tokens and balls wait for chat to pay." and named Deadwatch; the guest's credit paid
  // $10,000 of the day's tokens, and code on stream did twice as well in fans and nine times in points.
  it('says the guest brings token credit, not that tokens wait for chat, and still names the way back', () => {
    const s = benchOf(3)
    s.money.balance = 0
    s.guests.meter = 100
    s.guests.invite = 'due'
    const guest = s.guests.next
    const line = wayBackLine(benchBack(s)!)
    expect(line).toContain(`${guest}'s invite comes when you go live: accepted, it brings $10,000 of token credit for code.`)
    expect(line).not.toContain('tokens and balls wait for chat to pay')
    expect(line).not.toContain('The money is gone') // verify-bench-w3o-r1: it opened "The money is gone, but ..."
    expect(line).toContain('The way back: Deadwatch is free.')
    expect(text(renderToStaticMarkup(<PacePanel s={s} />))).toContain(`${guest}'s invite comes when you go live`)
  })

  it('says so of an invite waiting in the inbox too, and nothing of a guest once none is coming', () => {
    const s = benchOf(3)
    s.guests.meter = 100
    s.guests.invite = 'due'
    goLive(s) // the invite goes out at go-live and waits in the inbox
    expect(s.guests.invite).toBe('sent')
    const live = structuredClone(s)
    live.clock.phase = 'bench' // the same mail seen from a bench, as an invite that came overnight is
    live.money.balance = 0
    expect(wayBackLine(benchBack(live)!)).toContain("invite waits in the inbox: accepted, it brings $10,000 of token credit")
    const none = benchOf(3)
    none.money.balance = 0
    none.guests.invite = 'none'
    expect(wayBackLine(benchBack(none)!)).toContain('The money is gone: tokens and balls wait for chat to pay.')
  })
})

describe('a terminal held on an Allow card', () => {
  // play3-holes (neglect-4133): two terminals stopped on one Allow card for two days, 5,370 points both days, and both
  // benches said "No lever left brings it sooner. Keep a prompt in every terminal."
  it('is named on the next bench with the terminal\'s key, and the bench says nothing of a prompt in every terminal', () => {
    const s = benchOf(2, 4133)
    const asking = (x: GameState): boolean => x.agents.terminals[0]!.job?.pass?.ask?.state === 'asking'
    // Prompt after prompt, talking so chat stays, until a job asks; then the rest of the day unanswered.
    for (let day = 0; day < 6 && !asking(s); day++) {
      s.money.balance += 50_000
      goLive(s)
      playUntil(s, asking, (x) => {
        talking(x)
        const t = x.agents.terminals[0]!
        if (!t.job) act(x, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
      })
      playUntil(s, () => false, talking)
      dispatch(s, { type: 'clock/nextDay' })
    }
    expect(s.agents.terminals[0]!.job?.pass?.ask?.state).toBe('asking') // it waits overnight
    const held = s.agents.terminals.filter((x) => x.job?.pass?.ask?.state === 'asking').map((x) => `claude ${x.id}`)
    const note = benchNotes(s).find((n) => n.id === 'allow')!
    const said =
      held.length === 1
        ? `${held[0]} waits on an Allow card: it builds nothing until you answer.`
        : `${held.slice(0, -1).join(', ')} and ${held.at(-1)} wait on Allow cards: they build nothing until you answer.`
    expect(noteLine(note)).toBe(`${said} ${keyCap('term:1')} goes there live, then 1 or 2.`)
    const panel = text(renderToStaticMarkup(<PacePanel s={s} />))
    expect(panel).toContain(said)
    expect(panel).not.toContain('Keep a prompt')
  })
})

describe('nothing built', () => {
  // play3-holes (d30-nocode-4137: 250,000 fans, $2.07M, 0 points): the bench said only "No pace yet: nothing is built."
  it('says what starts the build, with a terminal\'s key, on any bench past day 1', () => {
    const s = benchOf(2)
    s.build.points = 0
    for (const f of Object.values(s.build.features)) f.done = 0
    s.clock.day = 30
    const panel = text(renderToStaticMarkup(<PacePanel s={s} />))
    expect(panel).toContain('No pace yet: nothing is built.')
    expect(panel).toContain(`Nothing is built until a prompt goes out. ${keyCap('term:1')} goes to a terminal: type its prompt and send it.`)
    expect(benchNotes(benchOf(2)).map((n) => n.id)).not.toContain('start')
  })
})

describe('a strap bought and left empty', () => {
  // play3-holes: after the Chest Rig ("Four sleeves and a head ring") the gauges and the forecast stood still and nothing
  // said the new sleeves were empty.
  it('names its empty sleeves while a card owned would fill them, and not a new run\'s Lanyard', () => {
    const s = benchOf(2)
    expect(benchNotes(s).map((n) => n.id)).not.toContain('sleeves') // one Builder and an empty sleeve, on purpose
    buildTo(s, 1200)
    s.agents.cards.push('planner', 'tester')
    s.money.balance += 50_000
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'builder'] }
    act(s, { type: 'agents/buy', id: 'climbing' }, { type: 'agents/buy', id: 'chestRig' })
    expect(s.agents.harnesses[0]!.slots).toEqual(['planner', 'builder', null, null])
    const note = benchNotes(s).find((n) => n.id === 'sleeves')!
    expect(noteLine(note)).toBe(
      "Sleeves 3 and 4 of the Chest Rig are empty on COOK IT: drag cards in, or fill them from the strap's tag.",
    )
    act(s, { type: 'agents/spell', harness: 1, spell: 'COOK IT', preset: true })
    expect(benchNotes(s).map((n) => n.id)).not.toContain('sleeves')
  })
})

describe('a guest missed', () => {
  // play3-holes (gmiss-4131): the invite lapsed with the day's mail and the night said only "6 emails went unanswered";
  // nothing said Potoooooooo was missed, that the meter fell to half, or that the guest comes round again.
  it('is named the next morning with the meter and who writes next, and only that morning', () => {
    const s = benchOf(3)
    s.guests.meter = 100
    s.guests.invite = 'due'
    const guest = s.guests.next
    goLive(s)
    playUntil(s, () => false) // nobody answers: the invite lapses after its 60 s
    expect(s.inbox.mail.some((m) => m.def === `invite-${guest}` && m.state === 'lapsed')).toBe(true)
    dispatch(s, { type: 'clock/nextDay' })
    const note = benchNotes(s).find((n) => n.id === 'missed')!
    expect(noteLine(note)).toBe(
      `${guest}'s invite lapsed yesterday. The guest meter is at ${Math.round(s.guests.meter)}%: ${s.guests.next} writes when it fills.`,
    )
    playDay(s, makeBot(PROFILES.keys, 4131))
    dispatch(s, { type: 'clock/nextDay' })
    expect(benchNotes(s).map((n) => n.id)).not.toContain('missed')
  })
})
