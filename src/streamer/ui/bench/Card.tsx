// A harness card as a physical card (look.md 12): a band in its role's colour, its name, a pictogram, and the rule
// printed on it in eight words or fewer (harness.md 3). Big in a sleeve, small in the binder.
import type { CSSProperties, ReactNode } from 'react'
import { CARDS } from '../../sim/systems/agents'
import type { CardKind } from '../../sim/systems/agents/types'

/** Each card's role band: its colour and the word on it. */
export const ROLE: Record<CardKind, { band: string; color: string }> = {
  builder: { band: 'Build', color: '#4fe0a4' },
  planner: { band: 'Plan', color: '#8fc8ff' },
  tester: { band: 'Test', color: '#a98bff' },
  judge: { band: 'Judge', color: '#ffd15c' },
  swarm: { band: 'Swarm', color: '#ff8f3f' },
  conductor: { band: 'Head ring', color: '#ff7ad9' },
}

/** A pictogram per card, drawn on a 24-unit square. */
const GLYPH: Record<CardKind, ReactNode> = {
  planner: <path d="M4 5h16v3H4zM4 10.5h10v3H4zM4 16h13v3H4z" />,
  builder: <path d="M3 15h8v6H3zM13 15h8v6h-8zM8 8h8v6H8zM10 2h4v5h-4z" />,
  tester: <path d="M9 2h6v2h-1v5.2l5.6 9.7A2 2 0 0 1 17.9 22H6.1a2 2 0 0 1-1.7-3.1L10 9.2V4H9zm-.9 14h7.8l-2.3-4h-3.2z" />,
  judge: (
    <path d="M11 3h2v2.2l6 2.3V9l-3 6.5a3.5 3.5 0 0 0 7 0L20 9V7.6L13 5v14h4v2H7v-2h4V5L4 7.6V9l-3 6.5a3.5 3.5 0 0 0 7 0L5 9V7.5l6-2.3z" />
  ),
  swarm: (
    <path d="M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 13a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm14 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM11 10h2v3l3.5 2-1 1.7L12 14.6l-3.5 2.1-1-1.7L11 13z" />
  ),
  conductor: <path d="M3 20 17.5 5.5l1 1L4 21zM16 3l5 5-2 2-5-5zM6 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" />,
}

export function Glyph({ card, size = 34 }: { card: CardKind; size?: number }) {
  return (
    <svg className="bn-glyph" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      {GLYPH[card]}
    </svg>
  )
}

export interface CardProps {
  card: CardKind
  size?: 'big' | 'small'
  tags?: ReactNode
  className?: string
  style?: CSSProperties
}

export function Card({ card, size = 'big', tags, className = '', style }: CardProps) {
  const role = ROLE[card]
  return (
    <div
      className={`bn-card ${size} ${card === 'conductor' ? 'foil' : ''} ${className}`}
      style={{ ['--role' as string]: role.color, ...style }}
      data-card={card}
    >
      <span className="bn-band">{role.band}</span>
      <b className="bn-name">{CARDS[card].name}</b>
      <span className="bn-pict">
        <Glyph card={card} size={size === 'big' ? 34 : 22} />
      </span>
      {size === 'big' && <p className="bn-rule">{CARDS[card].rule}</p>}
      {tags && <span className="bn-tags">{tags}</span>}
    </div>
  )
}
