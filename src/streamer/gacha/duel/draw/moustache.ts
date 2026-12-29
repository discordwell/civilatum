import type { Wear } from '../wear'
import { shape, spot, stroke, wash, type Pen } from './paint'

// Hold the parting still. The free end peels upwards, then slaps back against his cheek.
function whisker(c: Pen, lift: number): void {
  const y = -lift
  const curl = new Path2D()
  curl.moveTo(-0.028, 0.12)
  curl.bezierCurveTo(0.061, 0.026, 0.148, 0.087, 0.317, 0.102)
  curl.bezierCurveTo(0.636, 0.136, 0.675, -0.089 - lift * 0.41, 0.786, y - 0.235)
  curl.bezierCurveTo(1.019, y - 0.409, 1.262, y - 0.151, 1.117, y + 0.036)
  curl.bezierCurveTo(0.996, y + 0.184, 0.814, y + 0.031, 0.918, y - 0.064)
  curl.bezierCurveTo(0.96, y - 0.1, 1.033, y - 0.081, 1.013, y - 0.019)
  curl.bezierCurveTo(1.072, y - 0.117, 0.944, y - 0.201, 0.849, y - 0.084)
  curl.bezierCurveTo(0.755, 0.055 - lift * 0.72, 0.721, 0.122 - lift * 0.12, 0.484, 0.156 - lift * 0.07)
  curl.bezierCurveTo(0.258, 0.232, 0.017, 0.261, -0.028, 0.12)
  shape(c, curl, wash(c, y - 0.27, 0.21, '#25152e', '#090716', '#211022'), 0.037)
  stroke(c, 'M.059 .125 Q.096 .092 .19 .131', 0.027, '#695071')
  stroke(c, `M.794 ${y - 0.171} Q.933 ${y - 0.321} 1.059 ${y - 0.202}`, 0.037, '#786180')
  stroke(c, `M.423 .126 Q.64 ${0.113 - lift * 0.18} .74 ${-0.04 - lift * 0.58}`, 0.019, '#bd3675')
}

export const moustache: Wear['moustache'] = (c, { hop, t, behind }) => {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  if (behind) {
    // His head is in front of it: only the ends show, and they have to.
    const past = new Path2D()
    past.rect(-2, -2, 4, 4)
    past.arc(0, 0, 1.02, 0, Math.PI * 2)
    c.clip(past, 'evenodd')
    c.scale(-1.2, 1.2)
  }
  c.rotate(-0.024)
  spot(c, 0.775, 0.103, 0.146, 0.089, '#e4672b')
  shape(c, 'M.652 .022 L.838 -.056 L.898 .071 L.706 .148Z', '#fff3bf', 0.021, '#bc643e')
  stroke(c, 'M.767 -.003 L.816 .089', 0.025, '#e5ad71')
  whisker(c, 0.082 + 0.188 * hop + Math.sin(t * 7) * 0.027)
  c.scale(-1, 1)
  whisker(c, 0.003)
  c.restore()
}
