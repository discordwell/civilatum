// A whole dustbin pressed into one sheet. Draw each clipping once, including its torn edge and the
// little shadow underneath, then stamp the same path across any edge of the tile it overlaps.
export function* scraps(c: CanvasRenderingContext2D, dice: () => number) {
  const size = c.canvas.width
  const bits = ['#bc7368', '#608f95', '#d4ac5c', '#748aa2', '#bf7250', '#729886']
  const stock = ['#a58b76', '#b29a80', '#b1abaa', '#c4bfb1', '#958c89', '#c3b395', '#998677']
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#867b78'
  c.fillRect(0, 0, size, size)
  for (let i = 0; i < 640; i++) {
    if (i % 80 === 79) yield
    const small = i > 375, foil = small && i % 5 === 0
    const paper = small ? bits : stock
    const tint = paper[Math.floor(dice() * paper.length)]!
    const x = dice() * size, y = dice() * size, a = dice() * Math.PI
    const w = small ? 5 + 19 * dice() : 42 + 80 * dice(), h = w * (0.19 + dice() * 0.66)
    const cut = w * (0.07 + dice() * 0.39)
    const edge = new Path2D()
    edge.moveTo(0, 0)
    edge.lineTo(w, 0)
    edge.lineTo(w, h * 0.65)
    for (let j = 12; j >= 0; j--) {
      const u = j / 12
      edge.lineTo(w * u + dice() * 2, h * (1 - u * 0.26) - dice() * 4)
    }
    edge.lineTo(cut, h * 0.62)
    edge.closePath()
    const seed = dice()
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (Math.max(Math.abs(x + dx - size / 2), Math.abs(y + dy - size / 2)) > size / 2 + w * 1.5) continue
      c.save()
      c.translate(x + dx, y + dy)
      c.rotate(a)
      c.lineWidth = small ? 2 : 5
      c.strokeStyle = '#33252a57'
      c.stroke(edge)
      c.fillStyle = foil ? '#c4c5c6' : tint
      c.fill(edge)
      c.clip(edge)
      c.lineWidth = 1.8
      c.strokeStyle = '#fff8db86'
      c.stroke(edge)
      if (foil) {
        c.fillStyle = '#777880'
        c.beginPath()
        c.moveTo(0, h)
        c.lineTo(w * 0.7, 0)
        c.lineTo(w, h * 0.8)
        c.fill()
      } else if (!small && seed < 0.18) {
        // Newsprint in two columns, with an occasional block of ink or a price stripe.
        c.fillStyle = seed < 0.05 ? '#924a3c' : '#514c58ae'
        c.fillRect(6, 4, w * 0.71, 3)
        for (let j = 0; j < 2; j++) for (let k = 10; k < h - 4; k += 3.2) {
          const left = 6 + j * w * 0.45
          c.fillRect(left, k, w * (0.24 + 0.14 * ((seed * k * 11) % 1)), 1.4)
        }
        if (i % 2) c.fillRect(w * 0.69, 10, w * 0.2, h * 0.41)
      } else if (!small && seed < 0.25) {
        c.fillStyle = '#52443f'
        for (let k = 4; k < w * 0.36; k += 3) c.fillRect(w - k, 4, k % 2 + 1, h * 0.34)
      }
      c.restore()
    }
  }
}
