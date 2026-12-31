import type { ReactNode } from 'react'
import { still } from '../builds/titles'
import { ENDING_BUTTONS } from '../content/screens'
import type { EndingText } from '../content/screens'
import { fmtInt, fmtMoney } from '../ui/format'
import { YouFace } from '../ui/senses/YouFace'
import '../ui/windows/facecam/facecam.css'
import { Name } from './Name'
import { useUnit } from './unit'
import './ending.css'

/** What the run did not do, or an old save cannot say, is 0 and has no line. */
export interface RunReceipt {
  day: number
  time: string
  /** The best score in this browser: this one, or its day and time. */
  best?: string
  /** Metres. */
  longestFall: number
  bugsFound: number
  gamesDeleted: number
  biggestWin: number
  faster: number
  /** What he bought for himself: how many things, for how much. */
  things: number
  nonsense: number
  /** Dollars spent, before the minus sign. */
  tokens: number
  net: number
}

export interface EndingCardProps {
  /** The running game with its title. The part supplies TitleCard here. */
  game: ReactNode
  name: string
  ending: EndingText
  receipt: RunReceipt
  face?: ReactNode
  /** (user, 2026-12-31) "Anyhow, you can continue playing": the first button, and Enter. */
  onGoOn?: () => void
  onNewRun?: () => void
  /** New run has been pressed: what it asks, in the buttons' place. */
  asks?: ReactNode
  /** He plays it in there: Enter is not for this button then. */
  busy?: boolean
}

// The clerk left a print.
function Stamp() {
  return <svg className="ln-stamp" viewBox="0 0 230 90" aria-hidden>
    <g fill="none" stroke="currentColor">
      <rect x="4" y="7" width="220" height="76" rx="6" strokeWidth="5"/>
      <rect x="10" y="13" width="208" height="64" rx="3" strokeWidth="1.5"/>
    </g>
    <g fill="currentColor">
      <g transform="translate(50 47) rotate(-12)">
        <ellipse cy="9" rx="12" ry="15"/>
        <circle cx="-18" cy="1" r="6"/>
        <circle cx="-8" cy="-15" r="6.5"/>
        <circle cx="9" cy="-15" r="6.5"/>
        <circle cx="18" cy="1" r="6"/>
      </g>
      <text x="80" y="58" fontSize="33" fontWeight="800" letterSpacing="-1.7">SHIPPED</text>
    </g>
  </svg>
}

function Receipt({ r }: { r: RunReceipt }) {
  const rows = [
    ['LONGEST FALL', r.longestFall, `${fmtInt(r.longestFall)} m`],
    ['BUGS FOUND', r.bugsFound, fmtInt(r.bugsFound)],
    ['GAMES DELETED', r.gamesDeleted, fmtInt(r.gamesDeleted)],
    ['BIGGEST WIN', r.biggestWin, fmtMoney(r.biggestWin)],
    ['CHAT TYPED FASTER', r.faster, `×${fmtInt(r.faster)}`],
    [`NONSENSE (${r.things})`, r.nonsense, fmtMoney(-r.nonsense)],
    ['TOKENS', r.tokens, fmtMoney(-r.tokens)],
  ] as const
  const total = fmtMoney(r.net)
  return <aside className="ln-slip" aria-label="Receipt">
    <div className="ln-paper">
      <h2>RECEIPT</h2>
      <p>DAY {fmtInt(r.day)} · {r.time}</p>
      {r.best && <p className="ln-best">BEST: {r.best}</p>}
      <dl>
        {rows.filter(([, n]) => n > 0).map(([label, , value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="ln-net" style={{ fontSize: `${Math.min(10.4, 135 / (total.length + 4))}cqw` }}>
        NET <span>{total}</span>
      </div>
      <Stamp/>
      <i aria-hidden/>
      <p>NO REFUNDS ON SLOP</p>
    </div>
  </aside>
}

export function EndingCard({ game, name, ending, receipt, face, onGoOn, onNewRun, asks, busy }: EndingCardProps) {
  return <div className="sm-screen ln-ending" {...useUnit(88)}>
    <div className="ln-capture">
      <div className="ln-live-game">{game}</div>
      <div className="ln-credit">
        <b>MADE LIVE</b> by <Name name={name}/>
      </div>
      <div className="ln-author">
        {/* In the left corner the bird sits on the other shoulder, or the frame cuts it. */}
        {face ?? <YouFace cut left at={still} mood="happy" voice={{ talk: 1 }}/>}
      </div>
    </div>
    <div className="ln-words">
      <h1>{ending.title}</h1>
      <p>{ending.text}</p>
    </div>
    <div className="ln-go">
      {asks || <>
        <button onClick={onGoOn} aria-disabled={!onGoOn}>{ENDING_BUTTONS.goOn} {!busy && <kbd>Enter</kbd>}</button>
        <button className="second" onClick={onNewRun} aria-disabled={!onNewRun}>{ENDING_BUTTONS.newRun}</button>
      </>}
    </div>
    <Receipt r={receipt}/>
  </div>
}
