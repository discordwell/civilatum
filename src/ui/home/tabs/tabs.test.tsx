import { renderToStaticMarkup } from 'react-dom/server'
import { UPGRADES } from '../../../content/upgrades'
import { describe, expect, it } from 'vitest'
import { nextTab } from '../agents/homeKeys'
import { SELF_ACCOUNTS } from '../../../content/plans'
import { createGame, dispatch, drainOutbox, step } from '../../../sim/core'
import { CLOUD_LABEL, OVERAGE_LABEL, SUBSCRIPTIONS_LABEL } from '../../../sim/systems/compute'
import { RENT_LABEL } from '../../../sim/systems/economy'
import { holdOthersStill, sleepNow } from '../../../sim/testkit'
import { TICK_SEC } from '../../../sim/types'
import { canUse } from '../../../sim/util'
import { recomputeMods } from '../../../sim/systems/upgrades'
import type { GameState, Issue, Post, UpgradeDef } from '../../../sim/types'
import { stepLabel } from './copy'
import { addAccountState, tonightsBill, usageState } from './cloudModel'
import { PostItem } from './FeedTab'
import { alerts, fmtAge, fmtCount, initials, jobTag, lastReadId, screenshotState, sortedIssues, timeline } from './feedModel'
import { MAX_ACTIVE, cardState, researchCards, researchForDigit, researchNeeds, researchShelf, whatChanged } from './researchModel'
import type { CardState } from './researchModel'

const game = (): GameState => createGame(1, 'standard')
const dayGame = (): GameState => {
  const s = game()
  dispatch(s, { type: 'clock/startDay' })
  return s
}
const def = (patch: Partial<UpgradeDef>): UpgradeDef => ({
  id: 'x',
  name: 'X',
  flavor: '',
  effect: '',
  category: 'agents',
  tier: 0,
  cost: 50,
  humanSteps: 3,
  agentWork: 10,
  requires: [],
  mods: [],
  ...patch,
})

describe('research card state', () => {
  it('explains the first reason the sim would refuse, in the sim order', () => {
    const s = game()
    s.economy.money = 10
    s.project.tier = 0
    // tier lock beats a missing requirement and the money
    expect(cardState(s, def({ tier: 2, requires: ['nope'] })).kind).toBe('tierLocked')
    // a missing requirement beats a full queue and the money
    s.upgrades.active = Array.from({ length: MAX_ACTIVE }, (_, i) => ({ id: `r${i}`, humanDone: 0, agentDone: 0, cooldown: 0 }))
    expect(cardState(s, def({ requires: ['nope'] })).kind).toBe('needs')
    // a full queue beats the money
    expect(cardState(s, def({})).kind).toBe('queueFull')
    s.upgrades.active = []
    expect(cardState(s, def({ cost: 50 }))).toEqual({ kind: 'unaffordable', short: 40 })
    s.economy.money = 50
    expect(cardState(s, def({ cost: 50 })).kind).toBe('available')
  })
  it('knows owned and in-research projects whatever else is true', () => {
    const s = game()
    s.upgrades.owned = ['x']
    expect(cardState(s, def({ tier: 9 })).kind).toBe('owned')
    s.upgrades.owned = []
    s.upgrades.active = [
      { id: 'y', humanDone: 0, agentDone: 0, cooldown: 0 },
      { id: 'x', humanDone: 1, agentDone: 2, cooldown: 0 },
    ]
    const st = cardState(s, def({ tier: 9 }))
    expect(st.kind).toBe('researching')
    expect(st.kind === 'researching' && st.slot).toBe(1)
  })
  it('names the missing requirement', () => {
    const s = game()
    const st = cardState(s, def({ requires: ['status-line'] }))
    expect(st.kind).toBe('needs')
    expect(st.kind === 'needs' && st.missing.map((m) => m.id)).toEqual(['status-line'])
  })
})

describe('research shelf', () => {
  const RANK: Record<CardState['kind'], number> = { researching: 0, available: 1, queueFull: 1, unaffordable: 2, needs: 3, tierLocked: 4, owned: 5 }
  it('puts what you can act on first: in research, then startable, then locked, then owned', () => {
    const s = game()
    s.economy.money = 45
    const ids = researchCards(s, 'all').map((c) => c.def.id)
    s.upgrades.owned = ids.slice(-1)
    s.upgrades.active = ids.slice(0, 1).map((id) => ({ id, humanDone: 0, agentDone: 0, cooldown: 0 }))
    const ranks = researchCards(s, 'all').map((c) => RANK[c.state.kind])
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    expect(researchCards(s, 'all')[0]!.state.kind).toBe('researching')
  })
  it('keeps research in progress on the shelf whatever the category filter', () => {
    const s = game()
    const first = researchCards(s, 'all')[0]!.def
    s.upgrades.active = [{ id: first.id, humanDone: 0, agentDone: 0, cooldown: 0 }]
    const other = first.category === 'revenue' ? 'agents' : 'revenue'
    expect(researchCards(s, other).map((c) => c.def.id)).toContain(first.id)
  })
  it('never hides what you can afford: a filter names the startable upgrades it leaves out', () => {
    const s = game()
    s.economy.money = 400
    const { cards, elsewhere } = researchShelf(s, 'life')
    const startable = researchCards(s, 'all').filter((c) => c.state.kind === 'available')
    expect(startable.length).toBeGreaterThan(1)
    const shown = new Set([...cards.map((c) => c.def.id), ...elsewhere.map((d) => d.id)])
    for (const c of startable) expect(shown.has(c.def.id)).toBe(true)
    expect(elsewhere.every((d) => d.category !== 'life')).toBe(true)
    expect(researchShelf(s, 'all').elsewhere).toEqual([])
  })
  it('maps digit keys to research slots', () => {
    const s = game()
    s.upgrades.active = [
      { id: 'a', humanDone: 0, agentDone: 0, cooldown: 0 },
      { id: 'b', humanDone: 0, agentDone: 0, cooldown: 0 },
    ]
    expect(researchForDigit(s, 2)?.id).toBe('b')
    expect(researchForDigit(s, MAX_ACTIVE)).toBeNull()
  })
  it('gives every step of a project a stable label', () => {
    expect(stepLabel('claude-md', 2)).toBe(stepLabel('claude-md', 2))
    expect(new Set([0, 1, 2, 3].map((i) => stepLabel('claude-md', i))).size).toBeGreaterThan(1)
  })
})

describe('what an active research needs', () => {
  it('says "needs an agent" until an agent targets it, then how much agent work is left', () => {
    const s = dayGame()
    s.player.view = 'home' // sat at the home laptop, the walk skipped
    dispatch(s, { type: 'upgrades/buy', id: 'status-line' })
    const r = s.upgrades.active[0]!
    expect(researchNeeds(s, r).map((n) => n.kind)).toEqual(['agent', 'steps'])
    const agent = s.agents.list[0]!
    agent.target = { kind: 'upgrade', id: 'status-line' }
    r.humanDone = 99
    expect(researchNeeds(s, r)).toEqual([{ kind: 'agentWork', units: UPGRADES.find((u) => u.id === 'status-line')!.agentWork, agents: 1 }])
  })
  it('shows what a finished research changed, from the sim mods', () => {
    const s = game()
    s.upgrades.owned = ['status-line']
    recomputeMods(s)
    expect(whatChanged(s, researchCards(s, 'all').find((c) => c.def.id === 'status-line')!.def)).toEqual([
      { label: 'Terminal visibility', from: 'level 0', to: 'level 1' },
    ])
  })
  it("shows usage per second with the tier's factor, as agents burn it (regression: Closed Beta showed 1 -> 1.15)", () => {
    const s = game()
    s.project.tier = 4
    s.upgrades.owned = ['subagents']
    recomputeMods(s)
    const def = researchCards(s, 'all').find((c) => c.def.id === 'subagents')!.def
    expect(whatChanged(s, def)).toContainEqual({ label: 'Usage per second', from: '5', to: '5.75' })
  })
})

describe('cloud tab', () => {
  it("prints tonight's bill line for line as the night summary does", () => {
    const s = dayGame()
    s.compute.accounts[0]!.plan = 'max5'
    s.compute.accounts[0]!.pendingPlan = 'pro' // a downgrade waits: tonight is still billed at Max 5x
    s.compute.cloudBoxes = 1
    s.compute.cloudPeakToday = 3
    s.compute.overageSpentToday = 2.5
    const bill = tonightsBill(s)
    s.clock.minute = s.clock.bedtime
    sleepNow(s)
    const labels = new Set(bill.lines.map((l) => l.label))
    const summary = s.summary!.money.filter((l) => labels.has(l.label)).map((l) => ({ label: l.label, amount: -l.amount! }))
    expect(bill.lines.map((l) => ({ label: l.label, amount: l.amount }))).toEqual(summary)
    expect(bill.lines.map((l) => l.label)).toEqual(['Rent and utilities', 'Claude subscriptions (1)', 'Cloud boxes (peak 3)', 'API overage'])
  })
  it('totals what leaves the account at bedtime, with the overage charged during the day marked paid', () => {
    // Regression (home-fleet playtest): with $23.09 of overage already taken during the day, "Tonight's bill"
    // said $121 while only $98 left the account at bedtime.
    const s = dayGame()
    holdOthersStill(s)
    dispatch(s, { type: 'player/look', view: 'home' })
    while (!canUse(s, 'home')) step(s, TICK_SEC)
    for (const a of s.compute.accounts) a.used = a.cap
    dispatch(s, { type: 'compute/setOverage', on: true })
    const a = s.agents.list[0]!
    dispatch(s, { type: 'agents/type', agentId: a.id, keys: 80 })
    dispatch(s, { type: 'agents/send', agentId: a.id })
    while (s.compute.overageSpentToday < 3.3) step(s, TICK_SEC)
    expect(s.compute.overageSpentToday % 1).toBeGreaterThan(0.01) // a fraction is still unpaid

    const bill = tonightsBill(s)
    const overage = bill.lines.find((l) => l.label === 'API overage')!
    expect(overage.amount).toBe(s.compute.overageSpentToday)
    expect(overage.paid).toBe(Math.floor(s.compute.overageSpentToday))
    drainOutbox(s)
    s.clock.minute = s.clock.bedtime
    sleepNow(s)
    const billed = new Set([RENT_LABEL, SUBSCRIPTIONS_LABEL, CLOUD_LABEL, OVERAGE_LABEL]) // the ledger's labels for the bill's lines
    const leaves = drainOutbox(s).reduce((sum, ev) => (ev.type === 'money' && ev.delta < 0 && billed.has(ev.label) ? sum - ev.delta : sum), 0)
    expect(leaves).toBeCloseTo(bill.total, 6)
  })
  it('says how to get another account: open the next identity, research one, or knock on doors', () => {
    const s = game()
    s.mods.maxSelfAccounts = 2
    const can = addAccountState(s)
    expect(can.kind === 'can' && can.next.label).toBe(SELF_ACCOUNTS[1]!.label)
    s.mods.maxSelfAccounts = 1
    const r = addAccountState(s)
    expect(r.kind).toBe('research')
    if (r.kind === 'research' && r.next) expect(r.next.mods.some((m) => m.key === 'maxSelfAccounts')).toBe(true)
    s.mods.maxSelfAccounts = 9
    s.compute.accounts = SELF_ACCOUNTS.map((d, i) => ({ id: `a${i}`, owner: 'self', label: d.label, plan: 'pro' as const, used: 0, cap: 140, suspended: false }))
    expect(addAccountState(s).kind).toBe('hallway')
  })
  it('reads an account as spent at its cap and suspended above all', () => {
    const a = { id: 'a', owner: 'self', label: 'a', plan: 'pro' as const, used: 140, cap: 140, suspended: false }
    expect(usageState(a)).toBe('spent')
    expect(usageState({ ...a, used: 120 })).toBe('high')
    expect(usageState({ ...a, used: 10 })).toBe('ok')
    expect(usageState({ ...a, suspended: true })).toBe('suspended')
  })
})

describe('feed tab', () => {
  const post = (patch: Partial<Post>): Post => ({ id: 'p', handle: '@h', name: 'n', text: 't', category: 'neutral', day: 1, minute: 600, likes: 7, ...patch })
  const markup = (s: GameState, p: Post) => renderToStaticMarkup(<PostItem s={s} p={p} pinned={false} arrived={false} unseen={false} marker={false} />)

  // (user, 2026-11-27) Signal posts look like any other post unless tagged.
  it('renders an untagged post about a work emergency exactly like any other post', () => {
    const s = dayGame()
    const plain = markup(s, post({ category: 'neutral' }))
    expect(markup(s, post({ category: 'radar', about: 'breach' }))).toBe(plain)
    expect(markup(s, post({ category: 'radar', about: 'boss', tagged: false }))).toBe(plain)
    const tagged = markup(s, post({ category: 'radar', about: 'breach', tagged: true }))
    expect(tagged).not.toBe(plain)
    expect(tagged).toContain('about your job: the breach')
  })
  it('pins only a fresh tagged post to the top; untagged signal posts keep their place', () => {
    const s = dayGame()
    s.clock.minute = 700
    s.feed.posts = [
      post({ id: 'a', minute: 699 }),
      post({ id: 'b', category: 'radar', about: 'breach', minute: 698 }),
      post({ id: 'c', category: 'radar', about: 'boss', tagged: true, minute: 697 }),
      post({ id: 'd', category: 'radar', about: 'meeting', tagged: true, minute: 600 }),
    ]
    expect(timeline(s).map((i) => [i.post.id, i.pinned])).toEqual([
      ['c', true],
      ['a', false],
      ['b', false],
      ['d', false],
    ])
    expect(jobTag(s.feed.posts[1]!)).toBeNull()
  })
  it('marks where you stopped reading', () => {
    const s = dayGame()
    s.feed.posts = ['a', 'b', 'c'].map((id) => post({ id }))
    s.feed.unread = 2
    expect(lastReadId(s)).toBe('c')
    s.feed.unread = 0
    expect(lastReadId(s)).toBeNull()
  })
  it('words the keyword alerts honestly', () => {
    const s = game()
    s.mods.feedRadar = 0
    expect(alerts(s).level).toBe('off')
    s.mods.feedRadar = 0.5
    expect(alerts(s)).toMatchObject({ level: 'some', pct: 50 })
    s.mods.feedRadar = 1
    expect(alerts(s).level).toBe('all')
  })
  it('formats ages and counts the way a feed does', () => {
    expect(fmtAge(0.4)).toBe('now')
    expect(fmtAge(12)).toBe('12m')
    expect(fmtAge(130)).toBe('2h')
    expect(fmtAge(3000)).toBe('2d')
    expect(fmtCount(212)).toBe('212')
    expect(fmtCount(4810)).toBe('4.8k')
    expect(fmtCount(12000)).toBe('12k')
    expect(fmtCount(1_500_000)).toBe('1.5m')
    expect(initials('uptime goblin')).toBe('UG')
    expect(initials('Sol (Speedruns)')).toBe('SS')
    expect(initials('@commitwatch')).toBe('CO')
  })
  it('lists open issues before closed ones', () => {
    const i = (id: string, state: Issue['state']): Issue => ({ id, contentId: id, title: id, body: '', kind: 'troll', state, closingComment: '', ageSec: 0 })
    expect(sortedIssues([i('a', 'fixed'), i('b', 'open'), i('c', 'closed-coc'), i('d', 'open')]).map((x) => x.id)).toEqual(['b', 'd', 'a', 'c'])
  })
  it('allows one screenshot per tier reached', () => {
    const s = game()
    s.project.tier = 0
    expect(screenshotState(s).kind).toBe('nothing')
    s.project.tier = 2
    expect(screenshotState(s)).toMatchObject({ kind: 'can', tier: 2 })
    s.project.lastScreenshotTier = 2
    expect(screenshotState(s).kind).toBe('posted')
  })
})

describe('home tabs by keyboard', () => {
  // Regression (playtest): no key opened the feed; only the mouse could.
  it('] and [ step through Terminals, Research, Cloud and Feed, wrapping round', () => {
    expect(nextTab('agents', 1)).toBe('research')
    expect(nextTab('cloud', 1)).toBe('feed')
    expect(nextTab('feed', 1)).toBe('agents')
    expect(nextTab('agents', -1)).toBe('feed')
  })
})
