// Where the terminals were lies Claude, once the game is out and there is nothing left to build (sim/systems/agents/chair.ts): in the work row as a card, on the
// stream large. The line under him takes what one types to him, as it always did; he answers, and that is all he does.
import { useEffect, useRef } from 'react'
import { termOf } from '../../../sim/systems/agents'
import type { Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { Fit } from '../../desk/Fit'
import { Hand, Num } from '../../desk/AltKeys'
import { useGrid } from '../../desk/grid'
import type { Lift } from '../../desk/Row'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'
import { partsOf } from './events'
import { PromptLine } from './parts'
import { CHAIR, drawInChair } from './scenes/deckchair'
import { useTypist } from './typist'
import './deckchair.css'

/** Drawn so many times as large as it is, and shown smaller: he has any size. */
const FINE = 4
/** Seconds he moves his mouth over what he has just said, by its length. */
/** The stream's width under which his card is narrow, and the seconds each sentence has there. */
const NARROW = 1000
const PART_SEC = 3.4
const saying = (text: string): number => 0.6 + text.length / 22

function InChair({ s, says }: { s: GameState; says: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    g.setTransform(FINE, 0, 0, FINE, 0, 0)
    g.clearRect(0, 0, CHAIR.w, CHAIR.h)
    drawInChair(g, s.clock.sec, says)
  })
  return <canvas ref={canvas} className="dc-him" width={CHAIR.w * FINE} height={CHAIR.h * FINE} aria-hidden="true" />
}

/** The last thing he said, and whether he is still saying it. */
function useSays(s: GameState, t: Terminal): { text: string; now: boolean; at: number } {
  const text = t.lines.filter((l) => l.kind === 'reply').at(-1)?.text ?? ''
  const heard = useRef({ text, at: -Infinity })
  if (heard.current.text !== text) heard.current = { text, at: s.clock.sec }
  const since = s.clock.sec - heard.current.at
  return { text, at: heard.current.at, now: since >= 0 && since < saying(text) }
}

/** Beside the open mail he is a small one. */
export function ChairCard({ s, pane, small = false, onLift }: { s: GameState; pane: TermId; small?: boolean; onLift: Lift }) {
  const typist = useTypist(pane)
  const { t14, sw } = useGrid()
  const t = termOf(s, 1)!
  const says = useSays(s, t)
  // A narrow card has room for a sentence at a time, and him.
  const parts = sw < NARROW ? partsOf(says.text) : [says.text]
  const text = parts[Math.min(parts.length - 1, Math.max(0, Math.floor((s.clock.sec - says.at) / PART_SEC)))]!
  const focused = s.desk.focus === pane
  return (
    <div className={`sm-place chair${small ? ' small' : ''}${focused ? ' focus' : ''}`} data-pane={pane} data-row={pane} onPointerDown={(e) => onLift(e, pane)}>
      <div className="dc-in">
        <InChair s={s} says={says.now} />
        {!small && <Fit key={text} text={text} most={1.12 * t14} className="dc-says" />}
      </div>
      {!small && <PromptLine t={t} typist={typist} focused={focused} keep={26} />}
      <Num pane={pane} small={small} />
      {focused && !small && <Hand onAir={false} />}
    </div>
  )
}

export function ChairBody({ s, pane, focused }: Pick<BodyProps, 'pane' | 'focused'> & { s: GameState }) {
  const typist = useTypist(pane as TermId)
  const t = termOf(s, 1)!
  const says = useSays(s, t)
  const cover = camCover(s, pane)
  const side = cover ? (cover.x > 8 ? { paddingRight: cover.w } : { paddingLeft: cover.w }) : undefined
  return (
    <div className="dc-page" style={side}>
      <p key={says.text} className="dc-says">{says.text}</p>
      <InChair s={s} says={says.now} />
      <PromptLine t={t} typist={typist} focused={focused} keep={64} />
    </div>
  )
}
