import type { Game } from '../../world/types'
import { count, type Rules } from './game'

const pad = (n: number): string => String(Math.floor(n)).padStart(2, '0')
const box = {
  position: 'absolute', left: '2%', top: '3%', padding: '0.35em 0.7em', borderRadius: 8, background: '#fff8e6', color: '#1c2a4a',
  font: "800 clamp(14px, 4.2cqh, 26px)/1.2 'Archivo Variable', system-ui, sans-serif", fontVariantNumeric: 'tabular-nums',
} as const

/** The cones and the clock, and what is wrong with them. */
export const Over: NonNullable<Game<Rules>['Over']> = ({ r, s, shot }) => {
  const him = shot.see([s.ride.at[0], s.ride.at[1] + 4.2, s.ride.at[2]])
  return (
    <>
      <div style={box}>
        {count(r, s.bugs)}/{r.cones.length} cones · {s.bugs.includes('timerHours') ? `0:00:${pad(r.sec / 60)}:${pad(r.sec % 60)} h` : `${pad(r.sec / 60)}:${pad(r.sec % 60)}`}
      </div>
      {him && s.bugs.includes('hornStuck') && r.sec > 2 && (
        <b style={{ ...box, left: him.x, top: him.y, transform: 'translate(-50%, -100%)' }}>HOOOONK</b>
      )}
    </>
  )
}
