// The work row under the stream: three places for what is not on it. A terminal is a card, a game a dimmed still picture,
// the mail a closed envelope; with more things than places the games and the mail share one, and with three terminals they
// fold into small squares. The mail opens here as a letter, one at a time. A new build of your game has a place of its own,
// with its title on it, until you open it. A tall window has room for more lines of places.
import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties, PointerEvent, ReactNode, RefObject } from 'react'
import { TIERS } from '../../builds'
import type { TapeOn } from '../../content/allowed'
import { TitleCard, still } from '../../builds/titles'
import { afterwards } from '../../sim/afterwards'
import { dayOne } from '../../sim/dayOne'
import { termOf } from '../../sim/systems/agents'
import { publishable, unopened } from '../../sim/systems/build'
import { AUDIENCE } from '../../sim/systems/audience'
import { isGamePane, letterOpen, rowOf } from '../../sim/systems/desk'
import type { PaneId, TermId } from '../../sim/systems/desk/types'
import { breaksDeal } from '../../sim/systems/inbox'
import type { GameState } from '../../sim/types'
import { asking, leaving, loudOf } from '../live/loud'
import { keyCap } from '../KeyCap'
import { paneTitle } from '../panes'
import { waitingInvite } from '../windows/call/invite'
import { InviteCard } from '../windows/call/InviteCard'
import { Envelope } from '../windows/inbox/Envelope'
import { Letter } from '../windows/inbox/Letter'
import { ahead } from '../windows/roblox/result'
import { ShopCard } from '../windows/shop/card'
import { TermCard } from '../windows/terminal/card'
import { ChairCard } from '../windows/terminal/DeckChair'
import { Num } from './AltKeys'
import { Tape } from './Tape'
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
  if (pane !== 'roblox') return null
  if (afterwards(s)) return s.build.playtest ? <small>Paused</small> : null
  if (unopened(s)) return <em>NEW</em>
  if (s.build.playtest) return <small>Paused</small> // it waits where he left it (ui/save.ts begunDrive)
  return publishable(s) ? <small className="good">Ship it</small> : null
}

/** Under your game's name: how far the next build is, or what is left to test. */
function Ahead({ s }: { s: GameState }) {
  const far = afterwards(s) ? null : ahead(s, 2)
  return (
    far && (
      <span className="far">
        <span>{far.text}</span>
        {far.share !== null && <i className="sm-made" style={{ '--f': far.share.toFixed(3) } as CSSProperties} />}
      </span>
    )
  )
}

function Tile({ s, pane, onLift, square }: TileProps) {
  const pic = stillOf(pane, s)
  const saves = pane === 'deadwatch' && leaving(s) !== null
  const fresh = pane === 'roblox' && unopened(s)
  return (
    <div
      className={`sm-tile${pane === 'inbox' ? ' mail' : ''}${square ? ' square' : ''}${saves ? ' saves' : ''}${fresh ? ' fresh' : ''}`}
      data-pane={pane}
      data-row={pane}
      title={square ? paneTitle(pane, s).title : undefined}
      onPointerDown={(e) => onLift(e, pane)}
    >
      {pane === 'inbox' ? <Envelope s={s} square={square} /> : pic && <img className="pic" src={pic} alt="" draggable={false} />}
      {!square && pane !== 'inbox' && (
        <span className="in">
          <b>{paneTitle(pane, s).title}</b>
          {/* His first other game: the mouse may be in Deadwatch's hands, so its key is there without Alt. */}
          {dayOne(s) && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
          <Note s={s} pane={pane} />
          {pane === 'roblox' && <Ahead s={s} />}
        </span>
      )}
      {pane !== 'facecam' && pane !== 'chat' && !pane.startsWith('term:') && <Tape s={s} on={pane as TapeOn} />}
      <Num pane={pane} small={square} />
    </div>
  )
}

/** A new build of his game that he has not opened: its title, in a frame that asks. */
function NewTile({ s, loud, onLift }: { s: GameState; loud: boolean; onLift: Lift }) {
  const { build } = TIERS[s.build.tier]!
  if (build === 'baseplate') return null
  return (
    <div className={`sm-tile fresh${loud ? ' loud' : ''}`} data-pane="roblox" data-row="roblox" onPointerDown={(e) => onLift(e, 'roblox')}>
      <div className="pic">
        <TitleCard build={build} at={still} bugs={s.build.today.deleted ?? 0} />
      </div>
      <span className="tag">
        <b>NEW</b>
        <kbd className="sm-cap">{keyCap('roblox')}</kbd>
      </span>
      <Num pane="roblox" />
    </div>
  )
}

function Item({ s, pane, loud, onLift }: { s: GameState; pane: PaneId; loud: PaneId | null; onLift: Lift }) {
  if (pane.startsWith('term:') && afterwards(s)) return <ChairCard s={s} pane={pane as TermId} onLift={onLift} />
  if (pane === 'shop') return <ShopCard s={s} onLift={onLift} />
  if (pane.startsWith('term:')) return <TermCard s={s} pane={pane as TermId} loud={loud === pane} onLift={onLift} />
  if (pane === 'inbox' && waitingInvite(s)) return <InviteCard s={s} loud={loud === 'inbox'} />
  if (pane === 'roblox' && unopened(s)) return <NewTile s={s} loud={loud === 'roblox'} onLift={onLift} />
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
        p.startsWith('term:') && afterwards(s) ? (
          <ChairCard key={p} s={s} pane={p as TermId} small onLift={onLift} />
        ) : p.startsWith('term:') ? (
          <TermCard key={p} s={s} pane={p as TermId} loud={loud === p} size="square" onLift={onLift} />
        ) : (
          <Tile key={p} s={s} pane={p} square onLift={onLift} />
        ),
      )}
    </div>
  )
}

/** The mail is open and the rest shares the place beside it. What asks there is whole, with its answers, and so is a crash. */
function Beside({ s, row, loud, onLift }: { s: GameState; row: PaneId[]; loud: PaneId | null; onLift: Lift }) {
  const terms = row.filter((p) => p.startsWith('term:'))
  const games = row.filter(isGamePane)
  const asks = asking(s).find((a) => terms.includes(a.pane))?.pane ?? terms.find((p) => termOf(s, Number(p.slice(5)))?.scene)
  if (asks)
    return (
      <div className="sm-beside">
        <Item s={s} pane={asks} loud={loud} onLift={onLift} />
        <Squares s={s} panes={[...terms, ...games].filter((p) => p !== asks)} loud={loud} onLift={onLift} />
      </div>
    )
  if (afterwards(s))
    return (
      <div className="sm-stack two">
        {terms.map((p) => (
          <ChairCard key={p} s={s} pane={p as TermId} small onLift={onLift} />
        ))}
        {games.map((p) => (
          <Tile key={p} s={s} pane={p} square onLift={onLift} />
        ))}
        {row.includes('shop') && <ShopCard s={s} small onLift={onLift} />}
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

/** A hand is on its way for about so long, in ms. */
const ON_ITS_WAY = 350
/**
 * The places shift when a guest comes to the door, a letter opens or a build comes: a press that lands just after it means what stood there before. (A newcomer
 * hit the wrong window twice, 2026-12-29.) `key` says how they stand.
 */
function useAim(row: RefObject<HTMLElement | null>, key: string, onLift: Lift): Lift {
  const now = useRef(new Map<PaneId, DOMRect>())
  const before = useRef({ places: now.current, at: -ON_ITS_WAY })
  useLayoutEffect(() => {
    before.current = { places: now.current, at: performance.now() }
    now.current = new Map([...(row.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [])].map((el) => [el.dataset.row as PaneId, el.getBoundingClientRect()]))
  }, [key])
  return (e, pane) => {
    const { places, at } = before.current
    const meant = performance.now() - at < ON_ITS_WAY && [...places].find(([, r]) => e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom)?.[0]
    onLift(e, meant && now.current.has(meant) ? meant : pane)
  }
}

export function Row({ s, onLift: lift }: { s: GameState; onLift: Lift }) {
  const g = useGrid()
  const letter = letterOpen(s.desk)
  const ref = useRef<HTMLElement>(null)
  const onLift = useAim(ref, [letter, g.lines, waitingInvite(s) !== null, unopened(s), ...rowOf(s.desk)].join(), lift)
  // No mail comes on day 1.
  const row = rowOf(s.desk).filter((p) => p !== 'inbox' || !dayOne(s))
  const loud = loudOf(s)
  const item = (p: PaneId) => <Item key={p} s={s} pane={p} loud={loud} onLift={onLift} />
  if (letter && g.lines === 1)
    return (
      <section ref={ref} className="sm-row-work open" data-work-row>
        <Beside s={s} row={row} loud={loud} onLift={onLift} />
        <Letter s={s} />
      </section>
    )
  // In a tall window the open mail has the last line to itself.
  const lines = letter ? g.lines - 1 : g.lines
  const others = letter ? row.filter((p) => p !== 'inbox') : row
  const places = PLACES * lines
  // A guest at the door has a place of their own, as a terminal has, and so has a new build.
  const card = (p: PaneId): boolean => p.startsWith('term:') || p === 'shop' || (p === 'inbox' && waitingInvite(s) !== null) || (p === 'roblox' && unopened(s))
  const cards = others.filter(card)
  const rest = others.filter((p) => !card(p))
  const full = cards.length >= places
  const groups = full ? [] : spread(rest, places - cards.length)
  const count = cards.length + groups.length
  const cols = Math.max(1, Math.ceil(count / lines))
  const used = Math.ceil(count / cols)
  // What people write about his game has the most room, and Claude lies beside it.
  const wide = g.lines === 1 && cards.includes('shop')
  const fr = (p: PaneId): number => (p === 'shop' ? 2.2 : p.startsWith('term:') ? 1.05 : 0.9)
  // Four of them in one place stand two by two, and need the width for their names.
  const widths = wide && !full && { gridTemplateColumns: [...cards.map(fr), ...groups.map((x) => (x.length > 3 ? 1.45 : 0.9))].map((n) => `minmax(0, ${n}fr)`).join(' ') }
  const tall = g.lines > 1 && {
    '--cols': cols,
    '--last': cols * used - count + 1,
    '--line': `${(g.row + g.gap) / (used + (letter ? 1 : 0)) - g.gap}px`,
  }
  const inPlaces = (
    <>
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
    <section ref={ref} className={`sm-row-work${tall ? ' tall' : ''}${wide ? ' after' : ''}`} style={(tall || widths || undefined) as CSSProperties} data-work-row>
      {full && letter ? <div className="sm-line">{inPlaces}</div> : inPlaces}
      {letter && <Letter s={s} />}
    </section>
  )
}
