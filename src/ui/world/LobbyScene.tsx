// The lobby of The Halcyon at Fogbottom, 0 to 160 paces: the stairwell and the lift that is out of order (the
// hallway's, a floor down), the mailboxes and the tenants' notice board, a tired couch by the lobby's one socket, a
// dying ficus, and the front door the street sees, from inside, with the street's light coming through it by the
// clock.
//
// (user, 2026-11-28) "The guy lives in an apartment complex. He can go by apartment neighbors and stuff. Having a
// street is fine. [...] a lot of it is just him being in his apartment complex."
//
// Drawn in world px (x = paces * PX_PER_PACE). `children` go between the room and the light that falls in from the
// front door: put the avatar at x = paces * PX_PER_PACE with its feet on GROUND_Y. The couch's seats are empty for
// a regular (LOBBY_COUCH.seats).
import { memo, useMemo } from 'react'
import { mixColor } from '../shell/model'
import {
  BRASS,
  BRASS_DARK,
  BuildingPatterns,
  Crown,
  FitText,
  GROUND_Y,
  HallWall,
  INK,
  PAPER,
  PERSON_H,
  PX_PER_PACE,
  RoomFrame,
  Sconce,
  Shade,
  Stairs,
  TRIM,
  TextBlock,
  VIEW,
  WALL_BASE,
  WallClock,
  cameraPx,
  lightAt,
  stairsArt,
  useIds,
} from './building'
import type { Light, RoomProps } from './building'

export { GROUND_Y, PERSON_H, PX_PER_PACE, VIEW, WALL_BASE }

/** The lobby's walkable length, paces (world.md). */
export const LOBBY_LEN = 160
/** Where each spot is, paces from the left end (world.md). */
export const LOBBY_SPOTS = { stairs: 20, mail: 55, couch: 95, front: 140 } as const
export type LobbySpot = keyof typeof LOBBY_SPOTS
// The drawing runs a little past both ends of the walk: a radiator on the left, the menus on the right.
const WORLD_L = -120
const WORLD_R = LOBBY_LEN * PX_PER_PACE + 120
/** The lobby's drawing, px: its left edge in world x, and its size. */
export const LOBBY_SIZE = { x: WORLD_L, w: WORLD_R - WORLD_L, h: VIEW.h } as const
/** The couch, px: where it stands, the top of its seat cushions, and the middle of each seat. The regular takes the right. */
export const LOBBY_COUCH = { x0: 876, x1: 1096, seatY: 541, seats: [941, 1031] } as const
/** The lobby's one wall socket, px: where an extension lead plugs in. */
export const LOBBY_SOCKET = { x: 1122, y: 552 } as const

/** The camera for a player at `x` paces: centred on them, kept inside the lobby. In paces. */
export function lobbyCamera(x: number): number {
  return cameraPx(x, WORLD_L, WORLD_R) / PX_PER_PACE
}

const UNITS = ['1A', '2C', '3B', '4D', '4E', '5C', '5E', '6B', '7B', '8C'] as const
export type MailUnit = (typeof UNITS)[number]

/** The lobby's writing, so the building's writers can replace it. At most eight words a line. */
export interface LobbySigns {
  noticeBoard: [string, string, string, string, string]
  liftSign: string
  /** What is written on each mailbox: a name in capitals, then a note (mailLabel splits them). 4E is yours. */
  mailboxLabels: Record<MailUnit, string>
  buzzerNote: string
}

/** The writers' words (the writers' draft street.final.json, `scenery`), so the drawing is sized for what it will carry. */
export const LOBBY_SIGNS: LobbySigns = {
  noticeBoard: [
    'Humming meeting moved to Thursday. Still about 4E.',
    'FOUND: one lanyard, by the mailboxes. Owner hums.',
    'Lobby wifi: free. Lobby socket: spoken for.',
    'Whoever is teaching the pigeons chess: stop.',
    'Rent due the 1st. Landlord reachable the 1st.',
  ],
  liftSign: 'ELEVATOR OUT OF ORDER. Repair approved. Not funded.',
  mailboxLabels: {
    '1A': 'WHITLOCK-HALE, PRESIDENT. No flyers. Except mine.',
    '2C': 'W. AMBROSE. All mail welcome. Really, any.',
    '3B': 'SCOPE CREEP, c/o Bea Halvorsen.',
    '4D': 'R. OYELARAN. Day sleeper. Close the flap gently.',
    '4E': 'No name. Full of pizza menus.',
    '5C': 'T. BRISBEE (gm). No bank letters, ser.',
    '5E': "WHITCOMBE. Also 'MOOSE,' in crayon.",
    '6B': 'THE OCCUPANT. This label is a decoy.',
    '7B': 'D. FORSYTHE, in a personal capacity.',
    '8C': 'K. ANDERSEN-RUIZ. Conquestly HQ. Star the repo.',
  },
  buzzerNote: 'Buzzer rings 4D no matter what. Sorry, 4D.',
}

/**
 * A mailbox's writing, split the way a tenant labels a box: the leading words in capitals (and a bracket right after
 * them) are the name on the brass holder, and the rest is a note stuck to the door. No capitals: a blank holder and
 * all of it on the note.
 */
export function mailLabel(text: string): { name: string; note: string } {
  const words = text.trim().split(/\s+/).filter(Boolean)
  let n = 0
  while (n < words.length && (!/[a-z]/.test(words[n]!) || (n > 0 && words[n]!.startsWith('(')))) n++
  return { name: words.slice(0, n).join(' ').replace(/[.,;:]+$/, ''), note: words.slice(n).join(' ') }
}

export interface LobbySceneProps extends RoomProps {
  signs?: Partial<LobbySigns>
}

export function LobbyScene({ minute, cameraX, signs, children }: LobbySceneProps) {
  const light = lightAt(minute)
  const text = useMemo(() => ({ ...LOBBY_SIGNS, ...signs }), [signs])
  return (
    <RoomFrame
      className="bw-lobby"
      label="The lobby: the stairwell and a lift that is out of order, the mailboxes and a notice board, a tired couch, the front door"
      worldL={WORLD_L}
      worldR={WORLD_R}
      cameraX={cameraX}
      room={<LobbyRoom minute={light.minute} text={text} />}
      front={<LobbyFront minute={light.minute} />}
    >
      {children}
    </RoomFrame>
  )
}

// ---------- the room ----------

/** How lit the lamps are: low by day, full from dusk. */
function lampsAt(l: Light): number {
  return 0.35 + 0.65 * Math.max(l.night, 0.85 * l.dusk)
}

const LobbyRoom = memo(function LobbyRoom({ minute, text }: { minute: number; text: LobbySigns }) {
  const id = useIds()
  const light = lightAt(minute)
  const lamps = lampsAt(light)
  return (
    <g>
      <defs>
        <BuildingPatterns id={id} />
        <pattern id={id('tile')} width="96" height="48" patternUnits="userSpaceOnUse">
          <rect width="96" height="48" fill="#8c7356" />
          <rect width="48" height="24" fill="#84694d" />
          <rect x="48" y="24" width="48" height="24" fill="#84694d" />
          <path d="M18 9 l14 4 M64 33 l10 -3 M70 6 l8 6" stroke="#9a8263" strokeWidth="1.4" opacity="0.7" />
          <path d="M0 0.5 H96 M0 24.5 H96 M0.5 0 V48 M48.5 0 V48" stroke="#5d4a36" strokeWidth="1.4" />
        </pattern>
        <pattern id={id('rug')} width="40" height="54" patternUnits="userSpaceOnUse">
          <rect width="40" height="54" fill="#6a2632" />
          <path d="M20 22 l12 10 l-12 10 l-12 -10z" fill="#8e3a44" />
          <circle cx="20" cy="32" r="3" fill="#d9b46a" />
          <rect y="0" width="40" height="12" fill="#c98a4b" />
          <path d="M0 6 l5 -4 l5 4 l5 -4 l5 4 l5 -4 l5 4 l5 -4 l5 4" stroke="#6a2632" strokeWidth="2" fill="none" />
        </pattern>
        <linearGradient id={id('corner-l')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a0f14" stopOpacity="0.4" />
          <stop offset="1" stopColor="#1a0f14" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('corner-r')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#1a0f14" stopOpacity="0.4" />
          <stop offset="1" stopColor="#1a0f14" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light.sky.top} />
          <stop offset="1" stopColor={light.sky.low} />
        </linearGradient>
        <linearGradient id={id('steel')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8d939c" />
          <stop offset="0.5" stopColor="#b9bec6" />
          <stop offset="1" stopColor="#8d939c" />
        </linearGradient>
        <radialGradient id={id('sunset')}>
          <stop offset="0" stopColor="#ff9a5a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff9a5a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ceiling, wall, floor */}
      <Crown x0={WORLD_L} x1={WORLD_R} y={40} ceiling="#2a1c22" />
      <g fill="#3a2830">
        {Array.from({ length: 62 }, (_, i) => (
          <rect key={i} x={WORLD_L + 6 + i * 30} y="28" width="18" height="12" />
        ))}
      </g>
      <rect x={WORLD_L} y="24" width={WORLD_R - WORLD_L} height="4" fill="#3a2830" />
      <HallWall id={id} x0={WORLD_L} x1={WORLD_R} top={67} />
      {/* the wall in depth: dark under the ceiling and into the corners */}
      <rect x={WORLD_L} y="67" width={WORLD_R - WORLD_L} height="150" fill={`url(#${id('shade-up')})`} />
      <rect x={WORLD_L} y="67" width="260" height={WALL_BASE - 67} fill={`url(#${id('corner-l')})`} />
      <rect x={WORLD_R - 260} y="67" width="260" height={WALL_BASE - 67} fill={`url(#${id('corner-r')})`} />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height={VIEW.h - WALL_BASE} fill={`url(#${id('tile')})`} />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height="16" fill="#2a1c22" opacity="0.35" />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height={VIEW.h - WALL_BASE} fill={`url(#${id('shade-down')})`} />
      {/* pilasters at both ends */}
      {[WORLD_L, WORLD_R - 26].map((x) => (
        <g key={x}>
          <rect x={x} y="67" width="26" height={WALL_BASE - 67} fill="#8a6a3e" />
          <rect x={x + 5} y="67" width="4" height={WALL_BASE - 67} fill="#6e5230" />
          <rect x={x - 4} y="67" width="34" height="16" fill="#6e5230" />
        </g>
      ))}

      {/* THE HALCYON, in gold leaf over the mail */}
      <g>
        <rect x="330" y="104" width="340" height="70" rx="4" fill="#3a2419" />
        <rect x="336" y="110" width="328" height="58" rx="2" fill="none" stroke={BRASS_DARK} strokeWidth="2" />
        <text x="500" y="141" className="bw-t-big" textAnchor="middle" fill="#e9c77a" style={{ fontSize: 26, letterSpacing: '0.06em' }}>
          THE HALCYON
        </text>
        <text x="500" y="160" className="bw-t-label" textAnchor="middle" fill="#c9a46a" style={{ fontSize: 10.5, letterSpacing: '0.22em' }}>
          AT FOGBOTTOM  EST. 1931
        </text>
      </g>

      <Radiator />
      <Sconce x={-40} y={330} id={id} glow={lamps} />
      <Lift text={text.liftSign} id={id} />
      <Stairs x={LOBBY_SPOTS.stairs * PX_PER_PACE} here="lobby" id={id} />
      <Ficus />
      <WallClock x={530} y={236} minute={minute} r={24} />
      <Mailboxes labels={text.mailboxLabels} />
      <NoticeBoard notes={text.noticeBoard} />
      <FogPainting />
      <WifiSign />
      <Couch />
      <Socket />
      <Landlord />
      <Sconce x={1236} y={330} id={id} glow={lamps} />
      <FrontDoor id={id} light={light} />
      <Buzzer note={text.buzzerNote} />
      <Menus />

      {/* the runner: the hallway's carpet, come down to meet the street (it stops short of the stairs' hole) */}
      <g>
        <rect x="276" y="610" width="964" height="50" fill={`url(#${id('carpet')})`} />
        <rect x="276" y="610" width="964" height="5" fill="#5e2230" />
        <rect x="276" y="655" width="964" height="5" fill="#5e2230" />
        {[270, 1240].map((x) => (
          <path key={x} d={`M${x} 612 v46 M${x + 3} 612 v46`} stroke="#c9a46a" strokeWidth="2" strokeDasharray="3 2" />
        ))}
      </g>
      <Chandelier id={id} glow={lamps} />

      <Foreground id={id} />

      {/* the light of the hour: daylight from the street by day, the low sun at dusk, the lamps' pools at night */}
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#ffe3b0" opacity={light.daylight * 0.1 * (1 - light.dusk)} className="bw-screen" />
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#ffb98a" opacity={0.55 * light.dusk} className="bw-multiply" />
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#ff7a3a" opacity={0.14 * light.dusk} className="bw-screen" />
      <ellipse cx="1340" cy="470" rx="620" ry="330" fill={`url(#${id('sunset')})`} opacity={0.9 * light.dusk} className="bw-screen" />
      <Shade
        id={id}
        x0={WORLD_L}
        x1={WORLD_R}
        pools={[[760, 150, 520, 420], [-40, 340, 220, 260], [1236, 340, 220, 260], [1400, 640, 300, 200]]}
        color="#20122e"
        opacity={0.12 + 0.4 * light.night}
      />
      <ellipse cx="760" cy="180" rx="380" ry="260" fill={`url(#${id('warm')})`} opacity={(0.12 + 0.2 * light.night) * lamps} className="bw-screen" />
      <ellipse cx="-40" cy="340" rx="130" ry="130" fill={`url(#${id('warm')})`} opacity={0.5 * lamps} className="bw-screen" />
      <ellipse cx="1236" cy="340" rx="130" ry="130" fill={`url(#${id('warm')})`} opacity={0.5 * lamps} className="bw-screen" />
    </g>
  )
})

/** The street's light, through the door's two panes, over the floor and whoever stands on it. */
const LobbyFront = memo(function LobbyFront({ minute }: { minute: number }) {
  const id = useIds()
  const l = lightAt(minute)
  const color = l.night > 0.6 ? '#ffc977' : mixColor('#fff1cf', '#ff8a4a', l.dusk)
  const a = 0.14 + 0.26 * l.daylight * (1 - l.dusk) + 0.5 * l.dusk
  // The low sun at dusk throws the panes' light far across the floor.
  const reach = 120 + 140 * l.dusk
  const skew = 30 + 220 * l.dusk
  return (
    <g className="bw-screen">
      <defs>
        <linearGradient id={id('spill')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.95" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`M1300 ${WALL_BASE} H1500 L${1560} 840 H${1200 - 60 * l.dusk} Z`} fill={`url(#${id('spill')})`} opacity={a * 0.45} />
      {FRONT_PANES.map(([x0, x1]) => (
        <path key={x0} d={`M${x0} ${WALL_BASE + 4} H${x1} L${x1 - skew} ${WALL_BASE + reach} H${x0 - skew} Z`} fill={`url(#${id('spill')})`} opacity={a} />
      ))}
    </g>
  )
})

// ---------- the things in it ----------

function Radiator() {
  return (
    <g>
      <rect x="-86" y="508" width="92" height="84" rx="6" fill="#cdbb92" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={-82 + i * 11} y="500" width="8" height="96" rx="4" fill="#d8c7a0" stroke="#a8956c" strokeWidth="1.5" />
      ))}
      <rect x="-92" y="588" width="104" height="8" rx="3" fill="#8f7d58" />
      <path d="M8 560 h10 v32" stroke="#8f7d58" strokeWidth="5" fill="none" />
      {/* somebody's sock, drying since spring */}
      <path d="M-60 500 q-2 22 8 30 q10 6 16 -2 q-4 -8 -10 -10 l2 -18z" fill="#e05a5a" />
      <path d="M-62 503 h14" stroke="#fff2dc" strokeWidth="3" />
    </g>
  )
}

/**
 * The lift beside the stairs, as the hallway draws it a floor up (Stairwell.tsx: steel doors, a small dial stuck
 * between floors, the LIFT plate), in the same art units. On this floor the tape is up and the notice is bigger.
 */
function Lift({ text, id }: { text: string; id: (name: string) => string }) {
  return (
    <g transform={stairsArt(LOBBY_SPOTS.stairs * PX_PER_PACE)}>
      <rect x="2" y="24" width="76" height="272" fill={TRIM} />
      <rect x="8" y="58" width="64" height="238" fill={`url(#${id('steel')})`} />
      <path d="M40 58 V296" stroke="#6f747c" strokeWidth="2" />
      <rect x="8" y="58" width="64" height="238" fill="#000" opacity="0.06" />
      {/* the floor dial, stuck between floors since the last administration */}
      <path d="M20 46 A20 20 0 0 1 60 46 Z" fill={PAPER} />
      <path d="M40 46 L49 34" stroke="#1e1622" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="46" r="2.6" fill="#1e1622" />
      <g fill="#1e1622">
        {[0, 1, 2, 3, 4].map((i) => {
          const a = Math.PI * (1 - i / 4)
          return <circle key={i} cx={40 + 15 * Math.cos(a)} cy={46 - 15 * Math.sin(a)} r="1.2" />
        })}
      </g>
      <path d="M14 262 l40 6 M22 278 l30 -3" stroke="#6f747c" strokeWidth="1.4" opacity="0.7" />
      {/* caution tape across the doors */}
      {[-38, 38].map((r) => (
        <g key={r} transform={`rotate(${r} 40 228)`}>
          <rect x="-8" y="222" width="96" height="11" fill="#ffd23f" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${-6 + i * 11} 233 l7 -11 h5 l-7 11z`} fill="#26222c" />
          ))}
        </g>
      ))}
      {/* the notice */}
      <g transform="rotate(-5 40 140)">
        <rect x="3" y="96" width="74" height="88" fill="#fbfaf6" />
        <rect x="3" y="96" width="74" height="15" fill="#b3261e" />
        <text x="40" y="107" className="bw-t-notice" textAnchor="middle" fill="#fff" style={{ fontSize: 9 }}>
          NOTICE
        </text>
        <TextBlock x={40} y={124} w={66} text={text} size={8.2} maxLines={6} lead={1.14} className="bw-t-note" fill="#2b2433" em={0.57} />
        <rect x="31" y="91" width="18" height="8" fill="#e9dfc4" opacity="0.9" />
      </g>
      <rect x="18" y="0" width="44" height="17" rx="3" fill={BRASS} />
      <text x="40" y="13" textAnchor="middle" className="bw-t-unit">
        LIFT
      </text>
    </g>
  )
}

// The mail cabinet: two columns of five boxes, standing on the floor, centred near the mail spot.
const MAIL = { x0: 400, y0: 322, w: 128, h: 50, gap: 4 } as const
const MAIL_R = MAIL.x0 + 2 * MAIL.w + MAIL.gap + 8
const NOTE_PAPER = ['#fff3a8', '#fbfaf6', '#f9dcd8', '#dfe9ff', '#fbfaf6']

function Mailboxes({ labels }: { labels: Record<MailUnit, string> }) {
  const { x0, y0, w, h, gap } = MAIL
  return (
    <g>
      <rect x={x0 + 52} y={y0 - 34} width="156" height="24" rx="3" fill={BRASS} />
      <text x={x0 + 130} y={y0 - 17} className="bw-t-plaque" textAnchor="middle">
        MAIL
      </text>
      <rect x={x0 - 8} y={y0 - 8} width={MAIL_R - x0 + 8} height={WALL_BASE - y0 + 8} rx="3" fill="#5b3b2c" />
      <rect x={x0 - 3} y={y0 - 3} width={2 * w + gap + 6} height={5 * (h + gap) + 2} fill="#3a2419" />
      <rect x={x0 - 8} y={WALL_BASE - 8} width={MAIL_R - x0 + 8} height="8" fill="#3a2419" />
      {UNITS.map((u, i) => {
        const x = x0 + (i % 2) * (w + gap)
        const y = y0 + Math.floor(i / 2) * (h + gap)
        const { name, note } = mailLabel(labels[u])
        const tilt = [-1.5, 1.2, -0.8, 1.6, -1.2][Math.floor(i / 2)]! * (i % 2 ? -1 : 1)
        return (
          <g key={u}>
            <rect x={x} y={y} width={w} height={h} rx="1.5" fill={u === '4E' ? '#c9a14f' : BRASS} />
            <rect x={x} y={y} width={w} height="3" fill="#f0d79a" opacity="0.7" />
            <rect x={x + 4} y={y + 4} width="18" height="13" rx="1" fill="#2a1d16" />
            <text x={x + 13} y={y + 13.6} className="bw-t-label" textAnchor="middle" fill="#efd08a" style={{ fontSize: 7.4 }}>
              {u}
            </text>
            <rect x={x + 25} y={y + 4} width="99" height="13" fill={PAPER} />
            <rect x={x + 25} y={y + 4} width="99" height="13" fill="none" stroke={BRASS_DARK} strokeWidth="1" />
            {name && (
              <FitText x={x + 74.5} y={y + 13.8} w={94} size={7.8} className="bw-t-label" fill={INK} em={0.62}>
                {name}
              </FitText>
            )}
            <circle cx={x + 122} cy={y + 44} r="1.8" fill="#6b4c2a" />
            {note && (
              <g transform={`rotate(${tilt} ${x + 62} ${y + 33})`}>
                <rect x={x + 7.5} y={y + 20.5} width="110" height="28" fill="#000" opacity="0.14" />
                <rect x={x + 6} y={y + 19} width="110" height="28" fill={NOTE_PAPER[i % NOTE_PAPER.length]} />
                <TextBlock x={x + 61} y={y + 27.4} w={104} text={note} size={8} maxLines={3} lead={1.06} className="bw-t-note" fill="#2b2433" em={0.56} />
              </g>
            )}
          </g>
        )
      })}
      {/* 4E's box does not close */}
      <g transform={`translate(${x0} ${y0 + 2 * (h + gap)})`}>
        <path d="M30 -8 l24 5 l-2 10 l-24 -5z" fill="#fbfaf6" />
        <path d="M50 -11 l26 2 l-1 10 l-26 -2z" fill="#f9dcd8" />
        <path d="M56 -9 h14" stroke="#b3261e" strokeWidth="2" />
        <path d="M72 -6 l22 -7 l3 9 l-22 7z" fill="#dfe9ff" />
        <path d="M92 -4 l18 2 l-1 8 l-18 -2z" fill="#ffd23f" />
      </g>
    </g>
  )
}

// The notice board: clear of the mail cabinet, its bottom clear of the couch.
const BOARD = { x: MAIL_R + 22, y: 252, w: 184, h: 222 } as const

function NoticeBoard({ notes }: { notes: LobbySigns['noticeBoard'] }) {
  const { x: bx, y: by, w: bw, h: bh } = BOARD
  // Five papers on cork: [x, y, w, h, paper, tilt, pin], relative to the board.
  const papers: [number, number, number, number, string, number, string][] = [
    [11, 16, 80, 80, '#fbfaf6', -3, '#c0442f'],
    [95, 10, 79, 76, '#ffe066', 4, '#3a8fd6'],
    [10, 104, 80, 70, '#dfe9ff', 2, '#3e8f5e'],
    [94, 94, 80, 80, '#fbfaf6', -2, '#c0442f'],
    [22, 178, 142, 36, '#f9dcd8', 1, '#3a8fd6'],
  ]
  return (
    <g>
      <rect x={bx} y={by} width={bw} height={bh} rx="4" fill="#a3743f" />
      <rect x={bx + 7} y={by + 7} width={bw - 14} height={bh - 14} fill="#c99a62" />
      <g fill="#b88a55">
        {[[26, 48], [86, 78], [146, 44], [36, 168], [156, 158], [106, 204], [76, 128]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={bx + x!} cy={by + y!} r="1.6" />
        ))}
      </g>
      {papers.map(([px, py, w, h, paper, tilt, pin], i) => {
        const x = bx + px
        const y = by + py
        const strip = i === 4
        return (
          <g key={i} transform={`rotate(${tilt} ${x + w / 2} ${y + h / 2})`}>
            <rect x={x + 1.5} y={y + 2} width={w} height={h} fill="#000" opacity="0.15" />
            <rect x={x} y={y} width={w} height={h} fill={paper} />
            {strip && (
              <g stroke="#c9a6a0" strokeWidth="1">
                {Array.from({ length: 8 }, (_, k) => (
                  <path key={k} d={`M${x + 8 + k * 17} ${y + h} v7`} />
                ))}
              </g>
            )}
            <TextBlock
              x={x + w / 2}
              y={y + (strip ? 14 : 15)}
              w={w - 10}
              text={notes[i] ?? ''}
              size={strip ? 8.6 : 8.4}
              maxLines={strip ? 2 : 5}
              lead={1.18}
              className={i === 1 ? 'bw-t-hand' : 'bw-t-note'}
              fill={i === 1 ? '#3a2419' : '#2b2433'}
              em={i === 1 ? 0.6 : 0.56}
            />
            <circle cx={x + w / 2} cy={y + 4} r="2.6" fill={pin} />
          </g>
        )
      })}
      <rect x={bx + bw / 2 - 41} y={by - 16} width="82" height="18" rx="3" fill={BRASS} />
      <text x={bx + bw / 2} y={by - 3} className="bw-t-plaque" textAnchor="middle" style={{ fontSize: 9.5 }}>
        NOTICES
      </text>
    </g>
  )
}

/** A painting of the view the building is named for: fog. */
function FogPainting() {
  return (
    <g>
      <rect x="914" y="190" width="150" height="104" fill="#5b3b2c" />
      <rect x="922" y="198" width="134" height="88" fill="#d6d2c8" />
      <rect x="922" y="250" width="134" height="36" fill="#c4bfb3" />
      <path d="M922 236 q30 -8 60 0 t74 -2 v14 h-134z" fill="#e4e0d6" />
      <path d="M922 262 q40 -6 70 2 t64 -4" stroke="#b5b0a3" strokeWidth="3" fill="none" />
      <rect x="954" y="296" width="70" height="12" rx="2" fill={BRASS} />
      <text x="989" y="305" className="bw-t-label" textAnchor="middle" fill="#3a2419" style={{ fontSize: 7.2 }}>
        THE VIEW, 1931
      </text>
    </g>
  )
}

/** The ficus between the stairs and the mail, giving up a leaf at a time. */
function Ficus() {
  const leaf = (x: number, y: number, r: number, c: string) => <ellipse cx={x} cy={y} rx="13" ry="6.5" fill={c} transform={`rotate(${r} ${x} ${y})`} />
  const green = '#4f8a4e'
  const yellow = '#b9a23e'
  const brown = '#8a6a3e'
  return (
    <g transform="translate(-506 0)">
      <path d="M830 540 q-6 -70 6 -150 M832 470 q20 -30 46 -44 M832 500 q-24 -20 -44 -44 M834 430 q-10 -20 -2 -64 M833 450 q-18 -10 -30 -36" stroke="#6b4a2a" strokeWidth="4" fill="none" strokeLinecap="round" />
      {(
        [
          [866, 428, -20, brown], [874, 440, 30, yellow], [852, 418, -40, green], [796, 448, 40, yellow], [790, 464, -10, brown],
          [808, 440, 60, green], [832, 396, -70, green], [822, 406, 20, yellow], [846, 404, 50, brown], [838, 380, -30, green],
          [860, 452, 10, brown], [812, 478, -30, yellow], [880, 420, -50, green], [816, 424, 10, green], [800, 430, -40, brown],
          [828, 368, 20, yellow], [850, 386, -10, green], [884, 452, 40, yellow], [784, 482, 20, green], [824, 456, -60, brown],
          [842, 432, 30, green], [870, 404, 70, yellow], [806, 396, -20, brown], [858, 362, 40, green],
        ] as [number, number, number, string][]
      ).map(([x, y, r, c], i) => (
        <g key={i}>{leaf(x, y, r, c)}</g>
      ))}
      <g className="bw-fall">{leaf(864, 470, 20, yellow)}</g>
      <path d="M810 540 h44 l-6 60 h-32z" fill="#b5653e" />
      <rect x="806" y="536" width="52" height="10" rx="2" fill="#c97a4e" />
      <path d="M816 556 h32" stroke="#9a5232" strokeWidth="2" />
      {/* the stake, and the leaves it has given up */}
      <rect x="818" y="508" width="2" height="34" fill="#d8c7a0" />
      <g transform="rotate(-6 800 512)">
        <rect x="772" y="497" width="58" height="26" fill="#fbfaf6" />
        <text x="801" y="508" className="bw-t-hand" textAnchor="middle" fill="#b3261e" style={{ fontSize: 7.6 }}>
          do not water
        </text>
        <text x="801" y="518" className="bw-t-hand" textAnchor="middle" fill="#3a2419" style={{ fontSize: 7 }}>
          (budget)
        </text>
      </g>
      {leaf(796, 606, 10, brown)}
      {leaf(872, 612, -20, yellow)}
      {leaf(846, 616, 40, brown)}
    </g>
  )
}

function WifiSign() {
  return (
    <g transform="rotate(-2 990 352)">
      <rect x="926" y="318" width="128" height="64" rx="3" fill="#f4f7ff" stroke="#2f6fd6" strokeWidth="2" />
      <g fill="none" stroke="#2f6fd6" strokeWidth="2.6" strokeLinecap="round">
        <path d="M978 340 a16 16 0 0 1 24 0" />
        <path d="M983 345 a9 9 0 0 1 14 0" />
      </g>
      <circle cx="990" cy="349" r="2.4" fill="#2f6fd6" />
      <text x="990" y="364" className="bw-t-notice" textAnchor="middle" fill="#1b2f55" style={{ fontSize: 10 }}>
        FREE WIFI
      </text>
      <text x="990" y="375" className="bw-t-note" textAnchor="middle" fill="#6b6b6b" style={{ fontSize: 7.4 }}>
        lobby only. do not live here.
      </text>
      <rect x="980" y="314" width="20" height="8" fill="#e9dfc4" opacity="0.9" />
    </g>
  )
}

function Couch() {
  const { x0, x1 } = LOBBY_COUCH
  const c = '#3d6660'
  const hi = '#4f7d76'
  const lo = '#2c4b47'
  return (
    <g>
      <ellipse cx={(x0 + x1) / 2} cy="614" rx="124" ry="8" fill="#1a0f14" opacity="0.35" />
      {/* back and its cushions */}
      <rect x={x0 + 6} y="470" width={x1 - x0 - 12} height="80" rx="16" fill={lo} />
      <rect x={x0 + 18} y="480" width="92" height="66" rx="12" fill={c} />
      <rect x={x0 + 112} y="482" width="92" height="64" rx="12" fill={c} transform={`rotate(2 ${x0 + 158} 514)`} />
      <path d={`M${x0 + 26} 486 h76`} stroke={hi} strokeWidth="3" strokeLinecap="round" />
      {[x0 + 64, x0 + 158].map((x) => (
        <g key={x} fill={lo}>
          <circle cx={x - 22} cy="512" r="2.4" />
          <circle cx={x + 22} cy="512" r="2.4" />
          <circle cx={x} cy="502" r="2.4" />
        </g>
      ))}
      {/* the seat: the left cushion has given up */}
      <path d={`M${x0 + 24} 541 q46 10 86 2 v26 h-86z`} fill={hi} />
      <path d={`M${x0 + 110} 541 h86 v28 h-86z`} fill={hi} />
      <path d={`M${x0 + 24} 541 q46 10 86 2`} stroke="#6a9890" strokeWidth="2.5" fill="none" />
      <path d={`M${x0 + 110} 541 h86`} stroke="#6a9890" strokeWidth="2.5" />
      <path d={`M${x0 + 110} 541 v28`} stroke={lo} strokeWidth="2" />
      <path d={`M${x0 + 150} 548 q4 -6 9 -2 q5 -6 8 1 q-6 6 -17 1z`} fill="#f1e8d4" />
      <rect x={x0 + 14} y="569" width={x1 - x0 - 28} height="35" rx="4" fill={lo} />
      <path d={`M${x0 + 14} 590 h${x1 - x0 - 28}`} stroke="#25403c" strokeWidth="2" />
      {/* the arms: a throw on one, tape on the other */}
      <rect x={x0} y="508" width="34" height="96" rx="14" fill={c} />
      <rect x={x1 - 34} y="508" width="34" height="96" rx="14" fill={c} />
      <path d={`M${x0 + 4} 516 h26`} stroke={hi} strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x1 - 30} 516 h26`} stroke={hi} strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x0 - 4} 506 q20 -9 42 0 l-3 60 h-37 z`} fill="#d79a3a" />
      <path d={`M${x0 - 2} 522 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 M${x0 - 1} 538 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 M${x0} 554 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5`} stroke="#b5632e" strokeWidth="2.6" fill="none" />
      <path d={`M${x0 - 1} 566 v8 M${x0 + 5} 566 v9 M${x0 + 11} 566 v8 M${x0 + 17} 566 v9 M${x0 + 23} 566 v8 M${x0 + 29} 566 v9`} stroke="#d79a3a" strokeWidth="2" />
      <g transform={`rotate(-8 ${x1 - 17} 540)`}>
        <rect x={x1 - 32} y="530" width="30" height="14" fill="#a7a9ad" />
        <path d={`M${x1 - 32} 534 h30 M${x1 - 32} 539 h30`} stroke="#8b8d92" strokeWidth="1" />
      </g>
      {[x0 + 12, x1 - 18].map((x) => (
        <rect key={x} x={x} y="604" width="8" height="12" rx="2" fill="#3a2419" />
      ))}
    </g>
  )
}

function Socket() {
  const { x, y } = LOBBY_SOCKET
  return (
    <g>
      <rect x={x - 10} y={y - 16} width="20" height="32" rx="3" fill="#efe7d2" stroke="#b8a27a" strokeWidth="1.2" />
      {[y - 7, y + 7].map((sy) => (
        <g key={sy} fill="#3a2a22">
          <rect x={x - 4.5} y={sy - 3.5} width="2.2" height="5" rx="1" />
          <rect x={x + 2.3} y={sy - 3.5} width="2.2" height="5" rx="1" />
          <circle cx={x} cy={sy + 3} r="1.2" />
        </g>
      ))}
      <rect x={x - 30} y={y - 46} width="60" height="20" fill="#fbfaf6" transform={`rotate(3 ${x} ${y - 36})`} />
      <text x={x} y={y - 38} className="bw-t-notice" textAnchor="middle" fill="#b3261e" style={{ fontSize: 7.2 }} transform={`rotate(3 ${x} ${y - 36})`}>
        ONE SOCKET.
      </text>
      <text x={x} y={y - 30} className="bw-t-note" textAnchor="middle" fill="#333" style={{ fontSize: 6.8 }} transform={`rotate(3 ${x} ${y - 36})`}>
        share it.
      </text>
    </g>
  )
}

/** The landlord, watching, and the camera that helps. */
function Landlord() {
  return (
    <g>
      <rect x="1104" y="198" width="92" height="114" fill="#a88442" />
      <rect x="1110" y="204" width="80" height="102" fill="#6e5a7a" />
      <path d="M1118 306 q0 -36 32 -40 q32 4 32 40z" fill="#2b2433" />
      <path d="M1144 268 l6 14 l6 -14z" fill="#fbfaf6" />
      <circle cx="1150" cy="246" r="18" fill="#e8b896" />
      <path d="M1132 240 q0 -22 18 -22 q18 0 18 22 q-4 -10 -18 -10 q-14 0 -18 10z" fill="#c9c2b4" />
      <path d="M1140 254 q10 6 20 0 q-2 6 -10 6 q-8 0 -10 -6z" fill="#7a6a5a" />
      <circle cx="1143" cy="244" r="1.8" fill="#2b2433" />
      <circle cx="1157" cy="244" r="1.8" fill="#2b2433" />
      <rect x="1106" y="316" width="88" height="22" rx="2" fill={BRASS} />
      <text x="1150" y="325" className="bw-t-label" textAnchor="middle" fill="#3a2419" style={{ fontSize: 6.6 }}>
        MANAGEMENT
      </text>
      <text x="1150" y="334" className="bw-t-label" textAnchor="middle" fill="#3a2419" style={{ fontSize: 6.6 }}>
        IS LISTENING
      </text>
      {/* the camera */}
      <rect x="1218" y="67" width="8" height="26" fill="#26222c" />
      <g transform="rotate(28 1222 96)">
        <rect x="1204" y="90" width="40" height="18" rx="4" fill="#e7e2d6" />
        <rect x="1196" y="92" width="10" height="14" rx="2" fill="#26222c" />
        <circle cx="1238" cy="99" r="2.4" fill="#ff3b4e" className="bw-rec" />
      </g>
    </g>
  )
}

// The front door is the street's (StreetScene: 140 x 192 at 8 px a pace, a person 140 px tall), drawn in its own
// units at this room's scale, so the door you leave by is the door you come back up the stoop to.
const DOOR_X = 1285
const DOOR_Y = 285
const DOOR_S = (WALL_BASE - DOOR_Y) / 192
/** The door's two upper panes, world px: where the street's light comes in. */
const FRONT_PANES: [number, number][] = [
  [DOOR_X + 16 * DOOR_S, DOOR_X + 60 * DOOR_S],
  [DOOR_X + 80 * DOOR_S, DOOR_X + 124 * DOOR_S],
]

function FrontDoor({ id, light }: { id: (name: string) => string; light: Light }) {
  const { night, daylight, dusk } = light
  const across = mixColor(mixColor('#9a5a48', '#c0724e', dusk), '#2a1f2e', night)
  const sill = mixColor(mixColor('#c9b896', '#e0a27a', dusk), '#3d3a44', night)
  const awning = mixColor('#2f5a45', '#132a22', night)
  const under = mixColor('#24473a', '#0e1f19', night)
  const glass = (k: number) => (night > 0.4 && (k === 0 || k === 3) ? '#ffd27a' : mixColor(mixColor('#9fb8d8', '#ffb27a', dusk), '#141a33', night))
  return (
    <g>
      {/* the casing, in the hallway's trim, and the EXIT sign the hallway has too */}
      <rect x={DOOR_X - 9} y={DOOR_Y - 9} width={230 + 18} height={WALL_BASE - DOOR_Y + 9} fill={TRIM} />
      <rect x={DOOR_X - 9} y={DOOR_Y - 9} width={230 + 18} height="4" fill="#5b3b2c" />
      <g transform="translate(1400 254)">
        <rect x="-44" y="-17" width="88" height="30" rx="4" fill="#1d3b2a" />
        <rect x="-44" y="-17" width="88" height="30" rx="4" fill="none" stroke="#0f2318" strokeWidth="2" />
        <text x="0" y="5" className="bw-t-exit" textAnchor="middle">
          EXIT
        </text>
      </g>
      <g transform={`translate(${DOOR_X} ${DOOR_Y}) scale(${DOOR_S})`}>
        <defs>
          <clipPath id={id('panes')}>
            <rect x="16" y="42" width="44" height="62" rx="3" />
            <rect x="80" y="42" width="44" height="62" rx="3" />
          </clipPath>
        </defs>
        <rect width="140" height="192" fill="#2a1d16" />
        {/* the transom: the back of the awning, and the street's light under its scallops */}
        <rect x="8" y="8" width="124" height="22" fill={`url(#${id('sky')})`} />
        <path d={`M8 8 H132 V22 ${Array.from({ length: 8 }, () => 'q-7.75 7 -15.5 0').join(' ')} Z`} fill={awning} />
        <rect x="8" y="8" width="124" height="10" fill={under} />
        <path d="M8 30 H132 M39 8 V30 M70 8 V30 M101 8 V30" stroke="#2a1d16" strokeWidth="3" />
        {/* the leaves */}
        <rect x="8" y="32" width="60" height="158" fill="#5b3b2c" />
        <rect x="72" y="32" width="60" height="158" fill="#5b3b2c" />
        <rect x="8" y="32" width="3" height="158" fill="#6b4532" />
        <rect x="72" y="32" width="3" height="158" fill="#6b4532" />
        {/* the street through the panes: the building across the road, a lamp post, the sky over them */}
        <g clipPath={`url(#${id('panes')})`}>
          <rect x="8" y="40" width="124" height="66" fill={`url(#${id('sky')})`} />
          {light.sky.body.kind === 'moon' && <circle cx="112" cy="49" r="3.4" fill="#fff1c9" opacity={night} />}
          <rect x="8" y="60" width="124" height="46" fill={across} />
          <rect x="8" y="58" width="124" height="4" fill="#3a2a2a" opacity="0.6" />
          {[22, 38, 88, 104].map((wx, k) => (
            <g key={wx}>
              <rect x={wx} y="68" width="11" height="17" fill={glass(k)} opacity={0.85} />
              <rect x={wx + 5} y="68" width="1" height="17" fill="#3a2a2a" opacity="0.6" />
              <rect x={wx - 1} y="85" width="13" height="2" fill={sill} />
            </g>
          ))}
          <rect x="8" y="96" width="124" height="10" fill={sill} opacity="0.8" />
          <rect x="50" y="50" width="2.6" height="56" fill="#1e1a22" />
          <path d="M45.5 50 h11.6 l-2 -5 h-7.6z" fill="#1e1a22" />
          <rect x="48" y="50" width="6.6" height="3" fill={night > 0.2 ? '#fff2c4' : '#cfc6a8'} />
          <ellipse cx="51" cy="54" rx="16" ry="12" fill={`url(#${id('amber')})`} opacity={1.4 * night} />
          <rect x="8" y="40" width="124" height="66" fill="#fff8e6" opacity={0.1 + 0.16 * daylight} />
        </g>
        <path d="M20 46 l10 0 l-12 30z M84 46 l7 0 l-9 22z" fill="#fff" opacity="0.18" />
        <rect x="16" y="42" width="44" height="62" rx="3" fill="none" stroke="#2a1d16" strokeWidth="2" />
        <rect x="80" y="42" width="44" height="62" rx="3" fill="none" stroke="#2a1d16" strokeWidth="2" />
        {/* the back of the NO SOLICITING sign the street reads, through the right-hand pane */}
        <g transform="rotate(3 102 74)">
          <rect x="75" y="61" width="54" height="26" fill="#fff8e6" opacity="0.88" />
          <g transform="translate(204 0) scale(-1 1)" opacity="0.3">
            <text x="102" y="72" textAnchor="middle" className="bw-t-notice" fill="#3a2419" style={{ fontSize: 5.2 }}>
              NO
            </text>
            <text x="102" y="81" textAnchor="middle" className="bw-t-notice" fill="#3a2419" style={{ fontSize: 5.2 }}>
              SOLICITING
            </text>
          </g>
        </g>
        <rect x="16" y="118" width="44" height="62" rx="3" fill="none" stroke="#4a2f22" strokeWidth="3" />
        <rect x="80" y="118" width="44" height="62" rx="3" fill="none" stroke="#4a2f22" strokeWidth="3" />
        {/* the pulls, a bolt, the kick plates */}
        <rect x="61" y="96" width="5" height="20" rx="2" fill={BRASS} />
        <rect x="74" y="96" width="5" height="20" rx="2" fill={BRASS} />
        <rect x="66" y="38" width="8" height="5" rx="1" fill={BRASS_DARK} />
        <rect x="10" y="182" width="56" height="7" fill={BRASS} opacity="0.7" />
        <rect x="74" y="182" width="56" height="7" fill={BRASS} opacity="0.7" />
      </g>
      {/* the mat */}
      <rect x="1322" y="606" width="156" height="22" rx="4" fill="#5c4a2e" />
      <text x="1400" y="621" className="bw-t-stencil" textAnchor="middle" fill="#c9b07a" style={{ fontSize: 9 }}>
        WELCOME-ISH
      </text>
    </g>
  )
}

function Buzzer({ note }: { note: string }) {
  return (
    <g>
      <rect x="1536" y="396" width="56" height="104" rx="5" fill={BRASS} />
      <rect x="1540" y="400" width="48" height="96" rx="3" fill="none" stroke={BRASS_DARK} strokeWidth="1.5" />
      <g fill={BRASS_DARK}>
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x="1548" y={406 + i * 5} width="32" height="2" rx="1" />
        ))}
      </g>
      {UNITS.map((u, i) => {
        const x = 1550 + (i % 2) * 22
        const y = 434 + Math.floor(i / 2) * 12
        return (
          <g key={u}>
            <circle cx={x} cy={y} r="3.6" fill={u === '4E' ? '#9aa0a8' : '#f4efe3'} />
            <text x={x + 6} y={y + 2.6} className="bw-t-label" fill="#3a2419" style={{ fontSize: 6.2 }}>
              {u}
            </text>
          </g>
        )
      })}
      <path d="M1568 450 l14 -3 l1 6 l-14 3z" fill="#e9dfc4" opacity="0.95" />
      <g transform="rotate(4 1564 530)">
        <rect x="1526" y="504" width="78" height="52" fill="#ffe066" />
        <TextBlock x={1565} y={517} w={70} text={note} size={8.2} maxLines={4} lead={1.12} className="bw-t-hand" fill="#3a2419" em={0.6} />
      </g>
    </g>
  )
}

/** Takeout menus, on the right-hand radiator, under a sign that asks them not to be. */
function Menus() {
  return (
    <g>
      <rect x="1604" y="512" width="80" height="80" rx="6" fill="#cdbb92" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={1608 + i * 11} y="504" width="8" height="92" rx="4" fill="#d8c7a0" stroke="#a8956c" strokeWidth="1.5" />
      ))}
      <rect x="1598" y="590" width="92" height="8" rx="3" fill="#8f7d58" />
      {[
        ['#fbfaf6', -4],
        ['#ffd23f', 3],
        ['#f9dcd8', -2],
        ['#dfe9ff', 6],
        ['#fbfaf6', -6],
      ].map(([c, r], i) => (
        <rect key={i} x={1612 + ((i * 7) % 9)} y={496 - i * 5} width="62" height="5" fill={c as string} transform={`rotate(${(r as number) / 2} 1644 ${498 - i * 5})`} />
      ))}
      <g transform="rotate(-3 1648 436)">
        <rect x="1614" y="420" width="68" height="32" fill="#fbfaf6" />
        <text x="1648" y="434" className="bw-t-notice" textAnchor="middle" fill="#b3261e" style={{ fontSize: 9.5 }}>
          NO MENUS
        </text>
        <text x="1648" y="445" className="bw-t-note" textAnchor="middle" fill="#333" style={{ fontSize: 7 }}>
          per management
        </text>
      </g>
    </g>
  )
}

function Chandelier({ id, glow }: { id: (name: string) => string; glow: number }) {
  const arms = [-60, -36, -12, 12, 36, 60]
  const dead = new Set([-36, 36])
  return (
    <g>
      <ellipse cx="760" cy="150" rx="210" ry="150" fill={`url(#${id('amber')})`} opacity={0.6 * glow} />
      <circle cx="760" cy="40" r="22" fill="#33232b" />
      <circle cx="760" cy="40" r="14" fill="#3e2a32" />
      <g className="bw-sway">
        <path d="M760 40 v66" stroke={BRASS_DARK} strokeWidth="3" strokeDasharray="5 3" />
        <path d="M694 140 q66 34 132 0" stroke={BRASS_DARK} strokeWidth="5" fill="none" />
        <ellipse cx="760" cy="126" rx="16" ry="22" fill={BRASS} />
        <circle cx="760" cy="150" r="6" fill={BRASS_DARK} />
        {arms.map((a) => {
          const x = 760 + a
          const y = 140 - Math.abs(a) * 0.12
          return (
            <g key={a}>
              <rect x={x - 3} y={y - 18} width="6" height="18" fill="#f3e8cf" />
              <path d={`M${x} ${y - 30} q-6 6 0 12 q6 -6 0 -12z`} fill={dead.has(a) ? '#8a8070' : '#fff3c4'} />
              {!dead.has(a) && <circle cx={x} cy={y - 24} r="11" fill="#ffe2a6" opacity={0.15 + 0.3 * glow} />}
            </g>
          )
        })}
      </g>
    </g>
  )
}

/**
 * The floor nearest you, kept below the walk line so nothing hides a person's feet: the wet-floor sign out since
 * Tuesday, a hand truck of parcels for 4E, the edge of a second rug, a floor grate, menus slid under the door, and an
 * umbrella stand.
 */
function Foreground({ id }: { id: (name: string) => string }) {
  return (
    <g>
      {/* the wet-floor sign */}
      <g>
        <ellipse cx="292" cy="790" rx="44" ry="7" fill="#1a0f14" opacity="0.35" />
        <path d="M268 700 h48 l18 90 h-10 l-14 -74 h-36 l-14 74 h-10z" fill="#e0a92a" />
        <path d="M272 704 h40 l16 82 h-72z" fill="#ffd23f" />
        <path d="M292 720 l14 24 h-28z" fill="none" stroke="#26222c" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M292 728 v8 M292 739 v1.5" stroke="#26222c" strokeWidth="2.4" strokeLinecap="round" />
        <text x="292" y="757" className="bw-t-notice" textAnchor="middle" fill="#26222c" style={{ fontSize: 9 }}>
          CAUTION
        </text>
        <text x="292" y="768" className="bw-t-notice" textAnchor="middle" fill="#26222c" style={{ fontSize: 8 }}>
          WET FLOOR
        </text>
        <text x="292" y="779" className="bw-t-hand" textAnchor="middle" fill="#3a2419" style={{ fontSize: 7.5 }}>
          (since Tues.)
        </text>
      </g>
      {/* a hand truck of parcels nobody has collected (they are all for 4E) */}
      <g>
        <ellipse cx="520" cy="812" rx="70" ry="7" fill="#1a0f14" opacity="0.35" />
        <g transform="rotate(-6 560 806)">
          <path d="M566 654 V806 M580 654 V806" stroke="#4a4a54" strokeWidth="5" />
          <path d="M566 654 q7 -16 14 0" stroke="#4a4a54" strokeWidth="5" fill="none" />
          <path d="M566 700 h14 M566 760 h14" stroke="#4a4a54" strokeWidth="3" />
          <rect x="472" y="800" width="100" height="7" rx="2" fill="#3a3036" />
          <rect x="476" y="738" width="86" height="62" fill="#c49a62" />
          <rect x="476" y="738" width="86" height="9" fill="#b08550" />
          <rect x="512" y="738" width="12" height="62" fill="#e8d9b0" opacity="0.6" />
          <rect x="484" y="690" width="70" height="48" fill="#d4ac74" />
          <rect x="484" y="690" width="70" height="7" fill="#c49a62" />
          <rect x="494" y="660" width="50" height="30" fill="#b88d58" transform="rotate(-5 519 675)" />
          <rect x="488" y="762" width="30" height="16" fill="#fbfaf6" />
          <text x="503" y="774" className="bw-t-hand" textAnchor="middle" fill="#b3261e" style={{ fontSize: 11 }}>
            4E
          </text>
          <text x="519" y="720" className="bw-t-hand" textAnchor="middle" fill="#3a2419" style={{ fontSize: 13 }}>
            4E
          </text>
          <text x="519" y="681" className="bw-t-hand" textAnchor="middle" fill="#3a2419" style={{ fontSize: 10 }} transform="rotate(-5 519 675)">
            4E?
          </text>
        </g>
        <circle cx="566" cy="808" r="14" fill="#26222c" />
        <circle cx="566" cy="808" r="5" fill="#8d939c" />
      </g>
      {/* a floor grate the radiators breathe through */}
      <g>
        <rect x="980" y="722" width="96" height="22" rx="2" fill="#3a2a22" />
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={i} x={986 + i * 8} y="726" width="4" height="14" fill="#1a1014" />
        ))}
        <rect x="980" y="722" width="96" height="3" fill={BRASS_DARK} opacity="0.7" />
      </g>
      {/* the edge of a second rug, nearest you */}
      <g>
        <rect x="660" y="796" width="540" height="60" fill={`url(#${id('rug')})`} />
        <rect x="660" y="796" width="540" height="4" fill="#4a1a24" />
        <path d={Array.from({ length: 54 }, (_, i) => `M${664 + i * 10} 796 v-7`).join(' ')} stroke="#e9dcc0" strokeWidth="2" />
      </g>
      {/* menus, slid under the front door */}
      <g>
        {(
          [
            [1236, 654, -12, '#fbfaf6'],
            [1270, 668, 8, '#ffd23f'],
            [1302, 650, -4, '#f9dcd8'],
            [1250, 690, 16, '#dfe9ff'],
          ] as [number, number, number, string][]
        ).map(([x, y, r, c]) => (
          <g key={x + y} transform={`rotate(${r} ${x + 22} ${y + 13})`}>
            <rect x={x + 1.5} y={y + 2} width="44" height="26" fill="#000" opacity="0.18" />
            <rect x={x} y={y} width="44" height="26" fill={c} />
            <rect x={x + 5} y={y + 5} width="22" height="4" fill="#b3261e" opacity="0.8" />
            <path d={`M${x + 5} ${y + 14} h32 M${x + 5} ${y + 19} h26`} stroke="#8a8070" strokeWidth="1.6" />
          </g>
        ))}
      </g>
      {/* an umbrella stand by the door, with the building's umbrella and somebody else's */}
      <g>
        <ellipse cx="1574" cy="764" rx="32" ry="5" fill="#1a0f14" opacity="0.35" />
        <path d="M1560 706 q-30 -52 -18 -82 q8 -10 14 2" stroke="#b3261e" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M1560 706 l-22 -64 l18 6z" fill="#b3261e" />
        <path d="M1586 706 V632 q0 -12 10 -12 q10 0 10 10" stroke="#26222c" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M1586 706 l-6 -60 h12z" fill="#2b3a5c" />
        <rect x="1550" y="692" width="48" height="70" rx="4" fill={BRASS} />
        <rect x="1550" y="692" width="48" height="6" fill="#f0d79a" />
        <path d="M1550 716 h48 M1550 744 h48" stroke={BRASS_DARK} strokeWidth="3" />
      </g>
    </g>
  )
}
