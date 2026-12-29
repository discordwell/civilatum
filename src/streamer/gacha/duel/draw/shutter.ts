import { eye } from '../../bigwinFace'
import type { Shop } from '../wear'
import { closed } from './lettering'
import { enamel, foot, track, weather } from './metal'
import { ease, ramp, shape, spot, stroke, wash, type Pen } from './paint'

type State = Parameters<Shop['shutter']>[1]
const DENTS = [[150, 657], [832, 253], [694, 739], [200, 187], [851, 640]]
const EDGE = '#260e39'

// The jolt travels upwards, the dents stay put.
function seam(c: Pen, y: number, o: State, kick: number): void {
  const pull = y <= 240 ? (y + 60) * 0.4 : Math.min(0, (y - 420) / 5)
  const time = o.t - (840 - y) / 3900
  if (time > 0) y -= 11 * Math.sin(time * 45) * Math.exp(-13 * time)
  const p = new Path2D()
  p.moveTo(0, y)
  for (let x = 0; x <= 1000; x += 20) {
    let lift = o.peep * pull * Math.max(0, 1 - ((x - 500) / 240) ** 2)
    for (let i = 0; i < Math.min(o.kicks, DENTS.length); i++) {
      const [dx, dy] = DENTS[i]
      const d = 1 - ((x - dx) / 136) ** 2 - ((y - dy) / 104) ** 2
      if (d > 0) lift += d * d * 46 * Math.sign(dy - y) * (i === (o.kicks - 1) % DENTS.length ? kick : 1)
    }
    p.lineTo(x, y - lift)
  }
  c.save()
  if (y > 325 && y < 690) c.globalAlpha *= 0.47
  c.translate(0, -8)
  stroke(c, p, 15, '#210b3d46')
  c.translate(0, 16)
  stroke(c, p, 12, '#ffb4de4a')
  c.translate(0, -8)
  stroke(c, p, 7, '#270e36c7')
  c.translate(0, 5)
  stroke(c, p, 2, '#ffdaa58c')
  c.restore()
}

function dent(c: Pen, i: number, scale: number, since: number): void {
  const [x, y] = DENTS[i]
  c.save()
  c.translate(x, y)
  c.rotate([-0.25, 0.4, -0.09, 0.37, -0.27][i])
  c.scale(scale, scale * (i === 2 ? 0.71 : 0.84))
  // One mound of metal, with the old paint stretched and cracked on the creases.
  const g = c.createRadialGradient(-22, -22, 0, 0, 0, 106)
  g.addColorStop(0, '#ffbbce')
  g.addColorStop(0.23, '#dc78af')
  g.addColorStop(0.47, '#91468b')
  g.addColorStop(0.71, '#3e1c54')
  g.addColorStop(1, '#34133b00')
  spot(c, 0, 0, 108, 99, g)
  shape(c, 'M-109 -51 L-58 -14 Q-44 -67 2 -60 L15 -93 L24 -59 Q61 -42 86 -68 L56 -34 ' +
    'Q31 -46 -4 -47 Q-55 -49 -65 13Z', '#ffc28c8c', 0)
  shape(c, 'M-104 64 L-58 18 Q11 94 55 4 L117 47 L60 34 Q28 53 2 90 L-6 60 Q-43 62 -59 43Z',
    '#21083796', 0)
  stroke(c, 'M-48 -13 Q-34 -43 2 -39 M15 -37 L24 -33', 7, '#ffdcca')
  stroke(c, 'M-66 42 L-97 47 L-118 76 M64 10 L82 -3 L93 10 L103 2 M14 -52 L18 -79 L34 -99',
    4.5, '#45193d')
  if (since < 0.2) {
    c.globalAlpha *= ramp(since, 0.2, 0.045)
    for (let j = 0; j < 8; j++) {
      c.rotate(Math.PI / 4)
      c.save()
      c.translate(60 + 230 * since, 0)
      shape(c, 'M0 0 L59 -12 L44 5Z', '#fff8bc', 0)
      c.restore()
    }
  }
  c.restore()
}

// He's bending the blind with both hands. The next slat masks the bottom of his eyes.
function peek(c: Pen, up: number, look: number, aspect: number): void {
  c.save()
  c.translate(500, 240)
  c.scale(1, up)
  const gap = new Path2D('M-240 0 Q0 -240 240 0 Q0 76 -240 0Z')
  shape(c, gap, wash(c, -117, 36, '#11071e', '#210924', '#45102f'), 8, EDGE)
  c.save()
  c.clip(gap)
  c.scale(1, 1 / up)
  c.translate(0, 43 - 76 * up)
  // Keep the whites round even when the shop shares a very tall or short window.
  c.scale(192 / Math.min(1.6, Math.max(1, aspect)), 192 * Math.max(0.68, Math.min(1, aspect)))
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    eye(c, 0.325, 0, 0.3, { lx: look * s, ly: 0.13, pupil: 0.49 })
    // An anxious squint. The blind catches the light above the whites.
    shape(c, 'M.019 -.083 Q.135 -.29 .611 -.159 Q.348 -.487 .019 -.311Z', '#1a091f', 0)
    stroke(c, 'M.036 -.11 Q.191 -.32 .558 -.212', 0.046, '#ffa737')
    c.restore()
  }
  c.restore()
  stroke(c, 'M-236 6 Q0 83 236 6', 6, '#ffb18d')
  stroke(c, 'M-240 -8 Q0 -249 240 -8', 12, '#672457')
  stroke(c, 'M-138 -96 Q0 -176 138 -96', 6, '#ffa5d6')
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.translate(156, -71)
    c.rotate(0.586)
    for (let i = -1; i <= 1; i++) {
      const finger = new Path2D()
      const h = i === 0 ? 59 : 48
      finger.roundRect(i * 28 - 15, 17 - h, 32, h, 15)
      shape(c, finger, wash(c, 17 - h, 17, '#fff', '#fff', '#ffa4d8'), 6)
    }
    c.restore()
  }
  c.restore()
}

function dust(c: Pen, t: number): void {
  if (t < 0 || t > 0.56) return
  for (const s of [-1, 1]) {
    c.save()
    c.translate(500, 900)
    c.scale(s, 1)
    c.globalAlpha *= 1 - ease(t, 0.07, 0.56)
    for (let i = 0; i < 13; i++) {
      const age = ramp(t, 0, 0.33 + (i % 5) * 0.055)
      const x = 68 + i * 26 + age * (230 + (i % 3) * 60)
      const y = -4 * age * (1 - age) * ((i * 83) % 109)
      const r = (12 + i % 4 * 6) * (1 - age)
      spot(c, x, y, r * 1.56, r, i % 2 ? '#ffdea6' : '#f28da3')
    }
    c.restore()
  }
}

export const shutter: Shop['shutter'] = (c, o) => {
  const { w, h, down, t, kicks, since, peep, look } = o
  if (!down || !w || !h) return
  c.save()
  c.scale(w / 1000, h / 900)
  c.lineCap = c.lineJoin = 'round'
  c.beginPath()
  c.rect(0, 0, 1000, 900)
  c.clip()
  c.save()
  const bounce = t < 0 ? 0 : 61 * Math.abs(Math.sin(t * 22)) * Math.exp(-11 * t)
  c.translate(0, (down - 1) * 900 - bounce)
  const shiver = kicks > 0 && since < 1.5 ? Math.sin(since * 63) * Math.exp(-since * 6) * 0.4 : 0
  enamel(c)
  weather(c)
  closed(c)
  for (let y = 0; y < 840; y += 60) seam(c, y, o, 1 + shiver)
  for (let i = 0; i < Math.min(kicks, DENTS.length); i++) {
    const last = i === (kicks - 1) % DENTS.length
    dent(c, i, last ? 1 + shiver : 1, last ? since : 10)
  }
  if (peep > 0) peek(c, peep, look, 0.9 * w / h)
  foot(c)
  for (const s of [-1, 1]) track(c, s)
  c.restore()
  dust(c, t)
  c.restore()
}
