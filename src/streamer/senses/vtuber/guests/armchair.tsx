// The arms really are armrests. The pencil takes notes even when the glasses have slipped down.
import { n, paintFace, swing, type Spec } from '../kit'
import { Brows, Clips, Eye, Marks, Mouth, Room, Sparks, both, type Character } from '../parts'

const LINE = '#152438'
const FRAME = '#451f2a'
const SPEC: Spec = {
  eyes: {
    L: { x: 152, y: 126, w: 24, h: 23, look: 10 },
    R: { x: 248, y: 126, w: 24, h: 23, look: 10 },
  },
  brow: { inner: 21, outer: 69, y: 82, lift: 14, arch: 13 },
  mouth: { x: 200, y: 181, w: 39, gap: 44, teeth: 7 },
  turn: 12,
  nod: 8,
  top: 20,
  chin: 253,
  ear: [123, 120],
}
const BACK = 'M90 259L80 94C65-17 335-17 320 94L310 259Z'
const WING = 'M132 237C133 154 89 157 108 71C114 42 84 33 70 65C52 108 80 142 72 212L97 256Z'

export const armchair: Character = {
  id: 'trq212',
  name: 'Armchair',
  paint(r, v, t, live) {
    const lag = swing(v)
    const jot = live * (1 - r.gloom) * (0.5 + 0.5 * Math.sin(t * 3.6)) ** 2
    const slip = 10 * r.slump - 6 * r.fly - 4 * r.laugh
    // Only the cushion leans. The arms and the seat keep their feet on the ground.
    const back = { ...r, roll: r.roll * 0.45, slump: r.slump * 0.6 }
    return {
      ...paintFace(SPEC, back, v, t, live),
      specs: { transform: `translate(0 ${n(slip)}) rotate(${n(lag + 6 * r.gloom - r.browL * 4)} 200 130)` },
      pad: { transform: `rotate(${n(-7 + lag - r.laugh * 6)} 191 284)` },
      pencil: {
        transform: `translate(${n(jot * 12 * Math.sin(t * 13))} ${n(jot * 5 * Math.sin(t * 41))}) ` +
          `rotate(${n(42 + lag - r.fly * 29 + r.gloom * 42 + r.rage * 10)} 218 288)`,
      },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <Clips {...p} />
          <clipPath id={id('back')}><path d={BACK} /></clipPath>
          <linearGradient id={id('velvet')} x2="0" y2="1">
            <stop stopColor="#6ddfea" />
            <stop offset="1" stopColor="#278ebc" />
          </linearGradient>
          <linearGradient id={id('piping')} x2="0" y2="1">
            <stop stopColor="#2499bd" />
            <stop offset="1" stopColor="#285484" />
          </linearGradient>
        </defs>
        <Room {...p} wall="#693548" floor="#261625" glows={['#ffae61', '#fc8fba']} />
        <g data-part="who" strokeLinejoin="round" strokeLinecap="round">
          <g data-part="head">
            <path d={BACK} fill={url('velvet')} stroke={LINE} strokeWidth="5.5" />
            <g clipPath={url('back')}>
              <rect data-part="flush" x="60" width="280" fill="#ff6378" />
              <path d="M119 52Q140 30 192 29M210 29L227 31" stroke="#b3ffff" fill="none" strokeWidth="8" />
              {[151, 200, 249].map((x) => (
                <g key={x} transform={`translate(${x} ${x === 200 ? 49 : 57})`}>
                  <path d="M-14-11L0-4L14-11L5 0L13 12L0 5L-13 12L-5 0Z" fill="#3cb1ca" />
                  <circle cy="2" r="7" fill="#b3ffff" />
                  <circle r="7" fill="#207ba3" />
                </g>
              ))}
            </g>
            {both((s) => (
              <g transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'}>
                <path d={WING} fill={url('piping')} stroke={LINE} strokeWidth="5" />
                <path d="M86 63Q67 81 84 133" fill="none" stroke="#63d2e3" strokeWidth="7" />
              </g>
            ))}
            <g data-part="features">
              <g data-part="blush" fill="#ff9396">
                <ellipse cx="135" cy="171" rx="16" ry="9" />
                <ellipse cx="265" cy="171" rx="16" ry="9" />
              </g>
              {both((s) => (
                <Eye side={s} {...p} line={LINE} lid={6} low={3}>
                  <ellipse rx="11" ry="15" fill={LINE} />
                  <circle cx="-4" cy="-6" r="4.5" fill="white" />
                </Eye>
              ))}
              <Mouth {...p} line={LINE} edge={5} />
              <g data-part="specs" stroke={FRAME} strokeWidth="9" fill="none">
                <path d="M188 127Q200 116 212 127M115 120L93 116M285 120L307 116" />
                {[152, 248].map((x) => (
                  <g key={x} transform={`translate(${x} 130)`}>
                    <circle r="37" fill="#defaff" fillOpacity=".09" />
                    <path d="M-32-22Q-18-43 6-39" stroke="#cf6540" strokeWidth="3" />
                    <path d="M-25-10Q-20-22-10-25" stroke="#fff" strokeWidth="5" />
                    <path d="M18 21L22 17" stroke="#fff" strokeWidth="4" />
                  </g>
                ))}
              </g>
              <Brows color={LINE} width={10} />
            </g>
            <Marks ear={123} chin={233} />
          </g>
          <g data-part="body" stroke={LINE} strokeWidth="5.5">
            {both((s) => (
              <g transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'}>
                <path d="M78 282L83 334H105L117 282Z" fill="#ad6240" />
                <path d="M92 311V323" stroke="#e49c56" />
              </g>
            ))}
            <rect x="69" y="246" width="262" height="61" rx="22" fill={url('piping')} />
            <rect x="84" y="228" width="232" height="51" rx="24" fill={url('velvet')} />
            {both((s) => (
              <g transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'}>
                <path d="M62 247Q29 220 53 195Q85 158 120 183Q140 195 131 227L125 282Q89 297 64 279Z"
                  fill={url('velvet')} />
                <path d="M63 248C124 277 139 199 88 194Q57 193 55 218" fill="none" stroke="#24648a" />
                <circle cx="84" cy="222" r="10" fill="#3997bb" stroke="#24648a" />
                <path d="M59 201Q77 176 103 184" stroke="#b3ffff" fill="none" strokeWidth="7" />
              </g>
            ))}
            <g data-part="pad" strokeWidth="4.5">
              <rect x="135" y="239" width="116" height="94" rx="8" fill="#c0703e" />
              <rect x="135" y="234" width="116" height="92" rx="6" fill="#fff4c2" />
              {[152, 173, 194, 215, 236].map((x) => <path key={x} d={`M${x} 228v13`} strokeWidth="6" />)}
              <path d="M145 259H240M145 279H240M145 299H240" stroke="#bbd6d9" strokeWidth="2.5" />
              {/* A quick portrait of the patient. */}
              <g fill="none" strokeWidth="3.5">
                <path d="M150 283Q146 275 150 258L163 268H180L192 258L191 283C191 302 152 304 150 283Z" />
                <path d="M161 280v2M180 280v2M166 287q4 5 9 0M199 271l6-4l-1 4l13-5M194 292l9-5l-2 6l14-5" />
              </g>
            </g>
            <g data-part="pencil" strokeWidth="4.5">
              <path d="M218 288L208 263V182H228V263Z" fill="#ffd146" />
              <path d="M208 263L218 288L228 263Z" fill="#ffdfa9" />
              <path d="M214 279L218 288L222 279Z" fill={LINE} />
              <rect x="208" y="165" width="20" height="22" rx="6" fill="#ff8298" />
              <rect x="206" y="182" width="24" height="12" rx="3" fill="#cce6ed" />
              <path d="M215 201V251" stroke="#fff699" />
            </g>
          </g>
          <Sparks at={[[47, 92, 1.4], [349, 60, 1.8], [355, 146, 1.2]]} />
        </g>
      </>
    )
  },
}
