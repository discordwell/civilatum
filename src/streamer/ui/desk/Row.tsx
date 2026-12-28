// The work row under the stream: three places for what is not on it. A terminal is a card, a game a dimmed still picture,
// the mail a closed envelope; with more things than places the games and the mail share one, and with three terminals they
// fold into small squares. The mail opens here as a letter, one at a time.
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { MOUSE_FEATURES, TIERS } from '../../builds'
import { dayOne } from '../../sim/dayOne'
import { TOTAL_POINTS, publishable, unstamped } from '../../sim/systems/build'
import { AUDIENCE } from '../../sim/systems/audience'
import { isGamePane, letterOpen, rowOf } from '../../sim/systems/desk'
import type { PaneId, TermId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { fmtMoney } from '../format'
import { asking, leaving, loudOf } from '../live/loud'
import { paneTitle } from '../panes'
import { waitingInvite } from '../windows/call/invite'
import { InviteCard } from '../windows/call/InviteCard'
import { Letter } from '../windows/inbox/Letter'
import { defOf, fill } from '../windows/inbox/mailText'
import { waitingList } from '../windows/inbox/open'
import { TermCard } from '../windows/terminal/card'
import { Num } from './AltKeys'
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
  if (pane === 'deadwatch') return s.audience.excitement.level >= AUDIENCE.exciteMissed && s.clock.day > 1 ? <small>Chat misses it</small> : null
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
    return m && m.vars.pay > 0 ? <small>{fmtMoney(m.vars.pay)}</small> : null
  }
  return null
}

const nameOf = (s: GameState, pane: PaneId): string => {
  const m = pane === 'inbox' ? waitingList(s)[0] : undefined
  return m ? fill(defOf(m).subject, m) : paneTitle(pane, s).title
}

function Tile({ s, pane, onLift, square }: TileProps) {
  const pic = stillOf(pane, s)
  const saves = pane === 'deadwatch' && leaving(s) !== null
  return (
    <div
      className={`sm-tile${pane === 'inbox' ? ' mail' : ''}${square ? ' square' : ''}${saves ? ' saves' : ''}`}
      data-pane={pane}
      data-row={pane}
      title={square ? nameOf(s, pane) : undefined}
      onPointerDown={(e) => onLift(e, pane)}
    >
      {pane === 'inbox' ? <i className="flap" /> : pic && <img className="pic" src={pic} alt="" draggable={false} />}
      {!square && (
        <span className="in">
          <b>{nameOf(s, pane)}</b>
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

export function Row({ s, onLift, lead }: { s: GameState; onLift: Lift; lead?: ReactNode }) {
  // No mail comes on day 1.
  const row = rowOf(s.desk).filter((p) => p !== 'inbox' || !dayOne(s))
  const loud = loudOf(s)
  const item = (p: PaneId) => <Item key={p} s={s} pane={p} loud={loud} onLift={onLift} />
  if (letterOpen(s.desk))
    return (
      <section className="sm-row-work open" data-work-row>
        <Beside s={s} row={row} loud={loud} onLift={onLift} />
        <Letter s={s} />
      </section>
    )
  // A guest at the door has a place of their own, as a terminal has.
  const card = (p: PaneId): boolean => p.startsWith('term:') || (p === 'inbox' && waitingInvite(s) !== null)
  const cards = row.filter(card)
  const rest = row.filter((p) => !card(p))
  if (cards.length >= PLACES)
    return (
      <section className="sm-row-work" data-work-row>
        {cards.map(item)}
        <Squares s={s} panes={rest} loud={loud} onLift={onLift} />
      </section>
    )
  return (
    <section className="sm-row-work" data-work-row>
      {lead}
      {cards.map(item)}
      {spread(rest, PLACES - cards.length - (lead ? 1 : 0)).map((group) =>
        group.length === 1 ? (
          item(group[0]!)
        ) : (
          <div key={group.join()} className={`sm-stack${group.length > 3 ? ' two' : ''}`}>
            {group.map(item)}
          </div>
        ),
      )}
    </section>
  )
}
