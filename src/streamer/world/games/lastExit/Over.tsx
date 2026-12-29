// What lies over the picture: the mirror's frame, and under it what they say. Nothing else, until the postcard. Its style is over.css,
// which view.tsx loads: Node cannot.
import type { Shot, State, World } from '../../types'
import { arrived, END } from './end'
import type { Trip } from './state'
import { YARD } from './home'
import { mirrorOf } from './mirror'
import { at as at_, LONG } from './way'

const NAMES = { mom: 'Mom', kid: 'Kid', grandma: 'Grandma', dog: 'Dog', all: 'Everybody', radio: 'Radio' } as const

export function Over({ r, s, shot, press }: { r: Trip; s: State; w: World; shot: Shot; press(key: string): void }) {
  const box = mirrorOf(r, s, shot.w), { now } = r.talk, small = shot.w < 500, packs = r.phase === 'pack'
  const t = r.stopped_ ? (s.tick - r.stopped_) / 60 : -1
  if (t >= END.black && !r.chase) return <div className="exit-over exit-black" />
  const swallowed = s.tick - r.odd.spat < 20
  // It hangs from the mirror and ends where the mirror does; under a narrow one it is wider than that, to the left.
  const under = box && { top: box.y + box.h + 7, maxWidth: Math.min(312, shot.w - 28) }
  const at = box ? (box.w < 280 ? { ...under, right: shot.w - box.x - box.w } : { ...under, left: box.x, maxWidth: box.w })
    : t > 0 ? { left: 'var(--mid, 50%)', bottom: 'max(14%, var(--floor, 0px) + 6px)', translate: '-50%' } : { right: 14, top: 14 }
  return <div className="exit-over">
    {swallowed && <div className="exit-black" />}
    {box && <div className="exit-mirror" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
    {now && !small && s.tick < now.to && !(t > (r.chase ? YARD.card : END.card)) && <p key={now.from} className="exit-said" data-who={now.who} data-loud={now.text === now.text.toUpperCase() || undefined} style={at}>
      <b>{NAMES[now.who]}</b> {now.text}</p>}
    {packs && !small && !r.paused && <Keys r={r} s={s} />}
    {r.paused && <Glovebox r={r} go={() => press('p')} />}
    {r.chase ? t > YARD.card && <div className="exit-card"><h2>HOME</h2><p>storm (1)</p></div> : t > END.card && t < END.boot && <Postcard r={r} />}
  </div>
}

/** The picture people post. */
function Postcard({ r }: { r: Trip }) {
  const n = arrived(r), cake = r.all[0] === 'tier0'
  return <div className="exit-card">
    <h2>{r.level % 4 === 1 ? 'NO ROOMS YET' : 'GREETINGS FROM HERE'}</h2>
    {cake ? <p>{Array.from({ length: 7 - n + 1 }, (_, i) => 7 - i).map((k) => (k > n ? <s key={k}>{k}</s> : <span key={k}>{k}</span>))} TIERS</p> : <p>{n} of {r.all.length}</p>}
  </div>
}

/** The road from the first metre to the last, as a line on paper. */
const LINE = Array.from({ length: 105 }, (_, i) => at_((i / 104) * LONG)).map((p, i) => `${i ? 'L' : 'M'}${(p.x * 0.3).toFixed(1)} ${(p.z * 0.3).toFixed(1)}`).join('')
/** The pause is the glove compartment: a map that somebody folded wrong. One crease works. */
function Glovebox({ r, go }: { r: Trip; go(): void }) {
  const here = at_(r.chase ? LONG - r.way : r.way)
  return <div className="exit-glove" role="dialog" aria-label="Pause">
    <div className="exit-map">
      <svg viewBox="-170 -34 352 78" aria-hidden="true">
        <path className="exit-line" d={LINE} />
        <circle cx={here.x * 0.3} cy={here.z * 0.3} r="5.5" />
        <text x="-166" y="-24">page 2 of 2</text>
      </svg>
      <button onClick={go} autoFocus>Resume</button>
    </div>
  </div>
}

/** As in the climb: small, low on the left, and each goes once it has been used. */
function Keys({ r, s }: { r: Trip; s: State }) {
  const { packed } = r.boot, done = packed.length + r.tower.up.length
  if (s.tick - r.since < 30 || !r.boot.hand) return null
  return <div className="exit-keys">
    {done < 2 && <span><kbd>Space</kbd></span>}
    {!r.used.moved && done > 0 && <span><kbd>A</kbd><kbd>D</kbd><kbd>W</kbd><kbd>S</kbd></span>}
    {!r.used.turned && done > 1 && <span><kbd>E</kbd> turn</span>}
  </div>
}
