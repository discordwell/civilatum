// Sir Lagsalot: a very serious knight. The moustache does his smiling, the visor drops when he is bored, and the plume
// stands on end in a rage.
import { n, n2, paintFace, swing, type Spec } from './kit'
import { Brows, Clips, Eye, Marks, Mouth, Room, Sparks, both, type Character } from './parts'

const LINE = '#241a2b'
const SPEC: Spec = {
  eyes: {
    L: { x: 170, y: 158, w: 20, h: 16, look: 7 },
    R: { x: 230, y: 158, w: 20, h: 16, look: 7 },
  },
  brow: { inner: 9, outer: 54, y: 131, lift: 14, arch: 8 },
  mouth: { x: 200, y: 220, w: 36, gap: 42, teeth: 7 },
  turn: 13,
  nod: 9,
  top: 110,
  chin: 252,
  ear: [98, 158],
}

export const lagsalot: Character = {
  id: 'lagsalot',
  name: 'Sir Lagsalot',
  paint(r, v, t, live) {
    const lag = swing(v)
    // Bored, the visor falls half over his eyes; it rattles when he shouts.
    const visor = r.gloom * 50 - r.laugh * 10 - r.fly * 34 + live * (r.loud * 4 + r.rage * 3) * Math.sin(t * 47)
    const curl = r.smile * 20 + r.laugh * 8 - r.frown * 18 * (1 - r.rage) + r.rage * 16 - r.gloom * 12
    const drop = -r.open * 9 - r.smile * 3
    return {
      ...paintFace(SPEC, r, v, t, live),
      visor: { transform: `translate(0 ${n(visor)})` },
      plume: {
        transform: `rotate(${n(lag * 1.6 - 5 + live * Math.sin(t * 1.3) * 2 + r.gloom * 22)} 200 66) translate(200 66) scale(${n2(1 - r.gloom * 0.12)} ${n2(1 + r.rage * 0.3 + r.laugh * 0.08 - r.gloom * 0.2)}) translate(-200 -66)`,
      },
      tashL: { transform: `translate(0 ${n(drop)}) rotate(${n(curl + lag * 0.5)} 200 200)` },
      tashR: { transform: `translate(0 ${n(drop)}) rotate(${n(-curl + lag * 0.5)} 200 200)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <linearGradient id={id('steel')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f8fc" />
            <stop offset=".45" stopColor="#aebccb" />
            <stop offset="1" stopColor="#66758a" />
          </linearGradient>
          <linearGradient id={id('dark')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8f9db0" />
            <stop offset="1" stopColor="#4b586b" />
          </linearGradient>
          <linearGradient id={id('gold')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe38a" />
            <stop offset="1" stopColor="#d9962b" />
          </linearGradient>
          <linearGradient id={id('red')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff6a55" />
            <stop offset="1" stopColor="#b3182f" />
          </linearGradient>
          <linearGradient id={id('skin')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f3bf9b" />
            <stop offset="1" stopColor="#dd9470" />
          </linearGradient>
          <clipPath id={id('face')}>
            <path d={HOLE} />
          </clipPath>
          <Clips {...p} />
        </defs>
        <Room {...p} wall="#6d2533" floor="#1a0a16" glows={['#ff7a3d', '#b3263f']}>
          {[-170, 490].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M0-60H80V170L40 140L0 170Z" fill="#8f1f37" stroke="#e8b04a" strokeWidth="5" />
              <path d="M40 24l26 14v26c0 18-12 28-26 36c-14-8-26-18-26-36V38Z" fill="none" stroke="#e8b04a" strokeWidth="5" />
            </g>
          ))}
        </Room>
        <g data-part="who">
          <g data-part="body">
            <path d="M34 400C40 320 96 286 156 274H244C304 286 360 320 366 400Z" fill={url('red')} stroke={LINE} strokeWidth="5" />
            <path d="M106 400L116 290H284L294 400Z" fill={url('steel')} stroke={LINE} strokeWidth="5" />
            <path d="M200 292V400" stroke={LINE} strokeOpacity=".5" strokeWidth="4" />
            {[-1, 1].map((d) => (
              <g key={d} transform={`translate(200 0) scale(${d} 1)`}>
                <path d="M74 344C76 296 122 282 148 302C170 318 172 352 166 380L88 372Z" fill={url('steel')} stroke={LINE} strokeWidth="5" />
                <path d="M84 350C110 334 146 338 168 356" fill="none" stroke={url('gold')} strokeWidth="8" />
                <path d="M96 312C112 298 130 300 142 310" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="6" strokeLinecap="round" />
              </g>
            ))}
            <path d="M134 268H266L276 300C240 318 160 318 124 300Z" fill={url('dark')} stroke={LINE} strokeWidth="5" />
            <path d="M126 298C160 316 240 316 274 298" fill="none" stroke={url('gold')} strokeWidth="7" />
          </g>
          <g data-part="head">
            <g data-part="plume">
              <path d="M190 70C168 26 196-22 246-24C300-26 330 14 336 64C322 48 308 46 300 54C300 36 286 30 276 38C270 24 250 26 246 40C230 36 216 48 212 70Z" fill={url('red')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
              <path d="M206 46C214 14 246-2 278 8M232 28C252 14 280 18 296 30" fill="none" stroke="#ffb09a" strokeWidth="5" strokeLinecap="round" />
            </g>
            <path d="M104 170C96 88 140 52 200 52C260 52 304 88 296 170L292 220C284 252 246 272 200 272C154 272 116 252 108 220Z" fill={url('steel')} stroke={LINE} strokeWidth="5" />
            <path d="M122 118C130 88 152 72 176 68" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeOpacity=".9" />
            <path d="M116 232C140 256 260 256 284 232" fill="none" stroke={LINE} strokeOpacity=".35" strokeWidth="4" />
            {[-1, 1].map((d) => (
              <g key={d} fill={LINE} fillOpacity=".7">
                <circle cx={200 + d * 80} cy="206" r="4" />
                <circle cx={200 + d * 74} cy="228" r="4" />
              </g>
            ))}
            <path d={HOLE} fill={url('skin')} />
            <g clipPath={url('face')}>
              <path d="M110 100H290V146C250 132 150 132 110 146Z" fill="#6b2f2a" opacity=".45" />
              <rect data-part="flush" x="110" width="180" fill="#f0202f" />
              <g data-part="features">
                <g data-part="blush" fill="#ff6a5c">
                  <ellipse cx="152" cy="188" rx="15" ry="10" />
                  <ellipse cx="248" cy="188" rx="15" ry="10" />
                </g>
                <path d="M152 178q16 8 32 1M248 178q-16 8-32 1" fill="none" stroke="#a85a44" strokeWidth="4" strokeLinecap="round" />
                {both((s) => (
                  <Eye {...p} side={s} line={LINE} lid={7}>
                    <circle r="10" fill="#4f86b8" stroke={LINE} strokeWidth="2.5" />
                    <circle r="5" fill="#0c1420" />
                    <circle cx="-3" cy="-4" r="3" fill="#fff" />
                  </Eye>
                ))}
                <Mouth {...p} line={LINE} />
              </g>
            </g>
            <path d={HOLE} fill="none" stroke={LINE} strokeWidth="12" />
            <path d={HOLE} fill="none" stroke={url('gold')} strokeWidth="6" />
            <g data-part="features">
              <Brows color={LINE} width={19} />
              <Brows color="#c8541f" width={13} />
              {both((s) => (
                <g data-part={`tash${s}`}>
                  <path transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'} d="M202 192C182 184 158 190 144 206C134 217 120 216 116 202C106 226 124 240 146 234C170 230 190 218 202 212Z" fill="#d9601f" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
                  <path transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'} d="M186 198C166 198 152 210 140 220" fill="none" stroke="#ffb070" strokeWidth="4" strokeLinecap="round" />
                </g>
              ))}
              <g data-part="nose">
                <path d="M188 160C184 176 178 184 180 192C184 204 216 204 220 192C222 184 216 176 212 160" fill="#e8906f" />
                <path d="M186 172C182 180 178 186 180 193C184 205 216 205 220 193C222 186 218 180 214 172" fill="none" stroke={LINE} strokeWidth="4.5" strokeLinecap="round" />
                <ellipse cx="193" cy="186" rx="5" ry="3.5" fill="#fff" opacity=".6" />
              </g>
            </g>
            <g data-part="visor">
              <path d="M96 122C104 62 152 44 200 44C248 44 296 62 304 122C276 104 240 100 200 100C160 100 124 104 96 122Z" fill={url('steel')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
              <path d="M100 114C130 98 164 93 200 93C236 93 270 98 300 114" fill="none" stroke={url('gold')} strokeWidth="6" />
              <path d="M150 74l-6 12M172 68l-3 14M200 66v14M228 68l3 14M250 74l6 12" stroke={LINE} strokeWidth="6" strokeLinecap="round" />
              <path d="M120 88C130 72 146 62 160 58" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
            </g>
            {[-1, 1].map((d) => (
              <g key={d}>
                <circle cx={200 + d * 98} cy="122" r="14" fill={url('gold')} stroke={LINE} strokeWidth="5" />
                <circle cx={200 + d * 98} cy="122" r="4" fill={LINE} />
              </g>
            ))}
            <Marks ear={98} chin={240} />
          </g>
          <Sparks at={[[64, 90, 1.4], [344, 120, 1.8], [54, 220, 1]]} />
        </g>
      </>
    )
  },
}

const HOLE = 'M130 140C130 116 160 112 200 112C240 112 270 116 270 140L268 214C262 240 232 252 200 252C168 252 138 240 132 214Z'
