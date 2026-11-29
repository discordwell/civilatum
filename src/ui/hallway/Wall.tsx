// The hallway behind the doors: striped wallpaper, a chair rail, tired ceiling lights, a bulletin board about
// you, and a wall clock that keeps the game's time. `Wall` is the 1440 x 480 strip (the floor line is y = 470) the
// world-art gallery draws; the walkable hallway (world/HallwayScene) spreads the same pieces along its 240 paces.
import type { ReactNode } from 'react'
import { PLAYER_UNIT } from '../../content/neighbors'

function Clock({ minute }: { minute: number }) {
  const m = ((minute % 1440) + 1440) % 1440
  const hourDeg = ((m / 60) % 12) * 30
  const minDeg = (m % 60) * 6
  return (
    <g transform="translate(1196 112)">
      <circle r="31" fill="#5b3b2c" />
      <circle r="26" fill="#f6eedb" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="-1.2" y="-24" width="2.4" height={i % 3 === 0 ? 6 : 3.5} fill="#5b3b2c" transform={`rotate(${i * 30})`} />
      ))}
      <rect x="-2" y="-14" width="4" height="16" rx="2" fill="#2a1d16" transform={`rotate(${hourDeg})`} />
      <rect x="-1.3" y="-21" width="2.6" height="23" rx="1.3" fill="#2a1d16" transform={`rotate(${minDeg})`} />
      <circle r="2.6" fill="#c0442f" />
    </g>
  )
}

/** One thing hung on the hallway's wall, in the strip's coordinates, and where it starts and ends across. */
export interface WallPiece {
  x0: number
  x1: number
  node: ReactNode
}

/** The things on the wall, left to right, in the 1440 x 480 strip's coordinates. */
export function wallPieces(minute: number): WallPiece[] {
  return [
    {
      // a very calm boat
      x0: 236,
      x1: 374,
      node: (
        <g>
          <rect x="236" y="76" width="138" height="84" fill="#5b3b2c" />
          <rect x="243" y="83" width="124" height="70" fill="#9fc3c9" />
          <rect x="243" y="128" width="124" height="25" fill="#5d8fa0" />
          <path d="M290 128 h36 l-6 8 h-24z" fill="#7a4a2a" />
          <path d="M306 100 v28 M306 102 l14 22 h-14z" stroke="#fff" strokeWidth="2" fill="#fff" />
          <circle cx="347" cy="98" r="8" fill="#f6e3a5" />
        </g>
      ),
    },
    {
      // the architect's note
      x0: 408,
      x1: 558,
      node: (
        <g>
          <rect x="408" y="96" width="150" height="46" rx="3" fill="#efe3c4" />
          <text x="483" y="114" textAnchor="middle" className="hw-svg-notice">FLOORS 1 THROUGH 8</text>
          <text x="483" y="129" textAnchor="middle" className="hw-svg-small">all open onto this hallway.</text>
          <text x="483" y="138" textAnchor="middle" className="hw-svg-tiny" fill="#6b4c34">Do not ask the architect.</text>
        </g>
      ),
    },
    {
      // bulletin board: the building has opinions about you
      x0: 604,
      x1: 818,
      node: (
        <g>
          <rect x="604" y="66" width="214" height="102" rx="4" fill="#a3743f" />
          <rect x="610" y="72" width="202" height="90" fill="#c99a62" />
          <g transform="rotate(-4 640 104)">
            <rect x="618" y="78" width="46" height="46" fill="#fff8e6" />
            <text x="641" y="91" textAnchor="middle" className="hw-svg-sign" fill="#b3261e">LOST CAT</text>
            <text x="641" y="101" textAnchor="middle" className="hw-svg-tiny" fill="#333">Mr. Pickles</text>
            <circle cx="641" cy="112" r="6" fill="#d9a35b" />
          </g>
          <g transform="rotate(3 712 110)">
            <rect x="672" y="78" width="80" height="62" fill="#fbfaf6" />
            <rect x="672" y="78" width="80" height="13" fill="#b3261e" />
            <text x="712" y="88" textAnchor="middle" className="hw-svg-sign" fill="#fff">EMERGENCY</text>
            <text x="712" y="102" textAnchor="middle" className="hw-svg-tiny" fill="#333">TENANTS' MEETING</text>
            <text x="712" y="114" textAnchor="middle" className="hw-svg-tiny" fill="#333">re: the humming</text>
            <text x="712" y="124" textAnchor="middle" className="hw-svg-tiny" fill="#333">{`from ${PLAYER_UNIT}`}</text>
            <text x="712" y="135" textAnchor="middle" className="hw-svg-tiny" fill="#b3261e">attendance mandatory</text>
          </g>
          <g transform="rotate(-3 784 108)">
            <rect x="758" y="80" width="48" height="40" fill="#ffe066" />
            <text x="782" y="93" textAnchor="middle" className="hw-svg-tiny" fill="#333">WHO ORDERS</text>
            <text x="782" y="102" textAnchor="middle" className="hw-svg-tiny" fill="#333">PIZZA AT 3AM</text>
            <text x="782" y="112" textAnchor="middle" className="hw-svg-tiny" fill="#333">{`(${PLAYER_UNIT})`}</text>
          </g>
          <g transform="rotate(2 770 146)">
            <rect x="730" y="128" width="78" height="28" fill="#dfe9ff" />
            <text x="769" y="140" textAnchor="middle" className="hw-svg-tiny" fill="#1b2f55">Wifi password changed.</text>
            <text x="769" y="150" textAnchor="middle" className="hw-svg-tiny" fill="#1b2f55">Again. Ask 1A.</text>
          </g>
          <circle cx="641" cy="81" r="2.6" fill="#c0442f" />
          <circle cx="712" cy="81" r="2.6" fill="#3a8fd6" />
          <circle cx="782" cy="83" r="2.6" fill="#3e8f5e" />
          <circle cx="769" cy="130" r="2.6" fill="#c0442f" />
        </g>
      ),
    },
    {
      // framed hills
      x0: 868,
      x1: 990,
      node: (
        <g>
          <rect x="868" y="82" width="122" height="76" fill="#5b3b2c" />
          <rect x="875" y="89" width="108" height="62" fill="#d9c7a0" />
          <path d="M875 151 l28 -32 l22 22 l16 -14 l42 24z" fill="#8a9a6a" />
          <circle cx="958" cy="108" r="7" fill="#f2b45a" />
        </g>
      ),
    },
    {
      // quiet hours
      x0: 1032,
      x1: 1152,
      node: (
        <g>
          <rect x="1032" y="92" width="120" height="44" rx="4" fill="#efe3c4" />
          <text x="1092" y="110" textAnchor="middle" className="hw-svg-notice">QUIET HOURS</text>
          <text x="1092" y="126" textAnchor="middle" className="hw-svg-small">10 pm to 7 am. Yes, you.</text>
        </g>
      ),
    },
    { x0: 1165, x1: 1227, node: <Clock minute={minute} /> },
    {
      x0: 1306,
      x1: 1380,
      node: (
        <g>
          <rect x="1306" y="84" width="74" height="30" rx="4" fill="#1d3b2a" />
          <text x="1343" y="105" textAnchor="middle" className="hw-svg-exit">EXIT</text>
        </g>
      ),
    },
  ]
}

/** The camera that watches the hallway, and its light. */
export function HallCamera({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="8" fill="#f4efe3" />
      <circle cx={x} cy={y} r="2" fill="#c0442f" className="hw-rec" />
    </g>
  )
}

/** The gradient an open door's inside is shaded with (Door.tsx DoorArt): define it once in the hallway's SVG. */
export function DoorShading() {
  return (
    <linearGradient id="hw-inside" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity="0.28" />
      <stop offset="0.45" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.35" />
    </linearGradient>
  )
}

export function Wall({ minute }: { minute: number }) {
  return (
    <svg className="hw-wall" viewBox="0 0 1440 480" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <pattern id="hw-paper" width="36" height="10" patternUnits="userSpaceOnUse">
          <rect width="36" height="10" fill="#c9a46a" />
          <rect width="12" height="10" fill="#c39c60" />
        </pattern>
        <radialGradient id="hw-ceil">
          <stop offset="0" stopColor="#fff2c4" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff2c4" stopOpacity="0" />
        </radialGradient>
        <DoorShading />
      </defs>
      <rect width="1440" height="480" fill="url(#hw-paper)" />
      <rect width="1440" height="22" fill="#8a6a3e" />
      <rect y="22" width="1440" height="5" fill="#6e5230" />
      <rect y="338" width="1440" height="10" fill="#a9824b" />
      <rect y="348" width="1440" height="122" fill="#b48d55" />
      {Array.from({ length: 13 }, (_, i) => (
        <rect key={i} x={i * 120 - 10} y="362" width="2" height="96" fill="#a37d47" opacity="0.6" />
      ))}
      <rect y="466" width="1440" height="14" fill="#5b3b2c" />

      {/* ceiling lights; the last one has been flickering since the last administration */}
      {[300, 660, 1000].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="28" rx="240" ry="190" fill="url(#hw-ceil)" />
          <ellipse cx={x} cy="26" rx="40" ry="9" fill="#fff6dc" />
        </g>
      ))}
      <g className="hw-flicker">
        <ellipse cx="1330" cy="28" rx="220" ry="170" fill="url(#hw-ceil)" opacity="0.7" />
        <ellipse cx="1330" cy="26" rx="40" ry="9" fill="#e8dcbc" />
      </g>

      {wallPieces(minute).map((p) => (
        <g key={p.x0}>{p.node}</g>
      ))}
      <HallCamera x={1100} y={40} />
    </svg>
  )
}
