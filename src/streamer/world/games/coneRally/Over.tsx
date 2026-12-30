import { Cap, type KeyName } from '../../hands'
import type { Game } from '../../types'
import { CUPS, lapsOf } from './cups'
import { END, since } from './end'
import { Marker } from './marker'
import type { Rally } from './state'

// What lies over the race, all of it in marker pen on strips of tape: the lap, the clock, the next gate, his place. In a small
// tile only the lap and the place. Its style is over.css, which view.tsx loads: Node cannot.

const two = (n: number) => String(Math.floor(n)).padStart(2, '0')
export const clock = (ticks: number): string => `${Math.floor(ticks / 3600)}:${two((ticks / 60) % 60)}.${Math.floor((ticks / 6) % 10)}`
const NTH = ['', 'st', 'nd', 'rd', 'th', 'th', 'th', 'th']

export const Over: NonNullable<Game<Rally>['Over']> = ({ r, s, press }) => {
  const e = since(r, s)
  const hours = s.bugs.includes('timerHours')
  const laps = lapsOf(r.cup), lap = Math.min(laps, r.laps + 1)
  // With its gates shuffled it is sure of itself all the same.
  const gate = s.bugs.includes('gatesShuffled') && r.gate ? 3 : r.gate
  return <div className="rally-over">
    {r.go > 0 && e < END.cut && <>
      <div className="rally-tape rally-lap"><Marker text={`LAP ${lap}/${laps}`} high="var(--h)" /></div>
      <div className="rally-tape rally-time">
        <Marker text={hours ? `0:00:00:${two(r.time / 60)} h` : clock(r.time)} high="var(--h)" fixed={hours ? 0 : 21} />
        <Marker text={`GATE ${gate}/3`} high="calc(var(--h) * 0.62)" />
      </div>
      <div className="rally-place" key={r.place} aria-label={`place ${r.place}`}>
        <Marker text={String(r.place)} high="var(--big)" fat={1.5} colour="#fff5d7" edge="#101e4a" />
        <Marker text={NTH[r.place]} high="calc(var(--big) * 0.36)" fat={1.3} colour="#fff5d7" edge="#101e4a" />
      </div>
    </>}
    {!r.done && <Keys r={r} />}
    {/* It had said BACK, after a second and a half: a newcomer drove the wrong way and did not know (2026-12-29). */}
    {r.wrong && <div className="rally-back"><Marker text="WRONG WAY" high="calc(var(--big) * 0.8)" fat={1.4} /></div>}
    {e >= END.wipe && e < END.shown + 16 && <Wipe at={(e - END.wipe) / (END.cut - END.wipe)} away={(e - END.cut) / (END.shown + 16 - END.cut)} />}
    {e >= END.strip && <Result r={r} />}
    {r.paused && <button className="rally-pause" onClick={() => press('p')} aria-label="Go on"><Cone text="PAUSE" /></button>}
  </div>
}

/** The keys, for whoever has sat there for a while and not pressed one. */
function Keys({ r }: { r: Rally }) {
  const keys: KeyName[] = !r.knows[0] ? (r.t > 300 ? ['W'] : []) : !r.knows[1] && r.gone > 30 ? ['A', 'D'] : []
  return keys.length ? <div className="rally-keys">{keys.map((k) => <Cap key={k} k={k}><Marker text={k} high="calc(var(--h) * 1.5)" fat={1.3} /></Cap>)}</div> : null
}

/** So much of its own height it is over the picture, in percent. */
const OUT = 62
/** A cone comes down before the picture, and goes up again. */
function Wipe({ at, away }: { at: number; away: number }) {
  const y = away > 0 ? -OUT * Math.min(1, away) ** 2 : OUT * Math.min(1, at) ** 0.7 - OUT
  return <div className="rally-wipe" style={{ transform: `translateY(${y}%)` }}><Cone /></div>
}
function Cone({ text }: { text?: string }) {
  return <svg viewBox="-60 -120 120 132" className="rally-cone" aria-hidden={!text}>
    <path d="M-58 -10H58V8Q58 11 55 11H-55Q-58 11 -58 8Z" fill="#25283e" />
    <path d="M-45 -8L-10 -116Q0 -120 10 -116L45 -8Q0 2 -45 -8Z" fill="#ff6018" />
    <path d="M-35.600 -37L-26.600 -65Q0 -58 26.600 -65L35.600 -37Q0 -29 -35.600 -37ZM-19 -88L-15 -100Q0 -96 15 -100L19 -88Q0 -83 -19 -88Z" fill="#fff5d7" />
    <path d="M12 -116L45 -8Q34 -4 25 -3Z" fill="#c43d08" opacity=".45" />
    {text && <g transform="translate(-23 -42) scale(1.72)"><Written text={text} /></g>}
  </svg>
}
const Written = ({ text }: { text: string }) => <foreignObject x="0" y="-7" width="60" height="14"><Marker text={text} high="6px" fat={1.2} colour="#302035" /></foreignObject>

function Result({ r }: { r: Rally }) {
  const place = r.order.indexOf('him') + 1
  // Whoever is a duck is a duck. Number 7 is in it too.
  const names: string[] = r.order.map((who) => (who === 'him' ? 'MOUSE' : who === 'seven' ? 'CONE' : 'DUCK'))
  // The wheels that rolled on without him are in it too.
  if (r.saw.wheelsOff) names.splice(names.indexOf('MOUSE'), 0, 'WHEEL')
  return <div className="rally-result">
    <div className="rally-tape rally-head">
      <Marker text={`${place}${NTH[place]}`} high="calc(var(--h) * 1.7)" fat={1.3} />
      <div>
        <Marker text={clock(r.time)} high="var(--h)" />
        <Marker text={`best ${clock(r.best)}`} high="calc(var(--h) * 0.6)" />
      </div>
      <div>
        <Marker text={`${r.cones} ${r.cones === 1 ? 'cone' : 'cones'}`} high="var(--h)" />
        <Marker text={CUPS[r.cup].name.toLowerCase()} high="calc(var(--h) * 0.6)" />
      </div>
    </div>
    <ol>{names.map((n, i) => <li key={i} className="rally-tape" data-him={n === 'MOUSE' || undefined}><Marker text={`${i + 1} ${n}`} high="calc(var(--h) * 0.72)" /></li>)}</ol>
  </div>
}
