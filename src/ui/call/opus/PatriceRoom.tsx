// Patrice's camera: her office, and her in it. The plants belonged to people who left. Each pot still has its tag,
// and one pot is empty. Moving boxes come flat, so there is always room for more of them.
import { memo } from 'react'
import type { ReactNode } from 'react'
import type { Acting, Viseme } from './acting'
import { Patrice, PatriceHands } from './Patrice'

/** The picture's box, and the middle of her face in it. */
export const ROOM_W = 1440
export const ROOM_H = 854
const HER = { x: 600, y: 272 }

/** Her video. CSS zooms the inside (.oc-zoom) so that a small tile still shows her face. */
export const PatriceVideo = memo(function PatriceVideo({ acting, viseme, nth }: { acting: Acting; viseme: Viseme; nth: number }) {
  return (
    <svg viewBox={`0 0 ${ROOM_W} ${ROOM_H}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <g className="oc-zoom">
        <Room nth={nth} />
        <g transform={`translate(${HER.x} ${HER.y})`}>
          <Patrice acting={acting} viseme={viseme} />
        </g>
        <Desk />
        <g transform={`translate(${HER.x} ${HER.y})`}>
          <PatriceHands hands={acting.hands} />
        </g>
      </g>
    </svg>
  )
})

const Room = memo(function Room({ nth }: { nth: number }) {
  return (
    <g>
      <rect width={ROOM_W} height={ROOM_H} fill="#8b9c8c" />
      <rect y="452" width={ROOM_W} height={ROOM_H - 452} fill="#6c7d6f" />
      <rect y="444" width={ROOM_W} height="12" fill="#a5b3a2" />
      <rect y="456" width={ROOM_W} height="5" fill="#56665a" />
      {/* daylight across the wall, in the blinds' slats */}
      <linearGradient id="oc-daylight">
        <stop offset="0" stopColor="#f7e9b8" stopOpacity="0.26" />
        <stop offset="1" stopColor="#f7e9b8" stopOpacity="0" />
      </linearGradient>
      <g fill="url(#oc-daylight)">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M400 ${106 + i * 58} L850 ${38 + i * 58} V${66 + i * 58} L400 ${138 + i * 58} Z`} />
        ))}
      </g>
      <Window />
      <Clock />
      <Shelf />
      <Cabinet nth={nth} />
      <Boxes />
    </g>
  )
})

function Window() {
  return (
    <g>
      <rect x="34" y="-20" width="344" height="392" fill="#e7e2d2" />
      <rect x="50" y="-20" width="312" height="376" fill="#bfe0ea" />
      <path d="M50 250 L96 226 V356 H50 Z M96 200 H168 V356 H96 Z M178 238 H262 V356 H178 Z M262 176 H330 V356 H262 Z" fill="#9fc3cf" />
      <rect x="201" y="-20" width="12" height="376" fill="#e7e2d2" />
      {/* the blinds, stuck a little crooked since 2011 */}
      <g transform="rotate(1.4 206 0)">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <g key={i}>
            <rect x="42" y={-14 + i * 25} width="328" height="15" fill="#f6f0dd" />
            <rect x="42" y={-2 + i * 25} width="328" height="3" fill="#cfc6ab" />
          </g>
        ))}
        <path d="M112 -14 V186 M300 -14 V186" stroke="#cfc6ab" strokeWidth="3" />
      </g>
      <rect x="18" y="368" width="376" height="18" rx="3" fill="#f1ecdc" />
      <rect x="18" y="384" width="376" height="7" fill="#c4bda6" />
      <Pot x={82} y={368} name="Dale" pot="#c96f4a">
        <path d="M-10 0 C-30 -40 -34 -90 -22 -132 C-10 -92 -4 -40 0 0 Z M0 0 C-8 -60 0 -120 14 -160 C22 -110 16 -50 8 0 Z M8 0 C14 -40 26 -82 44 -112 C46 -70 32 -28 14 0 Z" fill="#4f8f5b" />
        <path d="M-20 -118 C-14 -80 -8 -40 -4 -4 M13 -140 C14 -90 10 -40 5 -4 M40 -98 C34 -60 24 -28 12 -2" stroke="#c7d98a" strokeWidth="3" fill="none" />
      </Pot>
      <Pot x={194} y={368} name="Joan" pot="#5b7fa6">
        <g fill="#3f7d57">
          <circle cx="-24" cy="-24" r="22" />
          <circle cx="20" cy="-30" r="25" />
          <circle cx="-4" cy="-54" r="25" />
        </g>
        <g fill="#6aa86d">
          <circle cx="-14" cy="-62" r="12" />
          <circle cx="24" cy="-40" r="12" />
          <circle cx="-28" cy="-30" r="10" />
        </g>
        <g fill="#f3a6b4">
          <circle cx="2" cy="-68" r="6" />
          <circle cx="32" cy="-26" r="6" />
          <circle cx="-18" cy="-14" r="6" />
        </g>
      </Pot>
      <Pot x={312} y={368} name="Marcus" pot="#d9b25a">
        <path d="M-20 0 C-30 -50 -26 -92 0 -94 C26 -92 30 -50 20 0 Z" fill="#5c9a63" />
        <path d="M-12 -4 C-18 -44 -16 -72 -8 -86 M0 -4 V-92 M12 -4 C18 -44 16 -72 8 -86" stroke="#3f7d57" strokeWidth="3" fill="none" />
        <path d="M24 -44 C46 -44 48 -58 46 -78 C34 -78 36 -62 22 -62 Z" fill="#5c9a63" />
        <circle cx="0" cy="-97" r="9" fill="#ef6f7e" />
      </Pot>
    </g>
  )
}

/** A pot with the name of whoever left it. `y` is what it stands on. */
function Pot({ x, y, name, pot, children }: { x: number; y: number; name: string; pot: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform="translate(0 -58)">{children}</g>
      <path d="M-38 -64 H38 L30 0 H-30 Z" fill={pot} />
      <path d="M-42 -70 H42 V-54 H-42 Z" fill={pot} />
      <path d="M-40 -54 H40 L39 -48 H-39 Z M14 -48 H36 L30 0 H12 Z" fill="#000" opacity="0.13" />
      <Tag name={name} />
    </g>
  )
}
function Tag({ name }: { name: string }) {
  const w = Math.max(56, 18 + name.length * 9)
  return (
    <g transform="translate(-3 -26) rotate(-3)">
      <rect x={-w / 2} y="-14" width={w} height="26" rx="3" fill="#fffaf0" />
      <text x="0" y="5" textAnchor="middle" className="oc-tag">
        {name}
      </text>
    </g>
  )
}

function Clock() {
  return (
    <g transform="translate(884 112)">
      <circle r="56" fill="#2f3b36" />
      <circle r="48" fill="#fbf8ee" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
        <rect key={a} x="-2" y="-44" width="4" height={a % 90 ? 6 : 11} fill="#2f3b36" transform={`rotate(${a})`} />
      ))}
      {/* five to five, all day */}
      <path d="M0 0 L13.5 -21" transform="rotate(115)" stroke="#2f3b36" strokeWidth="7" strokeLinecap="round" />
      <path d="M0 0 L-17 -30" stroke="#2f3b36" strokeWidth="5" strokeLinecap="round" />
      <circle r="5" fill="#c62f3a" />
    </g>
  )
}

function Shelf() {
  return (
    <g>
      <rect x="968" y="186" width="190" height="14" rx="2" fill="#a77b4e" />
      <rect x="968" y="198" width="190" height="5" fill="#7d5936" />
      <path d="M990 203 v18 h12 M1136 203 v18 h-12" stroke="#7d5936" strokeWidth="6" fill="none" />
      <Pot x={1018} y={186} name="Bev" pot="#8a6fb0">
        <path d="M0 4 C-8 -40 -44 -54 -64 -34 C-40 -42 -20 -24 -8 4 Z M0 4 C8 -44 44 -60 66 -40 C42 -44 22 -24 8 4 Z M0 4 C-14 -50 -30 -80 -48 -84 C-26 -92 0 -50 4 4 Z M0 4 C14 -46 24 -76 44 -84 C24 -92 -4 -52 -4 4 Z" fill="#5fa06a" />
        <path d="M0 4 C-2 -40 0 -70 6 -96 C14 -64 10 -30 4 4 Z" fill="#7dbb78" />
      </Pot>
      <Pot x={1108} y={186} name="Todd" pot="#c96f4a">
        <path d="M2 4 C-6 -20 -2 -40 0 -60 M0 -20 C-16 -26 -22 -40 -20 -50 M2 -30 C16 -34 22 -46 22 -56" stroke="#8a7a4e" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M-20 -50 C-34 -50 -36 -34 -30 -28 C-22 -32 -18 -42 -20 -50 Z M22 -56 C36 -54 38 -40 32 -34 C24 -38 20 -48 22 -56 Z M0 -60 C-10 -72 -4 -84 4 -88 C12 -78 10 -66 0 -60 Z" fill="#a9a35a" />
      </Pot>
    </g>
  )
}

function Cabinet({ nth }: { nth: number }) {
  return (
    <g transform="translate(858 330)">
      <rect width="176" height="360" rx="4" fill="#a9aa9c" />
      <rect x="146" width="30" height="360" fill="#8b8c7f" />
      <rect y="0" width="176" height="8" fill="#c3c4b5" />
      {['A - G', 'H - O', 'P - Z', 'Pending'].map((label, i) => (
        <g key={label} transform={`translate(8 ${14 + i * 86})`}>
          <rect width="160" height="78" rx="3" fill="#b6b7a8" stroke="#8b8c7f" strokeWidth="3" />
          <rect x="46" y="14" width="68" height="20" rx="2" fill="#fffaf0" />
          <text x="80" y="29" textAnchor="middle" className="oc-label">
            {label}
          </text>
          <rect x="54" y="48" width="52" height="9" rx="4.5" fill="#7a7b70" />
        </g>
      ))}
      {/* the empty pot. On a second plan it has a tag */}
      <g transform="translate(56 2)">
        <path d="M-38 -62 H38 L30 0 H-30 Z M-42 -70 H42 V-54 H-42 Z" fill="#e0a58a" />
        <ellipse cx="0" cy="-70" rx="42" ry="7" fill="#5b3a2c" />
        <path d="M-40 -54 H40 L39 -48 H-39 Z M14 -48 H36 L30 0 H12 Z" fill="#000" opacity="0.13" />
        {nth > 1 ? <Tag name="You?" /> : <rect x="-33" y="-41" width="60" height="26" rx="3" fill="#fffaf0" transform="rotate(-3)" />}
      </g>
      <g transform="translate(130 0)">
        <rect x="-26" y="-22" width="62" height="11" fill="#c62f3a" />
        <rect x="-22" y="-34" width="56" height="12" fill="#e7e2d2" />
        <rect x="-28" y="-11" width="66" height="11" fill="#29406e" />
      </g>
    </g>
  )
}

/** Flat-packed, for whoever is next. */
function Boxes() {
  return (
    <g transform="translate(1056 470)">
      <path d="M34 -118 L150 -128 L166 210 H50 Z" fill="#a9804f" />
      <path d="M18 -106 L134 -112 L150 210 H34 Z" fill="#c39a63" />
      <path d="M0 -92 L118 -94 L130 210 H12 Z" fill="#d6ad74" />
      <path d="M2 -40 L120 -42" stroke="#a9804f" strokeWidth="4" strokeDasharray="10 7" />
      <path d="M52 -92 L58 210 M72 -92 L78 210" stroke="#c39a63" strokeWidth="3" />
      <g transform="translate(64 26) rotate(-1)" stroke="#8a6539" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-26 34 V-6 M-36 6 L-26 -8 L-16 6 M20 34 V-6 M10 6 L20 -8 L30 6" />
        <path d="M-40 46 H34" />
      </g>
    </g>
  )
}

function Desk() {
  return (
    <g>
      <rect y="606" width={ROOM_W} height="248" fill="#b98a58" />
      <rect y="606" width={ROOM_W} height="9" fill="#d6ab78" />
      <path d="M0 640 H1440 M0 700 H1440" stroke="#a87a4a" strokeWidth="3" opacity="0.6" />
      {/* the form */}
      <path d="M424 628 L756 624 L784 800 H396 Z" fill="#fffdf4" />
      <path d="M452 648 H640 M448 668 H730 M444 688 H736" stroke="#c9c2ae" strokeWidth="5" strokeLinecap="round" />
      {/* tissues, turned to face you */}
      <g transform="translate(262 640)">
        <path d="M-30 -84 C-44 -122 -18 -138 -6 -128 C4 -150 34 -140 28 -116 C44 -108 34 -90 30 -82 Z" fill="#fffdf6" />
        <path d="M-10 -86 C-14 -106 -8 -120 -4 -126 M14 -86 C16 -100 24 -110 28 -116" stroke="#d8d3c4" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M-78 -86 H78 L84 -6 H-84 Z" fill="#7fb0b5" />
        <path d="M-78 -86 H78 L79 -74 H-79 Z" fill="#a8cfd1" />
        <ellipse cx="0" cy="-84" rx="40" ry="6" fill="#3f6f75" />
        <g fill="#fff" opacity="0.5">
          <circle cx="-50" cy="-44" r="8" />
          <circle cx="-18" cy="-32" r="8" />
          <circle cx="16" cy="-46" r="8" />
          <circle cx="50" cy="-34" r="8" />
        </g>
      </g>
      {/* pens, and one of them is the good one */}
      <g transform="translate(908 640)">
        <rect x="-20" y="-126" width="9" height="70" rx="3" fill="#c62f3a" transform="rotate(-9 -16 -60)" />
        <rect x="2" y="-132" width="9" height="76" rx="3" fill="#29406e" transform="rotate(4 6 -60)" />
        <rect x="16" y="-116" width="9" height="60" rx="3" fill="#f0b429" transform="rotate(14 20 -60)" />
        <path d="M-36 -70 H36 L32 0 H-32 Z" fill="#efe6d0" />
        <path d="M12 -70 H36 L32 0 H10 Z" fill="#d5c9ac" />
        <path d="M36 -56 C62 -58 62 -16 34 -16" stroke="#efe6d0" strokeWidth="9" fill="none" />
      </g>
    </g>
  )
}
