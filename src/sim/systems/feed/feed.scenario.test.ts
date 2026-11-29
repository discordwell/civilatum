// Scenarios for the feed and GitHub issues: whole in-game days played through createGame / dispatch / step with a
// scripted player, asserting what the design promises (docs/DESIGN.md, "The feed (home laptop tab) and GitHub issues").
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { DAY_START_MIN, SIM_MIN_PER_SEC, TICK_SEC, WORK_END_MIN } from '../../types'
import type { GameEvent, GameState, Issue, Mods, Post, Realism, View } from '../../types'
import { emit, endGame, fmtClock, isLookingAt } from '../../util'
import { CONGRESS_LETTERS, HEADLINES, ISSUES, POSTS, RADAR_POSTS, REACTION_POSTS, type FeedPostDef } from '../../../content/feed'
import { FINAL_TIER, TIERS } from '../../../content/tiers'
import { adjustHeat, adjustSecurity } from '../job'
import { addOutput, tierNeed } from '../project'
import { FEED_TUNING as T, issueDrag } from '.'
import { gateOpen } from './content'
import { agentsCommitting, all, lookAt, newGame, nextDay, nonFinite, onTheSecond, playDay, playUntil, routine, scriptRng, type Script, sleepNow, workTheJob, settled } from '../../testkit'
import { isBossPing } from '../work'

const CONTENT_COUNT = POSTS.length + ISSUES.length + HEADLINES.length + CONGRESS_LETTERS.length + RADAR_POSTS.length + REACTION_POSTS.length
const POST_BY_TEXT = new Map<string, FeedPostDef>(POSTS.filter((p) => !p.text.includes('{')).map((p) => [p.text, p]))
const at = (p: Post) => p.day * 1440 + p.minute

/** Returns the posts added since its last call, oldest first. */
function newPosts(): (s: GameState) => Post[] {
  let lastId: string | undefined
  return (s) => {
    const idx = lastId === undefined ? s.feed.posts.length : s.feed.posts.findIndex((p) => p.id === lastId)
    const fresh = s.feed.posts.slice(0, idx < 0 ? s.feed.posts.length : idx).reverse()
    lastId = s.feed.posts[0]?.id ?? lastId
    return fresh
  }
}

/** What must hold after every tick, whatever happened. */
function feedProblems(s: GameState): string[] {
  const f = s.feed
  const out = nonFinite(f).map((p) => `feed.${p}`)
  if (f.posts.length > T.maxPosts) out.push(`${f.posts.length} posts`)
  if (f.unread < 0 || f.unread > f.posts.length) out.push(`unread ${f.unread} with ${f.posts.length} posts`)
  if (!(f.nextPostIn > 0 && f.nextPostIn <= T.postEverySec[1])) out.push(`nextPostIn ${f.nextPostIn}`)
  if (!(f.nextIssueIn > 0 && f.nextIssueIn <= Math.max(T.issueEverySec[1], T.firstIssueSec))) out.push(`nextIssueIn ${f.nextIssueIn}`)
  const open = f.issues.filter((i) => i.state === 'open').length
  if (open > T.maxOpenIssues) out.push(`${open} open issues`)
  if (f.issues.length - open > T.keepClosedIssues) out.push(`${f.issues.length - open} closed issues kept`)
  if (new Set(f.seenContent).size !== f.seenContent.length || f.seenContent.length > CONTENT_COUNT) out.push(`seenContent ${f.seenContent.length}`)
  for (const key of f.signaled) {
    const node = s.incident.nodes.find((n) => `node:${n.id}` === key)
    if (!node || node.state === 'ok') out.push(`signaled ${key} with nothing going on`)
  }
  if (new Set(f.posts.map((p) => p.id)).size !== f.posts.length) out.push('duplicate post ids')
  for (let i = 1; i < f.posts.length; i++) if (at(f.posts[i]!) > at(f.posts[i - 1]!)) out.push('posts out of order')
  for (const p of f.posts) {
    if (/[{}]/.test(p.text + p.handle + p.name)) out.push(`unfilled slot: ${p.text}`)
    if (!(p.likes >= 0)) out.push(`likes ${p.likes}`)
  }
  for (const i of f.issues) {
    if (/[{}]/.test(i.title + i.body + i.closingComment)) out.push(`unfilled slot: ${i.title}`)
    if (!(i.ageSec >= 0)) out.push(`ageSec ${i.ageSec}`)
  }
  return out
}

/** Checks each new post against the game at the moment it landed. */
function postRules(): (s: GameState, problems: string[]) => void {
  const fresh = newPosts()
  return (s, problems) => {
    for (const p of fresh(s)) {
      const def = POST_BY_TEXT.get(p.text)
      if (!def) continue
      if (!gateOpen(s, def.gate)) problems.push(`gated (${def.gate}) post with the gate shut: ${def.id}`)
      const when = `${def.id} on day ${p.day} at ${fmtClock(p.minute)}`
      // The Code of Conduct posts answer a closed callout (itself +2 heat): they are a thread at any heat.
      if (def.category === 'snark' && def.gate !== 'coc' && (def.heatStage ?? 0) > Math.max(1, s.job.heatStage)) problems.push(`stage ${def.heatStage} snark at stage ${s.job.heatStage}: ${when}`)
      if ((def.minTier ?? 0) > s.project.tier) problems.push(`tier ${def.minTier} post at tier ${s.project.tier}: ${when}`)
      if (def.category === 'incident' && !s.incident.active) problems.push(`breach news before the breach: ${def.id}`)
    }
  }
}

/**
 * The real world for a scenario that needs it: mail, pings and meetings arrive and the hackers come, with
 * `mods` on top. The mouse jiggler stays on so a player who juggles is never Away (misses do not compound).
 */
function realWorld(seed: number, mods: Partial<Mods> = {}, realism: Realism = 'standard'): GameState {
  const s = createGame(seed, realism)
  Object.assign(s.mods, { autoPresence: true }, mods)
  return s
}

/** One tick of play; returns what the UI heard in it. */
function tickOnce(s: GameState, script?: Script): GameEvent[] {
  script?.(s)
  step(s, TICK_SEC)
  return drainOutbox(s)
}

/** True for the event that starts a work emergency: what the feed posts a signal about. */
function startsEmergency(s: GameState, e: GameEvent): boolean {
  switch (e.type) {
    case 'nodeProbed':
    case 'meetingRinging':
    case 'breachPublic':
    case 'congressLetter':
      return true
    case 'pingArrived':
      return isBossPing(s.work.pings.find((p) => p.id === e.pingId)!)
    default:
      return false
  }
}

/**
 * Plays `days` whole days with `script` and checks, tick by tick, that every work emergency that started in a
 * tick got exactly one signal post in that tick (and that nothing else did). Returns the posts and events.
 */
function signalDays(s: GameState, days: number, script: Script) {
  const fresh = newPosts()
  const signals: Post[] = []
  const events: GameEvent[] = []
  const problems: string[] = []
  for (let d = 0; d < days && !s.ending; d++) {
    if (s.clock.phase === 'summary') nextDay(s)
    dispatch(s, { type: 'clock/startDay' })
    while (s.clock.phase === 'day') {
      const ev = tickOnce(s, script)
      events.push(...ev)
      const posted = fresh(s).filter((p) => p.category === 'radar')
      signals.push(...posted)
      const started = ev.filter((e) => startsEmergency(s, e)).length
      if (posted.length !== started) problems.push(`day ${s.clock.day} ${fmtClock(s.clock.minute)}: ${started} emergencies, ${posted.length} signal posts`)
    }
  }
  return { signals, events, problems }
}

const ofType = <K extends GameEvent['type']>(events: GameEvent[], type: K) =>
  events.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type)

function openHome(s: GameState) {
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'home' })
  dispatch(s, { type: 'player/homeTab', tab: 'feed' })
  playUntil(s, (st) => isLookingAt(st, 'home'))
}

describe('a day with the feed open', () => {
  it('posts land every few seconds all day, newest first, and reading clears the badge', () => {
    const s = newGame(1)
    const posted: Post[] = []
    const fresh = newPosts()
    let reads = 0
    const script: Script = (st) => {
      posted.push(...fresh(st))
      if (Math.round(st.clock.elapsedSec / TICK_SEC) % 300 === 0 && isLookingAt(st, 'home')) {
        dispatch(st, { type: 'feed/read' })
        expect(st.feed.unread).toBe(0)
        reads++
      }
    }
    openHome(s)
    playUntil(s, () => false, all(routine([['home', 1e9]]), script))
    expect(s.clock.phase).toBe('summary')
    expect(reads).toBeGreaterThan(5)

    const regular = posted.filter((p) => p.category !== 'radar' && p.minute >= DAY_START_MIN) // not the overnight backlog
    expect(regular.length).toBeGreaterThanOrEqual(Math.floor(270 / T.postEverySec[1]))
    expect(regular.length).toBeLessThanOrEqual(Math.ceil(270 / T.postEverySec[0]))
    for (let i = 1; i < regular.length; i++) {
      const gapSec = (at(regular[i]!) - at(regular[i - 1]!)) / SIM_MIN_PER_SEC
      expect(gapSec).toBeGreaterThanOrEqual(T.postEverySec[0] - TICK_SEC)
      expect(gapSec).toBeLessThanOrEqual(T.postEverySec[1] + TICK_SEC)
    }
    expect(regular.some((p) => p.minute >= WORK_END_MIN)).toBe(true) // the internet does not clock out
    expect(feedProblems(s)).toEqual([])
  })

  it('the unread badge never claims more posts than the feed holds, even after days unread', () => {
    const s = newGame(2)
    for (let d = 0; d < 4; d++) {
      playDay(s, routine([['work', 1e9]], 'room'))
      nextDay(s)
    }
    expect(s.feed.posts).toHaveLength(T.maxPosts)
    expect(s.feed.unread).toBeLessThanOrEqual(s.feed.posts.length)
    expect(s.feed.unread).toBe(T.maxPosts)
  })
})

describe('GitHub issues', () => {
  it('on a repo nobody tends, issues pile up to the cap and stay there, at most issueDragMax drag, and the report card says so', () => {
    const s = newGame(3)
    s.mods.issueRate = 3
    let events: GameEvent[] = []
    for (let d = 0; d < 4; d++) {
      events = events.concat(playDay(s, routine([['work', 1e9]])))
      expect(feedProblems(s)).toEqual([])
      if (d < 3) nextDay(s)
    }
    expect(ofType(events, 'issueOpened')).toHaveLength(T.maxOpenIssues)
    expect(issueDrag(s)).toBeCloseTo(T.issueDragMax, 10)
    expect(s.summary!.notes).toContainEqual({ label: `${T.maxOpenIssues} open GitHub issues distracting your agents (-${Math.round(T.issueDragMax * 100)}% output)`, tone: 'bad' })
    // Issues only age while the day runs.
    const ages = s.feed.issues.map((i) => i.ageSec)
    nextDay(s)
    expect(s.feed.issues.map((i) => i.ageSec)).toEqual(ages)
  })

  it('an afternoon of triage: each callout closed with the Code of Conduct is +2 heat and a post; real bugs cost 15 progress each', () => {
    const s = newGame(4)
    s.mods.issueRate = 6
    openHome(s)
    adjustHeat(s, 65, 'test') // the news: callouts are likely now
    playUntil(s, (st) => st.feed.issues.filter((i) => i.kind === 'callout').length >= 3 && st.feed.issues.some((i) => i.kind === 'real-bug'), routine([['home', 1e9]]))
    addOutput(s, tierNeed(s) - s.project.progress - 1, null) // room for two fixes, short of a tier-up and its posts
    const progress0 = s.project.progress

    let callouts = 0
    let fixes = 0
    for (const issue of [...s.feed.issues]) {
      const heat = s.job.heat
      const posts = s.feed.posts.length
      if (issue.kind === 'real-bug') {
        const could = s.project.progress >= T.fixCost
        dispatch(s, { type: 'feed/fixIssue', issueId: issue.id })
        expect(issue.state).toBe(could ? 'fixed' : 'open')
        if (could) {
          fixes++
          const fixTexts = new Set(REACTION_POSTS.filter((p) => p.on === 'fix').map((p) => p.text))
          expect(fixTexts.has(s.feed.posts[0]!.text)).toBe(true)
        }
        expect(s.job.heat).toBe(heat)
      } else {
        dispatch(s, { type: 'feed/closeIssue', issueId: issue.id })
        expect(issue.state).toBe('closed-coc')
        if (issue.kind === 'callout') {
          callouts++
          expect(s.job.heat).toBeCloseTo(heat + T.cocCalloutHeat, 10)
          expect(POSTS.find((p) => p.text === s.feed.posts[0]!.text)?.gate).toBe('coc')
          expect(s.feed.posts.length).toBeGreaterThan(posts)
        } else {
          expect(s.job.heat).toBe(heat)
        }
      }
      // Closing or fixing it again does nothing.
      if (issue.state !== 'open') {
        const again = JSON.stringify({ feed: s.feed, heat: s.job.heat, progress: s.project.progress })
        dispatch(s, { type: 'feed/closeIssue', issueId: issue.id })
        dispatch(s, { type: 'feed/fixIssue', issueId: issue.id })
        expect(JSON.stringify({ feed: s.feed, heat: s.job.heat, progress: s.project.progress })).toBe(again)
      }
    }
    expect(callouts).toBeGreaterThanOrEqual(3)
    expect(fixes).toBeGreaterThanOrEqual(1)
    expect(s.feed.cocCloses).toBe(callouts)
    expect(s.project.progress).toBeCloseTo(progress0 - fixes * T.fixCost, 10)
    expect(s.feed.issues.filter((i) => i.state !== 'open').length).toBeLessThanOrEqual(T.keepClosedIssues)
    expect(feedProblems(s)).toEqual([])
  })

  it('the posts a Code of Conduct close draws never name an era you have not reached', () => {
    const s = newGame(5)
    s.mods.heatGain = 0 // no stage climb, so each close draws exactly one post
    openHome(s)
    const posted: FeedPostDef[] = []
    for (let i = 0; i < 12; i++) {
      s.feed.issues.unshift({ id: `c${i}`, contentId: `c${i}`, title: 'Go do your job', body: '', kind: 'callout', state: 'open', closingComment: '', ageSec: 0 })
      dispatch(s, { type: 'feed/closeIssue', issueId: `c${i}` })
      posted.push(POST_BY_TEXT.get(s.feed.posts[0]!.text)!)
    }
    expect(posted.every((p) => p.gate === 'coc' && (p.minTier ?? 0) === 0)).toBe(true)
  })

  it('a fix you cannot afford is refused with a toast, and costs nothing', () => {
    const s = newGame(5)
    s.mods.issueRate = 20
    openHome(s)
    playUntil(s, (st) => st.feed.issues.some((i) => i.kind === 'real-bug'), routine([['home', 1e9]]))
    const bug = s.feed.issues.find((i) => i.kind === 'real-bug')!
    expect(s.project.progress).toBeLessThan(T.fixCost)
    dispatch(s, { type: 'feed/fixIssue', issueId: bug.id })
    expect(bug.state).toBe('open')
    expect(s.project.progress).toBe(0)
    expect(s.toasts.at(-1)?.text).toMatch(/takes 15 units of progress/)
  })
})

describe('feed actions need your hands on the home laptop', () => {
  /** A fresh game at home on the feed with an open callout, a real bug, unread posts and progress to spend. */
  function ready(seed: number): { s: GameState; callout: Issue; bug: Issue } {
    const s = newGame(seed)
    openHome(s)
    playUntil(s, (st) => st.feed.unread >= 2, routine([['home', 1e9]]))
    const mk = (id: string, kind: Issue['kind']): Issue => ({ id, contentId: id, title: id, body: '', kind, state: 'open', closingComment: '', ageSec: 0 })
    const callout = mk('callout-x', 'callout')
    const bug = mk('bug-x', 'real-bug')
    s.feed.issues.push(callout, bug)
    addOutput(s, T.fixCost + 5, null) // enough for a fix, short of a tier-up and its posts
    return { s, callout, bug }
  }
  const situations: [string, (s: GameState) => void][] = [
    ['on the work laptop', (s) => { dispatch(s, { type: 'player/look', view: 'work' }); playUntil(s, settled) }],
    ['in the room', (s) => { dispatch(s, { type: 'player/look', view: 'room' }); playUntil(s, settled) }],
    ['in the hallway', (s) => { dispatch(s, { type: 'player/look', view: 'hallway' }); playUntil(s, (st) => st.player.busy === null) }],
    ['walking to the hallway', (s) => dispatch(s, { type: 'player/look', view: 'hallway' })],
    ['mid-swivel back to the home laptop', (s) => { dispatch(s, { type: 'player/look', view: 'work' }); playUntil(s, settled); dispatch(s, { type: 'player/look', view: 'home' }) }],
    ['paused', (s) => dispatch(s, { type: 'clock/pause', paused: true })],
    ['at the night summary', (s) => sleepNow(s)],
    ['at the morning brief', (s) => { sleepNow(s); dispatch(s, { type: 'clock/nextDay' }); s.player.view = 'home' }],
    ['after the run ended', (s) => { endGame(s, 'fired', 'Fired', 'Gone.'); dispatch(s, { type: 'player/focusAgent', agentId: null }) }],
  ]
  for (const [name, put] of situations) {
    it(`${name}: closing, fixing and reading all do nothing`, () => {
      const { s, callout, bug } = ready(6)
      put(s)
      const before = JSON.stringify({ feed: s.feed, heat: s.job.heat, progress: s.project.progress })
      dispatch(s, { type: 'feed/closeIssue', issueId: callout.id })
      dispatch(s, { type: 'feed/fixIssue', issueId: bug.id })
      dispatch(s, { type: 'feed/read' })
      expect(JSON.stringify({ feed: s.feed, heat: s.job.heat, progress: s.project.progress })).toBe(before)
    })
  }

  it('the same actions land once your hands are back on the home laptop', () => {
    const { s, callout, bug } = ready(6)
    dispatch(s, { type: 'feed/closeIssue', issueId: callout.id })
    dispatch(s, { type: 'feed/fixIssue', issueId: bug.id })
    dispatch(s, { type: 'feed/read' })
    expect([callout.state, bug.state, s.feed.unread]).toEqual(['closed-coc', 'fixed', 0])
  })

  it('unknown issues, and fixing anything that is not a real bug, are refused', () => {
    const { s } = ready(7)
    const mk = (id: string, kind: Issue['kind']): Issue => ({ id, contentId: id, title: id, body: '', kind, state: 'open', closingComment: '', ageSec: 0 })
    s.feed.issues.push(mk('t', 'troll'), mk('f', 'feature-request'))
    const before = JSON.stringify(s.feed)
    for (const issueId of ['t', 'f', 'callout-x', 'nope']) dispatch(s, { type: 'feed/fixIssue', issueId })
    dispatch(s, { type: 'feed/closeIssue', issueId: 'nope' })
    expect(JSON.stringify(s.feed)).toBe(before)
  })
})

describe('signal posts (user, 2026-11-27): the feed is noise with signal in it, not an early alert', () => {
  /** Day 1 and day 2 with the real hackers and a player who glances at the SOC every 30 s, except from 2 PM to
   * 4 PM on day 2, when it lets whatever is probed fall. */
  function breachDays(feedRadar: number) {
    const s = realWorld(8, { workLoad: 0, feedRadar }) // mail and meetings are their own tests
    const glance: Script = (st) => {
      const looksAway = st.clock.day === 2 && st.clock.minute >= 14 * 60 && st.clock.minute < 16 * 60
      lookAt(st, !looksAway && st.clock.elapsedSec % 30 < 6 ? 'work' : 'home')
      workTheJob(st)
      if (st.job.security < 30) adjustSecurity(st, 40, 'test: keep the run going')
    }
    const run = signalDays(s, 2, glance)
    expect(feedProblems(s)).toEqual([])
    return run
  }

  it('every system under attack gets exactly one post, the tick it is probed, and none when it falls', () => {
    const { signals, events, problems } = breachDays(0)
    expect(problems).toEqual([])
    expect(ofType(events, 'nodeProbed').length).toBeGreaterThanOrEqual(6)
    expect(ofType(events, 'nodeCompromised').length).toBeGreaterThan(0) // some fell, and got no second post
    expect(signals.filter((p) => p.about === 'breach')).toHaveLength(ofType(events, 'nodeProbed').length)
    expect(signals.every((p) => p.tagged === false)).toBe(true) // feedRadar 0: they look like any other post
  })

  it('feedRadar is the chance a signal post is tagged so it stands out', () => {
    expect(breachDays(1).signals.every((p) => p.tagged === true)).toBe(true)
    const half = breachDays(0.5).signals
    const tagged = half.filter((p) => p.tagged).length
    expect(tagged).toBeGreaterThan(half.length * 0.2)
    expect(tagged).toBeLessThan(half.length * 0.8)
  })

  it('each meeting gets exactly one post the moment it rings, naming it; a boss ping one the moment it lands', () => {
    const s = realWorld(9, { probeRate: 0 })
    const desk: Script = (st) => {
      lookAt(st, 'work')
      workTheJob(st)
    }
    const { signals, events, problems } = signalDays(s, 2, desk)
    expect(problems).toEqual([])
    const rang = ofType(events, 'meetingRinging')
    expect(rang.length).toBeGreaterThanOrEqual(4)
    const meetingPosts = signals.filter((p) => p.about === 'meeting')
    expect(meetingPosts).toHaveLength(rang.length)
    expect(signals.filter((p) => p.about === 'boss').length).toBeGreaterThan(2)
    expect(ofType(events, 'pingArrived').length).toBeGreaterThan(signals.filter((p) => p.about === 'boss').length) // not every ping is the boss
  })

  it('the press: one post the tick the breach goes public, and one for each congressional letter', () => {
    const s = realWorld(11, { workLoad: 0 })
    const absent: Script = all(routine([['home', 1e9]]), agentsCommitting(20), (st) => {
      if (st.job.security < 30) adjustSecurity(st, 40, 'test: keep the run going')
    })
    const { signals, events, problems } = signalDays(s, 2, absent)
    expect(problems).toEqual([])
    expect(ofType(events, 'breachPublic')).toHaveLength(1)
    expect(ofType(events, 'congressLetter').length).toBeGreaterThanOrEqual(1)
    expect(signals.filter((p) => p.about === 'press')).toHaveLength(1 + ofType(events, 'congressLetter').length)
  })

  it('is still worth reading untagged: on a busy day 2 the signal posts are a minority of the feed', () => {
    const s = realWorld(12)
    const juggle: Script = (st) => {
      lookAt(st, st.clock.elapsedSec % 40 < 20 ? 'work' : 'home')
      workTheJob(st)
      if (st.job.security < 30) adjustSecurity(st, 40, 'test: keep the run going')
      if (st.incident.breach > 80) st.incident.breach = 80 // the breach's own ending is not this test's subject
    }
    playDay(s, juggle)
    nextDay(s)
    dispatch(s, { type: 'clock/startDay' })
    const fresh = newPosts()
    fresh(s)
    const posts: Post[] = []
    playUntil(s, (st) => st.clock.minute >= WORK_END_MIN, (st) => {
      juggle(st)
      if (st.incident.active) posts.push(...fresh(st))
    })
    expect(s.incident.active).toBe(true)
    const signal = posts.filter((p) => p.category === 'radar').length
    expect(signal).toBeGreaterThan(5)
    expect(signal / posts.length).toBeLessThan(0.4)
  })
})

describe('reactions', () => {
  it('a tier reached gets hype for that tier; a screenshot gets its one devlog post; a won run gets the 1.0 posts', () => {
    const s = newGame(12)
    s.mods.heatGain = 0 // screenshots add heat; no snark stage may climb in between and post first
    openHome(s)
    for (let tier = 1; tier < FINAL_TIER; tier++) {
      addOutput(s, TIERS[tier - 1]!.need, null)
      step(s, TICK_SEC)
      expect(s.project.tier).toBe(tier)
      const hype = POSTS.filter((p) => p.category === 'hype' && (p.minTier ?? 0) === tier).map((p) => p.text)
      if (hype.length > 0) expect(hype).toContain(s.feed.posts[0]!.text)
      dispatch(s, { type: 'feed/postScreenshot' }) // the project posts the devlog; the feed adds no second copy
      expect(s.feed.posts[0]!.text).toContain(TIERS[tier]!.name)
      expect(s.feed.posts[1]!.text).not.toContain(TIERS[tier]!.name)
    }
    endGame(s, 'won', 'Civilatum 1.0', 'It shipped.')
    dispatch(s, { type: 'feed/read' }) // flushes the ending to the feed
    const won = new Set([...REACTION_POSTS.filter((p) => p.on === 'won').map((p) => p.text), ...HEADLINES.filter((h) => h.trigger === 'won').map((h) => h.text)])
    expect(s.feed.posts.slice(0, 2).every((p) => won.has(p.text))).toBe(true)
  })

  it('agents going off the rails get posted by severity, and never from a private repo', () => {
    const rails = new Set(REACTION_POSTS.filter((p) => p.on === 'offRails').map((p) => p.text.split('{title}')[0]!))
    function count(severity: number, commitVisibility: number) {
      const s = newGame(13)
      s.mods.commitVisibility = commitVisibility
      dispatch(s, { type: 'clock/startDay' })
      let n = 0
      for (let i = 0; i < 40; i++) {
        emit(s, { type: 'agentOffRails', agentId: 'agent1', contentId: 'x', title: `Incident ${i}`, severity })
        step(s, TICK_SEC)
        if (s.feed.posts[0]?.text.includes(`'Incident ${i}'`) && [...rails].some((r) => s.feed.posts[0]!.text.startsWith(r))) n++
      }
      return n
    }
    expect(count(3, 1)).toBe(40)
    expect(count(3, 0)).toBe(0)
    expect(count(1, 0)).toBe(0)
    const mild = count(1, 1)
    expect(mild).toBeGreaterThan(2)
    expect(mild).toBeLessThan(25)
  })
})

describe('day rollover', () => {
  it('yesterday stays on the feed with its date, and a system probed at bedtime that falls in the morning gets no second post', () => {
    const s = newGame(14) // the hackers held still: the probe at bedtime is placed by hand
    const breachPosts = () => s.feed.posts.filter((p) => p.category === 'radar' && p.about === 'breach').length
    let node: GameState['incident']['nodes'][number] | undefined
    playDay(s, (st) => {
      if (node || st.clock.minute < st.clock.bedtime - 10) return
      st.incident.active = true
      node = st.incident.nodes[0]!
      Object.assign(node, { state: 'probed', timer: 3 })
      emit(st, { type: 'nodeProbed', nodeId: node.id })
    })
    expect(breachPosts()).toBe(1)
    expect(node!.state).toBe('probed')
    const yesterday = s.feed.posts.map((p) => p.id)
    const { nextPostIn, nextIssueIn } = s.feed

    nextDay(s)
    expect([s.feed.nextPostIn, s.feed.nextIssueIn]).toEqual([nextPostIn, nextIssueIn])
    dispatch(s, { type: 'clock/startDay' })
    const morning = playUntil(s, (st) => st.clock.elapsedSec >= 30)
    expect(ofType(morning, 'nodeCompromised').map((e) => e.nodeId)).toEqual([node!.id])
    expect(breachPosts()).toBe(1) // the same emergency

    // Yesterday scrolls away during the day (the feed keeps its newest posts), so look while it is still morning.
    const kept = s.feed.posts.filter((p) => yesterday.includes(p.id))
    expect(kept.length).toBeGreaterThan(0)
    expect(kept.every((p) => p.day === 1)).toBe(true)
    playUntil(s, () => false)
    expect(s.feed.posts.filter((p) => p.day === 2).length).toBeGreaterThan(5)
    expect(feedProblems(s)).toEqual([])
  })
})

describe('mods at their extremes', () => {
  it('issueRate 0 (issue templates): no issues in three days; issueRate 500: a flood, capped at 15 open', () => {
    const none = newGame(15)
    none.mods.issueRate = 0
    for (let d = 0; d < 3; d++) {
      playDay(none)
      nextDay(none)
    }
    expect(none.feed.issues).toEqual([])

    const flood = newGame(15)
    flood.mods.issueRate = 500
    dispatch(flood, { type: 'clock/startDay' })
    const events = playUntil(flood, (st) => st.clock.elapsedSec > 30)
    expect(flood.feed.issues.filter((i) => i.state === 'open')).toHaveLength(T.maxOpenIssues)
    expect(ofType(events, 'issueOpened')).toHaveLength(T.maxOpenIssues)
    expect(feedProblems(flood)).toEqual([])
  })

  it('opsec posts only once commits are partly hidden; neighbour posts only once a neighbour is recruited', () => {
    const opsec = new Set(POSTS.filter((p) => p.gate === 'opsec').map((p) => p.text))
    const neighbour = new Set(POSTS.filter((p) => p.gate === 'recruited').map((p) => p.text))
    function texts(setup: (s: GameState) => void) {
      const s = newGame(16)
      setup(s)
      s.project.tier = 3
      const seen: string[] = []
      for (let d = 0; d < 6; d++) {
        playDay(s, (st) => {
          st.neighbors.nextDemandIn = 999 // a recruit set by hand never comes knocking (and never pulls the account)
          if (st.job.heat < 45) adjustHeat(st, 1, 'test') // a thread: stage-2 snark, where the opsec posts live
          if (st.job.security < 40) adjustSecurity(st, 30, 'test')
          seen.push(...st.feed.posts.slice(0, 1).map((p) => p.text))
        })
        nextDay(s)
      }
      return seen
    }
    const open = texts((s) => {
      s.mods.commitVisibility = 0.5
      s.neighbors.list[0]!.status = 'recruited'
    })
    expect(open.some((t) => opsec.has(t))).toBe(true)
    expect(open.some((t) => neighbour.has(t))).toBe(true)
    const shut = texts(() => {})
    expect(shut.some((t) => opsec.has(t) || neighbour.has(t))).toBe(false)
  })
})

/** A player who pokes at the feed at random, and other units that send a bit of everything. */
function feedChaos(seed: number): Script {
  const r = scriptRng(seed)
  const views: View[] = ['home', 'home', 'home', 'work', 'room', 'hallway']
  const randomIssue = (s: GameState) => (r() < 0.1 ? 'bogus' : s.feed.issues[Math.floor(r() * s.feed.issues.length)]?.id ?? 'none')
  const others = agentsCommitting(1.5)
  return (s) => {
    const roll = r()
    if (roll < 0.02 && !s.player.busy) dispatch(s, { type: 'player/look', view: views[Math.floor(r() * views.length)]! })
    else if (roll < 0.03) dispatch(s, { type: 'feed/read' })
    else if (roll < 0.04) dispatch(s, { type: 'feed/closeIssue', issueId: randomIssue(s) })
    else if (roll < 0.05) dispatch(s, { type: 'feed/fixIssue', issueId: randomIssue(s) })
    else if (roll < 0.052) dispatch(s, { type: 'clock/pause', paused: true })
    if (s.clock.paused && r() < 0.1) dispatch(s, { type: 'clock/pause', paused: false })
    others(s)
    if (r() < 0.003) addOutput(s, 20 + r() * 300, null)
    if (r() < 0.001) emit(s, { type: 'screenshotPosted', tier: s.project.tier })
    if (r() < 0.002) emit(s, { type: 'agentOffRails', agentId: 'agent1', contentId: 'x', title: 'Rewrote the renderer in Rust', severity: 1 + Math.floor(r() * 3) })
    if (r() < 0.004) adjustHeat(s, r() * 10 - 4, 'chaos')
    if (s.incident.breach > 80) s.incident.breach = 80 // the breach's own ending is not the feed's subject
    if (r() < 0.0005) s.mods.commitVisibility = r() < 0.5 ? 1 : 0.3
    if (r() < 0.0003) s.neighbors.list[Math.floor(r() * s.neighbors.list.length)]!.status = 'recruited'
    if (s.job.security < 35) adjustSecurity(s, 30, 'chaos keeps you employed')
  }
}

describe('long runs', () => {
  const modes: Realism[] = ['vibes', 'standard', 'staff']
  for (const realism of modes) {
    it(`${realism}: twelve days of poking the feed never throws, never goes non-finite, keeps arrays bounded and content in its place`, () => {
      const i = modes.indexOf(realism)
      const s = realWorld(200 + i, {}, realism) // the real calendar, chat and hackers: real emergencies
      const problems: string[] = []
      const rules = postRules()
      const check: Script = (st) => {
        if (onTheSecond(st)) problems.push(...feedProblems(st)) // the bounds only drift, so once a second catches them
        rules(st, problems)
      }
      const script = all(check, feedChaos(30 + i))
      let days = 0
      for (; days < 12 && !s.ending; days++) {
        playDay(s, script)
        check(s)
        nextDay(s)
        check(s)
      }
      expect(problems.slice(0, 5)).toEqual([])
      // Twelve days, unless the chaos's output shipped Civilatum first.
      if (s.ending) expect(s.ending.kind).toBe('won')
      else expect(days).toBe(12)
      expect(s.project.tier).toBeGreaterThan(2)
      expect(s.feed.cocCloses + s.feed.issues.filter((x) => x.state === 'fixed').length).toBeGreaterThan(0)
    })
  }

  it('replays identically from the same seed and script', () => {
    const runs = [realWorld(77), realWorld(77)].map((s) => {
      const script = feedChaos(3)
      for (let d = 0; d < 3; d++) {
        playDay(s, script)
        nextDay(s)
      }
      return JSON.stringify(s)
    })
    expect(runs[0]).toBe(runs[1])
  })
})
