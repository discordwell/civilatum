// Late morning, his desk from above. The phone buzzes itself across it, one notification at a time, and off the edge.
import { cue } from '../audio/engine'
import { useSteps } from './steps'

const NOTES = [
  { from: 'Anthropic', text: 'Introducing a new Claude', news: true },
  { from: 'Danny', text: 'DID YOU SEE IT', color: '#3d8bfd' },
  { from: 'chat', text: 'bro', color: '#a45cff' },
  { from: 'chat', text: 'BRO', color: '#a45cff' },
  { from: 'Mom', text: 'wake up', color: '#ff7a59' },
]
/** Seconds at which each notification lands, then the long buzz to the edge, going over it, and the floor. */
const TIMES = [0.1, 1.7, 2.4, 2.85, 3.35, 4, 4.66, 5.06]
const [BUZZING, OVER, FLOOR] = [NOTES.length + 1, NOTES.length + 2, NOTES.length + 3]
/** Where the phone lies after each buzz: the middle of the picture's 1280, and its angle. */
const LIES: [x: number, turn: number][] = [
  [340, -9],
  [370, -5],
  [440, -10],
  [505, -4],
  [565, -9],
  [635, -4],
  [1015, -13],
]
const EDGE = 1000
const GRAIN = [
  'M-100 90C200 70 500 120 1000 84',
  'M-100 236C300 262 640 205 1000 240',
  'M-100 402C260 372 700 432 1000 396',
  'M-100 560C240 592 620 536 1000 566',
  'M-100 676C300 650 700 700 1000 668',
].join('')

const W = 580
const TOP = -330
const SLOT = 106

export function Phone() {
  const { step } = useSteps(TIMES, (n) => {
    if (n === FLOOR) cue('thud')
    else if (n !== OVER) cue('phoneBuzz', { v: n === BUZZING ? 1 : 0.4 })
  })
  const [x, turn] = LIES[Math.min(step, LIES.length - 1)]!
  const shown = Math.min(step, NOTES.length)
  // Two names for the one buzz, so that each notification starts it again.
  const buzz = step === 0 ? '' : step === BUZZING ? 'nm-buzz-long' : step % 2 ? 'nm-buzz-a' : 'nm-buzz-b'
  return (
    <svg className="nm-shot nm-phone" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="nm-desk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b2a22" />
          <stop offset="1" stopColor="#1d1411" />
        </linearGradient>
        <linearGradient id="nm-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6f86" />
          <stop offset=".55" stopColor="#3b3f94" />
          <stop offset="1" stopColor="#8b3f8f" />
        </linearGradient>
        <linearGradient id="nm-drop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".88" />
          <stop offset=".35" stopColor="#000" stopOpacity=".5" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="nm-glow">
          <stop offset=".35" stopColor="#a9d8ff" stopOpacity=".5" />
          <stop offset="1" stopColor="#a9d8ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nm-sun" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0" />
          <stop offset=".5" stopColor="#ffcf8a" stopOpacity=".26" />
          <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="nm-phone-camera">
        <rect x="-100" y="-100" width="1480" height="920" fill="#07080a" />
        {/* The floor, far down: a black strip was only a hole in the picture (a newcomer at 1366 x 657, 2026-12-29). */}
        <rect x={EDGE} y="-100" width="400" height="920" fill="#1a1719" />
        <path d="M1000 44H1400M1000 214H1400M1000 384H1400M1000 554H1400M1140 -100V44M1246 44V214M1100 214V384M1210 384V554M1130 554V820" fill="none" stroke="#0b090b" strokeWidth="5" />
        <g transform="rotate(-7 1240 560)">
          <path d="M1092 414h-20M1092 446h-20M1092 478h-20M1092 510h-20M1092 542h-20M1092 574h-20M1092 606h-20M1092 638h-20M1092 670h-20M1092 702h-20" stroke="#8d7bb5" strokeWidth="5" strokeLinecap="round" />
          <rect x="1092" y="398" width="420" height="440" rx="8" fill="#392a57" />
          <path d="M1112 418h400v26h-374v400h-26z" fill="#6b4fa0" />
          <path d="M1160 470h340M1160 506h340" stroke="#4e3b78" strokeWidth="10" />
        </g>
        {/* One slipper. The other one is a mystery. */}
        <g transform="translate(1122 238) rotate(32)">
          <ellipse cx="10" cy="14" rx="44" ry="92" fill="#000" opacity=".45" />
          <path d="M-32 -34C-32 -78 32 -78 32 -34C32 0 25 20 27 48C28 92 -28 92 -27 48C-25 20 -32 0 -32 -34Z" fill="#8e2f43" stroke="#4e6c80" strokeWidth="9" />
          <path d="M-30 13L-24 27L-17 9L-10 22L-4 6L3 20L9 6L15 22L21 9L27 27L31 13L0 -8Z" fill="#fff" />
          <path d="M-38 -34C-38 -88 38 -88 38 -34C38 -14 35 2 31 14C14 1 -14 1 -31 14C-35 2 -38 -14 -38 -34Z" fill="#7d9db3" />
          <path d="M0 -72Q13 -50 3 -30Q-12 -46 0 -72Z" fill="#5a788d" />
          <circle cx="-20" cy="-26" r="7.5" fill="#fff" />
          <circle cx="20" cy="-26" r="7.5" fill="#fff" />
          <circle cx="-18" cy="-23" r="3.8" fill="#0b0d10" />
          <circle cx="18" cy="-23" r="3.8" fill="#0b0d10" />
        </g>
        <rect x={EDGE} y="-100" width="230" height="920" fill="url(#nm-drop)" />
        <rect x="-100" y="-100" width={EDGE + 100} height="920" fill="url(#nm-desk)" />
        <path
          d={GRAIN}
          fill="none"
          stroke="#000"
          strokeOpacity=".22"
          strokeWidth="3"
        />
        {[0, 190, 380, 570, 760].map((at) => (
          <path key={at} d={`M${at + 150} -100h84l-330 920h-84z`} fill="url(#nm-sun)" />
        ))}
        <rect x={EDGE - 9} y="-100" width="9" height="920" fill="#6d4c3a" />
        {/* The end of his keyboard, lit from under the keys. */}
        <g transform="translate(560 -76) rotate(3)">
          <rect width="400" height="150" rx="16" fill="#0c1013" />
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              x={14 + (i % 7) * 54}
              y={26 + Math.floor(i / 7) * 56}
              width="46"
              height="48"
              rx="8"
              fill="#1c2429"
              stroke={['#ff5fd0', '#a98bff', '#6fd3ff', '#6ff7a8'][(i + Math.floor(i / 7)) % 4]}
              strokeOpacity=".75"
              strokeWidth="2.5"
            />
          ))}
        </g>
        {/* Last night's can. */}
        <g transform="translate(884 590)">
          <circle cx="10" cy="14" r="70" fill="#000" opacity=".35" />
          <circle r="66" fill="#8fa0a6" />
          <circle r="57" fill="#c6d2d6" />
          <circle r="51" fill="#a9b7bc" />
          <path d="M-14 -40Q0 -50 14 -40L10 -14H-10Z" fill="#15191b" />
          <rect x="-13" y="-16" width="26" height="42" rx="12" fill="none" stroke="#e6eef0" strokeWidth="6" />
        </g>
        <g
          className={`nm-lie ${step === BUZZING ? 'going' : ''}`}
          style={{ transform: `translate(${x}px, 370px) rotate(${turn}deg)` }}
        >
          <g className={step >= OVER ? 'nm-fall' : ''}>
            <g className={buzz}>
              <ellipse cx="0" cy="110" rx="560" ry="700" fill="url(#nm-glow)" opacity={step ? 1 : 0} />
              <rect
                x={-W / 2 - 14}
                y={TOP - 14}
                width={W + 28}
                height="1028"
                rx="74"
                fill="#050607"
                stroke="#75828a"
                strokeWidth="4"
              />
              <rect x={-W / 2} y={TOP} width={W} height="1000" rx="60" fill={step ? 'url(#nm-wall)' : '#0a0d10'} />
              {step > 0 && (
                <g>
                  <text className="nm-clock" x="0" y={TOP + 104} textAnchor="middle">
                    11:47
                  </text>
                  {NOTES.slice(0, shown).map((n, i) => (
                    <g
                      key={i}
                      className="nm-note"
                      style={{ transform: `translateY(${TOP + 136 + (shown - 1 - i) * SLOT}px)` }}
                    >
                      <g className="nm-note-in">
                        <rect x={-W / 2 + 14} width={W - 28} height={SLOT - 10} rx="24" fill="#f7f9fb" />
                        {n.news ? (
                          <g transform={`translate(${-W / 2 + 56} 48)`}>
                            <rect x="-26" y="-26" width="52" height="52" rx="13" fill="#2a3338" />
                            <path
                              d="M-13 -10H13M-13 0H13M-13 10H4"
                              stroke="#fff"
                              strokeWidth="5"
                              strokeLinecap="round"
                            />
                          </g>
                        ) : (
                          <g transform={`translate(${-W / 2 + 56} 48)`}>
                            <circle r="26" fill={n.color} />
                            <text className="nm-initial" y="10" textAnchor="middle">
                              {n.from[0]!.toUpperCase()}
                            </text>
                          </g>
                        )}
                        <text className="nm-from" x={-W / 2 + 96} y="36">
                          {n.from}
                        </text>
                        <text className="nm-text" x={-W / 2 + 96} y="74">
                          {n.text}
                        </text>
                      </g>
                    </g>
                  ))}
                </g>
              )}
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
