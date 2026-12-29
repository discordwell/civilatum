// The name of a place when he comes to it: a file in the trash, for two seconds and a half.
import { useRef } from 'react'
import type { Shot, State, World } from '../types'
import { Ink } from './ink'
import { TILE } from './room'
import './words.css'

const LASTS = 150
export function Arrived({ s, w, shot }: { s: State; w: World; shot: Shot }) {
  const mem = useRef<{ place: string | null; since: number }>({ place: s.place, since: -999 })
  const file = w.map.places.find((p) => p.id === s.place && p.rx)?.file
  if (mem.current.place !== s.place) mem.current = { place: s.place, since: file ? s.tick : -999 }
  const age = s.tick - mem.current.since
  if (!file || age < 0 || age > LASTS || shot.h < TILE) return null
  const high = Math.max(11, shot.h * 0.032)
  const came = Math.min(1, age / 12), gone = Math.max(0, (age - LASTS + 14) / 14)
  const y = -70 * (1 - came) ** 2 + 6 * Math.sin(came * Math.PI) - 70 * gone ** 2
  const open = Math.max(0, Math.min(1, (age - 14) / 10))
  return (
    <div className="signs-over">
      <div className="signs-file" style={{ transform: `translateY(${y.toFixed(1)}px)`, gap: high * 0.7, padding: `${high * 0.5}px ${high}px ${high * 0.5}px ${high * 0.7}px` }}>
        <svg width={high * 2.2} height={high * 1.8} viewBox="0 0 44 36" strokeLinejoin="round" stroke="#302035" strokeWidth="2.4" aria-hidden>
          <path d="M3 5H16L20 9H40V33H3Z" fill="#dd9f1b" />
          <path d={`M3 33L${3 + 5 * open} ${13 + 5 * open}H${40 + 3 * open}L40 33Z`} fill="#ffc63a" />
        </svg>
        <Ink text={file} high={high} seed={3} wobble={0.7} />
      </div>
    </div>
  )
}
