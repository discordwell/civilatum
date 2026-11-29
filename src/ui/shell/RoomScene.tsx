// The bedroom, drawn side-on to the map of apartment 4E (sim/world.ts): the desk with the work laptop at the left end,
// the mini-fridge, the front door in the back wall, and the bed with the home laptop at the right end under a window
// that shows the time of day. Each laptop is lit by how badly it wants you. (user, 2026-11-28) "Maybe you have to
// walk between your computers": the two laptops are a room apart, and you walk between them. 100 paces across the
// 1440 px of the view (14.4 px a pace); the avatar walks on its floor (world/places.ts ROOM_GROUND).
import { memo } from 'react'
import { Figure } from '../hallway/Door'
import type { Look } from '../hallway/looks'
import { cx } from '../kit'
import { mixColor } from './model'
import type { Glow, GlowTone, Sky } from './model'
import './RoomScene.css'

// 'locked' (user, 2026-11-27): the work laptop's lock screen, which lights nothing.
const WORK_LIGHT: Record<GlowTone, string> = { calm: '#d6e6ff', wants: '#ffc46b', bad: '#ffc46b', alarm: '#ff3b4e', locked: '#3a4050' }
const HOME_LIGHT: Record<GlowTone, string> = { calm: '#9c7bff', wants: '#b49bff', bad: '#ff5d8f', alarm: '#ff5d8f', locked: '#3a4050' }

/** Where things are in the room scene, px: the laptops' screens (what sitting down zooms into), the seats, the door. */
export const ROOM_ART = {
  /** The middle of each laptop's screen, and how far the room must zoom for it to fill the view. */
  screen: { work: { x: 76, y: 590, k: 12.8 }, home: { x: 1360, y: 559, k: 11.5 } },
  /** Where you sit: the desk chair's seat, and the bed's edge (the avatar's feet anchor while sitting). */
  seat: { work: { y: 792 }, home: { y: 684 } },
  /** The front door's middle and its opening. */
  door: { x: 806, top: 180, bottom: 606, w: 182 },
} as const

/** Moves the front door from where it was first drawn (x 52..258) to its spot on the map. */
const DOOR_DX = ROOM_ART.door.x - 155
/** The fridge and its shelf, likewise (first drawn round x 359), to the fridge's spot. */
const FRIDGE_DX = 518 - 359

export interface RoomSceneProps {
  sky: Sky
  work: Glow
  home: Glow
  /** A delivery is on its way, or standing at the door. */
  delivery: 'none' | 'coming' | 'door'
  /** The front door: shut, open as you go through it, or open with a neighbour in the doorway. */
  door?: 'shut' | 'open' | { visitor: Look }
}

function RoomSceneImpl({ sky, work, home, delivery, door = 'shut' }: RoomSceneProps) {
  const sunX = 1130 + 248 * sky.body.x
  const sunY = 116 + 266 * sky.body.y
  const buildings = mixColor('#8296c6', '#0c1230', sky.night)
  const workA = work.tone === 'locked' ? 0.06 : 0.35 + 0.65 * work.level
  const homeA = 0.45 + 0.55 * home.level
  const open = door !== 'shut'
  return (
    <svg className="rm-svg" viewBox="0 0 1440 840" role="img" aria-label="Your bedroom: the work laptop on a desk at the left, a mini-fridge, the door to the hallway, and the home laptop open on the bed under the window at the right">
      <defs>
        <linearGradient id="rm-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#271a33" /><stop offset="1" stopColor="#4a2c42" /></linearGradient>
        <linearGradient id="rm-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2530" /><stop offset="1" stopColor="#1b1119" /></linearGradient>
        <linearGradient id="rm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky.top} /><stop offset="1" stopColor={sky.low} /></linearGradient>
        <radialGradient id="rm-glow-work"><stop offset="0" stopColor={WORK_LIGHT[work.tone]} stopOpacity="0.5" /><stop offset="1" stopColor={WORK_LIGHT[work.tone]} stopOpacity="0" /></radialGradient>
        <radialGradient id="rm-glow-home"><stop offset="0" stopColor={HOME_LIGHT[home.tone]} stopOpacity="0.62" /><stop offset="0.5" stopColor="#7cf5c8" stopOpacity="0.12" /><stop offset="1" stopColor={HOME_LIGHT[home.tone]} stopOpacity="0" /></radialGradient>
        <radialGradient id="rm-glow-lamp"><stop offset="0" stopColor="#ffb547" stopOpacity="0.55" /><stop offset="1" stopColor="#ffb547" stopOpacity="0" /></radialGradient>
        <radialGradient id="rm-glow-moon"><stop offset="0" stopColor="#fff1c9" stopOpacity="0.6" /><stop offset="1" stopColor="#fff1c9" stopOpacity="0" /></radialGradient>
        <radialGradient id="rm-glow-sun"><stop offset="0" stopColor="#fff4c2" stopOpacity="0.95" /><stop offset="1" stopColor="#ffd27a" stopOpacity="0" /></radialGradient>
        <radialGradient id="rm-glow-red"><stop offset="0" stopColor="#ff3b4e" stopOpacity="0.55" /><stop offset="1" stopColor="#ff3b4e" stopOpacity="0" /></radialGradient>
        <linearGradient id="rm-under-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd58a" stopOpacity="0.5" /><stop offset="1" stopColor="#ffd58a" stopOpacity="0" /></linearGradient>
        <linearGradient id="rm-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffcf7a" stopOpacity="0.45" /><stop offset="1" stopColor="#ffcf7a" stopOpacity="0" /></linearGradient>
        <linearGradient id="rm-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6b0" stopOpacity="0.32" /><stop offset="1" stopColor="#ffe6b0" stopOpacity="0" /></linearGradient>
        <linearGradient id="rm-duvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4c68a0" /><stop offset="1" stopColor="#2c3f6e" /></linearGradient>
        <linearGradient id="rm-hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9a46a" /><stop offset="0.7" stopColor="#b48d55" /><stop offset="1" stopColor="#7a2e3a" /></linearGradient>
        <pattern id="rm-planks" width="160" height="34" patternUnits="userSpaceOnUse"><path d="M0 33.5H160M70 0V34" stroke="#000" strokeOpacity="0.22" /></pattern>
        <pattern id="rm-rug" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#5a2c44" /><path d="M0 12h24" stroke="#7a3d52" strokeWidth="6" /></pattern>
        <clipPath id="rm-window"><rect x="1130" y="116" width="248" height="266" /></clipPath>
      </defs>

      {/* wall and floor */}
      <rect width="1440" height="616" fill="url(#rm-wall)" />
      <rect y="616" width="1440" height="224" fill="url(#rm-floor)" />
      <rect y="616" width="1440" height="224" fill="url(#rm-planks)" />
      <rect y="606" width="1440" height="12" fill="#18111f" />
      <rect width="1440" height="616" fill="#ffd9a0" opacity={sky.daylight * 0.14} />

      {/* light: the two laptops, a lamp, daylight from the window */}
      <ellipse cx="90" cy="560" rx="300" ry="240" fill="url(#rm-glow-work)" opacity={workA} />
      <ellipse cx="1300" cy="560" rx="300" ry="230" fill="url(#rm-glow-home)" opacity={homeA} className={cx(home.tone !== 'calm' && 'rm-breathe')} />
      <ellipse cx="360" cy="430" rx="220" ry="190" fill="url(#rm-glow-lamp)" opacity={1 - sky.daylight * 0.5} />
      <ellipse cx={ROOM_ART.door.x} cy="560" rx="260" ry="160" fill="url(#rm-glow-lamp)" opacity="0.35" />
      <ellipse cx="760" cy="700" rx="420" ry="120" fill="url(#rm-glow-lamp)" opacity="0.5" />
      <rect width="1440" height="120" fill="url(#rm-glow-lamp)" opacity="0.18" />
      {work.tone === 'alarm' && <ellipse className="rm-ring" cx="80" cy="470" rx="120" ry="90" fill="url(#rm-glow-red)" />}

      {/* string lights */}
      <path d="M0 46 Q180 92 360 50 T720 52 T1080 50 T1440 48" fill="none" stroke="#120c18" strokeWidth="2" />
      <g fill="#ffcf7a" className="rm-twinkle">
        {[60, 140, 220, 300, 420, 500, 580, 660, 780, 860, 940, 1020, 1140, 1220, 1300, 1380].map((x, i) => (
          <circle key={x} cx={x} cy={[62, 72, 70, 60][i % 4]} r="4" />
        ))}
      </g>
      <g fill="#ffcf7a" opacity="0.32">
        {[[60, 62], [220, 70], [420, 58], [580, 68], [780, 58], [940, 68], [1140, 58], [1300, 66]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="12" />
        ))}
      </g>

      {/* over the desk: the Civilatum poster and a certificate */}
      <g transform="rotate(-2 180 180)">
        <rect x="106" y="96" width="150" height="160" fill="#1f2b4f" />
        <g strokeWidth="2" stroke="#16132e" transform="translate(-460 -36)">
          <path d="M616 170 l14 -8 l14 8 v16 l-14 8 l-14 -8z" fill="#86c86e" />
          <path d="M644 186 l14 -8 l14 8 v16 l-14 8 l-14 -8z" fill="#2f6fcf" />
          <path d="M616 202 l14 -8 l14 8 v16 l-14 8 l-14 -8z" fill="#cfa45e" />
          <path d="M588 186 l14 -8 l14 8 v16 l-14 8 l-14 -8z" fill="#2f7d58" />
          <path d="M644 154 l14 -8 l14 8 v16 l-14 8 l-14 -8z" fill="#8c7bb0" />
          <path d="M672 202 l14 -8 l14 8 v16 l-14 8 l-14 -8z" fill="#ecc871" />
        </g>
        <text x="181" y="228" textAnchor="middle" className="rm-poster-title">CIVILATUM</text>
        <text x="181" y="244" textAnchor="middle" className="rm-poster-sub">a game, made by the machines</text>
        <rect x="100" y="90" width="20" height="9" fill="#e9dfc4" opacity="0.8" transform="rotate(-20 110 94)" />
        <rect x="244" y="90" width="20" height="9" fill="#e9dfc4" opacity="0.8" transform="rotate(18 254 94)" />
      </g>
      <g>
        <rect x="300" y="128" width="130" height="96" fill="#5a3b2a" />
        <rect x="308" y="136" width="114" height="80" fill="#efe7d2" />
        <text x="365" y="160" textAnchor="middle" className="rm-cert rm-cert-title">Certificate of Completion</text>
        <text x="365" y="174" textAnchor="middle" className="rm-cert">Cyber Awareness Training</text>
        <text x="365" y="185" textAnchor="middle" className="rm-cert">Fiscal Year 2019</text>
        <circle cx="365" cy="202" r="7" fill="#c9a34a" />
      </g>

      {/* the front door to the hallway, in the back wall, with the work badge hanging on it */}
      <g transform={`translate(${DOOR_DX} 0)`}>
        <rect x="52" y="168" width="206" height="444" fill="#160f1d" />
        {open ? (
          <g>
            {/* the hallway beyond: its paper, its rail and its carpet */}
            <rect x="64" y="180" width="182" height="426" fill="url(#rm-hall)" />
            <rect x="64" y="440" width="182" height="8" fill="#a9824b" />
            <rect x="64" y="180" width="182" height="426" fill="#000" opacity="0.18" />
            <path d="M64 180 L104 196 L104 590 L64 606 Z" fill="#3a2742" />
            <circle cx="96" cy="410" r="6" fill="#c99a4b" />
            {typeof door === 'object' && (
              <g transform={`translate(${64 + (182 - 92 * 1.6) / 2 - 19 * 1.6} ${606 - 296 * 1.6}) scale(1.6)`}>
                <Figure look={door.visitor} mood="neutral" />
              </g>
            )}
          </g>
        ) : (
          <g>
            <rect x="64" y="180" width="182" height="426" fill="#4a3352" stroke="#5c4266" strokeWidth="2" />
            <rect x="86" y="206" width="138" height="160" rx="3" fill="none" stroke="#3a2742" strokeWidth="5" />
            <rect x="86" y="396" width="138" height="186" rx="3" fill="none" stroke="#3a2742" strokeWidth="5" />
            <circle cx="226" cy="410" r="8" fill="#c99a4b" />
            <circle cx="224" cy="408" r="3" fill="#ffe2a6" />
            <circle cx="120" cy="232" r="4" fill="#c99a4b" />
            <path d="M120 232 L104 300 M120 232 L136 300" stroke="#2f4a7a" strokeWidth="3" />
            <g transform="rotate(-4 120 330)">
              <rect x="99" y="298" width="42" height="58" rx="4" fill="#eef0f5" />
              <rect x="99" y="298" width="42" height="12" rx="3" fill="#1b2f55" />
              <rect x="108" y="316" width="24" height="24" rx="2" fill="#b8c1d6" />
              <circle cx="120" cy="325" r="6" fill="#7d879e" />
              <rect x="106" y="345" width="28" height="3" fill="#9aa3b8" />
            </g>
          </g>
        )}
        <rect x="66" y="604" width="178" height="4" fill="#ffd58a" className={cx(delivery === 'door' && 'rm-blink')} />
        <path d="M66 616 L244 616 L300 720 L20 720 Z" fill="url(#rm-under-door)" opacity={delivery === 'door' || open ? 1 : 0.7} />
        <rect x="128" y="146" width="54" height="17" rx="3" fill="#d9b46a" />
        <text x="155" y="159" textAnchor="middle" className="rm-unit">4E</text>
        {delivery === 'door' && (
          <g className="rm-bob">
            <path d="M150 560 h56 l-6 50 h-44 z" fill="#d4ac74" />
            <path d="M162 560 q16 -22 32 0" fill="none" stroke="#a5783f" strokeWidth="4" />
            <rect x="160" y="576" width="36" height="14" rx="2" fill="#ff5d8f" />
          </g>
        )}
      </g>

      {/* the shelf over the fridge, and the mini-fridge */}
      <g transform={`translate(${FRIDGE_DX} 0)`}>
        <rect x="286" y="378" width="150" height="9" fill="#5a3b2a" />
        <rect x="296" y="334" width="14" height="44" fill="#c96b5a" />
        <rect x="311" y="340" width="12" height="38" fill="#3f6b8a" />
        <rect x="324" y="330" width="16" height="48" fill="#d6b25a" />
        <rect x="341" y="346" width="11" height="32" fill="#6c5a92" />
        <path d="M366 378 q-2 -26 18 -30 q18 4 16 30z" fill="#3e8f5e" />
        <path d="M384 352 q-14 -18 -4 -30 q8 12 4 30z M384 350 q12 -20 24 -18 q-6 14 -24 18z" fill="#4fa86e" />
        <rect x="372" y="364" width="26" height="14" fill="#a5583d" />
        <rect x="292" y="470" width="132" height="172" rx="8" fill="#a89fbd" />
        <rect x="292" y="470" width="40" height="172" rx="8" fill="#8a81a1" />
        <rect x="292" y="520" width="132" height="3" fill="#6f678a" />
        <rect x="404" y="486" width="7" height="26" rx="3" fill="#e7e2f2" />
        <rect x="404" y="536" width="7" height="44" rx="3" fill="#e7e2f2" />
        <circle cx="350" cy="560" r="7" fill="#ff5d8f" />
        <rect x="362" y="550" width="22" height="28" fill="#fff2dc" transform="rotate(6 373 564)" />
        <circle cx="330" cy="595" r="6" fill="#7cf5c8" />
        <rect x="300" y="642" width="10" height="6" fill="#120c18" />
        <rect x="406" y="642" width="10" height="6" fill="#120c18" />
        <rect x="284" y="452" width="150" height="18" rx="2" fill="#d4ac74" />
        <rect x="284" y="452" width="150" height="5" fill="#e6c48f" />
        <circle cx="320" cy="462" r="5" fill="#c0442f" />
        <path d="M392 432 h26 l-4 20 h-18z" fill="#fff2dc" />
        <rect x="392" y="430" width="26" height="5" fill="#ff5d8f" />
      </g>

      {/* a floor lamp between the fridge and the desk */}
      <g>
        <path d="M352 394 L322 520 L400 520 Z" fill="url(#rm-cone)" opacity={1 - sky.daylight * 0.4} />
        <rect x="346" y="606" width="34" height="8" rx="3" fill="#2b2230" />
        <path d="M363 606 V420 L338 396" stroke="#2b2230" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M318 392 L352 376 L362 400 Z" fill="#e0892a" />
        <circle cx="338" cy="396" r="6" fill="#fff2c4" />
      </g>

      {/* the window: the sky tells the time */}
      <g>
        <rect x="1118" y="104" width="272" height="290" fill="#110c18" />
        <rect x="1130" y="116" width="248" height="266" fill="url(#rm-sky)" />
        <g clipPath="url(#rm-window)">
          {sky.body.kind === 'moon' ? (
            <g>
              <circle cx={sunX} cy={sunY} r="70" fill="url(#rm-glow-moon)" />
              <circle cx={sunX} cy={sunY} r="22" fill="#fff1c9" />
              <circle cx={sunX - 7} cy={sunY - 6} r="4" fill="#efdcaa" />
              <circle cx={sunX + 6} cy={sunY + 6} r="3" fill="#efdcaa" />
            </g>
          ) : (
            <g>
              <circle cx={sunX} cy={sunY} r="80" fill="url(#rm-glow-sun)" />
              <circle cx={sunX} cy={sunY} r="20" fill="#fff3c4" />
            </g>
          )}
          <g fill="#fff" opacity={sky.night}>
            <circle cx="1160" cy="140" r="1.4" />
            <circle cx="1200" cy="170" r="1.1" />
            <circle cx="1246" cy="132" r="1.4" />
            <circle cx="1272" cy="200" r="1" />
            <circle cx="1180" cy="210" r="1.2" />
            <circle cx="1360" cy="230" r="1.1" />
            <circle cx="1230" cy="236" r="1" />
          </g>
          <g fill={buildings}>
            <rect x="1130" y="300" width="40" height="82" />
            <rect x="1172" y="276" width="34" height="106" />
            <rect x="1208" y="314" width="46" height="68" />
            <rect x="1256" y="262" width="30" height="120" />
            <rect x="1288" y="296" width="44" height="86" />
            <rect x="1334" y="284" width="44" height="98" />
          </g>
          <g fill="#ffd27a" opacity={0.15 + 0.85 * sky.night}>
            {[[1180, 290], [1194, 306], [1264, 276], [1264, 312], [1298, 310], [1346, 300], [1146, 318], [1222, 330]].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="5" height="6" />
            ))}
          </g>
        </g>
        <rect x="1252" y="116" width="6" height="266" fill="#110c18" />
        <rect x="1130" y="246" width="248" height="6" fill="#110c18" />
        <rect x="1110" y="390" width="288" height="12" fill="#3a2a40" />
        <path d="M1094 96 h44 q-10 160 4 330 h-40 q-14 -170 -8 -330z" fill="#5a3a5e" />
        <path d="M1110 110 q-6 150 2 310 M1124 110 q-4 150 4 310" stroke="#462c4b" strokeWidth="3" fill="none" />
        <path d="M1370 96 h44 q6 160 -8 330 h-40 q14 -170 4 -330z" fill="#5a3a5e" />
        <path d="M1392 110 q6 150 -2 310" stroke="#462c4b" strokeWidth="3" fill="none" />
        <rect x="1086" y="90" width="340" height="8" rx="4" fill="#1a1322" />
      </g>

      {/* the bed at the right end, its head against the wall, foot toward the room */}
      <g>
        <rect x="1000" y="690" width="16" height="40" fill="#2f1d15" />
        <rect x="1420" y="690" width="16" height="40" fill="#2f1d15" />
        <rect x="984" y="648" width="456" height="48" rx="6" fill="#4a2f22" />
        <rect x="970" y="590" width="24" height="132" rx="7" fill="#5a3a2a" />
        <rect x="974" y="590" width="16" height="7" rx="3" fill="#6f4a36" />
        <rect x="992" y="610" width="448" height="50" rx="10" fill="#b6aec8" />
        <path d="M1370 590 q40 -20 70 -8 v36 q-40 10 -70 2z" fill="#d9d2ea" />
        <path d="M996 622 q50 -30 120 -18 q80 -14 150 8 q50 12 100 -2 q40 -10 74 2 v62 h-444 q-8 -26 0 -52z" fill="url(#rm-duvet)" />
        <path d="M1180 626 q40 12 84 -4 M1240 646 q30 8 60 -6" stroke="#2a3b66" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M996 622 q-12 30 -2 54 l34 4 q-12 -34 4 -54z" fill="#3a5288" />
        <ellipse cx={ROOM_ART.screen.home.x} cy="618" rx="90" ry="10" fill={HOME_LIGHT[home.tone]} opacity={0.22 + 0.3 * home.level} />
      </g>
      {/* the home laptop, open on the duvet: agent panes, glowing (drawn at desk scale, then set down on the bed) */}
      <g transform="translate(860.6 337.4) scale(0.55)">
        <rect x="786" y="320" width="244" height="172" rx="9" fill="#15121f" />
        <rect x="794" y="328" width="228" height="150" fill="#120f26" />
        <ellipse cx="840" cy="350" rx="90" ry="50" fill="#b49bff" opacity="0.25" />
        <rect x="800" y="336" width="136" height="54" rx="5" fill="#1c1738" stroke="#7cf5c8" strokeWidth="1.5" />
        <g strokeWidth="2.4" strokeLinecap="round">
          <path d="M808 348h60" stroke="#b49bff" />
          <path d="M808 357h86" stroke="#ebe7ff" opacity="0.6" />
          <path d="M808 366h40" stroke="#7cf5c8" />
          <path d="M808 375h70" stroke="#ebe7ff" opacity="0.6" />
          <path d="M808 383h50" stroke="#ffd166" />
        </g>
        <rect x="800" y="396" width="66" height="76" rx="5" fill="#1c1738" stroke={home.tone === 'calm' ? '#7cf5c8' : '#ffd166'} strokeWidth="1.5" className={cx(home.tone !== 'calm' && 'rm-blink')} />
        <path d="M806 446h46" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
        <path d="M806 410h40M806 418h50M806 426h30" stroke="#ebe7ff" strokeWidth="2" opacity="0.5" strokeLinecap="round" />
        <rect x="870" y="396" width="66" height="76" rx="5" fill="#1c1738" stroke={home.tone === 'bad' ? '#ff5d8f' : '#7cf5c8'} strokeWidth="1.5" />
        <path d="M876 410h44M876 418h50M876 426h36M876 434h48" stroke={home.tone === 'bad' ? '#ff5d8f' : '#7cf5c8'} strokeWidth="2" opacity="0.8" strokeLinecap="round" />
        <rect x="940" y="336" width="76" height="72" rx="5" fill="#0d1b2e" />
        <g stroke="#0d1b2e" strokeWidth="1">
          <path d="M948 352l7-4 7 4v8l-7 4-7-4z" fill="#2f6fcf" />
          <path d="M962 360l7-4 7 4v8l-7 4-7-4z" fill="#86c86e" />
          <path d="M976 352l7-4 7 4v8l-7 4-7-4z" fill="#86c86e" />
          <path d="M990 360l7-4 7 4v8l-7 4-7-4z" fill="#2f7d58" />
          <path d="M948 368l7-4 7 4v8l-7 4-7-4z" fill="#2f6fcf" />
          <path d="M976 368l7-4 7 4v8l-7 4-7-4z" fill="#cfa45e" />
          <path d="M1004 368l7-4 7 4v8l-7 4-7-4z" fill="#ff2bd6" />
          <path d="M962 376l7-4 7 4v8l-7 4-7-4z" fill="#86c86e" />
          <path d="M990 376l7-4 7 4v8l-7 4-7-4z" fill="#ecc871" />
        </g>
        <rect x="940" y="414" width="76" height="58" rx="5" fill="#241e4a" />
        <path d="M946 426h40M946 438h56M946 450h30M946 462h48" stroke="#7cf5c8" strokeWidth="3" strokeLinecap="round" />
        <path d="M772 492 H1044 L1058 504 H758 Z" fill="#2b2734" />
        <rect x="882" y="494" width="56" height="4" rx="2" fill="#15121f" />
        <circle cx="800" cy="498" r="4" fill="#ff5d8f" />
        <rect x="1010" y="495" width="12" height="6" rx="2" fill="#7cf5c8" />
      </g>

      {/* daylight through the window, across the bed and the floor */}
      {sky.daylight > 0 && <path className="rm-shaft" d="M1136 402 H1374 L1150 840 H760 Z" fill="url(#rm-shaft)" opacity={sky.daylight} />}

      {/* the desk at the left end, seen from its end, and the work laptop on it facing its chair */}
      <g>
        <rect x="14" y="640" width="148" height="16" rx="3" fill="#7a5238" />
        <rect x="14" y="640" width="148" height="4" rx="2" fill="#a8774f" />
        <rect x="22" y="656" width="14" height="136" fill="#3a2419" />
        <rect x="140" y="656" width="14" height="136" fill="#3a2419" />
        <rect x="36" y="656" width="104" height="44" fill="#5c3c2a" />
        <rect x="76" y="672" width="24" height="5" rx="2" fill="#c99a4b" />
        <ellipse cx="88" cy="644" rx="80" ry="6" fill={WORK_LIGHT[work.tone]} opacity={0.2 + 0.3 * work.level} />
        <g transform="rotate(-6 150 626)">
          <rect x="128" y="624" width="38" height="13" fill="#eae4d6" />
          <text x="147" y="633" textAnchor="middle" className="rm-printout">RULES v14.2</text>
        </g>
        <path d="M16 618 h22 v20 a4 4 0 0 1 -4 4 h-14 a4 4 0 0 1 -4 -4z" fill="#ebe7ff" />
        <path d="M38 623 a7 7 0 0 1 0 12" fill="none" stroke="#ebe7ff" strokeWidth="3.4" />
        <path d="M22 610 q-4 -7 0 -14 M30 608 q-4 -8 0 -16" stroke="#ebe7ff" strokeOpacity="0.35" strokeWidth="2" fill="none" className="rm-steam" />
      </g>
      {/* the work laptop: a government desktop, set down on the desk at half size */}
      <g transform="translate(-240.2 377.9) scale(0.52)">
        <rect x="492" y="330" width="232" height="162" rx="8" fill="#26252c" />
        <rect x="500" y="338" width="216" height="140" fill="#23395d" />
        <rect x="500" y="338" width="216" height="5" fill="#007a33" />
        <rect x="504" y="352" width="118" height="110" fill="#e4ddcc" />
        <rect x="504" y="352" width="118" height="6" fill="#1b2f55" />
        <g fill="#c9c0aa">
          {[364, 374, 384, 394, 404, 414].map((y) => (
            <rect key={y} x="508" y={y} width="110" height="5" />
          ))}
        </g>
        <rect x="508" y="364" width="3" height="5" fill="#b3261e" />
        <rect x="508" y="394" width="3" height="5" fill="#b3261e" />
        <rect x="626" y="352" width="86" height="72" fill="#e4ddcc" />
        <rect x="626" y="352" width="86" height="6" fill="#1b2f55" />
        <rect x="630" y="362" width="56" height="5" fill="#b3261e" />
        <g>
          <rect x="630" y="372" width="18" height="11" fill="#f3f1ea" />
          <rect x="650" y="372" width="18" height="11" fill="#f9dcd8" />
          <rect x="670" y="372" width="18" height="11" fill="#f3f1ea" />
          <rect x="690" y="372" width="18" height="11" fill="#fff1c9" />
          <rect x="630" y="385" width="18" height="11" fill="#f9dcd8" />
          <rect x="650" y="385" width="18" height="11" fill="#f3f1ea" />
          <rect x="670" y="385" width="18" height="11" fill="#f9dcd8" />
          <rect x="690" y="385" width="18" height="11" fill="#f3f1ea" />
        </g>
        <rect x="558" y="342" width="104" height="9" fill="#18233a" stroke={work.tone === 'alarm' ? '#ff3b4e' : '#2f4a7a'} strokeWidth="1.5" className={cx(work.tone === 'alarm' && 'rm-blink-fast')} />
        <rect x="626" y="430" width="86" height="34" fill="#fff" />
        <rect x="626" y="430" width="86" height="5" fill="#3b4f78" />
        <rect x="500" y="466" width="216" height="12" fill="#0f1d38" />
        <path d="M478 492 H738 L750 504 H466 Z" fill="#3a3942" />
        <rect x="580" y="494" width="56" height="4" rx="2" fill="#26252c" />
        {work.tone === 'locked' && (
          <g>
            <rect x="500" y="338" width="216" height="140" fill="#141a28" />
            <path d="M598 404 v-10 a10 10 0 0 1 20 0 v10" fill="none" stroke="#4a5266" strokeWidth="4" />
            <rect x="592" y="403" width="32" height="25" rx="4" fill="#4a5266" />
          </g>
        )}
        <g transform="rotate(8 712 346)">
          <rect x="700" y="334" width="26" height="24" fill="#ffe066" />
          <path d="M704 342h17M704 347h12M704 352h15" stroke="#8a6d00" strokeWidth="1.2" />
        </g>
      </g>
      {/* the desk chair, side-on, facing the desk: its back to the room */}
      <g>
        <path d="M150 792 l23 -10 l23 10 M173 782 v-14" stroke="#0e0a14" strokeWidth="6" strokeLinecap="round" />
        <circle cx="150" cy="792" r="4" fill="#0e0a14" />
        <circle cx="196" cy="792" r="4" fill="#0e0a14" />
        <rect x="138" y="752" width="74" height="16" rx="7" fill="#17111f" />
        <path d="M204 760 q14 -8 14 -40 v-62 q0 -10 -10 -10 h-4 q-8 0 -8 10 v96z" fill="#17111f" />
        <path d="M206 662 v80" stroke={WORK_LIGHT[work.tone]} strokeOpacity="0.3" strokeWidth="3" />
      </g>

      {/* the floor: rug, laundry, cans */}
      <ellipse cx="640" cy="790" rx="420" ry="44" fill="url(#rm-rug)" />
      <ellipse cx="640" cy="790" rx="420" ry="44" fill="none" stroke="#2a1830" strokeWidth="4" />
      <path d="M880 760 q30 -40 80 -30 q40 -14 70 12 q30 8 22 30 q-80 16 -172 -12z" fill="#5a4a6e" />
      <path d="M910 750 q30 -10 50 6" stroke="#463858" strokeWidth="3" fill="none" />
      <g>
        <rect x="436" y="712" width="16" height="26" rx="3" fill="#4fd6a0" />
        <rect x="436" y="712" width="16" height="4" rx="2" fill="#c9d1e0" />
        <rect x="456" y="724" width="26" height="14" rx="3" fill="#ff5d8f" transform="rotate(-8 469 731)" />
        <rect x="484" y="716" width="16" height="22" rx="3" fill="#4fd6a0" transform="rotate(12 492 727)" />
        <path d="M510 736 q8 -14 22 -6 q6 8 -4 10z" fill="#efe7d2" />
      </g>
    </svg>
  )
}

export const RoomScene = memo(RoomSceneImpl, (a, b) =>
  a.delivery === b.delivery &&
  a.door === b.door &&
  a.work.tone === b.work.tone &&
  a.home.tone === b.home.tone &&
  Math.abs(a.work.level - b.work.level) < 0.02 &&
  Math.abs(a.home.level - b.home.level) < 0.02 &&
  a.sky.top === b.sky.top &&
  a.sky.low === b.sky.low &&
  Math.abs(a.sky.body.x - b.sky.body.x) < 0.002,
)
