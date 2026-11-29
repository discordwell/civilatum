// A neighbour, head and shoulders, drawn from their look. Flat shapes in the hallway's warm illustration style.
// It is an <svg> (viewBox 200 x 240), so it can sit in HTML or nest inside another SVG at x/y/width/height.
import { useId } from 'react'
import type { Extra, Look, Mood } from './looks'

/** Mix a hex colour toward black (amt > 0) or white (amt < 0). */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const target = amt > 0 ? 0 : 255
  const k = Math.abs(amt)
  const ch = (v: number) => Math.round(v + (target - v) * k)
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

const INK = '#1e1622'

interface PortraitProps {
  look: Look
  mood?: Mood
  /** Draw the dog and the toddler. The doorway draws them at floor level instead. */
  companions?: boolean
  x?: number
  y?: number
  width?: number | string
  height?: number | string
  className?: string
}

export function Portrait({ look, mood = 'neutral', companions = true, x, y, width, height, className }: PortraitProps) {
  const id = useId().replace(/:/g, '')
  const has = (e: Extra) => look.extras.includes(e)
  if (look.hidden) return <ClosedDoor look={look} x={x} y={y} width={width} height={height} className={className} />
  const skinDark = shade(look.skin, 0.18)
  const topDark = shade(look.top, 0.25)
  return (
    <svg viewBox="0 0 200 240" x={x} y={y} width={width} height={height} className={className} aria-hidden="true" overflow="visible">
      <defs>
        <clipPath id={`cap${id}`}>
          <path d="M60 86 C60 50 140 50 140 86 Z" />
        </clipPath>
      </defs>
      {has('ringlight') && (
        <g>
          <circle cx="100" cy="100" r="86" fill="none" stroke="#fff4e0" strokeWidth="24" opacity="0.18" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="#fff4e0" strokeWidth="9" />
        </g>
      )}
      <HairBack look={look} />
      {/* body */}
      <rect x="87" y="134" width="26" height="46" rx="6" fill={skinDark} />
      <path d="M22 240 C24 196 48 178 78 172 L122 172 C152 178 176 196 178 240 Z" fill={look.top} />
      <Top look={look} skinDark={skinDark} topDark={topDark} tie={has('tie')} />
      {has('blazer') && (
        <g>
          <path d="M22 240 C24 196 48 178 78 172 L94 190 L88 240 Z M178 240 C176 196 152 178 122 172 L106 190 L112 240 Z" fill="#2b3550" />
          <path d="M78 172 L94 190 L86 212 L72 184 Z M122 172 L106 190 L114 212 L128 184 Z" fill="#1e2640" />
          <rect x="138" y="206" width="20" height="4" rx="2" fill="#f4f1ea" opacity="0.8" />
        </g>
      )}
      {has('apron') && (
        <g>
          <path d="M84 172 L80 186 M116 172 L120 186" stroke="#2c5a43" strokeWidth="4" />
          <path d="M76 186 H124 L130 240 H70 Z" fill="#2f6b4f" />
          <rect x="88" y="206" width="24" height="18" rx="2" fill="#285c44" />
          <rect x="104" y="200" width="3.4" height="12" rx="1" fill="#f4f1ea" />
        </g>
      )}
      {/* head */}
      <ellipse cx="64" cy="110" rx="7" ry="10" fill={skinDark} />
      <ellipse cx="136" cy="110" rx="7" ry="10" fill={skinDark} />
      <ellipse cx="100" cy="106" rx="37" ry="43" fill={look.skin} />
      <Face mood={has('smug') && mood === 'neutral' ? 'smug' : mood} skinDark={skinDark} bags={has('bags')} />
      {has('mustache') && <path d="M86 124 C92 117 98 119 100 122 C102 119 108 117 114 124 C110 130 104 128 100 126 C96 128 90 130 86 124 Z" fill={look.hair} />}
      <HairFront look={look} />
      {has('streak') && <path d="M92 64 C98 72 98 82 93 94" stroke="#ff5d8f" strokeWidth="5" fill="none" strokeLinecap="round" />}
      {has('sleepmask') && (
        <g>
          <path d="M64 84 C80 73 120 73 136 84 L134 96 C118 88 82 88 66 96 Z" fill="#b49bff" />
          <path d="M80 86 q5 -3 10 0 M110 86 q5 -3 10 0" stroke="#5b4a9e" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}
      {has('glasses') && (
        <g fill="rgba(255,255,255,0.16)" stroke="#2a1f2e" strokeWidth="2.6">
          <rect x="73" y="99" width="23" height="17" rx="6" />
          <rect x="104" y="99" width="23" height="17" rx="6" />
          <path d="M96 106 h8 M73 104 l-9 -2 M127 104 l9 -2" fill="none" />
        </g>
      )}
      {has('chain') && <path d="M66 103 C58 138 66 166 84 177 M134 103 C142 138 134 166 116 177" stroke="#d9b46a" strokeWidth="1.8" strokeDasharray="2.5 2" fill="none" />}
      {has('cap') && (
        <g>
          <path d="M60 86 C60 50 140 50 140 86 Z" fill="#3d5a9e" />
          <g clipPath={`url(#cap${id})`} stroke="#e8eefc" strokeWidth="3.4" opacity="0.85">
            {[70, 82, 94, 106, 118, 130].map((x) => (
              <path key={x} d={`M${x} 50 V90`} />
            ))}
          </g>
          <path d="M56 84 H144 C144 92 128 96 100 96 C72 96 56 92 56 84 Z" fill="#26386a" />
        </g>
      )}
      {has('flatcap') && (
        <g>
          <path d="M58 90 C58 62 136 54 146 84 Z" fill="#7a6a55" />
          <path d="M64 80 C80 70 116 68 138 76 M70 70 C88 62 114 62 130 68" stroke="#62543f" strokeWidth="2.4" fill="none" strokeDasharray="4 3" />
          <path d="M54 88 H148 C150 96 126 100 100 100 C74 100 52 96 54 88 Z" fill="#5f5240" />
        </g>
      )}
      {has('scarf') && (
        <g>
          <path d="M70 166 C82 180 118 180 130 166 L134 182 C118 196 82 196 66 182 Z" fill="#8a2f3c" />
          <path d="M108 186 L118 230 L104 232 L98 190 Z" fill="#8a2f3c" />
          <path d="M76 178 C88 186 112 186 124 178 M104 214 L116 212" stroke="#d9b46a" strokeWidth="2.6" fill="none" />
        </g>
      )}
      {has('neckphones') && (
        <g>
          <path d="M70 176 C76 192 124 192 130 176" stroke={INK} strokeWidth="7" fill="none" />
          <ellipse cx="70" cy="178" rx="11" ry="14" fill={INK} transform="rotate(-24 70 178)" />
          <ellipse cx="130" cy="178" rx="11" ry="14" fill={INK} transform="rotate(24 130 178)" />
          <circle cx="132" cy="178" r="2.6" fill="#7cf5c8" />
        </g>
      )}
      {has('headphones') && (
        <g>
          <path d="M60 104 C58 50 142 50 140 104" stroke={INK} strokeWidth="9" fill="none" />
          <rect x="50" y="96" width="18" height="30" rx="8" fill={INK} />
          <rect x="132" y="96" width="18" height="30" rx="8" fill={INK} />
          <circle cx="141" cy="104" r="2.6" fill="#7cf5c8" />
        </g>
      )}
      {has('sweat') && <path d="M139 78 C145 88 145 95 140 97 C135 95 135 88 139 78 Z" fill="#9fd8ff" />}
      {has('pearls') && (
        <g fill="#f6f0e2">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const t = i / 7
            return <circle key={i} cx={78 + 44 * t} cy={176 + 14 * Math.sin(Math.PI * t)} r="3.6" />
          })}
        </g>
      )}
      {has('lanyard') && (
        <g>
          <path d="M84 174 L98 212 M116 174 L102 212" stroke="#2f6fd6" strokeWidth="3.4" />
          <rect x="88" y="210" width="24" height="29" rx="3" fill="#f4f1ea" />
          <rect x="92" y="215" width="9" height="10" fill="#9fb4d8" />
          <path d="M92 230 h16 M92 234 h12" stroke="#9e9e9e" strokeWidth="2" />
        </g>
      )}
      {has('gavel') && (
        <g>
          <rect x="146" y="150" width="8" height="66" rx="3" fill="#8a5a32" transform="rotate(-28 150 183)" />
          <rect x="128" y="132" width="42" height="19" rx="4" fill="#5b3420" transform="rotate(-28 149 141)" />
          <circle cx="166" cy="212" r="10" fill={look.skin} />
        </g>
      )}
      {has('phone') && (
        <g>
          <rect x="128" y="194" width="27" height="44" rx="5" fill={INK} />
          <rect x="131" y="198" width="21" height="33" rx="2" fill="#2a0f1c" />
          <path d="M133 204 l5 5 l4 -3 l4 9 l5 9" stroke="#ff5d8f" strokeWidth="2.2" fill="none" />
          <circle cx="141" cy="236" r="9" fill={look.skin} />
        </g>
      )}
      {has('mug') && (
        <g>
          <path d="M50 182 q-4 -8 0 -14 M60 182 q4 -8 0 -14" stroke="#fff" strokeWidth="2" opacity="0.6" fill="none" />
          <rect x="40" y="188" width="30" height="34" rx="4" fill="#efe3c4" />
          <path d="M70 195 q11 0 11 9 q0 9 -11 9" stroke="#efe3c4" strokeWidth="4.5" fill="none" />
          <text x="55" y="210" textAnchor="middle" fontSize="8" fontWeight="800" fill="#b3261e" fontFamily="Public Sans Variable, sans-serif">ICU</text>
          <circle cx="58" cy="226" r="10" fill={look.skin} />
        </g>
      )}
      {companions && has('dog') && <Corgi x={0} y={0} />}
      {companions && has('kid') && <Toddler skin={shade(look.skin, -0.08)} hair={look.hair} x={0} y={0} />}
    </svg>
  )
}

function HairBack({ look }: { look: Look }) {
  const c = shade(look.hair, 0.12)
  switch (look.hairStyle) {
    case 'big':
      return (
        <g fill={c}>
          <ellipse cx="100" cy="90" rx="62" ry="52" />
          <circle cx="52" cy="118" r="22" />
          <circle cx="148" cy="118" r="22" />
        </g>
      )
    case 'long':
      return <path d="M58 104 C56 56 144 56 142 104 L148 186 C136 194 124 190 120 180 L116 122 L84 122 L80 180 C76 190 64 194 52 186 Z" fill={c} />
    case 'bob':
      return <path d="M57 104 C55 54 145 54 143 104 L145 148 C133 154 124 150 122 144 L120 112 L80 112 L78 144 C76 150 67 154 55 148 Z" fill={c} />
    case 'bun':
      return <circle cx="100" cy="56" r="18" fill={c} />
    default:
      return null
  }
}

function HairFront({ look }: { look: Look }) {
  const c = look.hair
  switch (look.hairStyle) {
    case 'short':
      return <path d="M63 102 C62 60 138 58 137 100 C128 82 112 74 100 74 C86 74 70 84 63 102 Z" fill={c} />
    case 'side':
      return <path d="M63 104 C60 60 140 58 138 102 C134 86 124 76 108 74 C104 80 98 84 86 86 C76 88 68 94 63 104 Z" fill={c} />
    case 'bob':
      return <path d="M62 102 C62 62 138 60 138 102 C126 88 112 82 100 82 C88 82 74 88 62 102 Z" fill={c} />
    case 'bun':
      return <path d="M63 102 C64 64 136 62 137 102 C124 80 76 80 63 102 Z" fill={c} />
    case 'big':
      return (
        <g fill={c}>
          {[68, 80, 92, 104, 116, 128].map((x, i) => (
            <circle key={x} cx={x + 2} cy={i % 2 ? 72 : 76} r="12.5" />
          ))}
        </g>
      )
    case 'messy':
      return <path d="M62 104 L58 74 L72 82 L72 58 L86 70 L94 50 L103 68 L113 52 L119 70 L132 58 L129 80 L142 76 L138 104 C126 86 112 80 100 80 C88 80 74 86 62 104 Z" fill={c} />
    case 'long':
      return <path d="M63 104 C62 60 138 60 137 104 C130 82 110 72 100 72 C90 72 70 82 63 104 Z" fill={c} />
    case 'buzz':
      return <path d="M64 98 C64 60 136 60 136 98 C124 80 76 80 64 98 Z" fill={c} opacity="0.9" />
    case 'bald':
      return (
        <g>
          <ellipse cx="66" cy="98" rx="6" ry="11" fill={c} />
          <ellipse cx="134" cy="98" rx="6" ry="11" fill={c} />
          <ellipse cx="88" cy="74" rx="10" ry="5" fill="#fff" opacity="0.22" />
        </g>
      )
  }
}

function Top({ look, skinDark, topDark, tie }: { look: Look; skinDark: string; topDark: string; tie: boolean }) {
  switch (look.topStyle) {
    case 'tee':
      return <path d="M80 172 Q100 194 120 172 Z" fill={skinDark} />
    case 'blouse':
      return (
        <g>
          <path d="M82 172 Q100 190 118 172 Z" fill={skinDark} />
          <path d="M80 171 L100 190 L91 201 L73 179 Z M120 171 L100 190 L109 201 L127 179 Z" fill="#f4ece0" />
        </g>
      )
    case 'cardigan':
      return (
        <g>
          <path d="M80 172 L100 226 L120 172 Z" fill="#efe3c4" />
          <path d="M80 172 L99 240 M120 172 L101 240" stroke={topDark} strokeWidth="5" />
          <g fill="#efe3c4">
            <circle cx="93" cy="206" r="2.8" />
            <circle cx="96" cy="222" r="2.8" />
          </g>
        </g>
      )
    case 'hoodie':
      return (
        <g>
          <path d="M62 184 C68 158 132 158 138 184 C122 172 78 172 62 184 Z" fill={topDark} />
          <path d="M92 182 L90 214 M108 182 L110 214" stroke="#e8e2d6" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M70 240 Q100 226 130 240" stroke={topDark} strokeWidth="3" fill="none" />
        </g>
      )
    case 'scrubs':
      return (
        <g>
          <path d="M84 172 L100 198 L116 172 Z" fill={skinDark} />
          <rect x="120" y="200" width="22" height="20" rx="2" fill={topDark} />
          <path d="M126 198 v10" stroke="#2f6fd6" strokeWidth="2.6" />
        </g>
      )
    case 'coat':
      return (
        <g>
          <path d="M82 172 L100 214 L118 172 Z" fill="#d9cdb0" />
          <path d="M80 170 L100 216 L88 220 L64 180 Z M120 170 L100 216 L112 220 L136 180 Z" fill={topDark} />
          <g fill={shade(look.top, 0.45)}>
            <circle cx="100" cy="226" r="3.4" />
          </g>
        </g>
      )
    case 'suit':
      return (
        <g>
          <path d="M80 172 L100 222 L120 172 Z" fill="#f4f1ea" />
          <path d="M80 172 L100 222 L88 218 L72 182 Z M120 172 L100 222 L112 218 L128 182 Z" fill={topDark} />
          {tie && <path d="M96 176 H104 L107 184 L104 188 L109 220 L100 230 L91 220 L96 188 L93 184 Z" fill="#8f2a2a" />}
        </g>
      )
  }
}

function Face({ mood, skinDark, bags }: { mood: Mood | 'smug'; skinDark: string; bags: boolean }) {
  const eye = (cx: number) =>
    mood === 'pleased' ? (
      <path key={cx} d={`M${cx - 5} 110 q5 -6 10 0`} stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    ) : (
      <circle key={cx} cx={mood === 'wary' ? cx + 2 : cx} cy="108" r={mood === 'wary' ? 3.2 : 3.8} fill={INK} />
    )
  const brows: Record<Mood | 'smug', string> = {
    neutral: 'M79 96 q7 -4 14 0 M107 96 q7 -4 14 0',
    pleased: 'M79 94 q7 -6 14 0 M107 94 q7 -6 14 0',
    cross: 'M79 92 l14 6 M121 92 l-14 6',
    wary: 'M79 96 q7 -2 14 0 M107 91 q7 -4 14 1',
    smug: 'M79 97 q7 -2 14 0 M107 91 q7 -5 14 0',
  }
  const mouths: Record<Mood | 'smug', JSX.Element> = {
    neutral: <path d="M91 131 q9 3 18 0" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />,
    pleased: <path d="M87 126 q13 15 26 0 Z" fill="#6b2a2a" stroke={INK} strokeWidth="2" strokeLinejoin="round" />,
    cross: <path d="M90 134 q10 -7 20 0" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />,
    wary: <path d="M92 132 h16" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />,
    smug: <path d="M90 131 q12 4 21 -5" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />,
  }
  return (
    <g>
      {bags && <path d="M80 117 q6 4 12 0 M108 117 q6 4 12 0" stroke={skinDark} strokeWidth="2" fill="none" strokeLinecap="round" />}
      {eye(86)}
      {eye(114)}
      <path d={brows[mood]} stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d="M100 112 q-5 9 0 12" stroke={skinDark} strokeWidth="2.8" fill="none" strokeLinecap="round" />
      {mood === 'pleased' && (
        <g fill="#ff7a7a" opacity="0.35">
          <ellipse cx="77" cy="122" rx="7" ry="4" />
          <ellipse cx="123" cy="122" rx="7" ry="4" />
        </g>
      )}
      {mouths[mood]}
    </g>
  )
}

/** Scope Creep, who makes all household decisions. Drawn in the 200 x 240 portrait space, bottom left. */
export function Corgi({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="52" cy="228" rx="36" ry="19" fill="#d98a3d" />
      <ellipse cx="64" cy="230" rx="15" ry="13" fill="#fff4e6" />
      <path d="M41 190 L36 162 L55 183 Z M75 190 L80 162 L61 183 Z" fill="#d98a3d" />
      <path d="M43 186 L40 170 L51 182 Z M73 186 L76 170 L65 182 Z" fill="#f2b9a0" />
      <ellipse cx="58" cy="198" rx="21" ry="17" fill="#d98a3d" />
      <ellipse cx="58" cy="206" rx="11" ry="8" fill="#fff4e6" />
      <circle cx="50" cy="195" r="2.6" fill={INK} />
      <circle cx="66" cy="195" r="2.6" fill={INK} />
      <ellipse cx="58" cy="203" rx="3.6" ry="2.6" fill={INK} />
    </g>
  )
}

/** Moose, or Juniper. Peeks in from the bottom right. */
export function Toddler({ skin, hair, x = 0, y = 0, scale = 1 }: { skin: string; hair: string; x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M136 240 C138 224 148 218 162 218 C176 218 186 224 188 240 Z" fill="#ff9a7a" />
      <circle cx="162" cy="204" r="20" fill={skin} />
      <path d="M150 188 q6 -10 12 -2 q4 -8 10 0" stroke={hair} strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="155" cy="204" r="2.6" fill={INK} />
      <circle cx="169" cy="204" r="2.6" fill={INK} />
      <ellipse cx="162" cy="214" rx="3.4" ry="4" fill="#6b2a2a" />
      <ellipse cx="150" cy="214" rx="4" ry="2.4" fill="#ff7a7a" opacity="0.4" />
    </g>
  )
}

/** [REDACTED] does not open the door. You talk to a peephole and a foil-lined mail slot. */
function ClosedDoor({ look, x, y, width, height, className }: { look: Look; x?: number; y?: number; width?: number | string; height?: number | string; className?: string }) {
  const dark = shade(look.door, 0.22)
  return (
    <svg viewBox="0 0 200 240" x={x} y={y} width={width} height={height} className={className} aria-hidden="true">
      <rect width="200" height="240" fill={look.door} />
      <rect x="22" y="18" width="156" height="96" rx="4" fill="none" stroke={dark} strokeWidth="6" />
      <rect x="22" y="132" width="156" height="120" rx="4" fill="none" stroke={dark} strokeWidth="6" />
      <circle cx="100" cy="66" r="17" fill="#c99a4b" />
      <circle cx="100" cy="66" r="11" fill="#140f18" />
      <ellipse cx="100" cy="66" rx="8" ry="5.4" fill="#f4efe3" />
      <circle cx="102" cy="66" r="3.4" fill={INK} />
      <rect x="54" y="164" width="92" height="20" rx="3" fill="#c99a4b" />
      <rect x="60" y="169" width="80" height="10" fill="#cfd5de" />
      <path d="M64 171 l8 6 l7 -6 l9 6 l8 -6 l9 6 l8 -6 l9 6 l8 -6" stroke="#8d96a3" strokeWidth="1.4" fill="none" />
      {[96, 114, 132].map((cy) => (
        <rect key={cy} x="160" y={cy} width="14" height="9" rx="2" fill="#c99a4b" />
      ))}
    </svg>
  )
}
