import { shape, stroke, wash, type Pen } from './paint'

export const WHITE = '#ffffff'
export const PINK = '#ffe0f2'

// Wrist to the left, fingers to the right.
export function cuff(c: Pen): void {
  const edge = new Path2D()
  edge.roundRect(-0.35, -0.18, 0.2, 0.37, 0.08)
  shape(c, edge, wash(c, -0.17, 0.18, '#ffa5da', '#ff6bc8', '#e63188'), 0.05)
  stroke(c, 'M-.292 -.085 v.09', 0.035, '#fff2f8')
}
