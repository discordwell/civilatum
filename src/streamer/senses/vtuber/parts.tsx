// The drawings the VTubers share: an eye, a mouth, the room behind, and the cartoon's marks (steam, tears, a vein,
// zzz). Every element that moves names its part in data-part, and Vtuber.tsx writes the attributes kit.ts gives that
// part.
import type { ReactNode } from 'react'
import type { Rig } from '../avatar/rig'
import type { Painted, Side } from './kit'

/** Names inside one drawing: `url('x')` is url(#...) and `id('x')` the id it points at. */
export type Names = { id: (name: string) => string; url: (name: string) => string }

/** One of the avatars: how it is drawn once, and what every moving part has at this rig and time. */
export type Character = {
  id: string
  name: string
  Drawing: (p: Names) => ReactNode
  paint: (r: Rig, v: Rig, t: number, live: number) => Painted
}

const SIDES: readonly Side[] = ['L', 'R']
export const both = (draw: (side: Side) => ReactNode): ReactNode => SIDES.map((s) => <g key={s}>{draw(s)}</g>)

/** The clips the shared parts cut by: one for each eye and one for the mouth. */
export function Clips({ id }: Names) {
  return (
    <>
      {SIDES.map((s) => (
        <clipPath key={s} id={id(`eye${s}`)}>
          <path data-part={`eye${s}`} />
        </clipPath>
      ))}
      <clipPath id={id('mouth')}>
        <path data-part="mouth" />
      </clipPath>
    </>
  )
}

type EyeProps = { side: Side; white?: string; line: string; lid?: number; low?: number; children: ReactNode }
export function Eye(p: Names & EyeProps) {
  const { side, white = '#fff', line, lid = 7, low = 2.5, children, url } = p
  return (
    <>
      <path data-part={`eye${side}`} fill={white} />
      <g clipPath={url(`eye${side}`)}>
        <g data-part={`iris${side}`}>{children}</g>
        {/* The lid's shadow on the eye. */}
        <path data-part={`lid${side}`} fill="none" stroke={line} strokeOpacity=".28" strokeWidth={lid * 2.6} />
      </g>
      <path data-part={`low${side}`} fill="none" stroke={line} strokeWidth={low} strokeLinecap="round" strokeLinejoin="round" />
      <path data-part={`lid${side}`} fill="none" stroke={line} strokeWidth={lid} strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

type MouthProps = { line: string; dark?: string; edge?: number; children?: ReactNode }
export function Mouth(p: Names & MouthProps) {
  const { line, dark = '#5a1022', edge = 5, children, url } = p
  return (
    <>
      <path data-part="mouth" fill={dark} />
      <g clipPath={url('mouth')}>
        <ellipse data-part="tongue" fill="#f0677c" />
        <path data-part="teethLow" fill="#f3ede4" />
        <path data-part="teeth" fill="#fff" />
        <path data-part="grit" fill="none" stroke={line} strokeWidth="2.6" />
        {children}
      </g>
      <path data-part="lip" fill="none" stroke={line} strokeWidth={edge} strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

export function Brows({ color, width }: { color: string; width: number }) {
  return both((s) => (
    <path data-part={`brow${s}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
  ))
}

/** The marks over a face. They sit in the head's own group, so they go where it goes. */
export function Marks({ ear, chin }: { ear: number; chin: number }) {
  const vein = 'M-6-2Q-2-2-2-6M2-6Q2-2 6-2M6 2Q2 2 2 6M-2 6Q-2 2-6 2'
  return (
    <>
      <g data-part="vein" fill="none" strokeLinecap="round">
        <path d={vein} stroke="#fff" strokeWidth="5" />
        <path d={vein} stroke="#ff2f45" strokeWidth="2.8" />
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} data-part={`steam${i}`} fill="#fff">
          <circle r="1" />
          <circle cx=".9" cy=".5" r=".75" />
          <circle cx="-.85" cy=".55" r=".7" />
        </g>
      ))}
      {both((s) => (
        <path data-part={`tear${s}`} d="M0-7C4-1 5.5 2 5.5 4.5A5.5 5.5 0 0 1-5.5 4.5C-5.5 2-4-1 0-7Z" fill="#8fdcff" stroke="#fff" strokeWidth="1.5" />
      ))}
      {[0, 1, 2].map((i) => (
        <path key={i} data-part={`zzz${i}`} d="M-9-10H9L-9 10H9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <g data-part="shout" stroke="#ffd84d" strokeWidth="8" strokeLinecap="round">
        {[-1, 1].map((d) => (
          <path
            key={d}
            d={`M${200 + d * (ear + 24)} ${chin - 66}l${d * 26}-14M${200 + d * (ear + 26)} ${chin - 36}h${d * 32}M${200 + d * (ear + 24)} ${chin - 6}l${d * 26} 14`}
          />
        ))}
      </g>
    </>
  )
}

/** Four-pointed stars that twinkle beside a happy head. */
export function Sparks({ at, color = '#fff3b0' }: { at: readonly [number, number, number][]; color?: string }) {
  return (
    <>
      {at.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path data-part={`spark${i}`} d="M0-14Q2-2 14 0Q2 2 0 14Q-2 2-14 0Q-2-2 0-14Z" fill={color} />
        </g>
      ))}
    </>
  )
}

/** The lines of gloom down a bored forehead. */
export function Gloom({ x = 200, y, w }: { x?: number; y: number; w: number }) {
  const d = [-0.9, -0.55, -0.2, 0.15, 0.5, 0.85].map((q, i) => `M${x + q * w} ${y}v${[30, 44, 36, 48, 34, 26][i]}`).join('')
  return <path data-part="gloom" d={d} fill="none" stroke="#3f4f8f" strokeWidth="4" strokeLinecap="round" />
}

/** The room behind: a wall lit in the character's two colours, far past the drawing's edges, so it fills any window. */
type RoomProps = { wall: string; floor: string; glows: [string, string]; children?: ReactNode }
export function Room({ id, url, wall, floor, glows, children }: Names & RoomProps) {
  return (
    <>
      <defs>
        <radialGradient id={id('wall')} gradientUnits="userSpaceOnUse" cx="200" cy="120" r="430">
          <stop offset="0" stopColor={wall} />
          <stop offset="1" stopColor={floor} />
        </radialGradient>
        {glows.map((c, i) => (
          <radialGradient key={i} id={id(`glow${i}`)}>
            <stop offset="0" stopColor={c} stopOpacity=".62" />
            <stop offset=".25" stopColor={c} stopOpacity=".5" />
            <stop offset=".6" stopColor={c} stopOpacity=".15" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      {/* A face cut out over the stream leaves its room behind (Vtuber.tsx). */}
      <g data-room>
        <rect x="-900" y="-900" width="2200" height="1300" fill={url('wall')} />
        <circle cx="-70" cy="50" r="330" fill={url('glow0')} />
        <circle cx="480" cy="30" r="340" fill={url('glow1')} />
        {children}
      </g>
    </>
  )
}
