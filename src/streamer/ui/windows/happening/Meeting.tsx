// The wrong meeting: Birgit, the top of Dennis, a tablet that lies on Paul's table, and a room far away. In the end Paul is alone.
import type { ReactElement } from 'react'
import type { Scene } from '../../../sim/systems/happening/types'
import type { GameState } from '../../../sim/types'
import { Tile, saysNow } from './Tile'
import { INK } from './walkers'

const birgit = (talks: boolean): ReactElement => (
  <>
    <path fill="#8fb0b5" d="M0 0H130V94H0Z" stroke="none" />
    <path fill="#6f8f94" strokeWidth="3" d="M88 6H124V50H88ZM92 28H120" />
    <path fill="#3f9f86" d="M22 100Q26 72 62 70Q98 72 102 100Z" />
    <path fill="#d8a04c" d="M34 62Q24 12 62 10Q102 12 92 62Z" />
    <ellipse cx="62" cy="48" rx="21" ry="25" fill="#ffdcc0" />
    <path fill="#d8a04c" d="M38 40Q44 18 64 18Q86 20 88 40Q66 26 38 40Z" />
    <path fill="#fff" fillOpacity=".7" strokeWidth="3" d="M46 46a8 8 0 1 0 16 0a8 8 0 1 0-16 0M64 46a8 8 0 1 0 16 0a8 8 0 1 0-16 0" />
    <circle cx="54" cy="47" r="2.4" />
    <circle cx="72" cy="47" r="2.4" />
    {talks ? <path fill="#8a2b3c" strokeWidth="3" d="M54 60Q63 58 72 60Q70 70 63 70Q56 70 54 60Z" /> : <path fill="none" strokeWidth="3" d="M55 62Q63 67 71 62" />}
  </>
)
/** Nobody has ever seen more of him. */
const dennis = (talks: boolean): ReactElement => (
  <>
    <path fill="#e9e2d4" d="M0 0H130V94H0Z" stroke="none" />
    <path fill="#cfc4b0" strokeWidth="3" d="M0 0H130V24H0ZM34 0L42 24M92 0L84 24" />
    <path fill="#fff8d8" strokeWidth="3" d="M50 6H78L82 18H46Z" />
    <g transform={`translate(0 ${talks ? -5 : 0})`}>
      <path fill="#e8b48f" d="M26 108Q22 48 66 46Q110 48 106 108Z" />
      <path fill="none" strokeWidth="3" d="M46 66H86M50 73H82" stroke="#c98d66" />
      <path strokeWidth="7" stroke="#6b4a34" d="M38 88L58 84M76 84L96 88" />
      <path fill="none" strokeWidth="3" d="M54 48Q52 38 60 38M64 46V34M74 48Q78 38 72 36" />
    </g>
  </>
)
const ipad = (talks: boolean, near: boolean): ReactElement => (
  <>
    <path fill="#f4efe4" d="M0 0H130V94H0Z" stroke="none" />
    <g className="fan">
      <path fill="#b98f5c" strokeWidth="3" d="M96 20L124 8L126 16L98 24ZM92 22L66 10L64 18L90 26ZM94 26L104 48L96 50L90 28Z" />
      <circle cx="94" cy="22" r="6" fill="#ffe9a8" strokeWidth="3" />
    </g>
    <path fill="#efb08a" d="M-6 100Q-8 26 46 22Q92 28 88 100Z" />
    <path fill="#e39a72" d="M12 100Q14 64 44 62Q72 66 72 100Z" />
    <path d="M30 50Q36 42 41 50Q36 56 30 50ZM49 50Q54 42 60 50Q54 56 49 50Z" strokeWidth="2" />
    <path fill="none" strokeWidth="4" d="M24 54Q32 34 45 36Q60 36 66 54" />
    {talks ? <path fill="#8a2b3c" strokeWidth="3" d="M30 70Q45 64 62 70Q60 84 45 84Q32 84 30 70Z" /> : <path fill="none" strokeWidth="4" d="M32 72Q45 78 60 71" />}
    <path strokeWidth="4" d="M20 30Q26 25 32 28M58 28Q66 25 71 31" fill="none" />
    {near && <path className="finger" fill="#efb08a" d="M140 100C96 98 88 66 104 56Q118 50 126 62L150 84Z" />}
  </>
)
const room = (
  <>
    <path fill="#3b4a5c" d="M0 0H130V94H0Z" stroke="none" />
    <path fill="#2b3645" strokeWidth="3" d="M40 26H90V56H40Z" />
    <path fill="#c9d6df" strokeWidth="2" d="M46 18H84V34H46Z" />
    <path fill="#8a6a4a" strokeWidth="3" d="M52 48H78L118 96H12Z" />
    <g fill="#e8b48f" strokeWidth="2">
      <circle cx="46" cy="46" r="4" />
      <circle cx="38" cy="56" r="5" />
      <circle cx="28" cy="68" r="6" />
      <circle cx="84" cy="46" r="4" />
      <circle cx="93" cy="56" r="5" />
      <circle cx="104" cy="69" r="6" />
    </g>
  </>
)

const NAMES: Record<string, string> = { birgit: 'Birgit', dennis: 'Dennis', ipad: 'Paul’s iPad', room: 'Room 4B' }

export function Meeting({ s, scene }: { s: GameState; scene: Scene }) {
  if (scene.look !== 'join' && scene.look !== 'bye') return null
  const says = saysNow(scene)
  const alone = scene.look === 'bye'
  const talks = (who: string): boolean => says?.who === who && scene.t - scene.says!.at < 0.4 + says.text.length * 0.045 && Math.floor(scene.t * 5) % 2 === 0
  const of: Record<string, ReactElement> = { birgit: birgit(talks('birgit')), dennis: dennis(talks('dennis')), ipad: ipad(talks('ipad'), alone), room }
  return (
    <Tile s={s} className={`meeting${alone ? ' alone' : ''}`} says={says && { who: NAMES[says.who], text: says.text }}>
      <div className="grid">
        {(alone ? ['ipad'] : ['birgit', 'dennis', 'ipad', 'room']).map((who) => (
          <div key={who} className={says?.who === who ? 'on' : ''}>
            <svg viewBox="0 0 130 94" fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
              {of[who]}
            </svg>
            <small>{NAMES[who]}</small>
          </div>
        ))}
      </div>
    </Tile>
  )
}
