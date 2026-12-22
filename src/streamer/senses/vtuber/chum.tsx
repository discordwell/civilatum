// Chum: a kid in a shark hoodie. The shark on the hood feels whatever the kid feels, only more.
import { eye, n, paintFace, swing, type EyeSpec, type Spec } from './kit'
import { Brows, Clips, Eye, Gloom, Marks, Mouth, Room, Sparks, both, type Character } from './parts'

const LINE = '#14263d'
const SPEC: Spec = {
  eyes: {
    L: { x: 171, y: 176, w: 19, h: 21, look: 7 },
    R: { x: 229, y: 176, w: 19, h: 21, look: 7 },
  },
  brow: { inner: 13, outer: 48, y: 148, lift: 10, arch: 6 },
  mouth: { x: 200, y: 215, w: 30, gap: 36, teeth: 7 },
  turn: 14,
  nod: 10,
  top: 120,
  chin: 250,
  ear: [116, 160],
}
const SHARK: Record<'L' | 'R', EyeSpec> = {
  L: { x: 128, y: 92, w: 17, h: 17, look: 5 },
  R: { x: 272, y: 92, w: 17, h: 17, look: 5 },
}

export const chum: Character = {
  id: 'chum',
  name: 'Chum',
  paint(r, v, t, live) {
    const lag = swing(v)
    const bite = r.rage * 18 + r.furrow * 6 + r.gloom * 12 - r.laugh * 6 - r.fly * 10
    return {
      ...paintFace(SPEC, r, v, t, live),
      ...eye(r, SHARK.L, 'L', 'SharkL'),
      ...eye(r, SHARK.R, 'R', 'SharkR'),
      jaws: { transform: `translate(0 ${n(bite)})` },
      jawsLow: { transform: `translate(0 ${n(-bite * 0.6)})` },
      fin: { transform: `rotate(${n(lag * 1.2 + r.gloom * 26 + live * Math.sin(t * 1.4) * 2)} 200 44)` },
      strings: { transform: `rotate(${n(lag * 1.3)} 200 280)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <linearGradient id={id('hood')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc4f2" />
            <stop offset=".5" stopColor="#3f8fcf" />
            <stop offset="1" stopColor="#235a99" />
          </linearGradient>
          <linearGradient id={id('gum')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff6f86" />
            <stop offset="1" stopColor="#8f1f45" />
          </linearGradient>
          <linearGradient id={id('skin')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c98a5e" />
            <stop offset="1" stopColor="#a96a44" />
          </linearGradient>
          <clipPath id={id('face')}>
            <path d={FACE} />
          </clipPath>
          <clipPath id={id('hole')}>
            <path d={HOLE} />
          </clipPath>
          {['SharkL', 'SharkR'].map((s) => (
            <clipPath key={s} id={id(`eye${s}`)}>
              <path data-part={`eye${s}`} />
            </clipPath>
          ))}
          <Clips {...p} />
        </defs>
        <Room {...p} wall="#0f6f8c" floor="#04203a" glows={['#38f0d0', '#3a86ff']}>
          {BUBBLES.map(([x, y, r]) => (
            <g key={x}>
              <circle cx={x} cy={y} r={r} fill="#aef6ff" fillOpacity=".12" stroke="#c8fbff" strokeOpacity=".6" strokeWidth="4" />
              <path d={`M${x - r * 0.5} ${y - r * 0.1}a${r * 0.5} ${r * 0.5} 0 0 1 ${r * 0.4}-${r * 0.4}`} fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
        </Room>
        <g data-part="who">
          <g data-part="body">
            <path d="M50 400C54 324 110 296 160 284H240C290 296 346 324 350 400Z" fill={url('hood')} stroke={LINE} strokeWidth="5" />
            <path d="M150 400C150 340 164 306 200 300C236 306 250 340 250 400Z" fill="#eef7fb" stroke={LINE} strokeWidth="5" />
            <path d="M92 326q10 14 6 34M110 318q10 14 6 34M308 326q-10 14-6 34M290 318q-10 14-6 34" fill="none" stroke={LINE} strokeWidth="5" strokeLinecap="round" />
            <g data-part="strings" stroke={LINE} strokeWidth="6" strokeLinecap="round">
              <path d="M172 296v44M228 296v44" />
              <path d="M172 336v8M228 336v8" stroke="#ffd257" strokeWidth="9" />
            </g>
          </g>
          <g data-part="head">
            <g data-part="fin">
              <path d="M168 56C172 20 196-6 246-16C230 10 230 34 242 60Z" fill={url('hood')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            </g>
            <path d="M84 170C72 82 126 34 200 34C274 34 328 82 316 170C324 226 296 272 244 288H156C104 272 76 226 84 170Z" fill={url('hood')} stroke={LINE} strokeWidth="5.5" />
            <path d="M112 106C122 72 154 52 190 50" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="10" strokeLinecap="round" />
            <g data-part="front">
              {(['L', 'R'] as const).map((s) => (
                <g key={s}>
                  <path data-part={`eyeShark${s}`} fill="#fff" />
                  <g clipPath={url(`eyeShark${s}`)}>
                    <g data-part={`irisShark${s}`}>
                      <circle r="11" fill="#0b1626" />
                      <circle cx="-3" cy="-4" r="3.6" fill="#fff" />
                    </g>
                  </g>
                  <path data-part={`lowShark${s}`} fill="none" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
                  <path data-part={`lidShark${s}`} fill="none" stroke={LINE} strokeWidth="6.5" strokeLinecap="round" />
                </g>
              ))}
              <path d="M184 70q-6-4-10 2M216 70q6-4 10 2" fill="none" stroke={LINE} strokeWidth="6" strokeLinecap="round" />
            </g>
            <path d={HOLE} fill={url('gum')} />
            <g clipPath={url('hole')}>
              <path d="M112 128H288V160H112Z" fill="#5c1230" opacity=".5" />
              <path d={FACE} fill={url('skin')} stroke={LINE} strokeWidth="4.5" />
              <g clipPath={url('face')}>
                <rect data-part="flush" x="120" width="160" fill="#f22a3a" />
              </g>
              <g data-part="features">
                <g data-part="blush" fill="#ff6f6f">
                  <ellipse cx="154" cy="204" rx="13" ry="8" />
                  <ellipse cx="246" cy="204" rx="13" ry="8" />
                </g>
                <path d="M150 196h.1M158 200h.1M144 202h.1M250 196h.1M242 200h.1M256 202h.1" stroke="#7d4527" strokeWidth="5" strokeLinecap="round" />
                {both((s) => (
                  <Eye {...p} side={s} line={LINE} lid={6}>
                    <circle r="14" fill="#4a2a16" />
                    <circle r="8" fill="#170b05" />
                    <circle cx="-5" cy="-6" r="5" fill="#fff" />
                    <circle cx="5" cy="5" r="2.4" fill="#fff" />
                  </Eye>
                ))}
                <path data-part="nose" d="M195 195q5 5 10 0" fill="none" stroke="#7d4527" strokeWidth="4" strokeLinecap="round" />
                <Mouth {...p} line={LINE} edge={4.5} />
              </g>
              <path d="M128 176C122 130 160 118 200 118C240 118 278 130 272 176C264 160 256 152 248 150C246 160 240 164 232 166C232 156 228 150 222 146C216 160 204 166 190 168C192 158 190 152 186 148C178 162 166 166 154 168C156 160 154 156 152 154C142 158 134 166 128 176Z" fill="#23d3c0" stroke={LINE} strokeWidth="4.5" strokeLinejoin="round" />
              <Gloom y={132} w={44} />
              <g data-part="features">
                <Brows color={LINE} width={6.5} />
              </g>
              <g data-part="jawsLow">
                <path d="M118 268L132 226L148 262L164 236L182 266L200 240L218 266L236 236L252 262L268 226L282 268L284 300H116Z" fill="#fff" stroke={LINE} strokeWidth="4.5" strokeLinejoin="round" />
              </g>
            </g>
            <g clipPath={url('hole')}>
              <g data-part="jaws">
                <path d="M104 70H296V132L284 172L268 122L250 148L234 116L216 142L200 114L184 142L166 116L150 148L132 122L116 172L104 132Z" fill="#fff" stroke={LINE} strokeWidth="4.5" strokeLinejoin="round" />
              </g>
            </g>
            <path d={HOLE} fill="none" stroke={LINE} strokeWidth="6" />
            <Marks ear={116} chin={236} />
          </g>
          <Sparks at={[[46, 96, 1.5], [356, 60, 1.8], [360, 216, 1.1]]} color="#d6fbff" />
        </g>
      </>
    )
  },
}

const HOLE = 'M112 172C108 128 148 108 200 108C252 108 292 128 288 172C292 232 258 270 200 270C142 270 108 232 112 172Z'
const FACE = 'M130 172C126 112 274 112 270 172C274 214 246 250 200 252C154 250 126 214 130 172Z'
const BUBBLES = [
  [-130, 40, 34],
  [-70, 150, 18],
  [-10, 30, 12],
  [410, 130, 16],
  [470, 30, 30],
  [540, 150, 40],
] as const
