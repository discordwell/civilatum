// One door in the hallway: frame, paint, what the neighbour hung on it, their mat, and whoever is standing in it,
// and the tag its state wears. Door art is a 130 x 330 SVG: unit plate on top, the floor line at y = 296, the doormat
// below it. The walkable hallway (world/HallwayScene) sets them along its wall.
import type { ReactNode } from 'react'
import type { Tone } from '../kit'
import { whenOpen } from './facts'
import type { DoorLook } from './facts'
import type { DoorDecor, Look, Mood } from './looks'
import { Corgi, Portrait, Toddler, shade } from './Portrait'

const TRIM = '#3a2419'
const BRASS = '#d9b46a'
const PLATE = '#efe3c4'

/** A person standing with their feet on the floor line, centred in a doorway 92 px wide starting at x = 19. */
export function Figure({ look, mood, x = 0 }: { look: Look; mood: Mood; x?: number }) {
  const topDark = shade(look.top, 0.25)
  if (look.hidden) {
    // Out in the open he keeps the hood up and the face out of it.
    return (
      <g transform={`translate(${x} 0)`}>
        <path d="M30 296 L34 150 C34 112 96 112 96 150 L100 296 Z" fill={look.top} />
        <path d="M40 150 C40 92 90 92 90 150 C84 162 46 162 40 150 Z" fill={shade(look.top, 0.3)} />
        <ellipse cx="65" cy="138" rx="17" ry="20" fill="#16121c" />
        <rect x="52" y="132" width="26" height="7" rx="3" fill="#2d2d38" />
      </g>
    )
  }
  const companions = look.extras.includes('dog') || look.extras.includes('kid')
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="26" y="152" width="12" height="74" rx="6" fill={topDark} />
      <rect x="92" y="152" width="12" height="74" rx="6" fill={topDark} />
      <circle cx="32" cy="228" r="6" fill={look.skin} />
      <circle cx="98" cy="228" r="6" fill={look.skin} />
      <path d="M34 140 L96 140 L95 238 L35 238 Z" fill={look.top} />
      <rect x="41" y="236" width="21" height="56" fill="#2b2433" />
      <rect x="68" y="236" width="21" height="56" fill="#2b2433" />
      <rect x="38" y="288" width="26" height="8" rx="4" fill="#16121c" />
      <rect x="66" y="288" width="26" height="8" rx="4" fill="#16121c" />
      <Portrait look={look} mood={mood} companions={false} x={22} y={44} width={86} height={103} />
      {companions && look.extras.includes('dog') && <Corgi x={10} y={185} scale={0.45} />}
      {companions && look.extras.includes('kid') && <Toddler skin={shade(look.skin, -0.08)} hair={look.hair} x={-6} y={164} scale={0.55} />}
    </g>
  )
}

function Decor({ kind, door }: { kind: DoorDecor; door: string }) {
  const dark = shade(door, 0.3)
  switch (kind) {
    case 'clipboard':
      return (
        <g>
          <rect x="47" y="58" width="36" height="46" rx="3" fill="#a3743f" />
          <rect x="50" y="64" width="30" height="37" fill="#fff8e6" />
          <rect x="58" y="54" width="14" height="7" rx="2" fill="#9aa0a8" />
          <text x="65" y="73" className="hw-svg-tiny" textAnchor="middle" fill="#3a2419">SIGN IN</text>
          <path d="M53 80 h24 M53 87 h24 M53 94 h16" stroke="#9e9e9e" strokeWidth="1.2" />
        </g>
      )
    case 'crossing':
      return (
        <g>
          <g transform="rotate(32 65 76)">
            <rect x="38" y="71" width="54" height="10" fill="#fbf7ee" stroke="#222" strokeWidth="1.2" />
          </g>
          <g transform="rotate(-32 65 76)">
            <rect x="38" y="71" width="54" height="10" fill="#fbf7ee" stroke="#222" strokeWidth="1.2" />
          </g>
          <rect x="38" y="104" width="54" height="13" rx="2" fill="#fff8e6" />
          <text x="65" y="113.5" className="hw-svg-tiny" textAnchor="middle" fill="#3a2419">MIND THE 4:15</text>
        </g>
      )
    case 'dogflap':
      return (
        <g>
          <path d="M44 290 V256 C44 242 86 242 86 256 V290 Z" fill={dark} />
          <path d="M48 288 V258 C48 248 82 248 82 258 V288 Z" fill={shade(door, 0.45)} />
          <g fill={BRASS} opacity="0.8">
            <ellipse cx="65" cy="78" rx="7" ry="6" />
            <circle cx="56" cy="69" r="3" />
            <circle cx="62" cy="65" r="3" />
            <circle cx="68" cy="65" r="3" />
            <circle cx="74" cy="69" r="3" />
          </g>
        </g>
      )
    case 'daysleeper':
      return (
        <g transform="rotate(-3 65 78)">
          <rect x="37" y="56" width="56" height="44" fill="#fbfaf6" />
          <text x="65" y="69" className="hw-svg-sign" textAnchor="middle" fill="#b3261e">DAY SLEEPER</text>
          <text x="65" y="80" className="hw-svg-tiny" textAnchor="middle" fill="#333">knock only</text>
          <text x="65" y="89" className="hw-svg-tiny" textAnchor="middle" fill="#333">if dying</text>
          <rect x="56" y="53" width="18" height="6" fill="#e8e0b0" opacity="0.9" />
        </g>
      )
    case 'frog':
      return (
        <g>
          <circle cx="65" cy="80" r="15" fill="#5bbf5a" />
          <circle cx="58" cy="68" r="6" fill="#5bbf5a" />
          <circle cx="72" cy="68" r="6" fill="#5bbf5a" />
          <circle cx="58" cy="68" r="3.4" fill="#fff" />
          <circle cx="72" cy="68" r="3.4" fill="#fff" />
          <circle cx="59" cy="68" r="1.6" fill="#16121c" />
          <circle cx="73" cy="68" r="1.6" fill="#16121c" />
          <path d="M57 84 q8 7 16 0" stroke="#16121c" strokeWidth="1.8" fill="none" />
          <rect x="34" y="100" width="62" height="12" rx="2" fill="#16121c" />
          <text x="65" y="109" className="hw-svg-tiny" textAnchor="middle" fill="#7cf5c8">consolidating</text>
        </g>
      )
    case 'crayons':
      return (
        <g>
          <g transform="rotate(-6 50 70)">
            <rect x="35" y="56" width="30" height="28" fill="#fff" />
            <path d="M39 76 l6 -12 l6 9 l5 -7 l6 10" stroke="#ff5d8f" strokeWidth="2" fill="none" />
            <circle cx="58" cy="62" r="3" fill="#ffd23f" />
          </g>
          <g transform="rotate(6 80 76)">
            <rect x="66" y="62" width="30" height="28" fill="#fff" />
            <path d="M72 84 v-10 h16 v10 M70 72 l6 -6 M90 72 l-6 -6 M76 74 q4 -6 8 0" stroke="#6b4430" strokeWidth="2" fill="none" />
          </g>
          <text x="65" y="108" className="hw-svg-tiny" textAnchor="middle" fill={PLATE}>MOOSE (ART)</text>
        </g>
      )
    case 'bolts':
      return (
        <g>
          {[118, 132, 184].map((y) => (
            <rect key={y} x="93" y={y} width="12" height="8" rx="2" fill={BRASS} />
          ))}
          <rect x="38" y="204" width="54" height="12" rx="2" fill="#c99a4b" />
          <rect x="42" y="207" width="46" height="6" fill="#cfd5de" />
          <rect x="102" y="27" width="16" height="9" rx="2" fill="#26222c" />
          <circle cx="114" cy="31.5" r="1.8" className="hw-rec" fill="#ff3b4e" />
        </g>
      )
    case 'laminated':
      return (
        <g>
          <rect x="37" y="60" width="56" height="36" rx="2" fill="#f4f7ff" stroke="#2f6fd6" strokeWidth="2" />
          <text x="65" y="74" className="hw-svg-tiny" textAnchor="middle" fill="#1b2f55">PERSONAL</text>
          <text x="65" y="82" className="hw-svg-tiny" textAnchor="middle" fill="#1b2f55">RESIDENCE.</text>
          <text x="65" y="91" className="hw-svg-tiny" textAnchor="middle" fill="#6b6b6b">not an office</text>
        </g>
      )
    case 'stars':
      return (
        <g>
          <rect x="34" y="64" width="62" height="28" rx="5" fill="#122a20" stroke="#7cf5c8" strokeWidth="1.6" />
          <text x="65" y="76" className="hw-svg-sign" textAnchor="middle" fill="#7cf5c8">CONQUESTLY</text>
          <text x="65" y="86" className="hw-svg-tiny" textAnchor="middle" fill="#b49bff">2,000 stars (ask him)</text>
        </g>
      )
    case 'wreath':
      return (
        <g>
          <circle cx="65" cy="82" r="19" fill="none" stroke="#3e8f5e" strokeWidth="8" />
          <circle cx="65" cy="62" r="5" fill="#c0442f" />
        </g>
      )
    case 'plain':
      return null
  }
}

interface DoorArtProps {
  unit: string
  plate: string
  look: Look
  open: boolean
  mood: Mood
  /** Your agents are running on their account: a lilac glow under the door. */
  lit?: boolean
  /** A visitor standing in front of this (closed) door. */
  visitor?: { look: Look; mood: Mood }
  /** Open with nobody in it: you, going through your own door. */
  nobody?: boolean
  children?: ReactNode
}

/** The SVG for a door. `open` swings it in and shows the neighbour standing in the doorway. */
export function DoorArt({ unit, plate, look, open, mood, lit, visitor, nobody = false, children }: DoorArtProps) {
  const dark = shade(look.door, 0.22)
  const showOpen = open && (nobody || !look.hidden)
  const leak = lit ? '#b49bff' : look.leak
  return (
    <svg className="hw-door-art" viewBox="0 0 130 330" aria-hidden="true" overflow="visible">
      <rect x="47" y="0" width="36" height="17" rx="3" fill={BRASS} />
      <text x="65" y="13" className="hw-svg-unit" textAnchor="middle" fill={TRIM}>
        {unit}
      </text>
      {/* light on the carpet: an open door spills its room, a closed one leaks under the gap */}
      {showOpen && <path d="M19 296 L111 296 L140 372 L-10 372 Z" fill={look.room} opacity="0.32" className="hw-spill" />}
      {!showOpen && leak && <path d="M19 296 L111 296 L122 318 L8 318 Z" fill={leak} opacity="0.35" className="hw-leak" />}
      <rect x="12" y="24" width="106" height="272" fill={TRIM} />
      {showOpen ? (
        <g>
          <rect x="19" y="31" width="92" height="265" fill={look.room} />
          <rect x="19" y="31" width="92" height="265" fill="url(#hw-inside)" />
          <path d="M19 31 L44 42 L44 285 L19 296 Z" fill={dark} />
          <circle cx="39" cy="170" r="3" fill={BRASS} />
          {!nobody && <Figure look={look} mood={mood} x={8} />}
        </g>
      ) : (
        <g>
          <rect x="19" y="31" width="92" height="265" fill={look.door} />
          <rect x="30" y="46" width="70" height="92" rx="3" fill="none" stroke={dark} strokeWidth="4" />
          <rect x="30" y="154" width="70" height="126" rx="3" fill="none" stroke={dark} strokeWidth="4" />
          <circle cx="65" cy="40" r="2.6" fill="#c99a4b" />
          <rect x="31" y="139" width="68" height="14" rx="2" fill={PLATE} />
          <text x="65" y="149.6" className="hw-svg-plate" textAnchor="middle" fill={TRIM} {...(plate.length > 9 ? { textLength: 62, lengthAdjust: 'spacingAndGlyphs' } : {})}>
            {plate}
          </text>
          <circle cx="101" cy="170" r="5" fill={BRASS} />
          <Decor kind={look.decor} door={look.door} />
          {leak && <rect x="19" y="293" width="92" height="3" fill={leak} className="hw-leak" />}
        </g>
      )}
      <rect x="22" y="302" width="86" height="17" rx="4" fill="#5c4a2e" />
      <text x="65" y="313.5" className="hw-svg-mat" textAnchor="middle" fill="#c9b07a">
        {look.mat}
      </text>
      {children}
      {visitor && <Figure look={visitor.look} mood={visitor.mood} x={20} />}
    </svg>
  )
}

const TAG: Record<DoorLook['kind'], { text: string; tone: Tone } | null> = {
  knock: null,
  wait: null,
  open: null, // the lit ring and the person in the doorway say it
  recruited: { text: 'Account open', tone: 'good' },
  refused: { text: 'Said no', tone: 'bad' },
  lost: { text: 'Pulled out', tone: 'bad' },
  shut: { text: 'Not today', tone: 'neutral' },
  cold: { text: 'Door shut', tone: 'bad' },
}

/**
 * The tag a door wears for its state: an account open, said no, pulled out, not today, and (from the reveal only, as
 * it is friendship) a door shut against you. Null for a door with nothing to say.
 */
export function doorTag(state: DoorLook, revealed: boolean): { text: string; tone: Tone; solid: boolean; when: string | null } | null {
  const tag = state.kind === 'cold' && !revealed ? null : TAG[state.kind]
  if (!tag) return null
  const days = state.kind === 'refused' || state.kind === 'lost' || state.kind === 'shut' ? state.days : 0
  return { ...tag, solid: state.kind === 'recruited', when: days > 0 ? whenOpen(days) : null }
}
