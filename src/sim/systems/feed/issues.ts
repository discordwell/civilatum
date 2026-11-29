// GitHub issues on the public Civilatum repo. Open ones distract the agents; you close them by citing the Code
// of Conduct (instant, but closing a callout that way is itself news) or fix the real bugs out of your progress.
import type { GameState, Issue } from '../../types'
import { ISSUES, POSTS, REACTION_POSTS } from '../../../content/feed'
import { randRange } from '../../rng'
import { canUse, emit, newId, toast } from '../../util'
import { adjustHeat } from '../job'
import { loseProgress } from '../project'
import { fill, pickContent, pickWeighted } from './content'
import { postContent } from './posts'
import { FEED_TUNING as T } from './tuning'

const openIssues = (s: GameState) => s.feed.issues.filter((i) => i.state === 'open')

/** 0..0.3: share of agent output lost to open GitHub issues distracting the agents. */
export function issueDrag(s: GameState): number {
  return Math.min(T.issueDragMax, T.issueDragEach * openIssues(s).length)
}

export function tickIssues(s: GameState, dt: number): void {
  for (const i of s.feed.issues) if (i.state === 'open') i.ageSec += dt
  s.feed.nextIssueIn -= dt * s.mods.issueRate
  if (s.feed.nextIssueIn > 0) return
  s.feed.nextIssueIn = randRange(s, ...T.issueEverySec)
  if (openIssues(s).length < T.maxOpenIssues) openIssue(s)
}

function openIssue(s: GameState): void {
  const kind = issueKind(s)
  const def = pickContent(s, ISSUES, [(d) => d.kind === kind, () => true])
  if (!def) return
  const issue: Issue = {
    id: newId(s, 'issue'),
    contentId: def.id,
    title: fill(s, def.title),
    body: fill(s, def.body),
    kind: def.kind,
    state: 'open',
    closingComment: fill(s, def.closingComment),
    ageSec: 0,
  }
  s.feed.issues.unshift(issue)
  emit(s, { type: 'issueOpened', issueId: issue.id })
  if (issue.kind === 'callout') toast(s, `New issue on your repo: "${issue.title}"`, 'bad', 'home')
}

/** Callouts get likelier as the heat climbs and once the breach is public. */
function issueKind(s: GameState): Issue['kind'] {
  const w = { ...T.issueKinds }
  w.callout += T.calloutPerHeatStage * s.job.heatStage + (s.incident.publicKnown ? T.calloutIfPublic : 0)
  return pickWeighted(s, Object.entries(w) as [Issue['kind'], number][])
}

/** feed/closeIssue: cite the Code of Conduct. Instant; a closed callout adds heat and the internet notices. */
export function closeIssue(s: GameState, issueId: string): void {
  const issue = usableIssue(s, issueId)
  if (!issue) return
  issue.state = 'closed-coc'
  emit(s, { type: 'issueClosed', issueId, how: 'coc' })
  if (issue.kind === 'callout') {
    s.feed.cocCloses += 1
    adjustHeat(s, T.cocCalloutHeat, 'Closed a callout citing the Code of Conduct')
    const reaction = pickContent(s, POSTS, [(p) => p.gate === 'coc' && (p.minTier ?? 0) <= s.project.tier])
    if (reaction) postContent(s, reaction)
    toast(s, 'Closed, citing the Code of Conduct. People are screenshotting it.', 'bad', 'home')
  }
  prune(s)
}

/** feed/fixIssue: a real bug costs progress to fix and earns a little hype. */
export function fixIssue(s: GameState, issueId: string): void {
  const issue = usableIssue(s, issueId)
  if (!issue || issue.kind !== 'real-bug') return
  if (s.project.progress < T.fixCost) {
    toast(s, `A real fix takes ${T.fixCost} units of progress. You have ${Math.floor(s.project.progress)}.`, 'info', 'home')
    return
  }
  loseProgress(s, T.fixCost)
  issue.state = 'fixed'
  emit(s, { type: 'issueClosed', issueId, how: 'fixed' })
  const reaction = pickContent(s, REACTION_POSTS, [(p) => p.on === 'fix'])
  if (reaction) postContent(s, reaction)
  prune(s)
}

function usableIssue(s: GameState, issueId: string): Issue | null {
  if (!canUse(s, 'home')) return null
  return s.feed.issues.find((i) => i.id === issueId && i.state === 'open') ?? null
}

/** Keep every open issue and only the most recently closed ones. */
function prune(s: GameState): void {
  let closed = 0
  s.feed.issues = s.feed.issues.filter((i) => i.state === 'open' || closed++ < T.keepClosedIssues)
}
