// What lies over the picture: the mirror's frame, and under it what they say. Nothing else. Its style is over.css, which view.tsx loads: Node cannot.
import type { Shot, State, World } from '../../types'
import type { Trip } from './state'
import { mirrorOf } from './mirror'

const NAMES = { mom: 'Mom', kid: 'Kid', grandma: 'Grandma', dog: 'Dog', all: 'Everybody', radio: 'Radio' } as const

export function Over({ r, s, shot }: { r: Trip; s: State; w: World; shot: Shot; press(key: string): void }) {
  const box = mirrorOf(r, s, shot.w), { now } = r.talk
  const packs = r.phase === 'pack'
  const at = box ? { left: box.x, top: box.y + box.h + 7, width: box.w } : { right: 14, top: 14, width: Math.min(330, shot.w * 0.42) }
  const small = shot.w < 500
  return <div className="exit-over">
    {box && <div className="exit-mirror" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
    {now && !small && s.tick < now.to && <p className="exit-said" data-who={now.who} data-loud={now.text === now.text.toUpperCase() || undefined} style={at}>
      <b>{NAMES[now.who]}</b> {now.text}</p>}
    {packs && !small && <Keys r={r} s={s} />}
  </div>
}

/** As in the climb: small, low on the left, and each goes once it has been used. */
function Keys({ r, s }: { r: Trip; s: State }) {
  const { packed } = r.boot, done = packed.length + r.tower.up.length
  if (s.tick - r.since < 30) return null
  return <div className="exit-keys">
    {done < 2 && <span><kbd>Space</kbd></span>}
    {!r.used.moved && done > 0 && <span><kbd>A</kbd><kbd>D</kbd><kbd>W</kbd><kbd>S</kbd></span>}
    {!r.used.turned && done > 1 && <span><kbd>E</kbd> turn</span>}
  </div>
}
