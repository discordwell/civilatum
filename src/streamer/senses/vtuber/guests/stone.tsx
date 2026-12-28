// A standing stone. With every big syllable the little bird loses its footing.
import { clamp, n, n2, paintFace, type Spec } from '../kit'
import { Brows, Clips, Eye, Marks, Mouth, Room, Sparks, both, type Character } from '../parts'

const LINE = '#1b1b35'
const SPEC: Spec = {
  eyes: {
    L: { x: 154, y: 131, w: 28, h: 26, look: 10, box: 2.6 },
    R: { x: 246, y: 131, w: 28, h: 26, look: 10, box: 2.6 },
  },
  brow: { inner: 19, outer: 71, y: 97, lift: 16, arch: 5 },
  mouth: { x: 200, y: 188, w: 43, gap: 44, teeth: 8 },
  turn: 14,
  nod: 10,
  top: 30,
  chin: 312,
  ear: [118, 153],
}
const ROCK = 'M74 294L98 114L92 96L113 50L167 25L262 38L296 67L310 176L299 202L313 208L327 316L113 330Z'
const GLYPHS = [
  'M200 50L218 66L200 82L182 66ZM200 82V93',
  'M135 252L151 269L167 252M151 269V289M132 279H151',
  'M200 243L218 264L200 285L182 264ZM200 266V297',
  'M233 266L249 250L265 266H249V288L268 278',
].join('')

export const stone: Character = {
  id: 'roon',
  name: 'Standing stone',
  paint(r, v, t, live) {
    const shine = clamp((r.open - 0.17) * 2.7 + r.drop * 0.25, 0, 1)
    const hop = live * (clamp(r.drop, 0, 1) * 16 + r.rage * 9 + r.fly * 11)
    const flap = live * (r.rage + r.drop) * (24 + Math.sin(t * 28) * 14)
    return {
      ...paintFace(SPEC, r, v, t, live),
      brows: { transform: `translate(200 ${n(r.fly * 57)}) scale(${n2(1 - r.fly * 0.26)} 1) translate(-200 0)` },
      light: { opacity: n2(shine) },
      bird: { transform: `translate(0 ${n(5 * r.gloom - hop)}) rotate(${n(r.gloom * 21 - hop * 0.6)} 146 26)` },
      wing: { transform: `rotate(${n(flap)} 141 11)` },
      bead: { transform: `scale(1 ${n2(Math.max(0.15, r.eyeL))})` },
    }
  },
  Drawing(p) {
    const { id, url } = p
    return (
      <>
        <defs>
          <Clips {...p} />
          <clipPath id={id('ground')}><rect x="-100" y="-160" width="600" height="482" /></clipPath>
          <clipPath id={id('rock')}><path d={ROCK} /></clipPath>
          <linearGradient id={id('granite')} x2="0" y2="1">
            <stop stopColor="#a1afd2" />
            <stop offset="1" stopColor="#656ba0" />
          </linearGradient>
          <linearGradient id={id('moss')} x2="0" y2="1">
            <stop stopColor="#c9ed68" />
            <stop offset="1" stopColor="#61b955" />
          </linearGradient>
        </defs>
        <Room {...p} wall="#274d70" floor="#0b112c" glows={['#9417ec', '#61ffc6']} />
        <g data-part="who" strokeLinejoin="round" strokeLinecap="round">
          <g clipPath={url('ground')}>
            <g data-part="head">
              <path d={ROCK} fill={url('granite')} />
              <g clipPath={url('rock')}>
                <path d="M98 123L115 109L115 82L161 46L262 38L162 11L74 71Z" fill="#d3def5" />
                <path d="M256 40L277 84L270 100L288 197L277 237L302 285L240 311L90 292L99 353H347L311 37Z"
                  fill="#464b7a" />
                <path d="M111 133L98 273L81 294M124 83L146 64" fill="none" stroke="#c8d3f4" strokeWidth="7" />
                <path d="M302 148L291 181L299 202L314 167M305 205L284 214L272 204L260 212L273 194L284 202Z"
                  fill={LINE} />
                <path d="M103 205L117 214L107 228L133 240L116 226L126 212Z" fill="#505782" />
                <rect data-part="flush" x="70" width="260" fill="#ff514d" />
              </g>
              <path d={ROCK} fill="none" stroke={LINE} strokeWidth="6" />
              <g fill="none" strokeWidth="8">
                <path d={GLYPHS} transform="translate(0 4)" stroke="#b0c2e5" />
                <path d={GLYPHS} stroke={LINE} />
                <g data-part="light">
                  <path d={GLYPHS} stroke="#65ff9a" strokeWidth="19" strokeOpacity=".35" />
                  <path d={GLYPHS} stroke="#44ffae" strokeWidth="11" />
                  <path d={GLYPHS} stroke="#f2ffb6" strokeWidth="6" />
                </g>
              </g>
              <path
                d="M105 65Q95 42 119 39Q124 22 144 28Q166 12 192 26L232 30Q248 15 263 31Q289 22 292 47
                   Q314 53 302 82Q293 95 283 78L280 64Q263 68 254 55Q238 65 226 46L168 39L136 54Q128 69 105 65Z"
                fill={url('moss')} stroke={LINE} strokeWidth="5"
              />
              <path d="M239 42Q246 32 255 39M270 39Q281 37 282 46" fill="none" stroke="#e7ff94" strokeWidth="6" />
              <g data-part="bird" stroke={LINE} strokeWidth="4.5">
                <path d="M138 19V31M153 20V29" />
                <path d="M161-1L181 6L159 12Z" fill="#ff8b30" />
                <path d="M130 2Q140-21 158-10C175-1 168 25 144 24Q122 24 114-3Z" fill="#ffdf51" />
                <path data-part="wing" d="M142 5Q130 10 117 5Q119 23 139 16" fill="#ffa83d" />
                <g transform="translate(155 2)">
                  <ellipse data-part="bead" rx="3.6" ry="5" fill={LINE} stroke="none" />
                </g>
              </g>
              <g data-part="features">
                <g data-part="blush" fill="#ff94ad">
                  <ellipse cx="131" cy="176" rx="16" ry="9" />
                  <ellipse cx="269" cy="176" rx="16" ry="9" />
                </g>
                {both((s) => (
                  <Eye side={s} {...p} line={LINE} lid={8} low={5} white="#afffe5">
                    <rect x="-11" y="-16" width="22" height="32" rx="8" fill={LINE} />
                    <circle cx="-4" cy="-7" r="4.5" fill="#fff" />
                  </Eye>
                ))}
                <g data-part="brows"><Brows color={LINE} width={12} /></g>
                <Mouth {...p} line={LINE} edge={6} dark="#372152" />
              </g>
              <Marks ear={118} chin={248} />
            </g>
          </g>
          <g data-part="body" stroke={LINE} strokeWidth="5">
            <path d="M75 331Q40 315 68 296Q55 268 87 272L103 250L105 285Q136 276 138 306L251 309
                     Q259 294 285 301Q298 275 318 283L341 266L335 295Q366 313 335 332Z" fill={url('moss')} />
            <path d="M62 332L76 303L114 289L132 303L161 315L168 333ZM260 333L277 313L306 304L329 333Z"
              fill="#878fc1" />
            <path d="M114 289L102 317L77 303M307 306L286 325L277 314" fill="#d3def5" stroke="none" />
            <path d="M114 330L130 302L158 314L166 330M280 330L305 306L325 330" fill="#464b7a" stroke="none" />
          </g>
          <Sparks at={[[51, 149, 1.5], [342, 55, 1.6], [351, 216, 1.1]]} />
        </g>
      </>
    )
  },
}
