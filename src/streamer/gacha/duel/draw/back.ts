import { INK } from '../../bigwinFace'
import type { Wear } from '../wear'
import { cuff, PINK, WHITE } from './glove'
import { ease, shape, spot, stroke, type Pen } from './paint'

// He forgot to take the sticker off. Its loose corner catches the air.
function price(c: Pen, t: number): void {
  c.save()
  c.translate(0.08, -0.21)
  c.rotate(-0.19)
  const curl = 0.19 + Math.sin(t * 5) * 0.02
  const p = new Path2D(`M-.394 -.29 H.393 Q.45 -.29 .45 -.23 V${0.29 - curl} L${0.45 - curl} .29 ` +
    'H-.395 Q-.45 .29 -.45 .235 V-.235 Q-.45 -.29 -.394 -.29Z')
  c.translate(0.02, 0.05)
  shape(c, p, '#a8314259', 0)
  c.translate(-0.02, -0.05)
  shape(c, p, '#fffbee', 0.04)
  c.save()
  c.clip(p)
  let x = -0.37
  c.fillStyle = INK
  for (const n of [3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 1, 4, 2, 2, 1, 3, 1, 1, 4, 1, 2]) {
    c.fillRect(x, 0.1, n * 0.012, 0.115)
    x += n * 0.012 + 0.011
  }
  c.restore()
  // Price in felt pen.
  c.save()
  c.translate(-0.23, -0.1)
  for (let i = 0; i < 2; i++) {
    stroke(c, 'M.074 0 a.078 .078 0 1 0 -.004 .008 Q.04 .15 -.063 .13', 0.063, '#e0214a')
    c.translate(0.219, 0)
  }
  stroke(c, 'M.096 -.023 C-.043 -.125 -.098 .145 .063 .103 M.065 -.076 L-.004 .15', 0.046, '#e0214a')
  c.restore()
  shape(c, `M.45 ${0.29 - curl} L${0.45 - curl} .29 Q.205 .082 .45 ${0.29 - curl}Z`, '#ffd29a', 0.033)
  c.restore()
}

// One thumb hooks over the other. The fingers on the near glove fold round the far one.
function clasp(c: Pen, s: number, t: number, loose: number): void {
  c.save()
  c.translate(s * (0.155 + loose * 0.12), 0.51 + s * Math.sin(t * 8) * 0.016 + loose * 0.07)
  c.scale(-s, 1)
  c.rotate(0.18 + 0.07 * Math.sin(t * 6 + s) - loose * 0.6)
  cuff(c)
  shape(c, 'M-.23 -.11 C-.17 -.26 .04 -.26 .19 -.18 C.42 -.1 .29 .23 .08 .23 Q-.2 .25 -.23 .1Z', WHITE)
  shape(c, 'M-.18 .1 Q-.03 .2 .12 .12 L.12 .19 Q-.12 .24 -.18 .1', PINK, 0)
  if (s > 0 || loose > 0.1) {
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(0.055, -0.12 + i * 0.126)
      c.rotate(0.18 * (i - 1))
      c.scale((i === 1 ? 1 : 0.85) * (s > 0 ? 1 : 0.4 + loose * 0.6), 1)
      const finger = 'M0 -.063 Q.36 -.12 .36 0 Q.36 .094 0 .068'
      shape(c, finger, WHITE, 0.042)
      c.restore()
    }
  }
  c.translate(0, -0.09)
  c.rotate(0.16 * Math.sin(t * 9 + s * 2) - 0.2 * loose)
  shape(c, 'M-.14 -.034 Q-.117 -.169 .096 -.185 C.26 -.208 .29 -.03 .13 -.021 L.037 .005', WHITE, 0.047)
  c.restore()
}

function point(c: Pen, crossed: boolean, extend: number): void {
  cuff(c)
  shape(c, 'M-.23 -.12 Q-.16 -.28 .09 -.25 Q.27 -.24 .25 .08 Q.25 .28 .03 .28 Q-.19 .28 -.23 .12Z', WHITE)
  shape(c, 'M-.18 .083 Q-.11 .15 .13 .15 L.086 .24 Q-.146 .27 -.18 .083', PINK, 0)
  // The middle finger slips behind the index. Leave daylight between the tips.
  c.save()
  c.translate(0.04, -0.06)
  const length = 0.42 + 0.58 * extend
  c.scale(length, 0.66 + 0.34 * extend)
  if (crossed) {
    shape(c, 'M-.02 -.18 Q.28 -.369 .86 .142 C.995 .26 .846 .416 .72 .31 Q.27 -.047 .1 .06', WHITE)
    stroke(c, 'M.59 .155 Q.71 .24 .81 .286', 0.04, PINK)
    shape(c, 'M.126 .03 Q.41 .017 .747 -.315 C.862 -.43 1.028 -.277 .9 -.146 Q.47 .265 .156 .26', WHITE)
    stroke(c, 'M.456 .114 Q.705 -.023 .858 -.181', 0.04, PINK)
  } else {
    shape(c, 'M-.05 -.183 C.24 -.2 .61 -.22 .8 -.175 C.945 -.144 .934 .047 .751 .047 L.109 .047', WHITE)
    stroke(c, 'M.25 .001 H.766', 0.04, PINK)
  }
  c.restore()
  const count = crossed ? 2 : 3
  for (let i = count - 1; i >= 0; i--) {
    c.save()
    c.translate(0.13 - i * 0.025, (crossed ? 0.144 : 0.035) + i * 0.106)
    c.rotate(0.12 * i)
    const finger = new Path2D()
    finger.roundRect(-0.065, -0.074, 0.245, 0.14, 0.067)
    shape(c, finger, WHITE, 0.042)
    c.restore()
  }
  shape(c, 'M-.185 -.05 C-.15 -.097 -.08 -.16 .043 -.17 C.208 -.202 .278 -.042 .149 -.005 L.025 .039',
    WHITE, 0.05)
}

export const sticker: Wear['sticker'] = (c, { t }) => {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  price(c, t)
  c.restore()
}

export const hands: Wear['hands'] = (c, { point: side, out, crossed, t }) => {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  const reach = side ? ease(out, 0.04, 0.86) : 0
  c.translate(Math.sin(t * 5) * 0.023 * (1 - reach), Math.sin(t * 6) * 0.025)
  spot(c, -side * reach * 0.22, 0.7, 0.37 - reach * 0.1, 0.105, '#bc373f4d')
  for (const s of [-1, 1]) {
    if (s !== side || reach < 0.17) clasp(c, s, t, reach)
    else {
      c.save()
      c.scale(s, 1)
      c.translate(0.155 + reach * 0.446, 0.51 - reach * 0.136 + Math.sin(reach * Math.PI) * 0.16)
      c.rotate(-0.13 + (1 - reach) * 0.75 - 0.12 * Math.sin(Math.PI * out))
      const size = 0.86 + 0.14 * reach + Math.sin(Math.PI * reach) * 0.12
      c.scale(size, size - 0.16 * Math.sin(Math.PI * reach))
      point(c, crossed, ease(out, 0.23, 0.68))
      c.restore()
    }
  }
  c.restore()
}
