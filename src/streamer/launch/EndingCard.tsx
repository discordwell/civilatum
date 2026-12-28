import { useEffect, type ReactNode } from 'react'
import { still } from '../builds/titles'
import type { EndingText } from '../content/screens'
import { fmtInt, fmtMoney } from '../ui/format'
import { YouFace } from '../ui/senses/YouFace'
import '../ui/windows/facecam/facecam.css'
import { Name } from './Name'
import './ending.css'

export interface RunReceipt {
  day: number
  time: string
  /** Metres. */
  longestFall: number
  bugsFound: number
  gamesDeleted: number
  biggestWin: number
  faster: number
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
  onNewRun?: () => void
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
    ['LONGEST FALL', `${fmtInt(r.longestFall)} m`],
    ['BUGS FOUND', fmtInt(r.bugsFound)],
    ['GAMES DELETED', fmtInt(r.gamesDeleted)],
    ['BIGGEST WIN', fmtMoney(r.biggestWin)],
    ['CHAT TYPED FASTER', `×${fmtInt(r.faster)}`],
    ['TOKENS', fmtMoney(-r.tokens)],
  ]
  const total = fmtMoney(r.net)
  return <aside className="ln-slip" aria-label="Receipt">
    <div className="ln-paper">
      <h2>RECEIPT</h2>
      <p>DAY {fmtInt(r.day)} · {r.time}</p>
      <dl>
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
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

export function EndingCard({ game, name, ending, receipt, face, onNewRun }: EndingCardProps) {
  useEffect(() => {
    if (!onNewRun) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing) return
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
      if (e.target instanceof HTMLButtonElement && !e.target.closest('.ln-ending')) return
      e.preventDefault()
      if (!e.repeat) onNewRun()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onNewRun])
  return <div className="sm-screen ln-ending">
    <main>
      <div className="ln-capture">
        <div className="ln-live-game">{game}</div>
        <div className="ln-credit">
          <b>MADE LIVE</b> by <Name name={name}/>
        </div>
        <div className="ln-author">
          {face ?? <YouFace cut at={still} mood="happy" voice={{ talk: 1 }}/>}
        </div>
      </div>
      <footer>
        <div>
          <h1>{ending.title}</h1>
          <p>{ending.text}</p>
        </div>
        <button onClick={onNewRun}>New run <kbd>Enter</kbd></button>
      </footer>
    </main>
    <Receipt r={receipt}/>
  </div>
}
