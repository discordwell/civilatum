import type { Wear } from '../wear'
import { ramp, shape, spot, stroke, wash, type Pen } from './paint'

function flare(c: Pen, flash: number, glass: Path2D): void {
  // A single tube sweeps the lens. Its reflection catches into a star and burns white.
  c.save()
  c.globalAlpha *= Math.min(1, flash * 2)
  c.clip(glass)
  const center = 0.242 + flash * 0.377
  c.translate(center, -0.21)
  c.rotate(0.53)
  c.fillStyle = '#61e7ff'
  c.fillRect(-0.283, -0.52, 0.037, 1.04)
  c.fillStyle = '#86eaff'
  c.fillRect(-0.201, -0.52, 0.134, 1.04)
  c.fillStyle = '#fff'
  c.fillRect(-0.131, -0.52, 0.05, 1.04)
  c.restore()
  c.save()
  c.translate(center, -0.21)
  c.rotate(flash * 0.35 - 0.21)
  const size = 1 - (1 - flash) ** 3
  c.scale(size * 0.89, size * 0.89)
  const blue = 'M-.27 -.23 L0 -.06 L.23 -.21 L.08 0 L.23 .23 L0 .08 L-.27 .22 L-.08 0Z'
  shape(c, blue, '#57e4ff', 0)
  const star = 'M0 -.483 Q.044 -.05 .412 0 Q.04 .045 0 .383 Q-.04 .05 -.43 0 Q-.044 -.05 0 -.483Z'
  shape(c, star, '#fff', 0.03, '#b4fbff')
  c.restore()
}

const FRAME = 'M.008 -.467 Q.342 -.497 .55 -.483 Q.793 -.511 .972 -.534 L1.066 -.513 L1.045 -.36 ' +
  'Q.943 -.349 .886 -.113 Q.855 .087 .654 .107 C.267 .163 .076 .085 .027 -.192 Q.01 -.284 -.019 -.308Z'
const LENS = 'M.1 -.383 Q.414 -.405 .882 -.435 Q.919 -.427 .89 -.347 L.796 -.106 ' +
  'Q.761 .027 .627 .038 C.264 .086 .153 .016 .09 -.298 Q.073 -.383 .1 -.397Z'

export const shades: Wear['shades'] = (c, { on, glint, flash }) => {
  if (on <= 0) return
  c.save()
  c.lineJoin = c.lineCap = 'round'
  const fall = ramp(on, 0, 0.55)
  const settle = ramp(on, 0.55, 1)
  const bounce = (1 - settle) * Math.sin(Math.PI * 3 * settle)
  c.translate(0, -1.69 * (1 - fall * fall) + bounce * 0.09)
  c.rotate(-0.04 + (1 - fall) * 0.28 + bounce * 0.11)
  const frame = new Path2D(FRAME)
  const glass = new Path2D(LENS)
  const rim = wash(c, -0.55, 0.11, '#493361', '#20112f', '#37153c')
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    shape(c, frame, rim, 0.059, '#320d29')
    shape(c, glass, wash(c, -0.44, 0.051, '#0b0715', '#10091d', '#310e31'), 0.032, '#12051b')
    stroke(c, 'M.207 -.049 Q.299 .064 .61 .017 Q.734 .009 .764 -.07', 0.026, '#cf367c')
    stroke(c, 'M.362 -.451 Q.657 -.449 .928 -.497', 0.021, '#a27bb5')
    spot(c, 0.983, -0.434, 0.034, 0.023, '#ffae50')
    c.restore()
  }
  shape(c, 'M-.13 -.45 Q0 -.421 .13 -.45 L.088 -.274 Q0 -.35 -.088 -.274Z', '#28102e', 0)
  if (glint && flash > 0) {
    c.scale(glint, 1)
    flare(c, flash, glass)
  }
  c.restore()
}
