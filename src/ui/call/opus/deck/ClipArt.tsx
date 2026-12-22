// The pictures on HR's slides, all from the one disc: a thick black line, flat colours that miss it by a little, and a
// blob behind so that it counts as a design. Each is drawn at its own origin, top left.
import { memo } from 'react'
import { INK } from './Template'

/** An arm, a leg, a sleeve: the colour with a line round it. */
function Limb({ d, w, color, cap = 'round', line = 9 }: { d: string; w: number; color: string; cap?: 'round' | 'butt'; line?: number }) {
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap={cap}>
      <path d={d} stroke={INK} strokeWidth={w + line} />
      <path d={d} stroke={color} strokeWidth={w} />
    </g>
  )
}
/** A shape whose colour was printed a little to the left of its line. */
function Cut({ d, fill, w = 4.5, off = 3 }: { d: string; fill: string; w?: number; off?: number }) {
  return (
    <g>
      <path d={d} fill={fill} transform={`translate(${-off} ${off * 0.7})`} />
      <path d={d} fill="none" stroke={INK} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  )
}

/** He has just been told something wonderful. 210 x 380. */
export const LeapingMan = memo(function LeapingMan() {
  return (
    <g>
      <path d="M14 116 C-6 60 60 8 112 22 C172 4 226 66 206 134 C232 196 196 276 134 268 C80 296 -4 262 10 196 C-8 170 0 140 14 116 Z" fill="#8fd3e8" />
      <path d="M30 210 C60 262 150 262 186 206 C182 256 146 274 128 270 C78 290 30 262 30 210 Z" fill="#5db6d6" />
      <ellipse cx="104" cy="366" rx="62" ry="9" fill="#24385c" opacity="0.25" />
      <path d="M58 334 l-6 14 M104 326 v18 M150 334 l6 14" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      {/* the leg behind, kicked up */}
      <Limb d="M116 206 L158 238 L186 200" w={25} color="#274b8f" cap="butt" />
      <Cut d="M172 208 L196 184 C204 172 220 176 218 190 C216 200 206 214 196 226 Z" fill="#5b3420" />
      {/* the leg in front */}
      <Limb d="M94 206 L56 252 L42 300" w={27} color="#335fae" cap="butt" />
      <Cut d="M28 296 L58 304 L52 322 C36 326 6 322 4 312 C4 302 18 300 28 296 Z" fill="#5b3420" />
      {/* the arm with the briefcase, which is empty */}
      <Limb d="M130 134 L164 98 L172 56" w={22} color="#335fae" cap="butt" />
      <g transform="translate(176 34) rotate(14)">
        <path d="M-12 -4 C-12 -20 12 -20 12 -4" stroke={INK} strokeWidth="5" fill="none" transform="translate(0 -20)" />
        <Cut d="M-36 -24 H36 V22 H-36 Z" fill="#b5713a" />
        <path d="M-36 -4 H36 M-6 -8 h12 v10 h-12 Z" stroke={INK} strokeWidth="4" fill="none" />
        <circle cx="0" cy="24" r="12" fill="#f3b98f" stroke={INK} strokeWidth="4.5" />
      </g>
      {/* the other arm, for the pure joy of it */}
      <Limb d="M78 136 L42 104 L30 58" w={22} color="#335fae" cap="butt" />
      <g transform="translate(27 44) rotate(-12)">
        <Cut d="M-13 14 C-20 0 -16 -14 -12 -16 L-10 -34 C-8 -40 -2 -38 -2 -32 L-1 -18 L4 -34 C7 -40 13 -36 12 -30 L8 -14 L18 -22 C24 -24 26 -18 22 -13 L12 0 L11 14 Z" fill="#f3b98f" w={4} off={2} />
      </g>
      {/* the jacket, open, and the tie on its own journey */}
      <Cut d="M72 128 C88 118 120 118 136 128 L138 214 C118 222 88 222 74 214 Z" fill="#335fae" />
      <path d="M94 122 L105 178 L116 122 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M101 126 h8 l3 12 l-7 6 l-7 -6 Z" fill="#e23b2e" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M104 142 C112 150 122 148 134 158 C146 166 152 160 160 168 L150 180 C138 176 130 182 118 170 C110 164 104 158 100 146 Z" fill="#e23b2e" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
      {/* the head, thrown back */}
      <g transform="rotate(-7 104 92)">
        <path d="M94 104 h20 v18 h-20 Z" fill="#e39f73" stroke={INK} strokeWidth="4" />
        <Cut d="M74 78 C74 52 134 52 134 78 C136 104 124 118 104 118 C84 118 72 104 74 78 Z" fill="#f3b98f" />
        <Cut d="M72 82 C64 50 84 38 102 42 C122 34 146 48 136 82 C130 74 128 68 124 64 C108 70 92 68 84 64 C78 70 76 76 72 82 Z" fill="#6b3a1c" off={2} />
        <path d="M86 82 q5 -7 10 0 M112 82 q5 -7 10 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M86 94 C96 98 112 98 122 94 C120 110 88 110 86 94 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </g>
  )
})

/** Two people who have never met agree on something. 460 x 270. */
export const Handshake = memo(function Handshake() {
  return (
    <g>
      <path d="M52 66 C96 6 176 26 226 14 C300 -8 392 24 414 92 C450 152 420 236 336 238 C270 268 170 262 118 238 C40 232 12 132 52 66 Z" fill="#ffd76a" />
      <g stroke="#f6a821" strokeWidth="9" strokeLinecap="round">
        <path d="M230 30 V2 M296 40 L308 14 M164 40 L152 14 M350 74 L374 54 M110 74 L86 54" />
      </g>
      {/* the hand that is mostly behind: from the right */}
      <Limb d="M470 206 L352 160" w={82} color="#7b2e4e" cap="butt" />
      <path d="M372 118 L342 198" stroke={INK} strokeWidth="26" />
      <path d="M372 120 L343 196" stroke="#fff" strokeWidth="17" />
      <Cut d="M352 112 C326 92 292 78 262 80 C238 82 214 92 206 104 L214 178 C246 196 300 196 326 190 Z" fill="#f4c39c" off={2} />
      {/* the hand in front: from the left */}
      <Limb d="M-10 206 L108 160" w={82} color="#1f4f9c" cap="butt" />
      <path d="M88 118 L118 198" stroke={INK} strokeWidth="26" />
      <path d="M88 120 L117 196" stroke="#fff" strokeWidth="17" />
      <circle cx="104" cy="190" r="4" fill="#e6b53c" stroke={INK} strokeWidth="2.4" />
      <Cut d="M108 114 C138 96 176 84 208 90 C232 94 262 104 280 118 L262 196 C226 208 170 212 134 194 Z" fill="#a8683f" off={2} />
      {/* its fingers, round the other's palm */}
      {[
        'M262 118 C288 118 312 126 326 138',
        'M264 140 C290 142 312 150 324 162',
        'M258 162 C284 166 304 174 314 184',
        'M246 182 C268 188 284 194 292 202',
      ].map((d) => (
        <Limb key={d} d={d} w={19} color="#a8683f" line={8} />
      ))}
      <path d="M236 108 C262 112 270 118 274 130 C272 158 262 180 240 194 L206 190 V106 Z" fill="#a8683f" />
      <path d="M252 128 C262 130 270 130 276 132 M250 150 C260 152 266 154 272 156 M242 170 C252 173 258 176 264 178" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* the other's fingertips, coming up from below, and the thumb over the top */}
      {[
        'M162 216 C160 206 160 198 164 188',
        'M184 220 C182 208 182 200 186 190',
        'M206 220 C205 208 206 200 210 192',
      ].map((d) => (
        <Limb key={d} d={d} w={17} color="#f4c39c" line={8} />
      ))}
      <Limb d="M290 92 C262 84 236 90 214 108" w={24} color="#f4c39c" />
      <path d="M222 98 q-6 4 -8 10" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.9" />
      <path d="M134 128 C150 118 166 112 182 110" stroke="#c98a5e" strokeWidth="6" strokeLinecap="round" fill="none" />
    </g>
  )
})

/** What the clip art has under "pie". 200 x 168. */
export const PieSlice = memo(function PieSlice() {
  return (
    <g>
      <path d="M74 40 C64 28 82 20 72 4 M100 36 C90 24 108 16 98 0 M126 42 C116 30 134 22 124 8" stroke="#8fa6c2" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="102" cy="138" rx="98" ry="26" fill="#fff" stroke={INK} strokeWidth="4.5" />
      <ellipse cx="102" cy="134" rx="70" ry="15" fill="#dbe7f3" />
      {/* the filling, and what got away */}
      <path d="M22 94 L166 72 L174 110 L34 136 C18 138 14 104 22 94 Z" fill="#c3122b" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <g fill="#f0405a" stroke="#7d0718" strokeWidth="2.6">
        <circle cx="52" cy="112" r="11" />
        <circle cx="80" cy="107" r="11" />
        <circle cx="108" cy="103" r="11" />
        <circle cx="136" cy="98" r="11" />
      </g>
      <g fill="#fff" opacity="0.8">
        <circle cx="48" cy="108" r="2.6" />
        <circle cx="76" cy="103" r="2.6" />
        <circle cx="104" cy="99" r="2.6" />
        <circle cx="132" cy="94" r="2.6" />
      </g>
      <path d="M60 128 C58 142 70 144 70 132 M96 122 C95 134 105 135 105 124" fill="#c3122b" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      {/* the bottom crust, and the top one with its lattice */}
      <path d="M34 136 L174 110 L172 122 L38 148 C32 148 32 138 34 136 Z" fill="#d9943f" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
      <path d="M20 94 C50 62 110 46 150 48 C168 50 176 62 168 74 Z" fill="#eeb158" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M50 86 L84 58 M84 82 L118 52 M118 78 L146 52 M52 72 L78 84 M82 60 L116 78 M116 52 L152 72" stroke="#b56f22" strokeWidth="5" strokeLinecap="round" />
      <path d="M146 44 C164 38 184 52 176 70 C186 78 180 92 166 86 C172 70 162 54 146 56 Z" fill="#f6c67a" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    </g>
  )
})

/** What good looks like. Nobody has paid for it. 168 x 126. */
export const StockPhoto = memo(function StockPhoto() {
  return (
    <g>
      <rect x="4" y="6" width="168" height="128" fill="#04113a" opacity="0.35" />
      <rect width="168" height="126" fill="#fff" />
      <svg x="7" y="7" width="154" height="112" viewBox="0 0 154 112">
        <linearGradient id="dk-photo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9f6fb" />
          <stop offset="1" stopColor="#8cc3cf" />
        </linearGradient>
        <rect width="154" height="112" fill="url(#dk-photo)" />
        <g fill="#fff" opacity="0.5">
          <circle cx="20" cy="22" r="15" />
          <circle cx="134" cy="36" r="20" />
          <circle cx="112" cy="8" r="11" />
        </g>
        <rect x="104" y="56" width="50" height="56" fill="#6ba3b3" opacity="0.5" />
        {/* long shiny hair, a blazer, and more teeth than there are */}
        <path d="M44 58 C34 14 58 2 78 4 C104 2 118 22 110 60 C114 78 116 86 108 96 H48 C38 84 42 72 44 58 Z" fill="#7a4421" />
        <path d="M30 112 C32 90 52 84 66 80 H90 C104 84 122 90 124 112 Z" fill="#26365e" />
        <path d="M62 80 L78 104 L94 80 V72 H62 Z" fill="#fff" />
        <path d="M67 62 H89 V80 C84 90 72 90 67 80 Z" fill="#dda07b" />
        <path d="M54 38 C54 16 102 16 102 38 C104 60 92 76 78 76 C64 76 52 60 54 38 Z" fill="#f3c3a0" />
        <path d="M50 46 C48 18 66 10 84 12 C102 12 110 26 106 48 C102 36 96 28 88 24 C76 32 60 32 50 46 Z" fill="#94552b" />
        <path d="M62 41 q5 -5 10 0 M84 41 q5 -5 10 0" stroke="#3b2413" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M63 54 C72 57 84 57 93 54 C91 69 65 69 63 54 Z" fill="#fff" stroke="#b9474a" strokeWidth="2.4" strokeLinejoin="round" />
        {/* the headset, the thumb */}
        <path d="M51 42 C48 4 108 4 105 42" stroke="#2b2f3b" strokeWidth="3.6" fill="none" />
        <rect x="46" y="36" width="9" height="16" rx="4" fill="#2b2f3b" />
        <path d="M50 52 C52 66 60 69 68 68" stroke="#2b2f3b" strokeWidth="2.6" fill="none" />
        <g transform="translate(130 82)">
          <path d="M-12 30 C-14 10 -12 2 -6 -2 L-2 -20 C2 -26 9 -22 8 -14 L6 -4 H16 C22 -3 22 4 18 6 C21 9 20 14 16 15 C18 19 15 23 11 23 C11 27 8 30 4 30 Z" fill="#f3c3a0" stroke="#c98d67" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
        {/* and the thing that says so */}
        <g stroke="#fff" strokeWidth="1.6" opacity="0.6">
          <path d="M-10 122 L164 -10 M-10 60 L70 -6 M84 118 L164 52" />
        </g>
        <text x="77" y="66" textAnchor="middle" transform="rotate(-24 77 60)" className="dk-watermark">
          SAMPLE
        </text>
      </svg>
    </g>
  )
})

/** One shoe, from underneath, toes up. Its middle at (0, 0), 44 x 104. `side` 1 is a right one. */
export function ShoePrint({ side }: { side: 1 | -1 }) {
  return (
    <g transform={`scale(${side} 1)`}>
      <path d="M-18 -8 C-24 -30 -18 -52 0 -52 C18 -52 24 -32 18 -10 C16 0 12 6 12 12 H-10 C-10 4 -16 0 -18 -8 Z" />
      <path d="M-10 20 H12 C15 30 15 50 1 50 C-13 50 -13 30 -10 20 Z" />
      <g stroke="#fff" strokeWidth="2.6" opacity="0.55" fill="none">
        <path d="M-14 -30 H15 M-17 -20 H17 M-15 -10 H16 M-9 32 H12" />
      </g>
    </g>
  )
}

/** Balloons, for the good news or the other kind. 150 x 460. */
export const Balloons = memo(function Balloons() {
  const all: readonly (readonly [x: number, y: number, tilt: number, light: string, main: string, dark: string])[] = [
    [46, 124, -9, '#ffb0a3', '#ec4035', '#a31b17'],
    [104, 172, 10, '#a9d3ff', '#2f7fd6', '#164f97'],
    [84, 68, 3, '#fff2a8', '#f8c10c', '#b98300'],
  ]
  return (
    <g>
      {all.map(([x, y, tilt], i) => (
        <path key={x} d={`M${x + tilt * -0.7} ${y + 58} C${x - 26 + i * 14} ${y + 150} ${x + 32} ${y + 200} 78 452`} stroke="#5b6d88" strokeWidth="2.8" fill="none" />
      ))}
      {all.map(([x, y, tilt, light, main, dark]) => (
        <g key={x} className="dk-bob" transform={`translate(${x} ${y}) rotate(${tilt})`}>
          <path d="M-7 62 L0 50 L7 62 Z" fill={dark} />
          <path d="M0 -54 C34 -54 44 -24 38 2 C32 30 12 52 0 54 C-12 52 -32 30 -38 2 C-44 -24 -34 -54 0 -54 Z" fill={main} />
          <path d="M34 -30 C44 -8 32 30 0 54 C14 26 34 8 34 -30 Z" fill={dark} opacity="0.55" />
          <path d="M-26 -14 C-26 -36 -12 -46 0 -46 C-10 -38 -18 -26 -20 -10 C-20 -4 -26 -4 -26 -14 Z" fill={light} />
        </g>
      ))}
    </g>
  )
})
