// The way back on the night after a dead stream or of a channel far down (user, 2026-12-19: "If you really run dead
// streams and burn yourself into poverty you just lose audience each time and you do have to play deadwatch to build up
// a critical audience again. but you can do that"). A dead stream costs the day's fans and nothing else, and Deadwatch
// costs nothing to play, so the night says both, with Deadwatch's key, and how far the climb has come against the
// critical audience (money criticalFans()) while the channel is under it.
import { WAY_BACK_TEXT as W } from '../../content/screens'
import { afterwards } from '../../sim/afterwards'
import { criticalFans } from '../../sim/systems/money'
import type { GameState } from '../../sim/types'
import { fmtInt } from '../format'
import { keyCap } from '../KeyCap'

const fill = (t: string, v: Record<string, string>): string => t.replace(/\{(\w+)\}/g, (a, k: string) => v[k] ?? a)

/**
 * What happened: after a dead stream, the fans that left today and that nothing else was lost; after a day that closed
 * under the critical audience, the fans that came back. Null on any other night.
 */
function lead(s: GameState, critical: number): string | null {
  const a = s.audience.today
  const fans = Math.round(a.closeFans - a.openFans)
  if (s.clock.endedBy === 'dead') return `${fans < 0 ? `${fill(W.fans, { fans: fmtInt(-fans) })} ` : ''}${afterwards(s) ? W.keptAfter : W.kept}`
  if (afterwards(s) || a.closeFans >= critical) return null
  return fans > 0 ? fill(W.came, { fans: fmtInt(fans) }) : W.cameNone
}

export function WayBack({ s }: { s: GameState }) {
  const need = criticalFans()
  const said = lead(s, need)
  if (said === null) return null
  const fans = s.audience.today.closeFans
  const v = { fans: fmtInt(fans), critical: fmtInt(need) }
  return (
    <p className="back" data-way-back>
      {said}{' '}
      {fans < need && !afterwards(s) && (
        <span data-climb title={fill(W.climbWhy, v)}>
          {fill(W.climb, v)}{' '}
        </span>
      )}
      <b>{W.way}</b> <kbd className="sm-key">{keyCap('deadwatch')}</kbd> {fill(W.key, { key: '' }).trim()}
    </p>
  )
}
