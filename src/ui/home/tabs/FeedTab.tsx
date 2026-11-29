// The Feed on the home laptop: the internet talking about you, and the public GitHub issues on Civilatum.
// (user, 2026-11-27) The feed takes over the home laptop's whole screen: a microblog timeline you scroll and read,
// the issues beside it, and your screenshot button. It is noise with signal in it: posts about a live work
// emergency look like every other post unless keyword alerts tagged them (see feedModel.ts). It also fits a
// smaller box (narrower layouts drop the side rail, then stack the issues under the timeline).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { DEV_HANDLE } from '../../../content/tiers'
import { SIM_MIN_PER_SEC } from '../../../sim/types'
import type { GameState, Issue, Post } from '../../../sim/types'
import { issueDrag } from '../../../sim/systems/feed'
import { canUse } from '../../../sim/util'
import { sfx } from '../../audio'
import { Button, Kbd, WorldScope, cx } from '../../kit'
import { act, useGame } from '../../store'
import {
  FIX_COST,
  ISSUE_LABEL,
  alerts,
  avatarHue,
  fmtAge,
  fmtCount,
  fmtStamp,
  initials,
  issueNumber,
  jobTag,
  lastReadId,
  postAgeMin,
  screenshotState,
  sortedIssues,
  timeline,
} from './feedModel'
import './FeedTab.css'

const click = (fn: () => void) => () => {
  sfx('click', 'home')
  fn()
}

/** `toasts`: the home laptop's toasts, drawn in the rail's free space so they never cover a post or an issue. */
export function FeedTab({ toasts }: { toasts?: ReactNode }) {
  const s = useGame()
  // In front of you: the feed is the home tab and your eyes are on the home laptop, not mid-swivel or paused.
  const inFront = s.player.homeTab === 'feed' && canUse(s, 'home')
  const mark = useReadingMark(s, inFront)
  const scroll = useRef<HTMLDivElement>(null)
  const arrivals = useArrivals(s)
  const above = usePostsAbove(scroll, arrivals.latest)

  const items = timeline(s)
  const unreadIds = new Set(mark.unreadIds)

  return (
    <WorldScope world="dev" fill className="ft-root">
      <div className="ft">
        <Rail s={s} toasts={toasts} />
        <section className="ft-timeline" aria-label="Timeline">
          <header className="ft-tl-head">
            <b>Timeline</b>
            {unreadIds.size > 0 && <span className="ft-tl-new">{unreadIds.size} new since you last looked</span>}
            <AlertsChip s={s} />
          </header>
          <div className="ft-scroll" ref={scroll}>
            {above > 0 && (
              <button
                type="button"
                className="ft-above"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => scroll.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                ↑ {above} new post{above === 1 ? '' : 's'}
              </button>
            )}
            {items.length === 0 && <div className="ft-empty">Nobody is posting about you. Yet.</div>}
            <ol className="ft-posts">
              {items.map(({ post, pinned }) => (
                <PostItem
                  key={post.id}
                  s={s}
                  p={post}
                  pinned={pinned}
                  arrived={arrivals.live.includes(post.id)}
                  unseen={unreadIds.has(post.id)}
                  marker={post.id === mark.marker}
                />
              ))}
            </ol>
            {items.length > 0 && <div className="ft-end">You have reached the end. The rest scrolled into the void.</div>}
          </div>
        </section>
        <Issues s={s} />
      </div>
    </WorldScope>
  )
}

// ---------- the side rail: your account, the screenshot, the alerts ----------

function Rail({ s, toasts }: { s: GameState; toasts?: ReactNode }) {
  const shot = screenshotState(s)
  return (
    <aside className="ft-rail" aria-label="Your account">
      <div className="ft-me">
        <span className="ft-av ft-av-me" aria-hidden="true">
          C
        </span>
        <div className="ft-me-name">
          <b>{DEV_HANDLE.name}</b>
          <span>{DEV_HANDLE.handle}</span>
        </div>
        <div className="ft-me-stats">
          <span>
            <b>{fmtCount(s.project.wishlists)}</b> wishlists
          </span>
        </div>
      </div>

      <div className={cx('ft-shot', shot.kind === 'can' && 'ft-shot-can')}>
        <div className="ft-shot-frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <p className="ft-shot-text">
          {shot.kind === 'can' && (
            <>
              Civilatum reached <b>{shot.name}</b>. Show it off: <b className="ft-good">+{shot.wishlists} wishlists</b>,{' '}
              <b className="ft-warn">+{shot.heat} heat</b>.
            </>
          )}
          {shot.kind === 'posted' && (
            <>Posted. {shot.next ? <>Reach <b>{shot.next}</b> for the next screenshot.</> : 'Nothing left to show off.'}</>
          )}
          {shot.kind === 'nothing' && <>Nothing worth a screenshot yet. Get Civilatum to its next tier first.</>}
        </p>
        <Button
          variant="primary"
          block
          disabled={shot.kind !== 'can'}
          onClick={click(() => act({ type: 'feed/postScreenshot' }))}
        >
          Post a screenshot
        </Button>
      </div>

      <AlertsBox s={s} />
      {toasts && <div className="ft-toasts">{toasts}</div>}
    </aside>
  )
}

/** The keyword alerts in plain words: the share of posts about your job that get a tag. */
function AlertsBox({ s }: { s: GameState }) {
  const a = alerts(s)
  return (
    <div className={cx('ft-alerts', `ft-alerts-${a.level}`)}>
      <b>Keyword alerts</b>
      {a.level === 'off' && <p>None. Nothing here is flagged for you: read everything.</p>}
      {a.level === 'some' && <p>About {a.pct}% of posts about a live work emergency get a tag. The rest look like everything else.</p>}
      {a.level === 'all' && <p>Every post about a live work emergency gets a tag.</p>}
      {a.level !== 'all' && a.next && (
        <small>
          Research <b>{a.next.name}</b> to tag more.
        </small>
      )}
    </div>
  )
}

/** The same, short, for the timeline header when the rail is hidden. */
function AlertsChip({ s }: { s: GameState }) {
  const a = alerts(s)
  return (
    <span className="ft-alerts-chip" title="Keyword alerts: the share of posts about a live work emergency that get a tag. Research raises it.">
      {a.level === 'off' ? 'no keyword alerts: read everything' : a.level === 'some' ? `keyword alerts: ${a.pct}% of job posts tagged` : 'keyword alerts: every job post tagged'}
    </span>
  )
}

// ---------- posts ----------

export function PostItem({ s, p, pinned, arrived, unseen, marker }: { s: GameState; p: Post; pinned: boolean; arrived: boolean; unseen: boolean; marker: boolean }) {
  const age = postAgeMin(s, p)
  const tag = jobTag(p)
  return (
    <li className={cx('ft-item', arrived && 'ft-arrive')}>
      {marker && (
        <div className="ft-marker" role="separator">
          <span>you stopped reading here</span>
        </div>
      )}
      <div className="ft-item-in">
        <article className={cx('ft-post', tag && 'ft-tagged', pinned && 'ft-pinned')} aria-label={`${p.name}, ${fmtAge(age)}`}>
          <span className="ft-av" style={{ '--hue': avatarHue(p.handle) } as CSSProperties} aria-hidden="true">
            {initials(p.name)}
          </span>
          <div className="ft-post-body">
            {tag && (
              <div className="ft-tagline">
                {pinned && <span className="ft-pin">pinned</span>}
                <span className="ft-tag">{tag}</span>
                {pinned && (
                  <Button size="sm" variant="warn" className="ft-look" onClick={click(() => act({ type: 'player/look', view: 'work' }))}>
                    <Kbd k="ArrowLeft" size="sm" /> check work
                  </Button>
                )}
              </div>
            )}
            <div className="ft-post-head">
              <b>{p.name}</b>
              <span className="ft-handle">{p.handle}</span>
              <span className="ft-age" title={fmtStamp(p)}>
                {fmtAge(age)}
              </span>
              {unseen && <i className="ft-dot" aria-label="new" />}
            </div>
            <p className="ft-text">{p.text}</p>
            <div className="ft-post-foot" aria-hidden="true">
              <span className="ft-act ft-act-reply" />
              <span className="ft-act ft-act-boost" />
              <span className="ft-likes">
                <span className="ft-act ft-act-like" />
                {fmtCount(p.likes)}
              </span>
            </div>
          </div>
        </article>
      </div>
    </li>
  )
}

/**
 * Where you stopped reading, and the posts that were new to you, taken each time the feed comes in front of you
 * (just before it is marked read), so the marker stays put while new posts land above it. feed/read fires whenever
 * the feed is in front and something is unread.
 */
function useReadingMark(s: GameState, inFront: boolean): { marker: string | null; unreadIds: string[] } {
  const take = () => ({ marker: lastReadId(s), unreadIds: s.feed.posts.slice(0, Math.max(0, s.feed.unread)).map((p) => p.id) })
  const [mark, setMark] = useState(take)
  const wasInFront = useRef(false)
  const unread = s.feed.unread
  useEffect(() => {
    if (inFront && !wasInFront.current) setMark(take())
    wasInFront.current = inFront
    if (inFront && unread > 0) act({ type: 'feed/read' })
    // take() reads the live state at the moment the feed comes in front.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inFront, unread])
  return mark
}

/** Posts that arrive while the feed is open slide in (`live`, for a moment); `latest` counts arrivals. */
function useArrivals(s: GameState): { live: string[]; latest: number } {
  const known = useRef<Set<string> | null>(null)
  const [live, setLive] = useState<string[]>([])
  const [latest, setLatest] = useState(0)
  const timers = useRef(new Set<number>())
  const ids = s.feed.posts.map((p) => p.id)
  const key = ids.join(',')

  useEffect(() => {
    if (known.current === null) {
      known.current = new Set(ids)
      return
    }
    const seen = known.current
    const added = ids.filter((id) => !seen.has(id))
    for (const id of added) seen.add(id)
    if (added.length === 0) return
    setLive((f) => [...f, ...added])
    setLatest((n) => n + added.length)
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      setLive((f) => f.filter((id) => !added.includes(id)))
    }, 1200)
    timers.current.add(t)
    // `key` stands for the post ids.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    const t = timers.current
    return () => {
      for (const id of t) window.clearTimeout(id)
    }
  }, [])
  return { live, latest }
}

/** How many posts landed above you while you were scrolled down reading. Back at the top, it resets. */
function usePostsAbove(scroll: RefObject<HTMLDivElement>, latest: number): number {
  const [above, setAbove] = useState(0)
  const base = useRef(latest) // arrivals already counted as seen
  const now = useRef(latest)
  now.current = latest
  useLayoutEffect(() => {
    const el = scroll.current
    if (!el) return
    if (el.scrollTop > TOP_PX) setAbove(latest - base.current)
    else base.current = latest
  }, [latest, scroll])
  useEffect(() => {
    const el = scroll.current
    if (!el) return
    const onScroll = () => {
      if (el.scrollTop > TOP_PX) return
      base.current = now.current
      setAbove(0)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [scroll])
  return above
}
const TOP_PX = 24

// ---------- GitHub issues ----------

function Issues({ s }: { s: GameState }) {
  const issues = sortedIssues(s.feed.issues)
  const open = issues.filter((i) => i.state === 'open').length
  const closed = issues.length - open
  const drag = Math.round(issueDrag(s) * 1000) / 10 // one decimal: each open issue costs 2.5%
  return (
    <section className="ft-issues" aria-label="GitHub issues">
      <header className="ft-gh-head">
        <span className="ft-repo">
          civilatum / <b>civilatum</b>
        </span>
        <span className="ft-gh-counts">
          <span>
            <i className="ft-ico ft-ico-open" aria-hidden="true" />
            {open} Open
          </span>
          <span>
            <i className="ft-ico ft-ico-closed" aria-hidden="true" />
            {closed} Closed
          </span>
        </span>
      </header>
      {drag > 0 && (
        <div className="ft-drag">
          Your agents read every open issue: <b>−{drag}% output</b>
        </div>
      )}
      <ul className="ft-issue-list">
        {issues.length === 0 && <li className="ft-gh-empty">No issues. The internet is busy with someone else.</li>}
        {issues.map((i) => (
          <IssueRow key={i.id} s={s} issue={i} />
        ))}
      </ul>
    </section>
  )
}

function IssueRow({ s, issue }: { s: GameState; issue: Issue }) {
  const n = issueNumber(issue)
  const isOpen = issue.state === 'open'
  const age = fmtAge(issue.ageSec * SIM_MIN_PER_SEC)
  const canFix = s.project.progress >= FIX_COST
  return (
    <li className={cx('ft-issue', !isOpen && 'ft-issue-closed', issue.kind === 'callout' && isOpen && 'ft-issue-callout')}>
      <i className={cx('ft-ico', isOpen ? 'ft-ico-open' : issue.state === 'fixed' ? 'ft-ico-fixed' : 'ft-ico-closed')} aria-label={isOpen ? 'Open' : 'Closed'} />
      <div className="ft-issue-body">
        <div className="ft-issue-title">
          {issue.title} <span className={cx('ft-label', `ft-label-${issue.kind}`)}>{ISSUE_LABEL[issue.kind]}</span>
        </div>
        <div className="ft-issue-meta">
          #{n} {isOpen ? `opened ${age === 'now' ? 'just now' : `${age} ago`}` : issue.state === 'fixed' ? 'fixed' : 'closed as not planned'}
        </div>
        {isOpen ? (
          <>
            <p className="ft-issue-text">{issue.body}</p>
            <div className="ft-issue-acts">
              <button type="button" className="ft-gh-btn" onMouseDown={(e) => e.preventDefault()} onClick={click(() => act({ type: 'feed/closeIssue', issueId: issue.id }))}>
                Close (Code of Conduct)
              </button>
              {issue.kind === 'callout' && <span className="ft-heat">closing a callout is news: +heat</span>}
              {issue.kind === 'real-bug' && (
                <button
                  type="button"
                  className="ft-gh-btn ft-gh-green"
                  aria-disabled={!canFix}
                  title={canFix ? `Spend ${FIX_COST} progress to fix it` : `A real fix takes ${FIX_COST} progress. You have ${Math.floor(s.project.progress)}.`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (!canFix) return sfx('deny', 'home')
                    sfx('click', 'home')
                    act({ type: 'feed/fixIssue', issueId: issue.id })
                  }}
                >
                  Fix <small>−{FIX_COST} progress</small>
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="ft-cmt">
            <b>you</b> {issue.state === 'fixed' ? 'fixed this' : 'closed this as not planned'}: “{issue.closingComment}”
          </div>
        )}
      </div>
    </li>
  )
}

