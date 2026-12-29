import type { FC } from 'react'
import type { State } from '../../types'
import { comes, T, type Odd } from './odd'

/** Two bugs lie over the picture: the inside of the cheese, and the old game that opens instead. */
export const OddOver: FC<{ o: Odd; s: State }> = ({ o, s }) => <>
  {comes(s, 'cameraInside') > 0.8 && !s.fall && !s.held && s.ride.kind === 'wheel' && <Inside turn={s.ride.turn} lean={s.ride.lean} />}
  {s.tick - o.old < T.old && <Old s={s} t={s.tick - o.old} />}
</>

/** Yellow all round, and the island through its holes: they go round as it rolls, and the missing wedge comes by once a turn. */
const HOLES = [[0, 0, 15], [27, 8, 9], [-24, 14, 11], [9, -28, 10], [-14, -25, 7], [18, 30, 8], [-33, -10, 6], [38, -17, 7], [-12, 36, 9], [40, 26, 6], [-42, 26, 7], [28, -40, 8]] as const
const Inside: FC<{ turn: number; lean: number }> = ({ turn, lean }) => {
  const a = ((turn * 180) / Math.PI) % 360
  return <svg className="odd-inside" viewBox="-80 -45 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <defs><mask id="odd-holes"><rect x="-120" y="-120" width="240" height="240" fill="#fff" /><g transform={`rotate(${a + lean * 40})`} fill="#000">
      {HOLES.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />)}<path d="M0 0L34 110L-34 110z" /></g></mask></defs>
    <g mask="url(#odd-holes)"><rect x="-120" y="-120" width="240" height="240" fill="#ffbe2e" /><g transform={`rotate(${a + lean * 40})`} fill="none" stroke="#e08f12" strokeWidth="2.4">
      {HOLES.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r + 1.6} />)}</g></g></svg>
}

/** What CAR GAME (1) wrote into its corner: a great many digits, and that it should look good. */
const Old: FC<{ s: State; t: number }> = ({ s, t }) => <div className="odd-old" style={{ opacity: t < 6 || t > T.old - 6 ? 0.4 : 1 }}>
  <b>CAR GAME (1)</b><p>v0.0.1 (DEBUG)<br />speed = {(Math.abs(s.ride.v) * 1.0000473).toString()}<br />time = {(t / 60).toString()}<br />TODO: make the hud look good</p></div>
