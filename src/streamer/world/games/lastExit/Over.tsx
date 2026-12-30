// What lies over the picture: the mirror's frame, and under it what they say. Nothing else, until the postcard. Its style is over.css,
// which view.tsx loads: Node cannot.
import { atIn } from '../../../deadwatch/ending/mesh'
import { Cap, hands, type KeyName } from '../../hands'
import { frameOf } from '../../ride/cars'
import type { Car, Shot, State, World } from '../../types'
import { arrived, END } from './end'
import type { Trip } from './state'
import { YARD } from './home'
import { mirrorOf } from './mirror'
import { besideHand } from './pack'
import { at as at_, LONG } from './way'

const NAMES = { mom: 'Mom', kid: 'Kid', grandma: 'Grandma', dog: 'Dog', all: 'Everybody', radio: 'Radio' } as const

export function Over({ r, s, shot, press }: { r: Trip; s: State; w: World; shot: Shot; press(key: string): void }) {
  const box = mirrorOf(r, s, shot.w), { now } = r.talk, small = shot.w < 500
  const t = r.stopped_ ? (s.tick - r.stopped_) / 60 : -1
  if (t >= END.black && !r.chase) return <div className="exit-over exit-black" />
  const swallowed = s.tick - r.odd.spat < 20
  // It hangs from the mirror and ends where the mirror does; under a narrow one it is wider than that, to the left. Without one it stands at the top
  // left: at the top right hang chat's signs.
  const under = box && { top: box.y + box.h + 7, maxWidth: Math.min(312, shot.w - 28) }
  const at = box ? (box.w < 280 ? { ...under, right: shot.w - box.x - box.w } : { ...under, left: box.x, maxWidth: box.w })
    : t > 0 ? { left: 'var(--mid, 50%)', bottom: 'max(14%, var(--floor, 0px) + 6px)', translate: '-50%' } : { left: 14, top: 14 }
  return <div className="exit-over">
    {swallowed && <div className="exit-black" />}
    {box && <div className="exit-mirror" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
    {now && !small && s.tick < now.to && !(t > (r.chase ? YARD.card : END.card)) && <p key={now.from} className="exit-said" data-who={now.who} data-loud={now.text === now.text.toUpperCase() || undefined} style={at}>
      <b>{NAMES[now.who]}</b> {now.text}</p>}
    {(!small || hands() !== 'keys') && !r.paused && <Keys r={r} s={s} shot={shot} />}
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

/** The keys there are to know, one after the other, each where he looks: beside what he holds over his head, and beside the car. */
function Keys({ r, s, shot }: { r: Trip; s: State; shot: Shot }) {
  const { hand, packed } = r.boot, { moved, turned, drove, steered } = r.used, done = packed.length + r.tower.up.length, packs = r.phase === 'pack'
  const c = s.ride as Car
  const keys = !packs ? (r.phase !== 'drive' || r.stopped || s.tick - r.since < 20 ? '' : drove ? (steered ? '' : 'AD') : 'W')
    // It does not fit: these are the keys for that.
    : !hand ? '' : s.tick - hand.no < 100 ? 'ADWS' : done < 2 || (hand.roof && !r.tower.up.length) ? ' ' : !moved && done < 6 ? 'ADWS' : !turned && done < 9 && !hand.roof ? 'E'
    // Whoever still waits after four seconds: a gas can had hung in the sky, and he did not know that it was his turn (a newcomer, 2026-12-29).
    : s.tick - hand.tick > 240 ? ' ' : ''
  const p = keys && shot.see(packs ? besideHand(r, frameOf(c)) : atIn(frameOf(c), [-3.8, 1.2, 3.1]))
  if (!p) return null
  // Inside the picture, and beside the streamer's face; in half a window, where it takes most of the foot, above it and what one is asked there. Four of
  // them stand two by two then.
  const two = shot.w < 640 && keys.length > 2, wide = keys === ' ' ? 4.4 : Math.min(keys.length, two ? 2 : 4) * 2.1 + 0.8
  const left = `min(${p.x}px, 100% - ${p.y > shot.h * 0.46 ? 'var(--face-r, 0px) - 14px' : '0px'} - ${wide}em - 12px)`
  return <div className="exit-press" data-two={two || undefined} style={{ left, top: `min(${p.y}px, 100% - var(--face-up, 0px) - ${two ? 2.5 : 1.3}em)` }}>{keys === ' ' ? <Cap k="Space" className="exit-space" /> : [...keys].map((k) => <Cap key={k} k={k as KeyName} />)}</div>
}
