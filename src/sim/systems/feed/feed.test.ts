import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { viewTripSec } from '../../world'
import { busyState } from '../../fixtures'
import { DAY_START_MIN, TICK_SEC } from '../../types'
import type { GameEvent, GameState, Issue, Ping, Post, View } from '../../types'
import { emit } from '../../util'
import { CONGRESS_CLERK, HEADLINES, POSTS, RADAR_POSTS, REACTION_POSTS, type RadarSignal } from '../../../content/feed'
import { TIERS } from '../../../content/tiers'
import { PINGS } from '../../../content/work'
import { adjustHeat } from '../job'
import { BOSS_PERSON_ID } from '../work/pings'
import { issueDrag } from '.'
import { FEED_TUNING } from './tuning'
import { fill } from './content'
import { startDay } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function run(s: GameState, sec: number) {
  const n = Math.round(sec / TICK_SEC)
  for (let i = 0; i < n; i++) step(s, TICK_SEC)
}
/** A started day with the overnight backlog cleared, so a test sees only what is posted while it runs. */
function day(seed = 1): GameState {
  const s = createGame(seed)
  s.feed.posts = []
  s.feed.unread = 0
  s.feed.seenContent = []
  dispatch(s, { type: 'clock/startDay' })
  return s
}
function look(s: GameState, view: View) {
  dispatch(s, { type: 'player/look', view })
  run(s, DESK_TO_BED + 0.1) // the walk
}
/** Another system raises `ev` during a tick. */
function raise(s: GameState, ev: GameEvent) {
  emit(s, ev)
  step(s, TICK_SEC)
}
const texts = (pred: (p: (typeof POSTS)[number]) => boolean) => new Set(POSTS.filter(pred).map((p) => p.text))
/** The fixture's mid-game state, with its sample posts cleared so a test sees only what the feed posts. */
function busy(): GameState {
  const s = busyState()
  s.feed.posts = []
  return s
}
const radar = (s: GameState, about: Post['about']) => s.feed.posts.filter((p) => p.category === 'radar' && p.about === about)
const issue = (id: string, kind: Issue['kind']): Issue => ({ id, contentId: id, title: id, body: '', kind, state: 'open', closingComment: '', ageSec: 0 })

describe('regular posts', () => {
  it('arrive every few seconds', () => {
    const s = day()
    run(s, 120)
    const regular = s.feed.posts.filter((p) => p.category !== 'radar')
    expect(regular.length).toBeGreaterThanOrEqual(Math.floor(120 / FEED_TUNING.postEverySec[1]))
    expect(regular.length).toBeLessThanOrEqual(Math.ceil(120 / FEED_TUNING.postEverySec[0]) + 1)
    expect(s.feed.unread).toBe(s.feed.posts.length)
  })

  // (user, 2026-11-27) The feed is noise that costs reading time: it is never empty, and most of it is not about you.
  it('holds an overnight backlog every morning, all of it ordinary posts stamped before 9:00, and it rings nothing', () => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(seed)
      const [lo, hi] = FEED_TUNING.morningBacklog
      expect(s.feed.posts.length).toBeGreaterThanOrEqual(lo)
      expect(s.feed.posts.length).toBeLessThanOrEqual(hi)
      expect(s.feed.posts.every((p) => p.category !== 'radar' && !p.about && p.minute < DAY_START_MIN)).toBe(true)
      expect(s.feed.posts.map((p) => p.minute)).toEqual([...s.feed.posts.map((p) => p.minute)].sort((a, b) => b - a))
      expect(s.outbox.some((e) => e.type === 'postAdded')).toBe(false)
    }
  })

  it('is mostly noise on a quiet day: unrelated posts outnumber posts about you', () => {
    const s = day()
    run(s, 240)
    const neutral = s.feed.posts.filter((p) => p.category === 'neutral').length
    expect(neutral / s.feed.posts.length).toBeGreaterThan(0.5)
  })

  it('snark matches the heat stage, starting with the stage you are in', () => {
    const s = day()
    s.job.heat = 85
    run(s, 150)
    const snark = s.feed.posts.filter((p) => p.category === 'snark').reverse() // oldest first
    expect(snark.length).toBeGreaterThan(2)
    expect(texts((p) => p.heatStage === 4)).toContain(snark[0]!.text)
    const hot = texts((p) => p.category === 'snark' && (p.heatStage ?? 0) >= 3)
    expect(snark.every((p) => hot.has(p.text))).toBe(true)

    const cool = day(2)
    run(cool, 300)
    const mean = texts((p) => p.category === 'snark' && (p.heatStage ?? 0) >= 2)
    expect(cool.feed.posts.some((p) => mean.has(p.text))).toBe(false)
  })

  it('hype matches the tier, and a tier-up gets a hype post for the new tier', () => {
    const s = day()
    s.project.tier = 3
    raise(s, { type: 'tierUp', tier: 3 })
    expect(s.feed.posts[0]!.category).toBe('hype')
    expect(texts((p) => p.category === 'hype' && p.minTier === 3)).toContain(s.feed.posts[0]!.text)

    run(s, 300)
    const tooEarly = texts((p) => p.category === 'hype' && (p.minTier ?? 0) > 3)
    expect(s.feed.posts.some((p) => tooEarly.has(p.text))).toBe(false)
  })

  it('carries no breach news, and nothing about closed callouts, before either has happened', () => {
    const s = day()
    s.job.heat = 45
    run(s, 300)
    expect(s.feed.posts.some((p) => p.category === 'incident')).toBe(false)
    const gated = texts((p) => p.gate === 'coc' || p.gate === 'public')
    expect(s.feed.posts.some((p) => gated.has(p.text))).toBe(false)
  })
})

describe('signal posts (user, 2026-11-27): one post per work emergency, as it happens', () => {
  it('a system under attack gets one post when it is probed and none more when it falls; once safe, the next attack is new', () => {
    const s = busy()
    const node = s.incident.nodes.find((n) => n.state === 'ok')!
    Object.assign(node, { state: 'probed', timer: 20 })
    raise(s, { type: 'nodeProbed', nodeId: node.id })
    const posts = radar(s, 'breach')
    expect(posts).toHaveLength(1)
    expect(posts[0]!.tagged).toBe(false) // no keyword alerts researched yet
    expect(s.toasts.some((t) => t.text.includes(posts[0]!.text))).toBe(false) // a post among posts, not an alert
    Object.assign(node, { state: 'compromised', timer: 0 })
    raise(s, { type: 'nodeCompromised', nodeId: node.id })
    expect(radar(s, 'breach')).toHaveLength(1)

    Object.assign(node, { state: 'ok', timer: 0 })
    step(s, TICK_SEC)
    Object.assign(node, { state: 'probed', timer: 20 })
    raise(s, { type: 'nodeProbed', nodeId: node.id })
    expect(radar(s, 'breach')).toHaveLength(2)
    // Restored and probed again within one tick, before the feed saw it back at ok: still a new emergency.
    Object.assign(node, { state: 'probed', timer: 20 })
    raise(s, { type: 'nodeProbed', nodeId: node.id })
    expect(radar(s, 'breach')).toHaveLength(3)
  })

  it('tags a signal post so it stands out with chance feedRadar', () => {
    const s = busy()
    const m = s.work.meetings.find((x) => x.state === 'scheduled')!
    const ring = () => raise(s, { type: 'meetingRinging', meetingId: m.id })
    for (let i = 0; i < 10; i++) ring()
    expect(radar(s, 'meeting').every((p) => p.tagged === false)).toBe(true)
    s.mods.feedRadar = 1
    s.feed.posts = []
    for (let i = 0; i < 10; i++) ring()
    expect(radar(s, 'meeting').every((p) => p.tagged === true)).toBe(true)
    s.mods.feedRadar = 0.5
    s.feed.posts = []
    for (let i = 0; i < 40; i++) ring()
    const tagged = radar(s, 'meeting').filter((p) => p.tagged).length
    expect(tagged).toBeGreaterThan(8)
    expect(tagged).toBeLessThan(32)
  })

  it('a meeting gets its post the moment it rings, naming it', () => {
    const s = busy() // "Budget Passback Pre-Brief Prep" at 2:00 PM, with Odalys Brightwater
    const m = s.work.meetings.find((x) => x.state === 'scheduled')!
    m.state = 'ringing'
    raise(s, { type: 'meetingRinging', meetingId: m.id })
    const posts = radar(s, 'meeting')
    expect(posts).toHaveLength(1)
    expect(posts[0]!.text).toMatch(/Budget Passback Pre-Brief Prep|2:00 PM|Odalys Brightwater/)
  })

  it('a ping from the front office gets a post when it lands; other pings do not', () => {
    const s = day()
    const boss = PINGS.find((p) => p.from === BOSS_PERSON_ID)!
    const intern = PINGS.find((p) => p.from === 'intern' && p.context === 'any')!
    const ping = (id: string, contentId: string): Ping => ({ id, contentId, fromName: '', fromRole: '', text: '', replies: [], timeLeft: 20, timeTotal: 20, state: 'open' })
    s.work.pings.unshift(ping('p-boss', boss.id), ping('p-intern', intern.id))
    raise(s, { type: 'pingArrived', pingId: 'p-intern' })
    expect(radar(s, 'boss')).toHaveLength(0)
    raise(s, { type: 'pingArrived', pingId: 'p-boss' })
    expect(radar(s, 'boss')).toHaveLength(1)
  })

  it('untagged, a signal post shows nothing an ordinary post could not: its author, name and likes are no tell', () => {
    // Regression (two playtests): signal authors who never wrote an ordinary post, then signal authors whose ordinary
    // posts were all locked behind heat or tier, let a player spot a signal by its handle. And a signal's likes were
    // a snark post's while everything around it had a noise post's. Every signal author now also writes noise that
    // is always available, and a signal rolls a noise post's likes.
    const always = POSTS.filter((p) => p.category === 'neutral' && (p.minTier ?? 0) === 0 && !p.gate)
    const authors = new Set([...RADAR_POSTS.map((p) => `${p.handle} | ${p.name}`), `${CONGRESS_CLERK.handle} | ${CONGRESS_CLERK.name}`])
    const thin = [...authors].filter((v) => always.filter((p) => `${p.handle} | ${p.name}` === v).length < 3)
    expect(thin).toEqual([])

    const s = busy()
    s.mods.feedRadar = 0
    const [lo, hi] = FEED_TUNING.likes.neutral
    for (let i = 0; i < 200; i++) {
      const node = s.incident.nodes[i % s.incident.nodes.length]!
      Object.assign(node, { state: 'probed', timer: 20 })
      raise(s, { type: 'nodeProbed', nodeId: node.id })
      Object.assign(node, { state: 'ok', timer: 0 })
      step(s, TICK_SEC)
      const post = s.feed.posts.find((p) => p.category === 'radar')!
      expect(post.likes).toBeGreaterThanOrEqual(lo)
      expect(post.likes).toBeLessThanOrEqual(hi)
      expect(post.tagged).toBe(false)
      s.feed.posts = []
    }
  })

  // (user, 2026-11-27) "The feed isn't usually an early alert": nobody outside the bureau knows about the breach
  // until the press has it. Regression (playtest): breach news and breach snark ran for days while the security
  // console said "Not public yet", and read exactly like the signal posts.
  it('says nothing about the breach, apart from the signal posts, until the press has the story', () => {
    const aboutBreach = texts((p) => p.category === 'incident' || p.gate === 'public')
    expect(aboutBreach.size).toBeGreaterThan(40)
    const breached = (seed: number) => {
      const st = day(seed)
      st.incident.active = true
      st.incident.attacker = 'Velvet Ransom'
      st.job.heat = 60
      return st
    }
    const quiet = breached(1)
    run(quiet, 200)
    expect(quiet.clock.phase).toBe('day')
    expect(quiet.feed.posts.length).toBeGreaterThan(15)
    expect(quiet.feed.posts.filter((p) => p.category === 'incident')).toEqual([])
    const breachTexts = new Set([...aboutBreach].map((text) => fill(quiet, text)))
    expect(quiet.feed.posts.filter((p) => breachTexts.has(p.text))).toEqual([])

    const s = breached(1)
    s.incident.publicKnown = true
    run(s, 200)
    expect(s.feed.posts.some((p) => p.category === 'incident')).toBe(true)
  })

  it('the press: the breach going public and a congressional letter each get one post', () => {
    const b = busy()
    raise(b, { type: 'breachPublic' })
    const news = RADAR_POSTS.filter((p) => p.signal === 'public').map((p) => fill(b, p.text))
    const press = radar(b, 'press')
    expect(press).toHaveLength(1)
    expect(news).toContain(press[0]!.text)

    const s = day()
    adjustHeat(s, 100, 'test')
    step(s, TICK_SEC)
    const letters = radar(s, 'press')
    expect(letters).toHaveLength(1)
    expect(letters[0]!.text).toMatch(/^LETTER TO THE CIO/)
  })
})

describe('GitHub issues', () => {
  it('arrive every 60-120 seconds at issueRate speed, and each open one drags agent output issueDragEach', () => {
    const s = day()
    run(s, 250) // the first lands at 90 s, the next ones 60-120 s apart
    const open = s.feed.issues.filter((i) => i.state === 'open').length
    expect(open).toBeGreaterThanOrEqual(2)
    expect(open).toBeLessThanOrEqual(3)
    expect(issueDrag(s)).toBeCloseTo(FEED_TUNING.issueDragEach * open, 10)
    expect(s.outbox.filter((e) => e.type === 'issueOpened')).toHaveLength(open)

    const priv = day()
    priv.mods.issueRate = 0
    run(priv, 250)
    expect(priv.feed.issues).toHaveLength(0)
  })

  it('drag caps at issueDragMax', () => {
    const s = day()
    s.feed.issues = Array.from({ length: 12 }, (_, i) => issue(`x${i}`, 'troll'))
    expect(12 * FEED_TUNING.issueDragEach).toBeGreaterThan(FEED_TUNING.issueDragMax)
    expect(issueDrag(s)).toBeCloseTo(FEED_TUNING.issueDragMax, 10)
  })

  it('closing a callout with the Code of Conduct is instant, adds heat and gets noticed', () => {
    const s = busyState() // on the home laptop; i1 is a callout
    const heat = s.job.heat
    dispatch(s, { type: 'feed/closeIssue', issueId: 'i1' })
    expect(s.feed.issues.find((i) => i.id === 'i1')?.state).toBe('closed-coc')
    expect(s.job.heat).toBeCloseTo(heat + 2, 5)
    expect(s.outbox).toContainEqual({ type: 'issueClosed', issueId: 'i1', how: 'coc' })
    expect(texts((p) => p.gate === 'coc')).toContain(s.feed.posts[0]!.text)
  })

  it('closing a non-callout adds no heat', () => {
    const s = busyState()
    s.feed.issues.push(issue('t1', 'troll'))
    const heat = s.job.heat
    dispatch(s, { type: 'feed/closeIssue', issueId: 't1' })
    expect(s.feed.issues.find((i) => i.id === 't1')?.state).toBe('closed-coc')
    expect(s.job.heat).toBe(heat)
  })

  it('needs your hands on the home laptop', () => {
    const s = busyState()
    look(s, 'work')
    dispatch(s, { type: 'feed/closeIssue', issueId: 'i1' })
    dispatch(s, { type: 'feed/fixIssue', issueId: 'i2' })
    dispatch(s, { type: 'feed/read' })
    expect(s.feed.issues.find((i) => i.id === 'i1')?.state).toBe('open')
    expect(s.feed.issues.find((i) => i.id === 'i2')?.state).toBe('open')
    expect(s.feed.unread).toBeGreaterThan(0)
  })

  it('fixing a real bug costs 15 progress and earns a hype post; other kinds and empty pools refuse', () => {
    const s = busyState() // i2 is a real bug
    const progress = s.project.progress
    dispatch(s, { type: 'feed/fixIssue', issueId: 'i1' }) // a callout is not a bug
    expect(s.feed.issues.find((i) => i.id === 'i1')?.state).toBe('open')
    dispatch(s, { type: 'feed/fixIssue', issueId: 'i2' })
    expect(s.feed.issues.find((i) => i.id === 'i2')?.state).toBe('fixed')
    expect(s.project.progress).toBeCloseTo(progress - 15, 5)
    expect(s.outbox).toContainEqual({ type: 'issueClosed', issueId: 'i2', how: 'fixed' })
    const fixPosts = new Set(REACTION_POSTS.filter((p) => p.on === 'fix').map((p) => p.text))
    expect(fixPosts).toContain(s.feed.posts[0]!.text)

    const broke = busyState()
    broke.project.progress = 10
    dispatch(broke, { type: 'feed/fixIssue', issueId: 'i2' })
    expect(broke.feed.issues.find((i) => i.id === 'i2')?.state).toBe('open')
    expect(broke.project.progress).toBe(10)
  })
})

describe('reactions', () => {
  it('feed/read clears unread', () => {
    const s = busyState()
    dispatch(s, { type: 'feed/read' })
    expect(s.feed.unread).toBe(0)
  })

  it('a screenshot is one hype post, the devlog of the tier you reached: the feed adds no second copy', () => {
    const s = busyState() // tier 3, on the home laptop, last screenshot at tier 2
    s.job.heat = 10 // so the screenshot's heat climbs no snark stage (which would bring its own post)
    const before = s.feed.posts.length
    const heat = s.job.heat
    dispatch(s, { type: 'feed/postScreenshot' })
    expect(s.feed.posts.length).toBe(before + 1)
    expect(s.feed.posts[0]!.category).toBe('hype')
    expect(s.feed.posts[0]!.text).toContain(TIERS[3]!.name)
    expect(s.job.heat).toBeCloseTo(heat + 4, 5)
  })

  it('a bad off-the-rails incident gets posted with its title', () => {
    const s = day()
    raise(s, { type: 'agentOffRails', agentId: 'agent1', contentId: 'x', title: 'Rewrote the renderer in Rust', severity: 3 })
    expect(s.feed.posts[0]!.text).toContain('Rewrote the renderer in Rust')
  })

  it('getting fired makes a headline', () => {
    // (user, 2026-11-29) Day 1 cannot fire you: this plays on day 2.
    const s = createGame(1)
    startDay(s, 2)
    s.feed.posts = []
    s.job.heat = 85
    s.job.security = 0.2
    run(s, 10)
    expect(s.ending?.kind).toBe('fired')
    const fired = HEADLINES.filter((h) => h.trigger === 'fired').map((h) => h.text)
    expect(fired).toContain(s.feed.posts[0]!.text)
  })
})

describe('content', () => {
  it('reuses nothing until the pool is spent', () => {
    const s = day()
    run(s, 270)
    expect(s.project.tier).toBe(0)
    expect(s.job.heatStage).toBe(0)
    // At tier 0 and heat stage 0 a regular post comes from the open tier-0 pool of its category.
    const pool = (category: string) => POSTS.filter((p) => p.category === category && (p.minTier ?? 0) === 0 && !p.gate).map((p) => p.text)
    const regular = s.feed.posts.filter((p) => p.category !== 'radar').reverse() // oldest first
    regular.forEach((p, i) => {
      const earlier = new Set(regular.slice(0, i).map((x) => x.text))
      if (earlier.has(p.text)) for (const t of pool(p.category)) expect(earlier.has(t), `${p.text} repeated before ${t} was shown`).toBe(true)
    })
  })

  it('once a pool is spent, brings it back in rotation rather than repeating the latest post', () => {
    const s = day()
    for (let i = 0; i < 30; i++) raise(s, { type: 'agentOffRails', agentId: 'agent1', contentId: 'x', title: 'Rewrote it in Rust', severity: 3 })
    const rails = new Set(REACTION_POSTS.filter((p) => p.on === 'offRails').map((p) => fill(s, p.text, { title: 'Rewrote it in Rust' })))
    const seq = s.feed.posts.filter((p) => rails.has(p.text)).map((p) => p.text)
    expect(seq.length).toBeGreaterThanOrEqual(30)
    for (let i = 0; i < seq.length; i++) expect(seq.slice(i + 1, i + 4)).not.toContain(seq[i])
  })

  it('has signal posts for every kind of emergency and only fills known template slots', () => {
    const signals: RadarSignal[] = ['breach', 'boss', 'meeting', 'public']
    for (const sig of signals) expect(RADAR_POSTS.filter((p) => p.signal === sig).length).toBeGreaterThanOrEqual(5)
    const slots = new Set(['attacker', 'attacker_handle', 'era', 'tier_name', 'title', 'time', 'organizer'])
    const all = [...POSTS, ...RADAR_POSTS, ...REACTION_POSTS].flatMap((p) => [p.text, p.handle, p.name]).concat(HEADLINES.map((h) => h.text))
    for (const text of all) for (const [, slot] of text.matchAll(/\{(\w+)\}/g)) expect(slots).toContain(slot)
  })

  it('gives every snark post a heat stage of 1-4 and every stage something to say at tier 0', () => {
    for (const p of POSTS.filter((x) => x.category === 'snark')) expect([1, 2, 3, 4]).toContain(p.heatStage)
    for (const stage of [1, 2, 3, 4]) expect(POSTS.some((p) => p.heatStage === stage && (p.minTier ?? 0) === 0 && !p.gate)).toBe(true)
  })
})
