// Those who walk in: one drawing each, looking right, feet at the bottom of 120 x 120. Drawn as the performers are: ink, flat paint,
// and a white paper edge (happening.css). They stand still; how they walk is Parade.tsx's.
import type { ReactElement, ReactNode } from 'react'
import type { Raider } from '../../../content/happenings/script'

export const INK = '#201631'

/** A leg or an arm: ink with paint in it. */
function Limb({ d, fill, w = 7 }: { d: string; fill: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={w + 6} />
      <path d={d} stroke={fill} strokeWidth={w} />
    </g>
  )
}

function Drawn({ children, w = 120 }: { children: ReactNode; w?: number }) {
  return (
    <svg viewBox={`0 0 ${w} 120`} style={{ width: `${w / 120}em`, height: '1em' }} fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      {children}
    </svg>
  )
}

/** On a hobby horse, with what he found in the kitchen. */
const knight = (arm: 'broom' | 'spoon' | 'none', plume: string): ReactElement => (
  <Drawn>
    <Limb d="M20 114L92 74" fill="#a8693a" w={5} />
    {arm === 'broom' && (
      <>
        <Limb d="M58 82L110 22" fill="#d9a45a" w={4} />
        <path fill="#ffd45c" d="M102 32L98 8Q112 -2 120 14L112 38Z" />
      </>
    )}
    {arm === 'spoon' && (
      <>
        <Limb d="M58 82L100 34" fill="#e9c28c" w={4} />
        <ellipse cx="106" cy="25" rx="9" ry="13" transform="rotate(40 106 25)" fill="#e9c28c" />
      </>
    )}
    <g className="legs">
      <Limb d="M46 96L42 112H54" fill="#7d8fb0" />
      <Limb d="M66 96L70 112H82" fill="#98accb" />
    </g>
    <path fill="#c2cfe2" d="M34 66Q56 56 78 66L82 96Q58 106 32 96Z" />
    <path fill="none" stroke="#8fa2c2" strokeWidth="3" d="M42 72Q56 66 70 72" />
    <path fill="#c98548" d="M84 84L90 58Q96 46 108 50L119 64Q119 73 108 71L101 70L97 88Z" />
    <path fill="#7a4520" strokeWidth="3" d="M90 60Q82 66 82 78L90 74L86 86L94 80Z" />
    <circle cx="103" cy="59" r="2" />
    <path fill={plume} d="M54 20C46 0 14 0 8 28Q24 18 36 28Z" />
    <path fill="#98accb" d="M32 50C28 10 82 10 82 50L80 64Q56 72 34 64Z" />
    <path fill="#ecf6ff" d="M34 40C36 14 78 14 80 40Q58 32 34 40Z" />
    <path strokeWidth="6" d="M60 46H82" />
    <path fill="none" strokeWidth="3" d="M66 55V60M73 54V59" />
    <Limb d="M48 74L60 82" fill="#ecf6ff" w={8} />
  </Drawn>
)

const set = (shell: string, up: boolean): ReactElement => (
  <Drawn>
    <g className="legs">
      <Limb d="M44 92L38 112H52" fill="#ffd9a8" w={5} />
      <Limb d="M76 92L82 112H96" fill="#ffd9a8" w={5} />
    </g>
    <path fill="none" stroke={INK} strokeWidth="5" d={up ? 'M58 34L40 8M62 34L84 4' : 'M58 34L34 20M62 34L90 18'} />
    <g fill="#ff497b" strokeWidth="3">
      <circle cx={up ? 40 : 34} cy={up ? 8 : 20} r="6" />
      <circle cx={up ? 84 : 90} cy={up ? 5 : 18} r="6" />
    </g>
    <rect x="14" y="32" width="92" height="66" rx="15" fill={shell} />
    <rect x="23" y="41" width="60" height="48" rx="11" fill="#d8dbe6" />
    <foreignObject x="25" y="43" width="56" height="44">
      <i className="sm-snow" />
    </foreignObject>
    <circle cx="95" cy="52" r="5" fill="#ffe9c9" strokeWidth="3" />
    <circle cx="95" cy="69" r="5" fill="#ffe9c9" strokeWidth="3" />
  </Drawn>
)

/** Out of bed for this, on tiptoe. */
const sleeper = (cloth: string, stripe: string, holds: 'candle' | 'pillow' | 'bear'): ReactElement => (
  <Drawn>
    <g className="legs">
      <Limb d="M50 92L46 106L56 112" fill="#a396b2" w={6} />
      <Limb d="M66 92L74 104L84 112" fill="#a396b2" w={6} />
    </g>
    <path fill={cloth} d="M36 62Q58 50 78 62L84 98Q58 106 32 98Z" />
    <path fill="none" stroke={stripe} strokeWidth="4" d="M46 62L43 98M58 58V101M70 62L74 98" />
    <path fill="#a396b2" d="M26 42Q28 22 56 22Q86 22 86 44Q92 54 82 62Q58 74 34 62Q22 54 26 42Z" />
    <path fill="#fff0de" stroke="none" d="M50 52Q70 46 84 54Q82 62 66 66Q50 64 50 52Z" />
    <path fill="#4e415f" stroke="none" d="M44 44Q56 34 66 42Q66 52 54 54Q44 52 44 44ZM70 42Q78 36 86 44Q86 52 78 52Q70 50 70 42Z" />
    <path fill="none" stroke="#fff" strokeWidth="3" d="M50 46Q55 50 60 46M74 45Q78 49 82 45" />
    <path fill={cloth} d="M24 40Q30 4 62 10Q84 14 84 34Q56 24 24 40Z" />
    <path fill={cloth} d="M44 14Q16 4 8 30L20 34Q24 18 44 26Z" />
    <circle cx="13" cy="37" r="8" fill="#fff" />
    {holds === 'candle' && (
      <>
        <Limb d="M66 78L92 72" fill="#a396b2" w={6} />
        <path fill="#fff6dc" d="M90 52H102V72H90Z" />
        <path fill="#ffd45c" strokeWidth="3" d="M96 46Q88 36 96 26Q104 36 96 46Z" />
        <path fill="#ffce2c" d="M84 72H108L104 80H88Z" />
      </>
    )}
    {holds === 'pillow' && (
      <>
        <path fill="#f6efff" d="M66 66Q84 74 104 64Q100 80 106 98Q86 92 68 100Q74 82 66 66Z" />
        <Limb d="M54 78L72 84" fill="#a396b2" w={6} />
      </>
    )}
    {holds === 'bear' && (
      <>
        <g fill="#c98548" strokeWidth="3">
          <circle cx="88" cy="74" r="5" />
          <circle cx="104" cy="74" r="5" />
          <circle cx="96" cy="82" r="11" />
          <ellipse cx="96" cy="100" rx="9" ry="11" />
        </g>
        <path d="M92 80V81M100 80V81" strokeWidth="3" />
        <Limb d="M60 80L86 92" fill="#a396b2" w={6} />
      </>
    )}
    {/* Shhh. */}
    <path fill="none" strokeWidth="6" d="M82 68V58" />
    <path fill="none" stroke="#a396b2" strokeWidth="3" d="M82 68V58" />
  </Drawn>
)

const aunt: ReactElement = (
  <Drawn w={90}>
    <Limb d="M36 96V112H46M52 96V112H62" fill="#ffcfa6" w={5} />
    <path fill="#c45f9a" d="M28 60Q44 50 60 60L68 100Q44 108 20 100Z" />
    <path fill="none" stroke="#ffd6ec" strokeWidth="4" strokeDasharray="0.1 12" d="M32 76H60M28 90H64" />
    <circle cx="46" cy="36" r="21" fill="#ffcfa6" />
    <path fill="#dfe3ee" d="M24 38C16 4 72 2 68 32Q60 16 44 20Q32 22 30 40Z" />
    <circle cx="38" cy="10" r="9" fill="#dfe3ee" />
    <path fill="#fff" strokeWidth="3" d="M44 34a6 6 0 1 0 12 0a6 6 0 1 0-12 0M58 34a6 6 0 1 0 12 0a6 6 0 1 0-12 0" />
    <path fill="none" strokeWidth="3" d="M48 46Q54 51 60 46" />
    <Limb d="M52 68L64 80" fill="#c45f9a" />
    <path fill="#7a3fae" d="M56 82H80L84 104H54Z" />
    <path fill="none" d="M60 82Q68 66 76 82" />
  </Drawn>
)
const walt: ReactElement = (
  <Drawn w={130}>
    <Limb d="M52 92V112H62M70 92V112H80" fill="#3f68b8" />
    <path fill="#5f86cc" d="M44 58Q62 50 78 58L82 96H42Z" />
    <path fill="#ffcf5c" strokeWidth="3" d="M48 56V74M74 56V74" />
    <circle cx="64" cy="36" r="20" fill="#e8a983" />
    <path fill="#e0483c" d="M42 32Q44 10 66 12Q84 14 84 28L98 32L84 36Q62 26 42 32Z" />
    <path strokeWidth="4" d="M66 38V39M78 38V39" />
    <path fill="#8a5a34" strokeWidth="3" d="M62 46Q74 40 84 47Q74 52 62 46Z" />
    {/* His ladder, on his shoulder. */}
    <g fill="none" strokeWidth="9">
      <path d="M4 58L122 70M6 72L124 84M20 60L19 73M44 62L43 76M88 67L87 80M110 69L109 82" />
      <path stroke="#d9a45a" strokeWidth="4" d="M4 58L122 70M6 72L124 84M20 60L19 73M44 62L43 76M88 67L87 80M110 69L109 82" />
    </g>
    <Limb d="M60 62L70 72" fill="#5f86cc" w={8} />
  </Drawn>
)
const boss: ReactElement = (
  <Drawn w={90}>
    <Limb d="M36 92V112H48M54 92V112H66" fill="#2c3347" />
    <path fill="#39415a" d="M24 54Q44 44 66 54L70 96H20Z" />
    <path fill="#fff" strokeWidth="3" d="M40 50L52 50L48 74Z" />
    <path fill="#c8283c" strokeWidth="3" d="M45 54L50 54L52 72L47 78L43 72Z" />
    <path fill="#e8b48f" d="M26 22Q28 6 46 6Q66 6 66 24L68 36L64 38Q64 50 46 50Q28 50 26 22Z" />
    <path fill="#6b5a4c" strokeWidth="3" d="M26 26Q22 4 46 4Q38 10 34 12Q36 20 28 28Z" />
    <path strokeWidth="5" d="M42 24L54 28M58 28L66 24" />
    <path strokeWidth="4" d="M50 32V33M62 32V33" />
    <path fill="none" strokeWidth="3" d="M48 43H60" />
    <Limb d="M28 62L22 82" fill="#39415a" w={9} />
    <path fill="#8a5a34" d="M4 82H36V104H4Z" />
    <path fill="none" d="M14 82V76H26V82" />
  </Drawn>
)
/** Under a shade, on two short legs, with a sprout. */
const lamp: ReactElement = (
  <Drawn w={90}>
    <g className="legs">
      <Limb d="M36 100V112H44M54 100V112H62" fill="#efac58" w={5} />
    </g>
    <path fill="#efac58" d="M24 66C24 50 66 50 66 66Q74 104 46 106Q16 104 24 66Z" />
    <path stroke="#ca743f" strokeWidth="4" d="M34 92H38M54 98H58" />
    <path fill="#ffe89a" d="M24 14H64L82 62Q46 74 8 62Z" />
    <path fill="none" stroke="#e0a63c" strokeWidth="3" d="M32 18L24 60M46 18V66M58 18L68 60" />
    <path fill="#8cde54" strokeWidth="3" d="M44 14Q34 10 32 0Q44 -2 45 10Q48 -2 60 0Q58 12 46 14Z" />
    <path fill="#fff" strokeWidth="3" d="M36 70a6 6 0 1 0 12 0M52 70a6 6 0 1 0 12 0" />
    <path strokeWidth="5" d="M45 73V74M61 73V74" />
  </Drawn>
)

const cube = (says: string): ReactElement => (
  <Drawn>
    <g className="legs">
      <Limb d="M40 98V112H50M70 98V112H80" fill="#707ea1" w={5} />
    </g>
    <path fill="#c9d6df" d="M16 40L80 46V104L16 96Z" />
    <path fill="#757eaa" d="M80 46L106 32V88L80 104Z" />
    <path fill="#fffaff" d="M16 40L42 28L106 32L80 46Z" />
    <path fill="#10152e" strokeWidth="3" d="M25 52L71 56.5V90L25 84Z" />
    <path fill="none" stroke="#5affc2" strokeWidth="5" d={says} />
  </Drawn>
)

/** The back of somebody who walks on land. */
const fin = (hat: 'none' | 'bowler' | 'cap'): ReactElement => (
  <Drawn>
    <path fill="#458cde" d="M22 124C30 84 52 48 92 40C80 66 86 96 104 124Z" />
    <path fill="none" stroke="#a9dcff" strokeWidth="4" d="M44 96Q54 70 74 58" />
    {hat === 'bowler' && (
      <g transform="translate(88 34) rotate(24)">
        <path fill="#3b3247" d="M-18 4Q-20 -20 0 -20Q20 -20 18 4Z" />
        <path fill="#3b3247" d="M-27 4Q0 12 27 4L25 9Q0 16 -25 9Z" />
        <path stroke="#c8283c" strokeWidth="4" d="M-16 -1Q0 4 16 -1" fill="none" />
      </g>
    )}
    {hat === 'cap' && (
      <g transform="translate(88 34) rotate(20)">
        <path fill="#ffce2c" d="M-18 4Q-18 -18 0 -18Q18 -18 18 4Z" />
        <path fill="#e0483c" d="M10 0L34 4L32 10L10 8Z" />
      </g>
    )}
  </Drawn>
)
/** And one who walks here on both feet. */
const upright: ReactElement = (
  <Drawn>
    <g className="legs">
      <Limb d="M44 94L40 112H54" fill="#458cde" />
      <Limb d="M66 94L70 112H84" fill="#458cde" />
    </g>
    <path fill="#458cde" d="M34 34L14 42L30 58Z" />
    <path fill="#63c6ff" d="M34 96C22 54 32 14 62 12Q92 16 98 40Q90 52 78 54L80 96Q56 104 34 96Z" />
    <path fill="#eef9ff" stroke="none" d="M62 58L76 56L77 93Q68 97 60 97Z" />
    <path fill={INK} d="M66 46Q84 48 96 42Q90 58 70 56Z" />
    <path fill="#fff" stroke="none" d="M69 47L73 53L77 48L81 53L85 47L89 51L92 44Z" />
    <circle cx="74" cy="30" r="3" />
    {/* His own moustache. */}
    <path fill="#5b3a22" strokeWidth="3" d="M80 40Q90 32 104 40Q94 46 86 43Q76 48 68 42Q72 36 80 40Z" />
    <path fill="#e9d9b8" d="M38 18L78 6L84 16L42 28Z" />
    <path fill="#e9d9b8" d="M46 15Q44 -4 60 -3Q72 -2 72 8Z" />
    <Limb d="M46 66L34 82" fill="#63c6ff" />
    <path fill="#8a5a34" d="M16 84H46V104H16Z" />
  </Drawn>
)

const pigeon = (cap: string, has: 'chain' | 'case' | 'bread'): ReactElement => (
  <Drawn>
    <g className="legs">
      <Limb d="M50 94V112H62" fill="#ff8a4c" w={4} />
      <Limb d="M64 94V112H76" fill="#ff8a4c" w={4} />
    </g>
    <path fill="#7f8bb8" d="M8 74L30 62L36 82Z" />
    <path fill="#a9b4dd" d="M24 66Q34 46 62 50Q84 52 84 74Q80 100 54 100Q28 98 24 66Z" />
    <path fill="#7f8bb8" d="M30 66Q50 60 62 74Q52 92 34 86Q26 78 30 66Z" />
    <path fill="#c3cdfb" d="M62 66Q54 24 78 22Q100 24 96 46Q92 66 84 76Q70 78 62 66Z" />
    <path fill="#5fd0a8" stroke="none" d="M63 56Q76 64 92 56Q88 68 82 73Q70 74 64 66Z" />
    <path fill="#ff9620" d="M94 38L112 44L95 50Z" />
    <circle cx="84" cy="38" r="8" fill="#fff" strokeWidth="3" />
    <path strokeWidth="5" d="M74 32H94" />
    <circle cx="87" cy="40" r="3.2" stroke="none" />
    <path fill={cap} d="M62 28Q62 8 82 8Q98 10 98 22L108 27Q84 22 62 30Z" />
    {has === 'chain' && <path fill="none" stroke="#ffd45c" strokeWidth="5" d="M64 70Q76 82 88 70" />}
    {has === 'case' && <path fill="#3b3247" d="M66 84Q64 74 76 74H98Q108 74 108 82L118 84V92L108 94Q106 102 98 102H76Q64 102 66 92Q60 88 66 84Z" />}
    {has === 'bread' && <path fill="#e9a752" d="M94 50Q110 36 118 52Q122 66 108 66Q98 66 94 50Z" />}
  </Drawn>
)

/** Who comes, in the order they come. */
export const WALKERS: Readonly<Record<Raider, readonly ReactElement[]>> = {
  lagsalot: [
    knight('broom', '#ff4e45'), knight('none', '#ff4e45'), knight('spoon', '#ffb020'), knight('none', '#58c7ff'), knight('broom', '#ff4e45'),
    knight('spoon', '#b06cff'), knight('none', '#ff4e45'), knight('broom', '#5fd08a'), knight('none', '#ffb020'), knight('spoon', '#ff4e45'),
  ],
  telly: [set('#ff903d', true), set('#4bb8c9', false), set('#ff903d', false), set('#d1526e', true), set('#8b62e4', false), set('#ff903d', true), set('#5fb56a', true), set('#4bb8c9', true)],
  slots: [sleeper('#8b62e4', '#d4c5fb', 'candle'), sleeper('#e0719c', '#ffd6e4', 'pillow'), sleeper('#4a8fd6', '#cfe6ff', 'bear'), sleeper('#8b62e4', '#d4c5fb', 'pillow'), sleeper('#3f9f86', '#c9f3e4', 'candle')],
  gary: [aunt, walt, boss, lamp],
  code: [cube('M33 62L41 69L33 75M46 79H60'), cube('M36 66L44 74L60 60'), cube('M33 62L41 69L33 75M46 79H60'), cube('M36 62H60M36 71H52M36 80H57'), cube('M36 66L44 74L60 60'), cube('M33 62L41 69L33 75M46 79H60')],
  chum: [fin('none'), fin('bowler'), fin('none'), upright, fin('cap'), fin('none'), fin('none')],
  bigTony: [pigeon('#b98352', 'chain'), pigeon('#4a4f63', 'case'), pigeon('#b98352', 'bread'), pigeon('#8a3b3b', 'chain'), pigeon('#4a4f63', 'chain'), pigeon('#b98352', 'case'), pigeon('#5b6b3f', 'bread')],
}
