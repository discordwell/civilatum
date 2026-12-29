import type { Wear } from '../wear'
import { cuff, WHITE, PINK } from './glove'
import { ease, ramp, shape, spot, stroke, wash, type Pen } from './paint'
import { drop } from './sweat'

const SPOTS = [
  [-0.31, -0.139], [-0.14, -0.184], [0.03, -0.195], [0.21, -0.2], [-0.23, -0.004],
  [-0.33, 0.119], [-0.153, 0.16], [0.064, 0.148], [0.192, 0.112], [-0.27, 0.296], [0.025, 0.323],
]

function hanky(c: Pen, drag: number, twist: number): void {
  c.save()
  c.scale(1 - twist * 0.45, 1 + twist * 0.2)
  const p = new Path2D('M-.14 -.27 Q-.35 -.37 -.395 -.17 Q-.49 .045 -.296 .224 ' +
    `Q${drag - 0.26} .32 ${drag - 0.43} .44 Q${drag - 0.23} .36 ${drag - 0.04} .495 ` +
    `Q${drag + 0.03} .417 ${drag + 0.17} .42 Q.015 .31 .189 .177 ` +
    'C.455 -.038 .383 -.41 .17 -.312 Q.054 -.369 -.14 -.27Z')
  shape(c, p, wash(c, -0.34, 0.5, '#fffce4', '#ffdcab', '#ffa37d', '#fff0be'), 0.053)
  c.save()
  c.clip(p)
  for (const [x, y] of SPOTS) spot(c, x + drag * ease(y, 0.12, 0.4), y, 0.052, 0.047, '#ee205e')
  shape(c, `M-.158 .079 Q-.24 .249 ${drag - 0.12} .401 Q-.133 .29 -.04 .135Z`, '#a5285075', 0)
  stroke(c, 'M-.22 .069 Q-.235 -.12 -.088 -.167 M.085 -.204 L-.045 -.073', 0.026, '#a33346')
  c.restore()
  c.restore()
}

function grip(c: Pen, squeeze: number): void {
  c.save()
  c.translate(0.195, 0.005)
  c.scale(-1, 1 - squeeze * 0.18)
  cuff(c)
  shape(c, 'M-.226 -.118 Q-.11 -.234 .036 -.195 Q.237 -.169 .208 .078 Q.214 .236 -.015 .203 ' +
    'Q-.209 .194 -.226 .118Z', WHITE, 0.052)
  shape(c, 'M-.191 .09 Q-.103 .169 .091 .112 L.094 .163 Q-.132 .207 -.191 .09', PINK, 0)
  for (let i = 0; i < 3; i++) {
    const finger = new Path2D()
    finger.roundRect(-0.126 + i * 0.11, -0.235 + 0.01 * (i - 1) ** 2, 0.138, 0.226, 0.066)
    shape(c, finger, WHITE, 0.04)
  }
  c.rotate(-squeeze * 0.34)
  shape(c, 'M-.032 .124 Q.165 .24 .284 .049 C.361 -.109 .16 -.148 .116 -.05 Q.073 -.008 .047 -.012',
    WHITE, 0.048)
  c.restore()
}

export const wipe: Wear['wipe'] = (c, { k }) => {
  if (k <= 0 || k >= 1) return
  c.save()
  c.lineCap = c.lineJoin = 'round'
  // Two fast arcs across the brow. He gives the cloth one last squeeze off to the right.
  const enter = ease(k, 0, 0.125)
  const leave = ease(k, 0.875, 1)
  const pass = ramp(k, 0.125, 0.65) * Math.PI * 2
  const wring = ease(k, 0.625, 0.745)
  const twist = ease(k, 0.704, 0.78) - ease(k, 0.812, 0.9)
  const drag = 0.22 * Math.sin(pass) - 0.19 * twist
  const away = 1 - enter + leave
  const x = 0.671 * Math.cos(pass) + 3.52 * away + 0.28 * wring
  const y = -0.77 + 0.212 * Math.cos(pass) ** 2 + 0.51 * wring + 0.38 * away
  c.translate(x, y)
  const squash = 0.16 * Math.sin(pass) ** 2
  const size = 1 - ease(away, 0.63, 1)
  c.scale(size * (1 + squash), size * (1 - squash))
  c.rotate(0.26 * Math.cos(pass) - drag + twist * 0.52 - wring * 0.44)
  hanky(c, drag, twist)
  grip(c, twist)
  c.restore()
  for (let i = 0; i < 3; i++) {
    const age = ramp(k, 0.736 + 0.029 * i, 0.927 + 0.029 * i)
    drop(c, 0.827 + (i - 0.63) * 0.38 * age, 0.39 + 1.11 * age * age, 0.089 * Math.sin(age * Math.PI), 0, 2.4)
  }
}
