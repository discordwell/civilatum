import type { FC } from 'react'
import { clamp } from '../../../roll/math'
import type { Shot, State, World } from '../../types'
import { EVENING, SHOW, type Evening } from './evening'
import * as go from './go'
import { TITLE } from './letters'
import { DRAWN, type Wish } from './wish'
import './over.css'

// What lies over the picture: the name of the go, which gets longer; what the jury wants; and the sun, which is the clock.

/** The words that still fit: the oldest leave on the left. */
const ROOM = 46
function sentence(words: readonly string[]): { cut: boolean; words: string[] } {
  const out: string[] = []
  let long = 0
  for (const w of [...words].reverse()) {
    long += w.length + 2
    if (out.length && long > ROOM) break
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

/** A number that goes up quickly. */
const near = (n: number): string => Math.round(n).toLocaleString('en-US')

const Name: FC<{ words: readonly string[]; times: number; points: number; said: number; age: number; done: boolean; marks?: readonly (number | null)[] }> = ({ words, times, points, said, age, done, marks }) => {
  const s = sentence(words)
  return <div className="flip-name" data-done={done || undefined}>
    <p>{s.cut && <span>… </span>}{s.words.map((w, i) => {
      const last = i === s.words.length - 1
      return <span key={`${w}${last ? said : ''}`} data-new={(last && !done) || undefined}>{last && !done ? [...w].map((c, k) => <i key={k} style={{ animationDelay: `${k * 14}ms` }}>{c === ' ' ? '\u00a0' : c}</i>) : w}{last ? '' : ', '}</span>
    })}</p>
    <div className="flip-points" style={{ transform: `scale(${1 + 0.3 * Math.exp(-age / 5) * Math.cos(age * 0.5)})` }}>
      {times > 1 && <b>x{times}</b>}<span>{near(points)}</span>
    </div>
    {marks && <div className="flip-marks">{marks.map((m, i) => m !== null && <em key={i} data-zero={m === 0 || undefined}>{m < 0 ? '✎' : m}</em>)}</div>}
  </div>
}

export const Over: FC<{ r: Evening; s: State; w: World; shot: Shot; press(key: string): void }> = ({ r, s, shot, press }) => {
  if (r.phase === 'title') {
    const at = shot.see([TITLE.x, TITLE.y - 3.2, TITLE.z])
    return <div className="flip-press" onPointerDown={() => press('Enter')}>
      {at && r.age > 40 && <span style={{ left: at.x, top: at.y, opacity: r.age % 70 < 46 ? 1 : 0.25 }}>press anything</span>}
    </div>
  }
  const g = r.go && go.counts(r.go) ? r.go : null
  const last = r.last && s.tick - r.last.tick < 200 ? r.last : null
  const since = last ? s.tick - last.tick - SHOW.first : 0
  const share = r.left / (EVENING.long * 60)
  const sec = Math.ceil(r.left / 60)
  const play = r.phase === 'play'
  return <div className="flip-over">
    {play && <div className="flip-sun" data-late={sec <= 10 || undefined}>
      <span style={{ transform: `translateY(${(1 - share) * 1.62}em)` }} />
      <hr />
      {sec <= 10 && <b>{sec}</b>}
    </div>}
    {(play || r.phase === 'verdict') && <div className="flip-wants">
      <div className="flip-paddle" data-got={r.total >= r.target || undefined}>
        <div><b>{near(r.total)}</b><small>of {near(r.target)}</small><u style={{ width: `${clamp(r.total / r.target) * 100}%` }} /></div>
      </div>
      <div className="flip-paddle" data-got={r.seen || undefined} aria-label={WANTS[r.wish]} role="img">
        <div><Drawing wish={r.wish} />{r.seen && <svg className="flip-tick" viewBox="0 0 10 10" aria-hidden><polyline points="1.5,5.5 4,8.4 8.8,1.4" /></svg>}</div>
      </div>
    </div>}
    {play && g && <Name words={g.words.map((w) => w.text)} times={go.times(g)} points={go.points(g)} said={g.said} age={s.tick - g.said} done={false} />}
    {play && !g && last && <Name words={last.name.split(', ')} times={last.times} points={last.points} said={last.tick} age={s.tick - last.tick} done
      marks={r.near > 0.2 ? undefined : [0, 1, 2].map((i) => (since >= i * SHOW.next ? (i === 0 ? 10 : i === 1 ? Math.min(10, Math.floor(last.points / EVENING.mark)) : last.got ? -1 : 0) : null))} />}
  </div>
}
