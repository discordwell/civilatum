// The live stream: the desk, and what its state does to all of it: the light that wants a face, the colour chat takes with
// it as it leaves, the heat of a stream chat loves, and the row that dims while a playtest has the hands.
import type { CSSProperties } from 'react'
import type { GameState } from '../../sim/types'
import { Desk } from '../desk/Desk'
import { playing } from '../desk/stream'
import { useAlt } from '../desk/useAlt'
import { useGame } from '../store'
import { leaving } from './loud'
import { TopBar } from './TopBar'
import { NEAR_ZERO } from './WhyLine'
import '../desk/desk.css'
import '../desk/row.css'
import './live.css'

const HOT = 80

/** The classes and the drain every part of the live screen dresses by. */
export function dress(s: GameState): { className: string; style: CSSProperties } {
  const live = s.clock.phase === 'live'
  const at = s.audience.interest
  // The loudest state has the desk to itself.
  const state =
    leaving(s) !== null
      ? 'dying'
      : s.lights.on
        ? `lit ${s.lights.on.feeling}`
        : live && at >= HOT
          ? 'hot'
          : live && at < NEAR_ZERO && s.clock.day > 1
            ? 'cold'
            : ''
  return { className: ['sm-screen sm-live', state, playing(s) && 'playing', s.build.launch && 'launching'].filter(Boolean).join(' '), style: { '--drain': Math.max(0, Math.min(1, 1 - at / NEAR_ZERO)).toFixed(2) } as CSSProperties }
}

export function LiveScreen() {
  const s = useGame()
  const alt = useAlt(!s.clock.paused)
  return (
    <div {...dress(s)}>
      <Desk s={s} bar={<TopBar s={s} />} alt={alt} />
    </div>
  )
}
