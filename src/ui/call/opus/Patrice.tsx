// Patrice Ommundsen, HR Business Partner, head and shoulders at her desk: silver hair pinned up with a pencil, red
// glasses on a beaded chain, a mustard cardigan, paper clips for earrings. She has said all of this before and she is
// sorry about it. Drawn in the flat style of the neighbours, larger, on a skeleton of a few groups that CSS eases.
// Her drawing's origin is the middle of her face; PatriceRoom puts her behind the desk.
import { memo, useId } from 'react'
import type { ReactNode } from 'react'
import type { Acting, Gaze, Hands, Viseme } from './acting'
import { Eye, Mouth, shift } from './Face'

const C = {
  skin: '#f0c5a6',
  skinDark: '#dba182',
  skinDeep: '#bd7c60',
  blush: '#ea8f78',
  hair: '#dfe1ea',
  hairLight: '#f3f4f9',
  hairDark: '#b3b7c9',
  hairDeep: '#8f94ab',
  frame: '#c62f3a',
  frameDark: '#93202b',
  knit: '#d8982a',
  knitDark: '#b4771a',
  knitDeep: '#8f5c12',
  knitLight: '#ebb650',
  blouse: '#f7f0e1',
  blouseDark: '#dfd3bb',
  bow: '#29406e',
  bowDark: '#1c2f55',
  lips: '#c2454c',
  mouth: '#571b25',
  ink: '#1e1622',
  bead: '#2f8f8a',
} as const

interface HeadPose {
  turn: number // -1 toward the viewer's left
  down: number
  tilt: number // degrees
  look: readonly [number, number]
  lid: number
  brow: number // up is negative
  specs: number // how far down her nose the glasses are
}
const POSES: Record<Gaze, HeadPose> = {
  you: { turn: 0, down: 0, tilt: 0, look: [0, 0], lid: 0.2, brow: 0, specs: 0 },
  form: { turn: 0.2, down: 1, tilt: 2, look: [-1, 9], lid: 0.6, brow: 3, specs: 0 },
  slide: { turn: -1, down: 0.1, tilt: -2.4, look: [-9, 1], lid: 0.24, brow: 0, specs: 0 },
  over: { turn: 0, down: 0.7, tilt: 0, look: [0, -1], lid: 0.14, brow: -8, specs: 36 },
}

export const Patrice = memo(function Patrice({ acting, viseme }: { acting: Acting; viseme: Viseme }) {
  const id = useId().replace(/:/g, '')
  const p = POSES[acting.gaze]
  const { mood } = acting
  const talking = viseme !== 'rest'
  return (
    <g className="oc-breathe">
      <Body />
      <g className="oc-ease-slow" style={{ transform: `translate(0px, 150px) rotate(${p.tilt}deg) translate(${p.turn * 5}px, ${-150 + p.down * 7}px)` }}>
        <g className={talking ? 'oc-sway oc-sway-talk' : 'oc-sway'}>
          <HairBack />
          <Pencil />
          <Earring x={-107} />
          <Earring x={107} />
          <clipPath id={`face${id}`}>
            <path d={FACE} />
          </clipPath>
          <path d={FACE} fill={C.skin} />
          <g clipPath={`url(#face${id})`}>
            {/* the lamp is on the viewer's left: the far side of the face is in shade */}
            <path d="M58 -150 C78 -90 74 -40 84 6 C92 50 70 104 28 146 L130 150 V-150 Z" fill={C.skinDark} opacity="0.5" />
            <path d="M-120 -56 C-60 -84 60 -96 120 -44 V-160 H-120 Z" fill={C.skinDeep} opacity="0.38" />
          </g>
          <g className="oc-ease-slow" style={shift(p.turn * 9, p.down * 11)}>
            <ellipse cx="-62" cy="58" rx="24" ry="15" fill={C.blush} opacity="0.42" />
            <ellipse cx="62" cy="58" rx="24" ry="15" fill={C.blush} opacity="0.36" />
            {/* the lines she has earned */}
            <path d="M-34 62 C-44 72 -47 82 -45 94 M34 62 C44 72 47 82 45 94" stroke={C.skinDark} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M-13 118 q13 6 26 0" stroke={C.skinDark} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M-66 24 q16 11 32 6 M66 24 q-16 11 -32 6" stroke={C.skinDark} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <Eye x={-46} y={0} side={-1} iris="#5f8f96" skin={C.skinDark} lash={C.ink} look={p.look} lid={p.lid} clip={`el${id}`} flick />
            <Eye x={46} y={0} side={1} iris="#5f8f96" skin={C.skinDark} lash={C.ink} look={p.look} lid={p.lid} clip={`er${id}`} flick />
            <g className="oc-ease" style={shift(0, p.brow + (mood === 'warm' ? -3 : 0))}>
              <path className="oc-ease" style={{ transform: `rotate(${mood === 'grave' ? 6 : 0}deg)` }} d="M-74 -46 C-66 -57 -42 -61 -21 -52 C-40 -53 -60 -51 -73 -42 Z" fill={C.hairDeep} stroke={C.hairDeep} strokeWidth="3" strokeLinejoin="round" />
              <path className="oc-ease" style={{ transform: `rotate(${mood === 'grave' ? -6 : 0}deg)` }} d="M74 -46 C66 -57 42 -61 21 -52 C40 -53 60 -51 73 -42 Z" fill={C.hairDeep} stroke={C.hairDeep} strokeWidth="3" strokeLinejoin="round" />
            </g>
            {/* the nose, lit from the left */}
            <path d="M6 4 C10 24 17 38 18 48 C18 57 9 61 1 60 C8 52 6 30 2 8 Z" fill={C.skinDark} opacity="0.75" />
            <path d="M-15 53 C-13 61 -5 60 0 62 C6 61 14 61 16 52" stroke={C.skinDeep} strokeWidth="3.6" fill="none" strokeLinecap="round" />
            <g transform="translate(0 88)">
              <Mouth viseme={viseme} lips={C.lips} dark={C.mouth} smile={mood === 'warm' ? 5 : mood === 'grave' ? -2.5 : 1} />
            </g>
            <Glasses drop={p.specs} />
          </g>
          <g className="oc-ease-slow" style={shift(p.turn * -3, p.down * 3)}>
            <HairFront />
          </g>
        </g>
      </g>
    </g>
  )
})

const FACE = 'M-104 -46 C-108 -116 -62 -146 0 -146 C62 -146 108 -116 104 -46 C106 4 98 56 78 92 C60 124 30 142 0 142 C-30 142 -60 124 -78 92 C-98 56 -106 4 -104 -46 Z'

function HairBack() {
  return (
    <g>
      {/* the knot on top */}
      <path d="M-46 -176 C-66 -222 -28 -250 14 -246 C58 -243 84 -214 66 -172 Z" fill={C.hairDark} />
      <path d="M-34 -184 C-40 -216 -6 -236 26 -228 C6 -222 -10 -206 -14 -180 Z" fill={C.hairLight} opacity="0.75" />
      <path d="M-6 -178 C2 -206 24 -220 48 -216 M24 -176 C32 -196 46 -204 60 -200" stroke={C.hairDeep} strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* the cloud */}
      <path
        d="M-104 60 C-138 52 -150 12 -142 -22 C-160 -64 -138 -118 -104 -134 C-88 -172 -40 -190 2 -186 C48 -190 94 -170 108 -132 C142 -114 158 -62 142 -20 C150 14 138 54 104 60 Z"
        fill={C.hair}
      />
      <path d="M108 -132 C142 -114 158 -62 142 -20 C150 14 138 54 104 60 C118 20 122 -60 96 -116 Z" fill={C.hairDark} />
      <path d="M-128 -28 C-138 -64 -122 -104 -96 -120 M-130 18 C-138 0 -136 -14 -130 -24" stroke={C.hairDark} strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
}

/** Swept across from her left, and tucked behind the glasses. */
function HairFront() {
  return (
    <g>
      <path
        d="M-112 34 C-126 -8 -126 -62 -104 -98 C-80 -136 -36 -158 10 -156 C64 -156 108 -128 116 -78 C122 -40 120 0 112 34 C108 0 104 -26 92 -48 C82 -66 66 -80 50 -90 C22 -74 -22 -66 -58 -64 C-82 -58 -100 -30 -112 34 Z"
        fill={C.hair}
      />
      <path d="M-98 -76 C-72 -122 -26 -146 18 -142 C-18 -128 -44 -106 -58 -72 C-74 -72 -88 -66 -100 -50 Z" fill={C.hairLight} />
      <path d="M50 -90 C22 -74 -22 -66 -58 -64 C-34 -72 0 -98 40 -128 M50 -90 C58 -104 60 -118 58 -132 M66 -80 C80 -92 90 -104 92 -116" stroke={C.hairDark} strokeWidth="3.6" fill="none" strokeLinecap="round" />
    </g>
  )
}

/** Every form starts with this pencil. It has been up there since spring. */
function Pencil() {
  return (
    <g transform="translate(10 -204) rotate(-24)">
      <rect x="-96" y="-6" width="164" height="12" fill="#f0b429" />
      <rect x="-96" y="-6" width="164" height="4" fill="#f9d06a" />
      <rect x="-110" y="-7" width="14" height="14" fill="#b9bec9" />
      <rect x="-124" y="-7" width="15" height="14" rx="4" fill="#e8848c" />
      <path d="M68 -6 L88 0 L68 6 Z" fill="#f0d5ae" />
      <path d="M81 -2.2 L88 0 L81 2.2 Z" fill={C.ink} />
      {/* the hair that holds it */}
      <path d="M-26 -20 C-14 -10 -14 14 -26 26 C-2 32 26 28 34 20 C24 8 24 -12 34 -22 Z" fill={C.hairDark} />
      <path d="M-14 -16 C-6 -6 -6 10 -14 22" stroke={C.hairDeep} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Earring({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 46)`}>
      <ellipse cx={x > 0 ? -5 : 5} cy="-10" rx="11" ry="17" fill={C.skinDark} />
      <g className="oc-dangle">
        <path d="M0 0 V26 a6 6 0 0 0 12 0 V8 a4 4 0 0 0 -8 0 V24" transform="translate(-6 2)" stroke="#d2a13a" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    </g>
  )
}

/** One lens, its middle at (0, 0) and its wing to the right. */
const LENS = 'M-37 -12 C-36 -26 -16 -29 8 -29 C26 -29 40 -34 51 -42 C53 -18 46 10 32 22 C16 33 -14 32 -27 19 C-35 10 -38 0 -37 -12 Z'

function Glasses({ drop }: { drop: number }) {
  return (
    <g className="oc-ease" style={shift(0, drop)}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 47} 5) scale(${side} 1)`}>
          <path d="M44 -28 L62 -30" stroke={C.frameDark} strokeWidth="8" strokeLinecap="round" />
          <path d={LENS} fill="#fff" fillOpacity="0.13" />
          <path d={side < 0 ? 'M22 -26 L36 -30 L10 28 L-6 28 Z' : 'M-8 -27 L6 -28 L-16 24 L-26 17 Z'} fill="#fff" opacity="0.2" />
          <path d={LENS} fill="none" stroke={C.frame} strokeWidth="8.5" strokeLinejoin="round" />
          <path d="M-30 -21 C-18 -27 20 -24 47 -38" stroke="#ee7b80" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="44" cy="-31" r="2.6" fill="#ffe9c9" />
        </g>
      ))}
      <path d="M-11 -7 C-6 -14 6 -14 11 -7" stroke={C.frame} strokeWidth="7.5" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Body() {
  return (
    <g>
      {/* the neck, in the head's shadow */}
      <path d="M-46 84 H46 V176 C46 200 -46 200 -46 176 Z" fill={C.skinDark} />
      <path d="M-46 120 C-30 160 30 160 46 120 V84 H-46 Z" fill={C.skinDeep} opacity="0.6" />
      {/* the cardigan */}
      <path d="M-62 172 C-120 188 -196 200 -226 246 C-250 290 -262 360 -268 460 H268 C262 360 250 290 226 246 C196 200 120 188 62 172 C40 200 -40 200 -62 172 Z" fill={C.knit} />
      <path d="M62 172 C120 188 196 200 226 246 C250 290 262 360 268 460 H150 C160 360 150 260 62 172 Z" fill={C.knitDark} opacity="0.55" />
      <path d="M-226 246 C-206 300 -196 380 -196 460 H-268 C-262 360 -250 290 -226 246 Z" fill={C.knitDark} opacity="0.4" />
      <path d="M-196 460 C-194 390 -200 320 -214 276 M196 460 C194 390 200 320 214 276" stroke={C.knitDeep} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
      {/* the blouse, and its bow */}
      <path d="M-58 170 C-40 192 40 192 58 170 L74 190 C66 280 30 380 22 460 H-22 C-30 380 -66 280 -74 190 Z" fill={C.blouse} />
      <path d="M0 210 V460 M-34 236 C-28 300 -16 390 -12 460 M34 236 C28 300 16 390 12 460" stroke={C.blouseDark} strokeWidth="3" fill="none" />
      <path d="M-60 168 C-38 196 38 196 60 168 L66 186 C40 212 -40 212 -66 186 Z" fill={C.bow} />
      <path d="M-8 206 C-32 226 -44 272 -40 306 L-14 294 C-14 262 -4 236 6 214 Z" fill={C.bowDark} />
      <path d="M8 206 C32 226 46 268 44 298 L18 304 C16 264 8 236 -4 214 Z" fill={C.bow} />
      <path d="M0 204 C-30 176 -74 180 -80 200 C-82 224 -34 232 0 210 Z M0 204 C30 176 74 180 80 200 C82 224 34 232 0 210 Z" fill={C.bow} />
      <path d="M-14 206 C-34 200 -54 198 -68 204 M14 206 C34 200 54 198 68 204" stroke={C.bowDark} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <rect x="-15" y="192" width="30" height="26" rx="10" fill={C.bowDark} />
      <g fill={C.blouse}>
        {DOTS.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x} cy={y} r="2.7" />
        ))}
      </g>
      {/* the cardigan's ribbed edge, with buttons as big as her patience */}
      <path d="M-72 184 C-62 280 -40 380 -34 460 H-58 C-66 380 -92 290 -98 190 Z" fill={C.knitLight} />
      <path d="M72 184 C62 280 40 380 34 460 H58 C66 380 92 290 98 190 Z" fill={C.knitLight} />
      <path d="M-85 190 C-78 290 -52 380 -46 460 M85 190 C78 290 52 380 46 460" stroke={C.knitDark} strokeWidth="2.4" fill="none" opacity="0.6" />
      <g fill={C.knitDeep}>
        <circle cx="67" cy="300" r="9" />
        <circle cx="54" cy="362" r="9" />
      </g>
      {/* a badge that says she may */}
      <g transform="translate(-134 262) rotate(-3)">
        <rect x="-5" y="-8" width="10" height="14" rx="2" fill="#a9b0bc" />
        <rect x="-32" y="2" width="64" height="44" rx="5" fill="#f4f6fa" />
        <rect x="-32" y="2" width="64" height="13" rx="5" fill="#1b2f55" />
        <rect x="-26" y="20" width="16" height="20" rx="2" fill="#c7d2e6" />
        <path d="M-4 23 H25 M-4 30 H18 M-4 37 H22" stroke="#9aa5b8" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* the chain her glasses hang from: beads, from behind the ears to the shoulders */}
      <path d="M-110 24 C-140 90 -138 160 -92 190 M110 24 C140 90 138 160 92 190" stroke={C.bead} strokeWidth="6" strokeLinecap="round" strokeDasharray="0.1 11" fill="none" />
      <path d="M-110 24 C-140 90 -138 160 -92 190 M110 24 C140 90 138 160 92 190" stroke="#d2a13a" strokeWidth="1.6" fill="none" opacity="0.8" />
    </g>
  )
}
const DOTS: readonly (readonly [number, number])[] = [
  [-60, 192], [-44, 214], [-36, 194], [60, 192], [44, 214], [36, 194], [-26, 250], [-28, 278], [28, 244], [32, 274], [-22, 230], [22, 224],
]

// ---------- hands ----------

/** Her hands, over the desk and in front of everything: folded on the form, or up beside her face. */
export function PatriceHands({ hands }: { hands: Hands }) {
  const up = hands === 'quotes' ? 'both' : typeof hands === 'number' ? 'one' : 'none'
  return (
    <g>
      <g className="oc-arm" style={{ transform: up === 'none' ? 'translate(-214px, 640px) rotate(20deg)' : 'translate(-206px, 176px) rotate(-6deg)' }}>
        <RaisedHand fingers={hands === 'quotes' ? 2 : typeof hands === 'number' ? hands : 1} bend={hands === 'quotes'} thumb={1} />
      </g>
      <g className="oc-arm" style={{ transform: up === 'both' ? 'translate(206px, 176px) rotate(6deg)' : 'translate(214px, 640px) rotate(-20deg)' }}>
        <RaisedHand fingers={2} bend thumb={-1} />
      </g>
      <g className="oc-arm" style={{ transform: up === 'none' ? 'translate(0px, 352px)' : 'translate(0px, 430px)' }}>
        <FoldedHands writing={hands === 'writing'} />
      </g>
    </g>
  )
}

// Fingers from the thumb's side: index, middle, ring, little: where each starts on the palm, and how long it is.
const FINGERS: readonly (readonly [x: number, len: number, lean: number])[] = [
  [24, 60, 9],
  [4, 68, -3],
  [-13, 58, -3],
  [-30, 42, -7],
]

/** A palm held up to the camera, wrist at (0, 0), with the first `fingers` fingers up. */
function RaisedHand({ fingers, bend, thumb }: { fingers: 1 | 2 | 3; bend: boolean; thumb: 1 | -1 }) {
  return (
    <g transform={`scale(${thumb} 1)`}>
      <path d="M-34 8 C-40 90 -58 200 -66 330 H66 C58 200 42 90 36 8 Z" fill={C.knit} />
      <path d="M36 8 C42 90 58 200 66 330 H30 C28 200 22 90 14 8 Z" fill={C.knitDark} opacity="0.5" />
      <path d="M-38 -4 H40 L42 24 C20 32 -20 32 -41 24 Z" fill={C.knitLight} />
      <path d="M-24 -2 V26 M-8 -2 V29 M8 -2 V29 M24 -2 V26" stroke={C.knitDark} strokeWidth="2.6" opacity="0.7" />
      {FINGERS.map(([x, len, lean], i) =>
        i < fingers ? (
          <g key={x} transform={`translate(${x} -70) rotate(${lean})`}>
            <g className={bend ? 'oc-quote' : undefined}>
              <rect x="-9.5" y={-len} width="19" height={len + 18} rx="9.5" fill={C.skin} />
              <path d={`M-9.5 ${-len * 0.8} V8 M-5 ${-len * 0.48} q5 3 10 0`} stroke={C.skinDark} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
          </g>
        ) : null,
      )}
      <path d="M-40 -58 C-42 -84 -26 -90 -4 -90 C20 -90 34 -84 34 -62 C36 -36 30 -14 26 0 H-26 C-32 -18 -38 -36 -40 -58 Z" fill={C.skin} />
      {FINGERS.map(([x], i) =>
        i >= fingers ? (
          <g key={x}>
            <rect x={x - 9} y="-92" width="18" height="40" rx="9" fill={C.skin} stroke={C.skinDark} strokeWidth="2.6" />
            <path d={`M${x - 4} -62 q4 3 8 0`} stroke={C.skinDark} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ) : null,
      )}
      {/* the thumb, across the fingers it holds down */}
      <path d="M31 -24 C28 -42 10 -52 -10 -52" stroke={C.skinDark} strokeWidth="24" fill="none" strokeLinecap="round" />
      <path d="M31 -24 C28 -42 10 -52 -10 -52" stroke={C.skin} strokeWidth="19" fill="none" strokeLinecap="round" />
      <path d="M-15 -56 q-3 4 0 8" stroke={C.skinDark} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  )
}

/** Both hands on the desk: one over the other, and the pen she writes you down with. */
function FoldedHands({ writing }: { writing: boolean }): ReactNode {
  return (
    <g>
      <path d="M-262 74 C-210 20 -130 -6 -62 4 L-54 56 C-120 60 -180 90 -230 130 Z" fill={C.knit} />
      <path d="M262 74 C210 20 130 -6 62 4 L54 56 C120 60 180 90 230 130 Z" fill={C.knitDark} />
      <path d="M-76 0 L-54 2 L-46 58 L-70 60 Z M76 0 L54 2 L46 58 L70 60 Z" fill={C.knitLight} />
      <path d="M52 4 C24 -8 -10 -4 -30 12 C-40 24 -36 44 -22 50 C4 60 34 58 50 54 Z" fill={C.skinDark} />
      <g className={writing ? 'oc-writing' : undefined}>
        {writing && (
          <g transform="translate(18 26) rotate(24)">
            <rect x="-5" y="-112" width="10" height="120" rx="4" fill="#1b2f55" />
            <rect x="-5" y="-112" width="10" height="16" rx="4" fill="#d2a13a" />
          </g>
        )}
        <path d="M-52 4 C-30 -8 6 -8 26 2 C40 8 44 20 38 28 C44 36 38 46 28 46 C4 56 -30 58 -50 54 Z" fill={C.skin} />
        <path d="M0 12 C14 14 28 18 38 28 M-4 28 C10 30 22 32 32 40" stroke={C.skinDark} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>
    </g>
  )
}
