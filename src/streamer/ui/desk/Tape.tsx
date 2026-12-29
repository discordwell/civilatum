// A strip out of Claude's label maker, stuck over a thing on the desk (content/allowed.ts `tape`). It lies on the thing and
// takes no press: under it everything is as it was. Before his hour is up it peels and drops off.
import type { TapeOn } from '../../content/allowed'
import type { GameState } from '../../sim/types'
import './tape.css'

const PEELS_SEC = 0.7

export function Tape({ s, on }: { s: GameState; on: TapeOn }) {
  const t = s.agents.tape
  if (t?.on !== on) return null
  return (
    <span className={`sm-tape ${on}${t.until - s.clock.sec < PEELS_SEC ? ' off' : ''}`} role="note">
      <b>{t.text}</b>
    </span>
  )
}
