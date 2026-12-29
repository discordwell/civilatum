import type { Wear } from '../wear'
import { ease, ramp, shape, spot, stroke, wash, type Pen } from './paint'

export function drop(c: Pen, x: number, y: number, r: number, tilt: number, tail: number): void {
  if (r < 0.008) return
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(r, r)
  const path = new Path2D()
  path.moveTo(0, -tail)
  path.bezierCurveTo(0.34, -1, 1, -0.69, 1, 0.13)
  path.bezierCurveTo(1, 1.32, -1, 1.32, -1, 0.13)
  path.bezierCurveTo(-1, -0.7, -0.23, -1.06, 0, -tail)
  shape(c, path, wash(c, -1.5, 1, '#befaff', '#60e9ff', '#339aff'), 0.34, '#422051')
  stroke(c, 'M-.45 -.22 Q-.58 .02 -.46 .22', 0.32, '#fff')
  spot(c, 0.32, 0.48, 0.18, 0.14, '#acefff')
  c.restore()
}

// Time to bead up, time to clamber round an eyebrow, then gravity takes it.
function bead(c: Pen, phase: number, much: number, lane: number, size: number): void {
  const temple = lane % 2
  const run = ease(phase, 0.18, 0.55)
  const slide = ramp(phase, temple ? 0.18 : 0.375, 1)
  const fall = ramp(phase, 0.78, 1)
  const across = 0.12 + (lane % 3) * 0.079
  const end = temple ? 0.879 : 0.768
  const x = temple ? end + 0.064 * run : across + (end - across) * run
  const y = temple ? -0.422 + slide * slide * 2.24 : -0.856 + run * 0.317 + slide * slide * 2.36
  const r = (0.058 + 0.053 * much) * size * (0.38 + 0.62 * ease(phase, 0, 0.46)) * (1 - fall * fall)
  const tilt = temple ? -0.08 : -0.94 * Math.sin(run * Math.PI)
  const trail = 1.1 + run * (1.35 + much * 1.48) * (1 - fall)
  drop(c, x + fall * 0.14, y, r, tilt, trail)
}

export const sweat: Wear['sweat'] = (c, { much, t }) => {
  if (much <= 0) return
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    const start = t * 0.446 + (s === 1 ? 0 : 0.143 + 0.061 * Math.sin(t * 2))
    for (let i = 0; i < 6; i++) {
      const onset = i ? 0.05 + i * 0.157 : 0
      const size = ease(much, onset, onset + 0.16) * (i % 2 ? 0.7 : 1)
      if (size === 0) break
      // A temple drop has a shorter run. Give it a late start so the two hit the cheek in turn.
      const phase = (start + Math.floor(i / 2) / 3 + (i % 2 ? 0.95 : 0)) % 1
      bead(c, phase, much, i, size)
    }
    c.restore()
  }
}
