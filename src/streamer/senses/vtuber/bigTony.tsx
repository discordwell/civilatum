// Big Tony: a pigeon with a flat cap, a gold chain and opinions. The beak does the talking, and the feathers stand up
// when he is crossed.
import { clamp, n, n2, paintFace, swing, type Spec } from './kit'
import { Brows, Clips, Eye, Marks, Room, Sparks, both, type Character } from './parts'

const LINE = '#1b1a2e'
const SPEC: Spec = {
  eyes: {
    L: { x: 158, y: 130, w: 28, h: 28, look: 7 },
    R: { x: 242, y: 130, w: 28, h: 28, look: 7 },
  },
  brow: { inner: 13, outer: 62, y: 98, lift: 14, arch: 6 },
  turn: 20,
  nod: 13,
  top: 60,
  chin: 262,
  ear: [92, 130],
}

export const bigTony: Character = {
  id: 'bigTony',
  name: 'Big Tony',
  paint(r, v, t, live) {
    const lag = swing(v)
    const gape = clamp(r.open * 0.8 + r.drop * 0.3, 0, 1.1)
    const up = gape * 16 + r.rage * 6
    const low = gape * 58
    // The beak's corners do the smiling.
    const corner = 172 - r.smile * 15 + r.frown * 12 + r.rage * 9
    const w = 38 + r.smile * 12 + r.rage * 6 - r.pucker * 12
    const [l, rr] = [200 - w + r.shiftX * 8, 200 + w + r.shiftX * 8]
    // A pigeon nods with every word it says.
    const peck = live * r.open * 9 * Math.abs(Math.sin(t * 9))
    const face = paintFace(SPEC, r, v, t, live)
    const puff = r.rage * 0.18 + r.laugh * 0.06 + r.fly * 0.14 - r.gloom * 0.05
    return {
      ...face,
      bob: { transform: `translate(${n(peck * 0.4)} ${n(peck)})` },
      fluff: { transform: `translate(200 150) scale(${n2(0.93 + puff)}) translate(-200 -150)` },
      gullet: { d: `M${n(l)} ${n(corner)}Q200 ${n(150 - up)} ${n(rr)} ${n(corner)}Q${n(200 + w * 0.7)} ${n(corner + low)} 200 ${n(186 + low)}Q${n(200 - w * 0.7)} ${n(corner + low)} ${n(l)} ${n(corner)}Z` },
      tongue: { cx: '200', cy: n(184 + low * 0.72), rx: n(12 + gape * 9), ry: n(4 + gape * 13), opacity: gape > 0.12 ? '1' : '0' },
      upper: { d: `M${n(l)} ${n(corner)}C${n(l + 10)} ${n(138 - up)} ${n(rr - 10)} ${n(138 - up)} ${n(rr)} ${n(corner)}C${n(226)} ${n(170 - up)} ${n(214)} ${n(188 - up * 0.6)} 200 ${n(198 - up * 0.7)}C186 ${n(188 - up * 0.6)} 174 ${n(170 - up)} ${n(l)} ${n(corner)}Z` },
      lower: { d: `M${n(l)} ${n(corner)}Q${n(200 - w * 0.4)} ${n(corner + 6 + low * 0.92)} 200 ${n(182 + low)}Q${n(200 + w * 0.4)} ${n(corner + 6 + low * 0.92)} ${n(rr)} ${n(corner)}Q${n(200 + w * 0.8)} ${n(corner + 18 + low * 1.05)} 200 ${n(204 + low * 1.06)}Q${n(200 - w * 0.8)} ${n(corner + 18 + low * 1.05)} ${n(l)} ${n(corner)}Z` },
      cere: { transform: `translate(0 ${n(-up)})` },
      cap: { transform: `translate(0 ${n(-r.fly * 40 - r.laugh * 6 + r.gloom * 12)}) rotate(${n(lag * 0.6 + r.gloom * 6)} 200 70)` },
      chain: { transform: `rotate(${n(lag * 0.8)} 200 230)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <linearGradient id={id('head')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a5aec6" />
            <stop offset="1" stopColor="#6b7492" />
          </linearGradient>
          <linearGradient id={id('neck')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6b7492" />
            <stop offset=".25" stopColor="#1fae8e" />
            <stop offset=".6" stopColor="#7a4fd6" />
            <stop offset="1" stopColor="#5b6385" />
          </linearGradient>
          <linearGradient id={id('gold')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffec9e" />
            <stop offset="1" stopColor="#e09a1f" />
          </linearGradient>
          <linearGradient id={id('beak')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc06b" />
            <stop offset="1" stopColor="#ea8430" />
          </linearGradient>
          <linearGradient id={id('cap')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7d6149" />
            <stop offset="1" stopColor="#4d3828" />
          </linearGradient>
          <linearGradient id={id('jacket')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c22b4a" />
            <stop offset="1" stopColor="#6f1230" />
          </linearGradient>
          <clipPath id={id('gulletClip')}>
            <path data-part="gullet" />
          </clipPath>
          <clipPath id={id('skull')}>
            <path d={HEAD} />
          </clipPath>
          <Clips {...p} />
        </defs>
        <Room {...p} wall="#c65a4e" floor="#2b1648" glows={['#ffb35c', '#8a5cff']}>
          {/* The rooftops he runs. */}
          <path d="M-420 400V170H-330V110H-240V190H-170V80H-90V210H-30V150H40V400ZM360 400V170H430V90H510V200H570V130H660V60H740V400Z" fill="#241340" fillOpacity=".85" />
          <path d="M-310 134h16M-280 134h16M-310 162h16M-150 104h14M-122 104h14M-150 132h14M-122 160h14M-10 172h12M450 114h14M478 114h14M450 142h14M590 154h16M620 154h16M620 182h16" stroke="#ffd98a" strokeWidth="11" />
        </Room>
        <g data-part="who">
          <g data-part="body">
            <path d="M52 400C58 322 100 292 146 276H254C300 292 342 322 348 400Z" fill={url('jacket')} stroke={LINE} strokeWidth="5.5" />
            <path d="M88 400C92 350 98 326 114 306M312 400C308 350 302 326 286 306" fill="none" stroke="#fff" strokeWidth="6" />
            <path d="M136 150C132 216 108 252 112 288C142 326 170 350 200 392C230 350 258 326 288 288C292 252 268 216 264 150Z" fill={url('neck')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            <path d="M146 246q12 10 24 0M176 252q12 10 24 0M206 252q12 10 24 0M234 246q10 9 20 0M160 270q12 10 24 0M190 276q12 10 24 0M220 270q12 10 22 0" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
            <g data-part="chain">
              <path d="M118 270C140 326 176 340 200 340C224 340 260 326 282 270" fill="none" stroke={LINE} strokeWidth="15" strokeLinecap="round" />
              <path d="M118 270C140 326 176 340 200 340C224 340 260 326 282 270" fill="none" stroke={url('gold')} strokeWidth="9" strokeDasharray="13 4" strokeLinecap="round" />
              {/* The medallion is a slice of bread. */}
              <path d="M178 344C170 336 176 324 200 324C224 324 230 336 222 344V368H178Z" fill={url('gold')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
            </g>
            <path d="M118 290L110 318L150 358L184 396L104 400L88 320ZM282 290L290 318L250 358L216 396L296 400L312 320Z" fill={url('jacket')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
          </g>
          <g data-part="head">
            <g data-part="bob">
              <path data-part="fluff" d={FLUFF} fill="#7f88a6" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
              <path d={HEAD} fill={url('head')} stroke={LINE} strokeWidth="5" />
              <g clipPath={url('skull')}>
                <rect data-part="flush" x="90" width="220" fill="#f0283f" />
                <path d="M122 96C130 78 146 66 164 62" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="9" strokeLinecap="round" />
              </g>
              <g data-part="features">
                <g data-part="blush" fill="#ff7a9a">
                  <ellipse cx="136" cy="176" rx="14" ry="8" />
                  <ellipse cx="264" cy="176" rx="14" ry="8" />
                </g>
                {both((s) => (
                  <Eye {...p} side={s} line={LINE} lid={7.5} low={5} white="#ff9d2e">
                    <circle r="28" fill="#ff9d2e" />
                    <circle r="20" fill="#ffcf4a" />
                    <circle r="11" fill="#120b14" />
                    <circle cx="-5" cy="-5" r="4.4" fill="#fff" />
                  </Eye>
                ))}
                <path data-part="gullet" fill="#6b1230" stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
                <g clipPath={url('gulletClip')}>
                  <ellipse data-part="tongue" fill="#ff7088" />
                </g>
                <path data-part="lower" fill={url('beak')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
                <path data-part="upper" fill={url('beak')} stroke={LINE} strokeWidth="5" strokeLinejoin="round" />
                <g data-part="cere">
                  <path d="M170 152C168 136 186 130 200 140C214 130 232 136 230 152C220 160 208 156 200 150C192 156 180 160 170 152Z" fill="#f3f1fa" stroke={LINE} strokeWidth="4.5" strokeLinejoin="round" />
                  <path d="M184 149h5M211 149h5" stroke={LINE} strokeWidth="5" strokeLinecap="round" />
                </g>
              </g>
              <g data-part="cap">
                <path d="M106 90C98 44 146 18 206 20C262 22 304 48 296 90C250 74 152 74 106 90Z" fill={url('cap')} stroke={LINE} strokeWidth="5.5" strokeLinejoin="round" />
                <path d="M130 42L150 74M168 26L180 70M206 21V68M244 27L232 70M276 44L256 74M112 66C160 48 240 48 292 66" fill="none" stroke="#c9a57e" strokeOpacity=".55" strokeWidth="3.5" />
                <path d="M100 90C150 70 252 70 302 90C300 108 268 104 200 102C132 104 102 108 100 90Z" fill="#3a2a1e" stroke={LINE} strokeWidth="5.5" strokeLinejoin="round" />
                <circle cx="206" cy="20" r="7" fill="#7d6149" stroke={LINE} strokeWidth="4.5" />
              </g>
              <g data-part="features">
                <Brows color={LINE} width={13} />
              </g>
              <Marks ear={92} chin={226} />
            </g>
          </g>
          <Sparks at={[[60, 80, 1.5], [346, 110, 1.8], [44, 200, 1.1]]} />
        </g>
      </>
    )
  },
}

const HEAD = 'M112 134C108 78 150 54 200 54C250 54 292 78 288 134C290 176 268 214 200 218C132 214 110 176 112 134Z'
const FLUFF = (() => {
  const pts: string[] = []
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2
    const r = i % 2 ? 96 : 116
    pts.push(`${Math.round(200 + Math.cos(a) * r)} ${Math.round(146 + Math.sin(a) * r * 0.94)}`)
  }
  return `M${pts.join('L')}Z`
})()
