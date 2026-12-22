// Miso: a cat girl in a headset. Her ears say what her face does: up when she is glad, flat out sideways in a rage,
// down when she is bored.
import { n, paintFace, swing, type Spec } from './kit'
import { Brows, Clips, Eye, Gloom, Marks, Mouth, Room, Sparks, both, type Character } from './parts'

const LINE = '#43183f'
const SPEC: Spec = {
  eyes: {
    L: { x: 158, y: 164, w: 29, h: 32, box: 2.3, look: 8, lash: [8, 7] },
    R: { x: 242, y: 164, w: 29, h: 32, box: 2.3, look: 8, lash: [8, 7] },
  },
  brow: { inner: 22, outer: 66, y: 122, lift: 15, arch: 9 },
  mouth: { x: 200, y: 210, w: 38, gap: 46, teeth: 6 },
  turn: 20,
  nod: 13,
  top: 90,
  chin: 246,
  ear: [98, 170],
}

export const miso: Character = {
  id: 'miso',
  name: 'Miso',
  paint(r, v, t, live) {
    const flick = live * Math.max(0, Math.sin(t * 0.9)) ** 24 * 14 * Math.sin(t * 34)
    const ear = r.gloom * 34 + r.furrow * 40 + r.rage * 16 - r.laugh * 8 - r.browL * 6
    const lag = swing(v)
    return {
      ...paintFace(SPEC, r, v, t, live),
      earL: { transform: `rotate(${n(-ear + lag + flick)} 136 92)` },
      earR: { transform: `rotate(${n(ear + lag)} 264 92)` },
      locks: { transform: `rotate(${n(lag * 0.7)} 200 60)` },
      strings: { transform: `rotate(${n(lag * 1.3)} 200 290)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    const hair = url('hair')
    return (
      <>
        <defs>
          <linearGradient id={id('hair')} gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="290">
            <stop offset="0" stopColor="#ffb1e2" />
            <stop offset=".5" stopColor="#ff7ac6" />
            <stop offset="1" stopColor="#a65bf0" />
          </linearGradient>
          <linearGradient id={id('back')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d44fa3" />
            <stop offset="1" stopColor="#6f35b8" />
          </linearGradient>
          <linearGradient id={id('skin')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe9dc" />
            <stop offset="1" stopColor="#ffd3c0" />
          </linearGradient>
          <linearGradient id={id('iris')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0a4a66" />
            <stop offset=".55" stopColor="#16b5c9" />
            <stop offset="1" stopColor="#9bfbe6" />
          </linearGradient>
          <linearGradient id={id('hood')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffaf2" />
            <stop offset="1" stopColor="#dccdf0" />
          </linearGradient>
          <clipPath id={id('face')}>
            <path d={FACE} />
          </clipPath>
          <Clips {...p} />
        </defs>
        <Room {...p} wall="#6b2f8f" floor="#1c0d33" glows={['#ff5fb8', '#38d6e8']}>
          {[-150, -70, 470, 550].map((x, i) => (
            <path key={x} transform={`translate(${x} ${[84, 172, 178, 80][i]}) scale(1.5)`} d={HEART} fill="none" stroke={i % 2 ? '#7ff0ff' : '#ff9ad8'} strokeOpacity=".75" strokeWidth="3.4" strokeLinejoin="round" />
          ))}
        </Room>
        <g data-part="who">
          <g data-part="body">
            <path d="M62 400C60 318 108 292 166 278H234C292 292 340 318 338 400Z" fill={url('hood')} stroke={LINE} strokeWidth="5" />
            <path d="M126 292C132 270 164 266 200 266C236 266 268 270 274 292C262 316 236 326 200 326C164 326 138 316 126 292Z" fill="#b79be0" stroke={LINE} strokeWidth="5" />
            <path d="M174 236H226V286C218 300 182 300 174 286Z" fill="#f4b9a6" />
            <path d="M170 276C184 290 216 290 230 276V288C216 302 184 302 170 288Z" fill="#2b1738" />
            <circle cx="200" cy="302" r="11" fill="#ffd257" stroke={LINE} strokeWidth="4" />
            <path d="M200 302v7M190 299h20" stroke={LINE} strokeWidth="3" strokeLinecap="round" />
            <g data-part="strings" stroke="#ff7ac6" strokeWidth="6" strokeLinecap="round">
              <path d="M158 318v32M242 318v32" />
            </g>
          </g>
          <g data-part="head">
            <g data-part="back">
              <path d="M98 150C86 40 314 40 302 150C308 196 330 236 314 290C296 306 262 300 246 276H154C138 300 104 306 86 290C70 236 92 196 98 150Z" fill={url('back')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
              <g data-part="earL">
                <path d="M108 118L98 30Q98 14 114 22L180 66Z" fill={hair} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
                <path d="M120 100L112 44L158 74Z" fill="#fff0f6" stroke="#ffc1de" strokeWidth="4" strokeLinejoin="round" />
              </g>
              <g data-part="earR">
                <path d="M292 118L302 30Q302 14 286 22L220 66Z" fill={hair} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
                <path d="M280 100L288 44L242 74Z" fill="#fff0f6" stroke="#ffc1de" strokeWidth="4" strokeLinejoin="round" />
              </g>
            </g>
            <path d={FACE} fill={url('skin')} stroke={LINE} strokeWidth="4.5" />
            <g clipPath={url('face')}>
              <path d="M100 60H300V142C262 132 240 154 200 152C160 154 138 132 100 142Z" fill="#e79a92" opacity=".45" />
              <rect data-part="flush" x="90" width="220" fill="#ff2f4f" />
            </g>
            <g data-part="features">
              <g data-part="blush" stroke="#ff5f86" strokeWidth="4" strokeLinecap="round">
                <ellipse cx="142" cy="204" rx="17" ry="9" fill="#ff8fa8" stroke="none" opacity=".75" />
                <ellipse cx="258" cy="204" rx="17" ry="9" fill="#ff8fa8" stroke="none" opacity=".75" />
                <path d="M134 208l5-8M144 208l5-8M252 208l5-8M262 208l5-8" />
              </g>
              {both((s) => (
                <Eye {...p} side={s} line={LINE} lid={8}>
                  <ellipse rx="21" ry="26" fill={url('iris')} stroke="#07384d" strokeWidth="3" />
                  <ellipse rx="7" ry="13" fill="#06202e" />
                  <circle cx="-7" cy="-10" r="7" fill="#fff" />
                  <circle cx="7" cy="9" r="3.6" fill="#fff" />
                </Eye>
              ))}
              <path data-part="nose" d="M196 192h8l-4 4Z" fill="#e0708a" stroke="#e0708a" strokeWidth="3" strokeLinejoin="round" />
              <Mouth {...p} line={LINE}>
                {both((s) => (
                  <path data-part={`fang${s}`} d="M-7-4H7L0 13Z" fill="#fff" />
                ))}
              </Mouth>
            </g>
            <g data-part="front">
              <g data-part="locks" fill={hair} stroke={LINE} strokeWidth="4.5" strokeLinejoin="round">
                <path d="M106 128C92 178 98 226 118 262C126 234 128 196 128 150Z" />
                <path d="M294 128C308 178 302 226 282 262C274 234 272 196 272 150Z" />
              </g>
              <path
                d="M104 152C94 64 148 44 200 44C252 44 306 64 296 152Q290 160 284 152C280 132 272 120 262 110Q258 132 240 146Q240 124 226 106Q220 130 190 146Q194 122 182 106Q170 130 144 146Q146 128 138 114Q126 128 118 152Q110 162 104 152Z"
                fill={hair}
                stroke={LINE}
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <path d="M122 100C140 78 170 70 200 70C230 70 260 78 278 100" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="7" strokeLinecap="round" strokeDasharray="64 16 18 14 90 14" />
              <path d="M246 118l7 14 15 2-11 10 3 15-14-7-13 7 2-15-11-10 15-2Z" transform="translate(16 -26)" fill="#ffd84d" stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
              <Gloom y={104} w={56} />
            </g>
            <g data-part="features">
              <Brows color="#8a2f7c" width={6} />
            </g>
            {/* The headset. */}
            <path d="M100 162C82 12 318 12 300 162" fill="none" stroke={LINE} strokeWidth="19" />
            <path d="M100 162C82 12 318 12 300 162" fill="none" stroke="#fff" strokeWidth="10" />
            {[-1, 1].map((d) => (
              <g key={d} transform={`translate(${200 + d * 100} 176)`}>
                <rect x="-17" y="-31" width="34" height="62" rx="16" fill="#fff" stroke={LINE} strokeWidth="5" />
                <rect x="-9" y="-20" width="18" height="40" rx="9" fill="#3ee0ea" />
              </g>
            ))}
            <path d="M102 204C104 236 124 244 150 236" fill="none" stroke={LINE} strokeWidth="8" strokeLinecap="round" />
            <rect x="142" y="226" width="24" height="16" rx="8" fill="#3ee0ea" stroke={LINE} strokeWidth="4" />
            <Marks ear={98} chin={236} />
          </g>
          <Sparks at={[[66, 96, 1.5], [340, 70, 1.9], [348, 210, 1.1]]} />
        </g>
      </>
    )
  },
}

const FACE = 'M112 146C108 78 292 78 288 146C292 190 270 222 238 238C222 246 212 250 200 250C188 250 178 246 162 238C130 222 108 190 112 146Z'
const HEART = 'M0 16C-26-2-16-20 0-8C16-20 26-2 0 16Z'
