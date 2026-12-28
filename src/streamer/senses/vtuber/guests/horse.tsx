// Potoooooooo (user, 2026-12-15) "after the famous horse". Eight O's, number eight.
import { clamp, n, n2, paintFace, swing, type Spec } from '../kit'
import { Brows, Clips, Eye, Marks, Mouth, Room, Sparks, both, type Character } from '../parts'

const LINE = '#361d29'
const SPEC: Spec = {
  eyes: {
    L: { x: 151, y: 132, w: 26, h: 30, look: 10 },
    R: { x: 249, y: 132, w: 26, h: 30, look: 10 },
  },
  brow: { inner: 27, outer: 70, y: 96, lift: 15, arch: 11 },
  mouth: { x: 200, y: 235, w: 48, gap: 45, teeth: 14 },
  turn: 14,
  nod: 10,
  top: 48,
  chin: 267,
  ear: [119, 109],
}
const FACE = 'M200 42C94 42 84 120 114 164L139 220H261L286 164C316 120 306 42 200 42Z'
const BAND = 'M87 108C68-3 332-3 313 108'

export const horse: Character = {
  id: 'Potoooooooo',
  name: 'Racehorse',
  paint(r, v, t, live) {
    const lag = swing(v)
    const flick = live * Math.max(0, Math.sin(t * 1.3)) ** 18 * 15 * Math.sin(t * 26)
    const ears = r.gloom * 52 + r.furrow * 26 - r.fly * 9
    const flare = 1 + r.rage * 0.2 + r.fly * 0.18 + r.open * 0.12 + live * Math.sin(t * 3) * 0.07
    const chin = n(267 + clamp(r.open + r.drop * 0.2, 0, 1.2) * 29)
    return {
      ...paintFace(SPEC, r, v, t, live),
      earL: { transform: `rotate(${n(-ears + flick + lag)} 126 72)` },
      earR: { transform: `rotate(${n(ears + lag)} 274 72)` },
      forelock: { transform: `rotate(${n(lag * 1.4 - r.fly * 10 + r.gloom * 9)} 206 46)` },
      muzzle: {
        d: `M200 171C148 171 116 187 116 220Q116 ${chin} 200 ${chin}Q284 ${chin} 284 220C284 187 252 171 200 171Z`,
      },
      jaw: { transform: `translate(0 ${n(r.rage * 11)})` },
      brows: { opacity: n(clamp(1 - r.fly * 3, 0, 1)) },
      nostril: { transform: `scale(${n2(flare)})` },
      mic: { transform: `rotate(${n(lag * 0.5 + 4 * r.open)} 83 127)` },
      medal: { transform: `rotate(${n(lag * 1.6)} 276 274)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <Clips {...p} />
          <clipPath id={id('incisors')}><path data-part="teeth" /></clipPath>
          <clipPath id={id('face')}><path d={FACE} /></clipPath>
          <linearGradient id={id('coat')} x2="0" y2="1">
            <stop stopColor="#ffac54" />
            <stop offset="1" stopColor="#c75326" />
          </linearGradient>
          <linearGradient id={id('nose')} x2="0" y2="1">
            <stop stopColor="#ffe0ac" />
            <stop offset="1" stopColor="#efa172" />
          </linearGradient>
        </defs>
        <Room {...p} wall="#206486" floor="#181539" glows={['#33f6dc', '#ffc548']} />
        <g data-part="who" strokeLinejoin="round" strokeLinecap="round">
          <g data-part="body" stroke={LINE} strokeWidth="5">
            <path d="M120 142L95 203L118 198L77 265L103 256L84 309H304L278 180Z" fill="#622738" />
            <path d="M140 173Q149 244 106 290L200 336L294 290Q251 244 260 173Z" fill="#bd5129" />
            <path d="M62 341Q68 282 122 263L200 304L278 263Q332 282 338 341Z" fill="#15bfca" />
            <path d="M154 280L200 304L246 280L200 337Z" fill="#fff6db" />
            <path d="M120 255L200 289L280 255L286 276L200 312L114 276Z" fill="#ffda58" />
            <g data-part="medal">
              <path d="M265 284L255 334L277 322L300 331L288 280Z" fill="#ff4765" />
              <circle cx="277" cy="288" r="27" fill="#ffbc30" />
              <circle cx="277" cy="288" r="19" fill="#ffe882" stroke="#df8321" strokeWidth="3" />
              <path d="M277 287a6 5 0 1 1 .1 0a7 6 0 1 1-.1 0" fill="none" />
            </g>
          </g>
          <g data-part="head">
            <g data-part="back" stroke={LINE} strokeWidth="5.5">
              {both((s) => (
                <g data-part={`ear${s}`}>
                  <g transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'}>
                    <path d="M116 93C89 71 90 28 107-23C144 5 147 36 142 72Z" fill={url('coat')} />
                    <path d="M117 72Q99 48 113 3Q134 33 130 68Z" fill="#f7857b" strokeWidth="4" />
                  </g>
                </g>
              ))}
              <path d={BAND} fill="none" strokeWidth="23" />
              <path d={BAND} fill="none" stroke="#22d6d8" strokeWidth="12" />
            </g>
            <path d={FACE} fill={url('coat')} stroke={LINE} strokeWidth="5.5" />
            <g clipPath={url('face')}>
              <path data-part="front" d="M160 50Q203 115 172 188H228Q202 128 240 50Z" fill="#fff7dc" />
              <path d="M109 79Q110 151 148 179H120Z M288 79Q289 151 252 179H280Z" fill="#a93e2a" />
              <rect data-part="flush" x="90" width="220" fill="#ff363c" />
            </g>
            <g data-part="front">
              <g data-part="forelock">
                <path
                  d="M116 83Q117 46 166 34L151 21Q195 22 227 37Q256 33 273 66L250 60
                     Q232 85 188 91L201 70Q156 88 116 83Z"
                  fill="#622738" stroke={LINE} strokeWidth="5"
                />
                <path d="M142 65Q164 47 193 47M208 48L219 50" fill="none" stroke="#b65952" strokeWidth="7" />
              </g>
            </g>
            <g data-part="features">
              {both((s) => (
                <Eye {...p} side={s} line={LINE} lid={7} low={4}>
                  <ellipse rx="16" ry="21" fill="#78352b" stroke={LINE} strokeWidth="4" />
                  <ellipse rx="11" ry="15" fill="#291722" />
                  <circle cx="-6" cy="-8" r="6" fill="#fff" />
                  <circle cx="6" cy="9" r="3" fill="#ffce7c" />
                </Eye>
              ))}
              <g data-part="brows"><Brows color={LINE} width={9} /></g>
              <g data-part="nose">
                <path data-part="muzzle" fill={url('nose')} stroke={LINE} strokeWidth="5.5" />
                <path d="M180 182Q202 178 217 182" fill="none" stroke="#fff1d0" strokeWidth="7" />
                {[-1, 1].map((d) => (
                  <g key={d} transform={`translate(${200 + d * 43} 201) rotate(${d * -32})`}>
                    <ellipse data-part="nostril" rx="10" ry="15" fill={LINE} />
                  </g>
                ))}
                <g data-part="blush" fill="#f06e6c">
                  <ellipse cx="135" cy="224" rx="12" ry="8" />
                  <ellipse cx="265" cy="224" rx="12" ry="8" />
                </g>
                <g data-part="jaw">
                  <Mouth {...p} line={LINE} edge={5.5}>
                    <path clipPath={url('incisors')} d="M200 194V280" stroke={LINE} strokeWidth="3" />
                  </Mouth>
                </g>
              </g>
            </g>
            {both((s) => (
              <g transform={s === 'L' ? 'rotate(13 94 103)' : 'translate(400 0) scale(-1 1) rotate(13 94 103)'}>
                <rect x="70" y="65" width="46" height="76" rx="19" fill="#433250" stroke={LINE} strokeWidth="5" />
                <rect x="65" y="72" width="34" height="62" rx="16" fill="#24dae0" stroke={LINE} strokeWidth="5" />
                <path d="M81 87V111" stroke="#e0ffff" strokeWidth="9" />
              </g>
            ))}
            <g data-part="mic">
              <path d="M80 125Q46 232 108 239" stroke={LINE} strokeWidth="10" fill="none" />
              <rect x="91" y="227" width="38" height="25" rx="12" fill="#24dae0" stroke={LINE} strokeWidth="5" />
            </g>
            <Marks ear={119} chin={236} />
          </g>
          <Sparks at={[[50, 60, 1.4], [351, 74, 1.7], [333, 213, 1.2]]} />
        </g>
      </>
    )
  },
}
