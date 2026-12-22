// Gary: a potato in a suit. Nobody asks. His sprouts wilt when he is bored, and in a rage he bakes.
import { blend, n, n2, paintFace, swing, type Spec } from './kit'
import { Brows, Clips, Eye, Marks, Mouth, Room, Sparks, both, type Character } from './parts'

const LINE = '#3b2413'
const SPEC: Spec = {
  eyes: {
    L: { x: 160, y: 128, w: 31, h: 34, look: 14 },
    R: { x: 240, y: 124, w: 26, h: 28, look: 11 },
  },
  brow: { inner: 14, outer: 66, y: 82, lift: 17, arch: 8 },
  mouth: { x: 202, y: 208, w: 56, gap: 66, teeth: 0 },
  turn: 20,
  nod: 13,
  top: 30,
  chin: 290,
  ear: [104, 140],
}

export const gary: Character = {
  id: 'gary',
  name: 'Gary',
  paint(r, v, t, live) {
    const lag = swing(v)
    const wilt = r.gloom * 62
    const up = 1 + r.rage * 0.35 + r.laugh * 0.12
    const sprout = (at: string, dir: number, i: number) => ({
      transform: `rotate(${n(lag * 1.8 + dir * wilt + live * Math.sin(t * 1.9 + i) * 3)} ${at}) translate(${at}) scale(${n2(up)}) translate(${at.split(' ').map((x) => -Number(x)).join(' ')})`,
    })
    const hot = Math.max(0, r.rage - 0.28) * 1.3
    // A potato is all face: the whole of him stretches when he shouts.
    const y = 1 + r.drop * 0.05 - r.slump * 0.04
    return {
      ...paintFace(SPEC, r, v, t, live),
      spud: { transform: `translate(200 290) scale(${n2(1 - r.drop * 0.025 + r.slump * 0.04)} ${n2(y)}) translate(-200 -290)` },
      skin: { fill: blend('#e2ac67', '#ff4a2e', hot) },
      shade: { fill: blend('#b97c3d', '#c21a22', hot) },
      sprout0: sprout('172 40', -1, 0),
      sprout1: sprout('202 32', 1, 2),
      sprout2: sprout('232 40', 1, 4),
      tie: { transform: `rotate(${n(lag * 1.5 + live * r.shake * 26 * Math.sin(t * 22))} 200 306)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <linearGradient id={id('suit')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d5688" />
            <stop offset="1" stopColor="#1d2a4a" />
          </linearGradient>
          <linearGradient id={id('tie')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff5a5a" />
            <stop offset="1" stopColor="#b81f3a" />
          </linearGradient>
          <linearGradient id={id('leaf')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b8f27a" />
            <stop offset="1" stopColor="#4fae4a" />
          </linearGradient>
          <clipPath id={id('spud')}>
            <path d={SPUD} />
          </clipPath>
          <Clips {...p} />
        </defs>
        <Room {...p} wall="#2f6f78" floor="#0b2230" glows={['#ffd36b', '#36d1b0']}>
          {/* The office: a window, and a chart that goes the wrong way. */}
          <g transform="translate(-186 44)">
            <rect width="150" height="120" rx="8" fill="#0d2a38" stroke="#e9f3ef" strokeWidth="6" />
            <path d="M22 28L52 48L76 36L104 78L130 96" fill="none" stroke="#ff6b5e" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g transform="translate(436 6)" stroke="#e9f3ef" strokeWidth="6">
            <rect width="150" height="150" rx="6" fill="#9adcf0" />
            <path d="M0 110L34 74L62 98L100 54L150 104V150H0Z" fill="#3b8f86" stroke="none" />
            <path d="M75 0V150M0 75H150" fill="none" />
            <rect width="150" height="150" rx="6" fill="none" />
          </g>
        </Room>
        <g data-part="who">
          <g data-part="body">
            <path d="M74 400C76 324 118 300 168 288H232C282 300 324 324 326 400Z" fill={url('suit')} stroke={LINE} strokeWidth="5" />
            <path d="M158 286L200 372L242 286Z" fill="#fff" stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
            <path d="M154 284L126 330L172 352L196 400M246 284L274 330L228 352L204 400" fill="#2a3d68" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            <g data-part="tie">
              <path d="M190 312L180 380L200 400L220 380L210 312Z" fill={url('tie')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
              <path d="M184 294H216L210 316H190Z" fill={url('tie')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            </g>
            <path d="M156 282L186 298L172 322L148 296ZM244 282L214 298L228 322L252 296Z" fill="#fff" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
          </g>
          <g data-part="head">
            <g data-part="spud">
              {SPROUTS.map((d, i) => (
                <g key={i} data-part={`sprout${i}`}>
                  <path d={d.stem} fill="none" stroke={LINE} strokeWidth="13" strokeLinecap="round" />
                  <path d={d.stem} fill="none" stroke="#8fd65f" strokeWidth="6" strokeLinecap="round" />
                  <path d={d.leaf} fill={url('leaf')} stroke={LINE} strokeWidth="4.5" strokeLinejoin="round" />
                </g>
              ))}
              <path data-part="skin" d={SPUD} stroke={LINE} strokeWidth="5.5" />
              <g clipPath={url('spud')}>
                <path data-part="shade" d="M320 60C300 190 280 262 120 278L160 330H340Z" opacity=".55" />
                <path d="M120 92C128 62 150 44 176 38" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="13" strokeLinecap="round" />
                <g fill="none" stroke={LINE} strokeOpacity=".45" strokeWidth="4.5" strokeLinecap="round">
                  <path d="M118 176q8 5 14-1M270 84q8 4 12-3M276 214q8 4 13-2M128 236q7 4 12-1M198 60q6 3 10-1M286 160q5 3 8-1" />
                </g>
              </g>
              <g data-part="features">
                <g data-part="blush" fill="#ff7a5c" opacity=".6">
                  <ellipse cx="126" cy="180" rx="16" ry="10" />
                  <ellipse cx="280" cy="174" rx="16" ry="10" />
                </g>
                {both((s) => (
                  <Eye {...p} side={s} line={LINE} lid={6.5} low={5}>
                    <circle r={s === 'L' ? 12 : 11} fill="#1c120a" />
                    <circle cx="-4" cy="-5" r="4" fill="#fff" />
                  </Eye>
                ))}
                <Mouth {...p} line={LINE} edge={6} dark="#5c1418">
                  {/* Two teeth, and not the ones you would keep. */}
                  <g data-part="fangL">
                    <rect x="4" y="-6" width="19" height="21" rx="4" fill="#fffbe8" stroke={LINE} strokeWidth="3.5" />
                  </g>
                  <g data-part="fangR">
                    <rect x="-20" y="-6" width="15" height="15" rx="4" fill="#fffbe8" stroke={LINE} strokeWidth="3.5" />
                  </g>
                </Mouth>
                <Brows color={LINE} width={12} />
              </g>
              <Marks ear={104} chin={250} />
            </g>
          </g>
          <Sparks at={[[52, 110, 1.6], [350, 70, 1.8], [356, 220, 1.1]]} />
        </g>
      </>
    )
  },
}

const SPUD =
  'M196 34C240 26 286 52 300 104C308 134 298 152 306 184C318 240 270 292 204 294C136 298 86 262 94 200C98 168 88 150 96 112C106 62 150 40 196 34Z'
const SPROUTS = [
  { stem: 'M172 46C168 30 160 22 150 14', leaf: 'M152 18C130 20 122 4 126-10C144-8 156 2 152 18Z' },
  { stem: 'M202 40C202 22 206 8 204-4', leaf: 'M204 0C186-10 190-30 204-38C218-30 222-10 204 0Z' },
  { stem: 'M232 44C238 30 246 22 256 18', leaf: 'M254 20C256 2 270-6 288-2C286 14 274 24 254 20Z' },
]
