// The feed (a home-laptop tab): snark that tracks your heat, hype that tracks your tier, breach news, noise,
// signal posts about work emergencies as they happen (signals.ts), reactions to what you and your agents do, and
// GitHub issues.
// See docs/DESIGN.md, "The feed (home laptop tab) and GitHub issues".
import { DAY_START_MIN } from '../../types'
import type { GameEvent, GameState, PostCategory, System } from '../../types'
import { REACTION_POSTS, type FeedPostDef, type ReactionKind } from '../../../content/feed'
import { FINAL_TIER } from '../../../content/tiers'
import { chance, rand, randInt, randRange } from '../../rng'
import { canUse } from '../../util'
import { fill, pickContent, pickHeadline, pickPost, pickWeighted, type Slots } from './content'
import { closeIssue, fixIssue, issueDrag, tickIssues } from './issues'
import { addOldPost, addPost, postContent } from './posts'
import { onWorkEvent, pruneSignals } from './signals'
import { FEED_TUNING as T } from './tuning'

export { addPost } from './posts'
export { issueDrag } from './issues'
export { FEED_TUNING } from './tuning'

type RegularCategory = Exclude<PostCategory, 'radar'>

/** The content for one post from the regular mix: the category by heat stage (plus breach news once the breach is on). */
function regularDef(s: GameState): FeedPostDef | null {
  const mix = T.mix[Math.min(s.job.heatStage, T.mix.length - 1)]!
  const weights: [RegularCategory, number][] = [
    ['snark', mix.snark],
    ['hype', mix.hype],
    ['neutral', mix.neutral],
    ['incident', s.incident.publicKnown ? T.incidentWeight : 0],
  ]
  return pickPost(s, pickWeighted(s, weights)) ?? pickPost(s, 'neutral')
}

function regularPost(s: GameState): void {
  const def = regularDef(s)
  if (def) postContent(s, def)
}

/**
 * Every morning the feed already holds what was posted overnight, oldest at the bottom, so there is something
 * to scroll past from the first minute. None of it is a signal post: nothing had happened at work yet.
 */
function morningBacklog(s: GameState): void {
  const n = randInt(s, ...T.morningBacklog)
  for (let i = 0; i < n; i++) {
    const def = regularDef(s)
    if (!def) continue
    const minute = DAY_START_MIN - 1 - rand(s) * T.morningBacklogMin
    addOldPost(s, { handle: fill(s, def.handle), name: fill(s, def.name), text: fill(s, def.text), category: def.category }, minute)
  }
  s.feed.posts.sort((a, b) => b.day - a.day || b.minute - a.minute)
}

function react(s: GameState, on: ReactionKind, slots?: Slots): void {
  const def = pickContent(s, REACTION_POSTS, [(p) => p.on === on])
  if (def) postContent(s, def, slots)
}

function headlinePost(s: GameState, trigger: 'fired' | 'won', category: RegularCategory): void {
  const h = pickHeadline(s, trigger)
  if (!h) return
  addPost(s, { handle: '@' + h.outlet.toLowerCase().replace(/[^a-z0-9]+/g, ''), name: h.outlet, text: h.text, category })
}

function onEvent(s: GameState, ev: GameEvent): void {
  switch (ev.type) {
    case 'tierUp': {
      if (ev.tier >= FINAL_TIER) return // the win has its own posts
      const def = pickPost(s, 'hype')
      if (def) postContent(s, def)
      return
    }
    case 'agentOffRails': {
      const p = T.offRailsPostChance[Math.min(ev.severity, T.offRailsPostChance.length - 1)] ?? 0
      if (chance(s, p * Math.min(1, s.mods.commitVisibility))) react(s, 'offRails', { title: ev.title })
      return
    }
    case 'heatStage': {
      if (ev.stage === 0) return
      const def = pickPost(s, 'snark')
      if (def) postContent(s, def)
      return
    }
    case 'ended':
      if (ev.kind === 'won') {
        react(s, 'won')
        headlinePost(s, 'won', 'hype')
      } else if (ev.kind === 'fired') {
        headlinePost(s, 'fired', 'snark')
      }
      return
    default:
      return onWorkEvent(s, ev)
  }
}

export const feedSystem: System = {
  id: 'feed',
  init(s) {
    s.feed = { posts: [], issues: [], unread: 0, nextPostIn: 5, nextIssueIn: T.firstIssueSec, seenContent: [], signaled: [], cocCloses: 0 }
  },

  onDayStart(s) {
    morningBacklog(s)
  },

  tick(s, dt) {
    s.feed.nextPostIn -= dt
    if (s.feed.nextPostIn <= 0) {
      // While the breach is on, the internet has a story: the signal posts stay a minority of the feed.
      s.feed.nextPostIn = randRange(s, ...(s.incident.active ? T.breachPostEverySec : T.postEverySec))
      regularPost(s)
    }
    pruneSignals(s)
    tickIssues(s, dt)
  },

  handle(s, a) {
    switch (a.type) {
      case 'feed/read':
        if (canUse(s, 'home')) s.feed.unread = 0
        return true
      case 'feed/closeIssue':
        closeIssue(s, a.issueId)
        return true
      case 'feed/fixIssue':
        fixIssue(s, a.issueId)
        return true
      default:
        return false
    }
  },

  onEvent,

  onDayEnd(s, summary) {
    const open = s.feed.issues.filter((i) => i.state === 'open').length
    if (open > 0) {
      const drag = Math.round(issueDrag(s) * 100)
      summary.notes.push({ label: `${open} open GitHub issue${open === 1 ? '' : 's'} distracting your agents (-${drag}% output)`, tone: 'bad' })
    }
  },
}
