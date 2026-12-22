// Telly: a television in a good suit. The face is on the screen, so the whole screen changes colour with the mood.
import { blend, n, paintFace, swing, type Spec } from './kit'
import { Clips, Marks, Room, Sparks, both, type Character } from './parts'

const LINE = '#1a1426'
const SPEC: Spec = {
  eyes: {
    L: { x: 156, y: 130, w: 24, h: 30, box: 3, look: 9 },
    R: { x: 244, y: 130, w: 24, h: 30, box: 3, look: 9 },
  },
  mouth: { x: 200, y: 184, w: 46, gap: 46, teeth: 8 },
  turn: 15,
  nod: 9,
  top: 80,
  chin: 226,
  ear: [122, 150],
}
const TEXT = { calm: '#8dfff0', glad: '#fff27a', cross: '#ffffff', dull: '#9fb0ff' }
const BACK = { calm: '#0b4a56', glad: '#d9388f', cross: '#e3142c', dull: '#1c2360' }

export const telly: Character = {
  id: 'telly',
  name: 'Telly',
  paint(r, v, t, live) {
    const lag = swing(v)
    const joy = Math.max(r.laugh, Math.min(1, r.blush * 1.3))
    const mad = Math.max(0, (r.rage - 0.2) * 1.4)
    const tint = (c: typeof TEXT): string => blend(blend(blend(c.calm, c.glad, joy), c.dull, r.gloom), c.cross, mad)
    const glow = tint(TEXT)
    const droop = r.gloom * 48
    const tear = live * Math.max(r.shake, r.loud)
    const face = paintFace(SPEC, r, v, t, live)
    const ink = (name: string) => ({ ...face[name], stroke: glow })
    return {
      ...face,
      screen: { fill: tint(BACK) },
      ink: { fill: glow },
      lidL: ink('lidL'),
      lidR: ink('lidR'),
      lip: ink('lip'),
      // The picture tears when he shouts.
      picture: { transform: `translate(${n(tear * 7 * Math.sin(t * 61))} 0) skewX(${n(tear * 5 * Math.sin(t * 37))})` },
      band: { transform: `translate(0 ${n(((t * (28 + 90 * tear)) % 190) - 20)})` },
      snow: { opacity: n(Math.max(r.gloom * 0.5, tear * 0.6)), transform: `translate(${n(live * ((t * 977) % 23))} ${n(live * ((t * 613) % 19))})` },
      antL: { transform: `rotate(${n(-droop + lag * 1.4 - r.rage * 10 + live * r.laugh * 8 * Math.sin(t * 23))} 186 62)` },
      antR: { transform: `rotate(${n(droop + lag * 1.4 + r.rage * 10 + live * r.laugh * 8 * Math.sin(t * 19))} 214 62)` },
      bolt: { opacity: n(Math.max(0, mad) * (Math.sin(t * 31) > -0.2 ? 1 : 0.1)) },
      flush: { opacity: '0' },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <linearGradient id={id('case')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb352" />
            <stop offset="1" stopColor="#e0602b" />
          </linearGradient>
          <linearGradient id={id('suit')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a3a78" />
            <stop offset="1" stopColor="#231a44" />
          </linearGradient>
          <pattern id={id('lines')} width="8" height="6" patternUnits="userSpaceOnUse">
            <rect width="8" height="2.4" fill="#000" opacity=".2" />
          </pattern>
          <pattern id={id('snow')} width="26" height="22" patternUnits="userSpaceOnUse">
            <path d="M2 3h6M15 2h3M22 8h4M5 11h3M12 9h7M1 18h4M10 17h3M18 16h6M14 21h5" stroke="#fff" strokeWidth="2.4" />
          </pattern>
          <clipPath id={id('screen')}>
            <path d={SCREEN} />
          </clipPath>
          <Clips {...p} />
        </defs>
        <Room {...p} wall="#3a2a78" floor="#0d0a24" glows={['#ff4fa0', '#ffb347']}>
          {/* A test card on the wall. */}
          {['#f4f4f4', '#ffe14d', '#3fe0e8', '#4fe07a', '#ff5fd0', '#ff4f5a', '#4f6bff'].map((c, i) => (
            <g key={c} fill={c} opacity=".5">
              <rect x={-176 + i * 18} y="36" width="18" height="110" />
              <rect x={450 + i * 18} y="36" width="18" height="110" />
            </g>
          ))}
        </Room>
        <g data-part="who">
          <g data-part="body">
            <path d="M58 400C62 326 112 300 166 288H234C288 300 338 326 342 400Z" fill={url('suit')} stroke={LINE} strokeWidth="5.5" />
            <path d="M160 286L200 366L240 286Z" fill="#fff" stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
            <rect x="180" y="250" width="40" height="46" rx="6" fill="#8b93a8" stroke={LINE} strokeWidth="5" />
            <path d="M180 266h40M180 280h40" stroke={LINE} strokeWidth="4" />
            <path d="M158 284L128 326L170 344L196 400M242 284L272 326L230 344L204 400" fill="#3a2c66" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            <path d="M200 312L168 294V332ZM200 312L232 294V332Z" fill="#ff4f7d" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            <circle cx="200" cy="313" r="9" fill="#ff4f7d" stroke={LINE} strokeWidth="4.5" />
          </g>
          <g data-part="head">
            {both((s) => (
              <g data-part={`ant${s}`} stroke={LINE} strokeLinecap="round">
                <path d={s === 'L' ? 'M186 62L142 2' : 'M214 62L262-4'} strokeWidth="11" />
                <path d={s === 'L' ? 'M186 62L142 2' : 'M214 62L262-4'} stroke="#d6dcec" strokeWidth="4.5" />
                <circle cx={s === 'L' ? 142 : 262} cy={s === 'L' ? 2 : -4} r="10" fill="#ff4f7d" strokeWidth="5" />
              </g>
            ))}
            <path data-part="bolt" d="M150-12L176 6L190-14L212 10L226-10L254 0" fill="none" stroke="#fff27a" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M160 66C160 46 240 46 240 66Z" fill="#8b93a8" stroke={LINE} strokeWidth="5" />
            <rect x="80" y="60" width="240" height="196" rx="30" fill={url('case')} stroke={LINE} strokeWidth="5.5" />
            <path d="M98 84C102 74 112 70 124 70H200" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="7" strokeLinecap="round" />
            <path d={SCREEN} fill="#15101f" stroke={LINE} strokeWidth="13" />
            <path data-part="screen" d={SCREEN} />
            <g clipPath={url('screen')}>
              <g data-part="picture">
                <g data-part="features">
                  {both((s) => (
                    <>
                      <g clipPath={url(`eye${s}`)}>
                        <rect data-part="ink" x="60" y="40" width="280" height="200" />
                        {/* A cut in the glow, so he can look somewhere. */}
                        <g data-part={`iris${s}`}>
                          <rect x="-9" y="-13" width="18" height="26" rx="8" fill="#0b1c24" />
                          <rect x="-6" y="-10" width="7" height="8" rx="3" fill="#fff" />
                        </g>
                      </g>
                      <path data-part={`lid${s}`} fill="none" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  ))}
                  <path data-part="mouth" fill="#12060f" fillOpacity=".72" />
                  <g clipPath={url('mouth')}>
                    <ellipse data-part="tongue" fill="#ff5f86" />
                    <path data-part="teethLow" fill="#fff" />
                    <path data-part="teeth" fill="#fff" />
                    <path data-part="grit" fill="none" stroke="#12060f" strokeWidth="3" />
                  </g>
                  <path data-part="lip" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
              <rect data-part="snow" x="60" y="40" width="300" height="220" fill={url('snow')} />
              <rect data-part="band" x="80" y="60" width="240" height="22" fill="#fff" opacity=".1" />
              <rect x="80" y="60" width="240" height="180" fill={url('lines')} />
              <path d="M112 118C112 96 124 90 150 88L196 86L132 214C114 208 112 196 112 180Z" fill="#fff" opacity=".12" />
            </g>
            <g stroke={LINE} strokeWidth="4.5">
              <circle cx="284" cy="238" r="8" fill="#fff3d6" />
              <circle cx="258" cy="238" r="8" fill="#fff3d6" />
            </g>
            <path d="M112 236h70M112 243h70" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
            <Marks ear={122} chin={220} />
          </g>
          <Sparks at={[[44, 60, 1.6], [356, 90, 1.8], [354, 226, 1.1]]} />
        </g>
      </>
    )
  },
}

const SCREEN = 'M126 80C170 75 230 75 274 80C292 82 298 90 300 106C303 134 303 170 300 198C298 214 292 221 274 223C230 228 170 228 126 223C108 221 102 214 100 198C97 170 97 134 100 106C102 90 108 82 126 80Z'
