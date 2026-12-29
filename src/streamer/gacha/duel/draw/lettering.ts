import { shape, spot, stroke, type Pen } from './paint'

// Painted crooked, then painted a second time, a little higher.
function spray(c: Pen, word: string, width: number, height: number, color: string, depth: number): void {
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.font = '900 180px "Archivo Variable", "Archivo", system-ui, sans-serif'
  c.fontStretch = 'expanded'
  const m = c.measureText(word)
  c.scale(width / m.width, height / (m.actualBoundingBoxAscent || 125))
  c.strokeStyle = '#300d3e'
  c.lineWidth = 18
  c.strokeText(word, 1, depth + 2)
  c.strokeText(word, 0, 0)
  c.fillStyle = '#eb2868'
  c.fillText(word, 0, depth)
  c.strokeStyle = '#9a144b'
  c.lineWidth = 5
  c.strokeText(word, 0, 0)
  c.fillStyle = color
  c.fillText(word, 0, 0)
  c.restore()
}

function drip(c: Pen, x: number, y: number, length: number, r: number, color: string): void {
  c.save()
  c.translate(x, y)
  c.rotate(0.085)
  stroke(c, `M0 0 V${length}`, r * 1.2, color)
  spot(c, 0, length, r, r * 1.35, color)
  c.restore()
}

export function closed(c: Pen): void {
  c.save()
  c.translate(500, 518)
  c.transform(1, -0.085, -0.035, 1, 0, 0)
  // The two swipes under the small print almost run into one another.
  shape(c, 'M-280 154 Q-22 127 296 154 L190 157 L216 161 Q-120 152 -261 171 L-219 162Z',
    '#ff4885', 0)
  shape(c, 'M-238 152 Q-130 138 121 147 L-70 151Z', '#ffcb72', 0)
  spray(c, 'CLOSED', 804, 150, '#fff8dd', 13)
  flecks(c)
  c.translate(0, 113)
  spray(c, 'GO HOME.', 500, 69, '#ffd349', 13)
  c.restore()
}

function flecks(c: Pen): void {
  for (const [x, y, length, r] of [
    [-361, -19, 43, 4], [-348, -11, 26, 2], [-230, -6, 30, 3], [88, -12, 24, 2.7],
    [304, -7, 59, 3.7], [315, -7, 33, 2], [358, -16, 32, 2.3],
  ]) drip(c, x, y, length, r, '#fff8dd')
  drip(c, -200, 160, 27, 3, '#ff4885')
  drip(c, 183, -5, 28, 3.6, '#fff8dd')
  for (const [x, y, r] of [[-404, -73, 7], [402, -11, 5], [301, 153, 5], [-283, 133, 3], [254, -163, 4]]) {
    const ink = y > 40 ? '#ff537d' : '#fff8dd'
    spot(c, x, y, r, r, ink)
    for (let i = 0; i < 18; i++) {
      const a = 7.97 * i
      const d = (i * 17) % 47
      const s = (i % 4) * 0.68 + 0.6
      spot(c, x + Math.cos(a) * d, y + Math.sin(a) * d, s, s, ink)
    }
  }
}
