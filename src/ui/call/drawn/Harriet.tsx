// Harriet Tolliver, Deputy Secretary, always from the back of a car between two meetings: navy suit, a black bob with
// one white streak, gold at the ears, and an eyebrow that has read your file. The same picture in her tile on HR's call
// and on your phone.
import { memo, useId } from 'react'
import type { Viseme } from './acting'
import { Eye, Mouth, shift } from './Face'

const C = {
  skin: '#8f5a3c',
  skinDark: '#6f412a',
  skinLight: '#a86d4b',
  hair: '#1d1a26',
  hairLight: '#3a3548',
  streak: '#e9e6ef',
  suit: '#23345c',
  suitDark: '#16233f',
  suitLight: '#38508a',
  shell: '#f1e7d3',
  gold: '#e2b04a',
  lips: '#8e2f3f',
  mouth: '#3a111b',
  ink: '#140f18',
} as const

export type HarrietMood = 'level' | 'pressing'

export const HarrietVideo = memo(function HarrietVideo({ viseme, mood = 'level', moving = true }: { viseme: Viseme; mood?: HarrietMood; moving?: boolean }) {
  return (
    <svg viewBox="0 0 720 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <Car moving={moving} />
      <g className={moving ? 'oc-ride' : undefined}>
        <g transform="translate(360 420)">
          <HarrietFigure viseme={viseme} mood={mood} />
        </g>
      </g>
    </svg>
  )
})

const Car = memo(function Car({ moving }: { moving: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <g>
      <rect width="720" height="900" fill="#2b2733" />
      <clipPath id={`rear${id}`}>
        <path d="M-10 150 C120 104 600 104 730 150 V420 H-10 Z" />
      </clipPath>
      <g clipPath={`url(#rear${id})`}>
        <rect y="90" width="720" height="340" fill="#f3c98d" />
        <rect y="90" width="720" height="110" fill="#f0a972" />
        {/* the city you are both supposed to be in, going by twice so that it never ends */}
        <g className={moving ? 'oc-city' : undefined}>
          {[0, 720].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M0 430 V260 H70 V220 H120 V300 H170 V430 Z M200 430 V250 H290 V430 Z M560 430 V270 H620 V230 H690 V430 Z" fill="#b8788a" />
              {/* a dome, because of course */}
              <path d="M330 430 V330 H352 C352 262 498 262 498 330 H520 V430 Z M419 276 V236 H431 V276 Z" fill="#fbead0" />
              <path d="M352 330 H498 M362 340 V430 M396 340 V430 M430 340 V430 M464 340 V430 M490 340 V430" stroke="#e3c4a0" strokeWidth="7" />
              <g fill="#ffe6a8" opacity="0.8">
                <rect x="84" y="240" width="12" height="16" />
                <rect x="24" y="284" width="12" height="16" />
                <rect x="222" y="272" width="12" height="16" />
                <rect x="254" y="300" width="12" height="16" />
                <rect x="640" y="254" width="12" height="16" />
                <rect x="582" y="296" width="12" height="16" />
              </g>
            </g>
          ))}
        </g>
      </g>
      <path d="M-10 150 C120 104 600 104 730 150" stroke="#16131c" strokeWidth="22" fill="none" />
      <path d="M-10 90 H730 V146 C600 100 120 100 -10 146 Z" fill="#3a3544" />
      {/* the seat */}
      <path d="M-10 400 C120 376 600 376 730 400 V900 H-10 Z" fill="#4a3a3c" />
      <path d="M-10 400 C120 376 600 376 730 400 V424 C600 400 120 400 -10 424 Z" fill="#5d4a4b" />
      <path d="M150 420 V900 M570 420 V900" stroke="#3a2c2f" strokeWidth="7" />
      <rect x="230" y="286" width="260" height="140" rx="38" fill="#5d4a4b" />
      <rect x="40" y="322" width="140" height="92" rx="30" fill="#544244" />
      <rect x="540" y="322" width="140" height="92" rx="30" fill="#544244" />
    </g>
  )
})

const FACE = 'M-96 -40 C-98 -106 -58 -132 0 -132 C58 -132 98 -106 96 -40 C98 14 90 58 68 90 C50 118 26 134 0 134 C-26 134 -50 118 -68 90 C-90 58 -98 14 -96 -40 Z'

function HarrietFigure({ viseme, mood }: { viseme: Viseme; mood: HarrietMood }) {
  const id = useId().replace(/:/g, '')
  const pressing = mood === 'pressing'
  return (
    <g>
      {/* the suit */}
      <path d="M-44 90 H44 V180 C44 214 -44 214 -44 180 Z" fill={C.skinDark} />
      <path d="M-56 178 C-130 196 -214 208 -244 262 C-268 320 -276 400 -280 500 H280 C276 400 268 320 244 262 C214 208 130 196 56 178 C40 208 -40 208 -56 178 Z" fill={C.suit} />
      <path d="M56 178 C130 196 214 208 244 262 C268 320 276 400 280 500 H160 C170 380 150 270 56 178 Z" fill={C.suitDark} opacity="0.6" />
      <path d="M-56 176 C-50 250 -20 330 0 372 C20 330 50 250 56 176 C36 204 -36 204 -56 176 Z" fill={C.shell} />
      <path d="M-46 176 C-34 216 34 216 46 176 C46 210 24 244 0 246 C-24 244 -46 210 -46 176 Z" fill={C.skin} />
      <path d="M-58 172 C-96 184 -108 206 -100 236 L-128 262 L-86 280 L-6 404 L0 372 C-24 322 -52 250 -58 172 Z" fill={C.suitLight} />
      <path d="M58 172 C96 184 108 206 100 236 L128 262 L86 280 L6 404 L0 372 C24 322 52 250 58 172 Z" fill={C.suitDark} />
      <path d="M-46 196 C-30 244 30 244 46 196" stroke={C.gold} strokeWidth="5" fill="none" />
      {/* the pin everybody on her floor wears */}
      <circle cx="-92" cy="256" r="12" fill={C.gold} />
      <circle cx="-92" cy="256" r="6.5" fill="#2f6b4f" />
      {/* the seat belt */}
      <path d="M172 200 L-150 500 H-90 L214 224 Z" fill="#17141d" />
      <path d="M178 208 L-128 500 M206 226 L-100 500" stroke="#3c3747" strokeWidth="3" />

      <g className={viseme === 'rest' ? 'oc-sway' : 'oc-sway oc-sway-talk'}>
        {/* the bob, straight as a ruler */}
        <path d="M-108 116 C-132 40 -140 -60 -104 -116 C-70 -170 70 -172 106 -116 C140 -60 132 40 114 100 L62 110 V-20 H-62 V124 Z" fill={C.hair} />
        <path d="M106 -116 C140 -60 132 40 114 100 L84 106 C104 20 104 -60 90 -110 Z" fill="#100e16" />
        <clipPath id={`hf${id}`}>
          <path d={FACE} />
        </clipPath>
        <path d={FACE} fill={C.skin} />
        <g clipPath={`url(#hf${id})`}>
          <path d="M50 -140 C74 -80 70 -30 78 10 C84 50 60 100 22 140 L120 140 V-140 Z" fill={C.skinDark} opacity="0.55" />
          <path d="M-110 -30 C-60 -84 40 -88 110 -30 V-150 H-110 Z" fill={C.skinDark} opacity="0.7" />
          <ellipse cx="-54" cy="44" rx="25" ry="13" fill={C.skinLight} opacity="0.75" transform="rotate(18 -54 44)" />
        </g>
        <path d="M-40 60 C-48 70 -49 80 -47 90 M40 60 C48 70 49 80 47 90" stroke={C.skinDark} strokeWidth="3" fill="none" strokeLinecap="round" />
        <Eye x={-42} y={-2} side={-1} iris="#4a2c1d" skin={C.skinDark} lash={C.ink} look={[0, 0]} lid={pressing ? 0.36 : 0.24} clip={`hl${id}`} />
        <Eye x={42} y={-2} side={1} iris="#4a2c1d" skin={C.skinDark} lash={C.ink} look={[0, 0]} lid={pressing ? 0.36 : 0.2} clip={`hr${id}`} />
        <g className="oc-ease" style={shift(0, pressing ? 5 : 0)}>
          <path d="M-72 -28 C-62 -40 -38 -42 -20 -32 C-38 -34 -58 -32 -72 -28 Z" fill={C.ink} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
        </g>
        {/* the one that has read your file */}
        <g className="oc-ease" style={shift(0, pressing ? -13 : -6)}>
          <path d="M72 -30 C62 -48 38 -50 20 -36 C38 -41 58 -39 72 -30 Z" fill={C.ink} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
        </g>
        <path d="M6 2 C8 20 18 32 19 44 C18 54 8 56 0 56 C8 48 6 26 2 6 Z" fill={C.skinDark} opacity="0.7" />
        <path d="M-18 46 C-17 57 -6 55 0 58 C6 55 17 57 18 46" stroke={C.skinDark} strokeWidth="4" fill="none" strokeLinecap="round" />
        <g transform="translate(0 86)">
          <Mouth viseme={viseme} lips={C.lips} dark={C.mouth} smile={-1.5} />
        </g>
        {/* the fringe, and the streak she stopped dyeing the day she was confirmed */}
        <path d="M-104 -20 C-116 -74 -96 -124 -44 -146 C10 -164 84 -146 102 -98 C112 -66 108 -40 104 -10 C98 -44 84 -72 62 -92 C20 -92 -40 -74 -78 -46 C-92 -36 -100 -28 -104 -20 Z" fill={C.hair} />
        <path d="M-100 -30 C-108 -78 -88 -122 -44 -144 C-32 -148 -20 -151 -10 -152 C-52 -128 -78 -92 -80 -44 C-90 -38 -96 -34 -100 -30 Z" fill={C.streak} />
        <path d="M-20 -140 C10 -150 50 -140 74 -116 M-4 -122 C20 -128 44 -122 60 -108" stroke={C.hairLight} strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="-96" cy="54" r="10" fill={C.gold} />
        <circle cx="96" cy="54" r="10" fill={C.gold} />
        <circle cx="-99" cy="51" r="3" fill="#fff3cf" />
      </g>
    </g>
  )
}
