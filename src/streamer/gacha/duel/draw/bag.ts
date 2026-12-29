import type { Wear } from '../wear'
import { shape, stroke, wash, type Pen } from './paint'

function tear(x: number, s: number): Path2D {
  const hole = new Path2D()
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18
    const r = 0.302 + ((i * 19 + s * 3 + 4) % 7) * 0.004
    hole.lineTo(x + r * Math.cos(a), -0.22 + r * Math.sin(a))
  }
  hole.closePath()
  return hole
}

const NOT_ME = 'M0 .265 L.02 .01 L.17 .254 L.18 .013 ' +
  'M.32 .006 C.184 .006 .2 .271 .294 .273 C.406 .277 .443 .003 .32 .006Z ' +
  'M.447 .021 L.64 .004 M.543 .018 L.549 .245 ' +
  'M.769 .242 L.791 -.015 L.913 .159 L.99 -.001 L1.022 .24 ' +
  'M1.211 0 L1.092 .012 L1.085 .242 L1.224 .227 M1.09 .124 L1.186 .103'
const STILL = 'M.187 .03 C.12 -.024 .01 .008 .02 .078 C.03 .148 .185 .118 .19 .196 C.19 .286 .05 .276 -.003 .216 ' +
  'M.26 .016 L.45 .001 M.352 .012 L.361 .25 M.529 .008 L.54 .247 M.64 .001 L.651 .243 L.79 .233 M.868 -.003 L.882 .236 L1.02 .224'

function marker(c: Pen, words: string, x: number, y: number, turn: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  stroke(c, words, 0.049, '#481e2a')
  c.restore()
}

function alibi(c: Pen): void {
  marker(c, NOT_ME, -0.59, -0.944, 0.059)
  marker(c, 'M.79 .325 L1.274 .268', -0.59, -0.944, 0.059)
}

// It is on the back as well, for whoever asks from there.
function alibiBehind(c: Pen): void {
  marker(c, STILL, -0.49, -0.86, -0.02)
  marker(c, NOT_ME, -0.6, -0.45, 0.03)
}

export const bag: Wear['bag'] = (c, { hop, behind }) => {
  c.save()
  c.lineJoin = c.lineCap = 'round'
  const top = -1.216 + Math.max(0, -hop) * 0.065
  const bottom = 'L.896 .148 L.842 .174 L.815 .118 L.697 .139 L.583 .076 L.495 .119 L.421 .104 ' +
    'L.338 .148 L.247 .129 L.138 .198 L.12 .15 L.028 .185 L-.046 .13 L-.21 .16 L-.28 .118 ' +
    'L-.41 .136 L-.426 .107 L-.525 .12 L-.62 .057 L-.715 .126 L-.78 .094 L-.93 .208 L-1.106 .135'
  const sheet = new Path2D(`M-1.034 ${top} L.823 -1.146 L1.057 -1.07 L1.094 .21 ${bottom} L-1.05 -.73Z`)
  const paper = new Path2D(sheet)
  const holes = behind ? [] : [tear(-0.33, -1), tear(0.33, 1)]
  for (const hole of holes) paper.addPath(hole)
  c.fillStyle = wash(c, top, 0.23, '#dfa469', '#ffd48d', '#e69a4d', '#bc6436')
  c.fill(paper, 'evenodd')
  c.save()
  c.clip(paper, 'evenodd')
  // A folded-over bottom and two wadded corners.
  shape(c, 'M.82 -1.18 L1.12 -1.07 L1.16 .27 L.899 .159 L.831 -.513Z', '#ae5e35', 0)
  shape(c, 'M.82 -1.16 L1.039 -1.067 L.959 -.72Z M1.077 -.924 L.981 -.635 L1.087 -.42Z',
    '#efab64', 0)
  stroke(c, 'M.84 -1.11 L.966 -.706 L.962 -.104 L1.076 .163 M.961 -.705 L1.066 -1.006', 0.032, '#823d31')
  stroke(c, 'M.819 -1.12 L.834 -.56 L.894 .134', 0.026, '#ffcb82')
  shape(c, 'M-1.078 -1.204 L-.546 -1.184 L-.946 -1.074 L-.823 -.594 L-.782 -.202 L-.861 .193 L-1.166 .17Z',
    '#bc773f', 0)
  shape(c, 'M-1.101 -.76 L-.86 -.55 L-1.075 -.275Z M-.85 -.47 L-1.092 .105 L-.874 -.102Z', '#ffbb67', 0)
  stroke(c, 'M-.971 -1.112 L.752 -1.06 L.82 -1.124 M-.669 -1.095 L-.831 -.901 L-.984 -1.094', 0.026, '#ab623c')
  stroke(c, 'M-.738 -1.056 L.48 -1.013 M-.81 -.83 L-.758 -.54', 0.026, '#ffe4a8')
  if (behind) alibiBehind(c)
  else {
    shape(c, 'M-.538 -.463 L-.711 -.694 L-.628 -.413 L-.765 -.343 L-.59 -.335Z ' +
      'M.58 -.359 L.786 -.488 L.669 -.319 L.824 -.173 L.595 -.236Z M-.051 -.391 L0 -.566 L.033 -.21Z',
      '#a54e32', 0)
    alibi(c)
  }
  for (const hole of holes) {
    stroke(c, hole, 0.109, '#ffda94')
    stroke(c, hole, 0.066, '#562135')
  }
  c.restore()
  stroke(c, sheet, 0.061)
  c.restore()
}
