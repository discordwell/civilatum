import type { ReactNode } from 'react'
import { Cap, hands } from '../../hands'
import { shown } from '../../places/plate/opening'
import type { Shot, State } from '../../types'
import { secs } from '../cursor/state'
import { finaleOf } from './state'

/** Seconds somebody does nothing until he is shown a key. */
const WAITS = { goes: 2.5, his: 0.6, click: 0.3, down: 8 }

/** Keys under him, and no word: on its back, for whoever does nothing or has been thrown off, the one that would keep him on now; and once it is his, for whoever has not tried yet, those that move it. */
export function FinaleKeys({ s, shot }: { s: State; shot: Shot }) {
  const me = finaleOf(s)
  if (!me || s.auto || (shot.w < 420 && hands() === 'keys')) return null
  // Nobody has told him how to be set down, and how to call it: as long as he has not found out he is shown, for some seconds. Held, not tapped.
  // Down with S, as soon as he flies so slowly that he may want to.
  const t = secs(s, me.tick), down = me.own && me.phase === 'flies' && !me.on && me.moved && !me.sat && !me.knows && t > WAITS.down && Math.abs(me.fly.v) < 24
  const calls = down || (me.own && me.shown && !me.knows && !s.fall && !me.phase && !s.held && t > 1 && t < 9)
  const caps = ((): ReactNode => {
    if (calls) return <Cap k={down ? 'S' : 'E'} />
    if (!me.phase) return null
    // Before the window, whoever stands there and does not know that he may go.
    if (me.phase === 'climb') return !me.moved && !me.ups && secs(s, me.open) > WAITS.goes ? <Cap k="W" /> : null
    // It throws him to his right: A holds him.
    if (me.phase === 'rodeo') return (me.thrown ? me.thrown < 3 : !me.moved) && secs(s, me.tick) > 1.4 ? <><Cap k="A" data-now={me.tug > 0.25} /><Cap k="D" data-now={me.tug < -0.25} /></> : null
    if (me.phase !== 'his' && (me.phase !== 'flies' || !me.first)) return null
    if (me.on && secs(s, me.since) > WAITS.click) return <Cap k="Space" style={{ width: 'auto', padding: '0 0.9em' }} />
    return !me.moved && secs(s, me.tick) > WAITS.his ? <><Cap k="A" /><Cap k="W" /><Cap k="S" /><Cap k="D" /></> : null
  })()
  const at = caps && shown(shot, s)
  return at ? <div data-hold={calls || undefined} className={`plate-keys${me.phase === 'rodeo' ? ' way-keys' : ''}`} style={{ left: at.x, top: `min(${at.y}px, 100% - var(--floor, 0px) - 2.8em)`, gap: me.phase === 'rodeo' ? undefined : '0.7em' }}>{caps}</div> : null
}
