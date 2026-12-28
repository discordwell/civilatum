// The work row under the stream: three places for what is not on it. A terminal is a card, a game a dimmed still picture,
// the mail a closed envelope; with more things than places the games and the mail share one, and with three terminals they
// fold into small squares. The mail opens here as a letter, one at a time. A tall window has room for more lines of places.
import { useEffect } from 'react'
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { MOUSE_FEATURES, TIERS } from '../../builds'
import { INBOX_TEXT } from '../../content/mail'
import { dayOne } from '../../sim/dayOne'
import { TOTAL_POINTS, publishable, unstamped } from '../../sim/systems/build'
import { AUDIENCE } from '../../sim/systems/audience'
import { isGamePane, letterOpen, rowOf } from '../../sim/systems/desk'
import type { PaneId, TermId } from '../../sim/systems/desk/types'
import { breaksDeal } from '../../sim/systems/inbox'
import type { GameState } from '../../sim/types'
import { asking, leaving, loudOf } from '../live/loud'
import { paneTitle } from '../panes'
import { act, getState } from '../store'
import { waitingInvite } from '../windows/call/invite'
import { InviteCard } from '../windows/call/InviteCard'
import { Letter } from '../windows/inbox/Letter'
import { headline } from '../windows/inbox/mailText'
import { openWaiting, waitingList } from '../windows/inbox/open'
import { TermCard } from '../windows/terminal/card'
import { Num } from './AltKeys'
import { useGrid } from './grid'
import { stillOf } from './stills'

export type Lift = (e: PointerEvent, pane: PaneId) => void

interface TileProps {
  s: GameState
  pane: PaneId
  onLift: Lift
  square?: boolean
}

/** What a tile says at its foot, right: what the thing has for you. */
function Note({ s, pane }: { s: GameState; pane: PaneId }): ReactNode {
  if (pane === 'deadwatch')
    return s.audience.excitement.level >= AUDIENCE.exciteMissed && s.clock.day > 1 && !breaksDeal(s, pane) ? <small>Chat misses it</small> : null
  if (pane === 'roblox') {
    if (publishable(s)) return <small className="good">Ship it</small>
    const b = s.build
    const next = TIERS[b.tier + 1]
    // What is left of the published game: its points first, and from its last builds on the stamps.
    const all = MOUSE_FEATURES.length
    const stamped = all - unstamped(s).length
    const unseen = b.tier > 0 && !b.played.includes(b.tier)
    return (
      <>
        {unseen && <em>NEW</em>}
        {(stamped > 0 || b.tier >= TIERS.length - 2) && <small title={`${stamped} of ${all} features have a clean playtest`}>{`✓ ${stamped}/${all}`}</small>}
        {next && !unseen && (
          <i
            className="sm-made"
            style={{ '--f': (b.points / TOTAL_POINTS).toFixed(3) } as CSSProperties}
            title={`${Math.floor((100 * b.points) / TOTAL_POINTS)}% built. Next: ${next.title}`}
          />
        )}
      </>
    )
  }
  if (pane === 'inbox') {
    const m = waitingList(s)[0]
    const pays = m && headline(m).pays
    return pays ? <small>{pays}</small> : null
  }
  return null
}

const nameOf = (s: GameState, pane: PaneId): string => {
  const m = pane === 'inbox' ? waitingList(s)[0] : undefined
  return m ? headline(m).subject : paneTitle(pane, s).title
}

/** The mail opened with nothing in it. */
function Empty() {
  const [zero, joke] = INBOX_TEXT.empty.split(/(?<=\.) /)
  return (
    <>
      {zero} <i>{joke}</i>
    </>
  )
}

function Tile({ s, pane, onLift, square }: TileProps) {
  const pic = stillOf(pane, s)
  const saves = pane === 'deadwatch' && leaving(s) !== null
  const focused = s.desk.focus === pane
  return (
    <div
      className={`sm-tile${pane === 'inbox' ? ' mail' : ''}${square ? ' square' : ''}${saves ? ' saves' : ''}${focused ? ' focus' : ''}`}
      data-pane={pane}
      data-row={pane}
      title={square ? nameOf(s, pane) : undefined}
      onPointerDown={(e) => onLift(e, pane)}
    >
      {pane === 'inbox' ? <i className="flap" /> : pic && <img className="pic" src={pic} alt="" draggable={false} />}
      {!square && (
        <span className="in">
          <b>{focused && waitingList(s).length === 0 ? <Empty /> : nameOf(s, pane)}</b>
          <Note s={s} pane={pane} />
        </span>
      )}
      <Num pane={pane} small={square} />
    </div>
  )
}

function Item({ s, pane, loud, onLift }: { s: GameState; pane: PaneId; loud: PaneId | null; onLift: Lift }) {
  if (pane.startsWith('term:')) return <TermCard s={s} pane={pane as TermId} loud={loud === pane} onLift={onLift} />
  if (pane === 'inbox' && waitingInvite(s)) return <InviteCard s={s} loud={loud === 'inbox'} />
  return <Tile s={s} pane={pane} onLift={onLift} />
}

/** `list` over `places` places, in order: the later places take more. */
function spread(list: PaneId[], places: number): PaneId[][] {
  const out: PaneId[][] = []
  let at = 0
  for (let i = 0; i < places && at < list.length; i++) {
    const n = Math.floor((list.length - at) / (places - i))
    out.push(list.slice(at, at + Math.max(1, n)))
    at += Math.max(1, n)
  }
  return out
}

const PLACES = 3

/** What has no place of its own, as small squares in columns of three. */
function Squares({ s, panes, loud, onLift }: { s: GameState; panes: PaneId[]; loud: PaneId | null; onLift: Lift }) {
  if (panes.length === 0) return null
  return (
    <div className="sm-squares" style={{ '--n': Math.ceil(panes.length / 3) } as CSSProperties}>
      {panes.map((p) =>
        p.startsWith('term:') ? (
          <TermCard key={p} s={s} pane={p as TermId} loud={loud === p} size="square" onLift={onLift} />
        ) : (
          <Tile key={p} s={s} pane={p} square onLift={onLift} />
        ),
      )}
    </div>
  )
}

/** The mail is open and the rest shares the place beside it. What asks there is whole, with its answers. */
function Beside({ s, row, loud, onLift }: { s: GameState; row: PaneId[]; loud: PaneId | null; onLift: Lift }) {
  const terms = row.filter((p) => p.startsWith('term:'))
  const games = row.filter(isGamePane)
  const asks = asking(s).find((a) => terms.includes(a.pane))?.pane
  if (asks)
    return (
      <div className="sm-beside">
        <Item s={s} pane={asks} loud={loud} onLift={onLift} />
        <Squares s={s} panes={[...terms, ...games].filter((p) => p !== asks)} loud={loud} onLift={onLift} />
      </div>
    )
  const all = terms.length + games.length
  if (all === 0) return null
  return (
    <div className={`sm-stack${all > 2 ? ' two' : ''}`}>
      {terms.map((p) => (
        <TermCard key={p} s={s} pane={p as TermId} loud={loud === p} size="small" onLift={onLift} />
      ))}
      {all > 4 ? (
        <div className="sm-strip">
          {games.map((p) => (
            <Tile key={p} s={s} pane={p} square onLift={onLift} />
          ))}
        </div>
      ) : (
        games.map((p) => <Tile key={p} s={s} pane={p} onLift={onLift} />)
      )}
    </div>
  )
}

/** The mail is open and there is one to read. With none the envelope says so, and the first to come opens. */
function useLetter(s: GameState): boolean {
  const open = letterOpen(s.desk)
  const read = open && s.inbox.mail.some((m) => m.id === s.inbox.open)
  const waits = waitingList(s).length > 0
  useEffect(() => {
    if (open && !read && waits) openWaiting(getState()).forEach(act)
  }, [open, read, waits])
  return read
}

export function Row({ s, onLift, lead }: { s: GameState; onLift: Lift; lead?: ReactNode }) {
  const g = useGrid()
  const letter = useLetter(s)
  // No mail comes on day 1.
  const row = rowOf(s.desk).filter((p) => p !== 'inbox' || !dayOne(s))
  const loud = loudOf(s)
  const item = (p: PaneId) => <Item key={p} s={s} pane={p} loud={loud} onLift={onLift} />
  if (letter && g.lines === 1)
    return (
      <section className="sm-row-work open" data-work-row>
        <Beside s={s} row={row} loud={loud} onLift={onLift} />
        <Letter s={s} />
      </section>
    )
  // In a tall window the open mail has the last line to itself.
  const lines = letter ? g.lines - 1 : g.lines
  const others = letter ? row.filter((p) => p !== 'inbox') : row
  const places = PLACES * lines
  // A guest at the door has a place of their own, as a terminal has.
  const card = (p: PaneId): boolean => p.startsWith('term:') || (p === 'inbox' && waitingInvite(s) !== null)
  const cards = others.filter(card)
  const rest = others.filter((p) => !card(p))
  const full = cards.length >= places
  const groups = full ? [] : spread(rest, places - cards.length - (lead ? 1 : 0))
  const count = cards.length + groups.length + (lead ? 1 : 0)
  const cols = Math.max(1, Math.ceil(count / lines))
  const used = Math.ceil(count / cols)
  const tall = g.lines > 1 && {
    '--cols': cols,
    '--last': cols * used - count + 1,
    '--line': `${(g.row + g.gap) / (used + (letter ? 1 : 0)) - g.gap}px`,
  }
  const inPlaces = (
    <>
      {lead}
      {cards.map(item)}
      {groups.map((group) =>
        group.length === 1 ? (
          item(group[0]!)
        ) : (
          <div key={group.join()} className={`sm-stack${group.length > 3 ? ' two' : ''}`}>
            {group.map(item)}
          </div>
        ),
      )}
      {full && <Squares s={s} panes={rest} loud={loud} onLift={onLift} />}
    </>
  )
  return (
    <section className={`sm-row-work${tall ? ' tall' : ''}`} style={(tall || undefined) as CSSProperties} data-work-row>
      {full && letter ? <div className="sm-line">{inPlaces}</div> : inPlaces}
      {letter && <Letter s={s} />}
    </section>
  )
}
