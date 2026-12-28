// The whole lid lifts. Two loose catches for teeth, a tape measure for a tongue.
import { clamp, n, n2, paintFace, swing, type Spec } from '../kit'
import { Brows, Clips, Eye, Marks, Room, Sparks, both, type Character } from '../parts'

const LINE = '#291b2c'
const SPEC: Spec = {
  eyes: {
    L: { x: 152, y: 159, w: 28, h: 28, look: 12 },
    R: { x: 248, y: 159, w: 28, h: 28, look: 12 },
  },
  brow: { inner: 15, outer: 73, y: 124, lift: 17, arch: 10 },
  turn: 17,
  nod: 8,
  top: 82,
  chin: 220,
  ear: [143, 169],
}

export const toolbox: Character = {
  id: 'bcherny',
  name: 'Toolbox',
  paint(r, v, t, live) {
    const lag = swing(v)
    const gap = clamp((r.open - 0.06) * 0.85 + r.drop * 0.25, 0, 1)
    // Both edges of the seam bend into a grin. The bottom bows further as the jaw drops.
    const bend = 8 + r.smile * 39 - r.frown * 20 - r.furrow * 26 - r.rage * 6
    const top = `M52 217Q200 ${n(217 + bend)} 348 217`
    const cover = `${top}V119Q348 99 326 99H74Q52 99 52 119Z`
    const jaw = 217 + gap * 10
    const low = `M57 ${n(jaw)}Q200 ${n(jaw + bend + gap * 34)} 343 ${n(jaw)}`
    const loose = live * (gap * 12 + r.shake * 15)
    const out = clamp((gap - 0.24) * 6, 0, 1)
    const tape = clamp(0.42 + gap * 0.3 + r.laugh * 0.42, 0.3, 1)
    return {
      ...paintFace(SPEC, r, v, t, live),
      lid: { transform: `translate(0 ${n(-gap * 43)}) rotate(${n(gap * (r.shiftX * 5 - 2))} 200 210)` },
      cover: { d: cover },
      rim: { d: top },
      heat: { d: cover, opacity: n2(r.rage * 0.75) },
      tray: { d: `${low}V292Q343 313 322 313H78Q57 313 57 292Z` },
      lip: { d: low },
      hingeL: { transform: `translate(91 ${n(216 + bend * 0.23)}) rotate(${n(lag + loose * Math.sin(t * 21))})` },
      hingeR: { transform: `translate(309 ${n(216 + bend * 0.23)}) rotate(${n(lag + loose * Math.cos(t * 18))})` },
      tongue: {
        transform: `translate(${n(201 + r.shiftX * 30)} ${n(jaw + bend * 0.5 + gap * 17)}) ` +
          `rotate(${n(-14 + lag + loose * Math.sin(t * 12) * 0.4)}) scale(${n2(out)} ${n2(out * tape)})`,
      },
      brows: { transform: `translate(0 ${n(35 * r.fly)})` },
      tools: { transform: `translate(0 ${n(-26 * gap)})` },
      wrench: { transform: `rotate(${n(-29 + lag - 13 * r.gloom + 17 * r.fly)} 127 127)` },
      driver: { transform: `rotate(${n(27 + lag + 14 * r.gloom + loose * Math.sin(t * 17))} 273 127)` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    const steel = url('steel')
    return (
      <>
        <defs>
          <Clips {...p} />
          <linearGradient id={id('steel')} x1="0" y1="0" x2=".45" y2="1">
            <stop stopColor="#f7fcff" />
            <stop offset="1" stopColor="#8a96b1" />
          </linearGradient>
          <linearGradient id={id('red')} x2="0" y2="1">
            <stop stopColor="#ff795b" />
            <stop offset="1" stopColor="#e83249" />
          </linearGradient>
        </defs>
        <Room {...p} wall="#873654" floor="#271a3c" glows={['#ffac64', '#849eff']} />
        <g data-part="who" strokeLinejoin="round" strokeLinecap="round">
          <g data-part="head">
            <g stroke={LINE} strokeWidth="5.5">
              <g data-part="tools">
                <g data-part="wrench">
                  <path d="M114 146V64Q79 41 111 6V35L127 43L143 35V6Q175 41 140 64V146Z" fill={steel} />
                  <path d="M127 73V126" stroke="#667793" strokeWidth="8" />
                </g>
                <g data-part="driver">
                  <rect x="265" y="80" width="16" height="69" fill={steel} />
                  <rect x="252" y="12" width="42" height="76" rx="19" fill="#ffb330" />
                  <path d="M265 30V60" stroke="#ffe989" strokeWidth="8" />
                  <path d="M282 30V60" stroke="#ce6628" strokeWidth="7" />
                  <rect x="249" y="78" width="48" height="13" rx="6" fill="#ffb330" />
                </g>
              </g>
              <rect x="60" y="141" width="280" height="146" rx="16" fill="#53152b" />
              <path data-part="tray" fill="#c42840" />
              <path data-part="lip" transform="translate(0 9)" fill="none" stroke="#ff655c" strokeWidth="7" />
              <path d="M113 298H287" stroke="#921e38" strokeWidth="10" />
              {both((s) => (
                <g transform={s === 'L' ? undefined : 'translate(400 0) scale(-1 1)'}>
                  <path d="M56 277H82L98 293V315H72Q55 315 55 300Z" fill={steel} />
                  <circle cx="75" cy="296" r="5.5" fill="#606b86" strokeWidth="3" />
                  <rect x="76" y="236" width="30" height="26" rx="6" fill={steel} />
                  <path d="M85 247H97" />
                </g>
              ))}
              <path d="M277 271L287 263M269 285L302 262" stroke="#f38d7f" strokeWidth="4" />
              <g data-part="lid">
                <path d="M144 103V61Q144 42 163 42H237Q256 42 256 61V103" fill="none" strokeWidth="25" />
                <path d="M144 103V61Q144 42 163 42H237Q256 42 256 61V103" fill="none" stroke="#9ca6bb"
                  strokeWidth="14" />
                <rect x="153" y="26" width="94" height="31" rx="12" fill="#48415a" />
                <path d="M173 36H205" stroke="#827c91" />
                <path d="M201 25L213 59H230L218 25Z" fill="#e3b37c" strokeWidth="4" />
                <path d="M54 111L79 78Q85 69 101 69H299Q315 69 321 78L346 111Z" fill="#ff9870" />
                <path d="M98 81H172M190 81H201" stroke="#ffd5a5" strokeWidth="7" />
                <path data-part="cover" fill={url('red')} />
                <path data-part="heat" fill="#ff3266" stroke="none" />
                <path data-part="rim" transform="translate(0 -8)" fill="none" stroke="#a71d3e" strokeWidth="6" />
                <path d="M64 140V125Q64 111 77 111H98" stroke="#ffbaa0" strokeWidth="7" fill="none" />
                <path d="M319 123L303 136L324 131L331 143L333 128Z" fill="#8c3247" stroke="none" />
                <path d="M320 154L330 146M78 165L68 174" stroke="#ffa493" strokeWidth="4" />
                {both((s) => (
                  <g data-part={`hinge${s}`}>
                    <rect x="-16" y="-23" width="32" height="49" rx="6" fill={steel} />
                    <path d="M-11 12H11" stroke="#fff" strokeWidth="5" />
                    <rect x="-20" y="-21" width="40" height="16" rx="6" fill={steel} strokeWidth="4" />
                  </g>
                ))}
              </g>
            </g>
            <g data-part="lid">
              <g data-part="features">
                <g data-part="blush" fill="#ffb49f">
                  <ellipse cx="129" cy="197" rx="15" ry="8" />
                  <ellipse cx="271" cy="197" rx="15" ry="8" />
                </g>
                {both((s) => (
                  <Eye {...p} side={s} line={LINE} lid={7} low={4}>
                    <path d="M-14 0L-7-14H7L14 0L7 14H-7Z" fill={LINE} />
                    <circle cx="-4" cy="-5" r="4.5" fill="white" />
                  </Eye>
                ))}
                <g data-part="brows"><Brows color={LINE} width={12} /></g>
              </g>
              <Marks ear={135} chin={216} />
            </g>
            <g data-part="tongue" stroke={LINE} strokeWidth="5">
              <path d="M-24 64V-1Q-23-25 0-25Q24-25 24-1V64Z" fill="#ffcf42" />
              <path d="M-23 8h17M-23 22h9M-23 36h17M-23 50h9" />
              <rect x="-27" y="57" width="54" height="14" rx="4" fill={steel} />
            </g>
          </g>
          <Sparks at={[[41, 70, 1.6], [355, 87, 1.8], [362, 250, 1.2]]} />
        </g>
      </>
    )
  },
}
