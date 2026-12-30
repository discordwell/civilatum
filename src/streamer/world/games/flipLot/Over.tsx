import type { CSSProperties, FC } from 'react'
import { clamp, ease, mix } from '../../../roll/math'
import { Cap } from '../../hands'
import type { Shot, State, World } from '../../types'
import { has } from './bugs'
import { EVENING, longOf, NAMED, SHOW, type Evening } from './state'
import * as go from './go'
import { Hints } from './hints'
import { PADDLE, paddleAt } from './juror'
import { juryOf } from './jury'
import { BACK, HOPS, seaAt, threw } from './sun'
import { DRAWN, type Wish } from './wish'
import './over.css'

// What lies over the picture: the name of the go, which gets longer; what the jury wants; and the sun, which is the clock.

/** The words that still fit, by how wide the picture is for its height: the oldest leave on the left. */
const roomIn = ({ w, h }: Shot): number => (w / h < 1.25 ? 34 : 46)
function sentence(words: readonly string[], room: number): { cut: boolean; words: string[] } {
  const out: string[] = []
  let long = 0
  for (const w of [...words].reverse()) {
    long += w.length + 2
    if (out.length && long > room) break
    out.unshift(w)
  }
  return { cut: out.length < words.length, words: out }
}

function Drawing({ wish }: { wish: Wish }) {
  return <svg viewBox="-1.12 -1.12 2.24 2.24" aria-hidden>
    {DRAWN[wish].map((l, i) => <polyline key={i} className={l.red ? 'red' : undefined} points={l.p.map(([x, y]) => `${x.toFixed(3)},${(-y).toFixed(3)}`).join(' ')} />)}
  </svg>
}
const WANTS: Record<Wish, string> = { fly: 'Fly without the car', bucket: 'The bucket', pins: 'Knock over ten pins in one go', moon: 'The moon', jury: 'Hit the third duck' }

/** The first time the third turns his paddle round, it is there in his wing for so many ticks, and then comes out of the picture's middle into its corner, in so many. */
const FLIES = { after: 42, takes: 32 }
/** Where it is on its way, measured from its place in the corner (over.css). Null: he has not shown it yet. */
function onItsWay(r: Evening, s: State, shot: Shot): CSSProperties | null {
  const u = r.told ? (s.tick - r.told - FLIES.after) / FLIES.takes : r.seen ? 1 : 0, me = juryOf(s)
  if (u <= 0) return null
  const from = u < 1 && me && shot.see(paddleAt(me, 2))
  if (!from) return {}
  const em = Math.max(8.5, shot.h * 0.0275), k = ease(u)
  const x = Math.max(6, shot.w * 0.016) + 7.25 * em, y = Math.max(6, shot.h * 0.018) + 2.2 * em
  const size = (PADDLE * shot.h) / (2 * Math.tan(shot.wide / 2) * from.far) / (4.4 * em)
  return { transform: `translate(${(from.x - x) * (1 - k)}px, ${(from.y - y) * (1 - k)}px) scale(${mix(size, 1, k) + 0.7 * Math.sin(Math.PI * k)}) rotate(${mix(-6, 2.4, k)}deg)` }
}

/** The third writes instead. */
const PEN = 99
/** A number that goes up quickly. */
const near = (n: number): string => Math.round(n).toLocaleString('en-US')

const Name: FC<{ words: readonly string[]; times: number; points: number; said: number; age: number; done: boolean; room: number; marks?: readonly (number | null)[] }> = ({ words, times, points, said, age, done, room, marks }) => {
  const s = sentence(words, room)
  return <div className="flip-name" data-done={done || undefined}>
    <p>{s.cut && <span>… </span>}{s.words.map((w, i) => {
      const last = i === s.words.length - 1
      return <span key={`${words.length - s.words.length + i}${last ? `:${said}` : ''}`} data-new={(last && !done) || undefined}>{last && !done ? [...w].map((c, k) => <i key={k} style={{ animationDelay: `${k * 14}ms` }}>{c === ' ' ? '\u00a0' : c}</i>) : w}{last ? '' : ', '}</span>
    })}</p>
    <div className="flip-points" style={{ transform: `scale(${1 + 0.3 * Math.exp(-age / 5) * Math.cos(age * 0.5)})` }}>
      {times > 1 && <b>x{times}</b>}<span>{near(points)}</span>
    </div>
    {marks && <div className="flip-marks">{marks.map((m, i) => m !== null && <em key={i} data-zero={m === 0 || undefined}>{m === PEN ? '✎' : m}</em>)}</div>}
  </div>
}

/** The horn does not stop. */
function Honk({ s, shot }: { s: State; shot: Shot }) {
  const [x, y, z] = s.ride.at, at = shot.see([x, y + 4.4, z])
  return at && <b className="flip-honk" style={{ left: at.x, top: Math.max(at.y, 30), transform: `translate(-50%, -100%) rotate(${Math.sin(s.tick * 1.3) * 4}deg)` }}>HOOOONK</b>
}

/** Written where it hits the sea, smaller each time. */
function SunBoing({ r, shot }: { r: Evening; shot: Shot }) {
  const it = threw(r), at = it && it.ago < 40 && r.t < BACK - 20 && shot.see(seaAt(shot.at))
  return at ? <b key={it.i} className="flip-boing" style={{ left: at.x, top: at.y, fontSize: `max(12px, ${13 * HOPS[it.i]!.flat}cqh)` }}>BOING</b> : null
}

export const Over: FC<{ r: Evening; s: State; w: World; shot: Shot; press(key: string): void }> = ({ r, s, shot, press }) => {
  const minus = has(s, 'scoreNegative') ? -1 : 1, kick = has(s, 'everythingKickflip')
  if (r.phase === 'title') {
    return <div className="flip-press" onPointerDown={() => press('Enter')}>
      {r.age > 40 && <Cap k="W" />}
    </div>
  }
  const g = r.go && go.counts(r.go) ? r.go : null
  const last = r.last && s.tick - r.last.tick < NAMED ? r.last : null
  const since = last ? s.tick - last.tick - SHOW.first : 0
  const share = r.left / longOf(r.round)
  const sec = Math.ceil(r.left / 60)
  const play = r.phase === 'play', way = onItsWay(r, s, shot)
  return <div className="flip-over">
    {play && <div className="flip-sun" data-late={sec <= 10 || undefined}>
      <span style={{ transform: `translateY(${(1 - share) * 1.62}em)` }} />
      <hr />
      {sec <= 10 && <b>{sec}</b>}
    </div>}
    <Hints r={r} s={s} />
    <SunBoing r={r} shot={shot} />
    {has(s, 'hornStuck') && r.t > 60 && (r.phase === 'play' || r.phase === 'verdict') && <Honk s={s} shot={shot} />}
    {r.paused && <div className="flip-pause"><button onClick={() => press('p')}>Resume</button></div>}
    {(play || r.phase === 'verdict') && <div className="flip-wants">
      <div className="flip-paddle" data-got={r.total >= r.target || undefined}>
        <div><b>{near(r.total * minus)}</b><small>of {near(r.target * minus)}</small><u style={{ width: `${clamp(r.total / r.target) * 100}%` }} /></div>
      </div>
      {way && <div className="flip-paddle" style={way} data-got={r.seen || undefined} data-now={(play && r.total >= r.target && !r.seen) || undefined} aria-label={WANTS[r.wish]} role="img">
        <div><Drawing wish={r.wish} />{r.seen && <svg className="flip-tick" viewBox="0 0 10 10" aria-hidden><polyline points="1.5,5.5 4,8.4 8.8,1.4" /></svg>}</div>
      </div>}
    </div>}
    {play && g && <Name words={g.words.map((w) => (kick ? 'KICKFLIP' : w.text))} times={go.times(g)} points={go.points(g) * minus} said={g.said} age={s.tick - g.said} done={false} room={roomIn(shot)} />}
    {play && !g && last && <Name words={last.name.split(', ')} times={last.times} points={last.points * minus} said={last.tick} age={s.tick - last.tick} done room={roomIn(shot)}
      marks={s.fall || r.near > 0.2 ? undefined : [0, 1, 2].map((i) => (since >= i * SHOW.next ? (i === 0 ? 10 : i === 1 ? Math.min(10, Math.floor(last.points / EVENING.mark)) * minus : last.got ? (r.wish === 'jury' ? 10 : PEN) : 0) : null))} />}
  </div>
}
