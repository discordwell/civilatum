import { shape, spot, stroke, wash, type Pen } from './paint'

// Light from the marquee above, then the violet and pink tubes reflected across the enamel.
export function enamel(c: Pen): void {
  c.fillStyle = wash(c, -60, 900, '#c4679c', '#a55292', '#673a8e', '#3e3379', '#332970')
  c.fillRect(0, -60, 1000, 960)
  const shade = c.createLinearGradient(0, 0, 1000, 0)
  shade.addColorStop(0, '#210c46ce')
  shade.addColorStop(0.13, '#45154c21')
  shade.addColorStop(0.53, '#fd82b21a')
  shade.addColorStop(0.87, '#4610582b')
  shade.addColorStop(1, '#1d0e41ee')
  c.fillStyle = shade
  c.fillRect(0, -60, 1000, 960)
  shape(c, 'M430 -60 H656 L60 840 H0 V595Z M733 -60 H782 L190 840 H141Z', '#ffb6ec15', 0)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(500, 0)
    c.scale(s, 1)
    // The faded pinstripes of the old paint job.
    shape(c, 'M300 -48 H374 L459 120 V215Z M254 -48 H275 L459 244 V276Z', '#ffc98099', 0)
    shape(c, 'M460 611 V716 L359 840 H268Z M460 735 V769 L403 840 H376Z', '#ff619597', 0)
    c.restore()
  }
}

// Water gets into a seam and takes the paint off below it.
function rust(c: Pen, x: number, y: number, size: number): void {
  c.save()
  c.translate(x, y)
  c.scale(size, Math.abs(size))
  shape(c, 'M-21 0 H29 L8 55 L4 34 L-3 84 L-8 31 L-12 47Z', wash(c, 0, 84, '#b34727ae', '#b03a2200'), 0)
  const chip = 'M-38 0 H47 L31 9 L28 5 L22 13 L6 12 L-2 24 L-5 18 L-15 22 L-21 9 L-33 9Z'
  shape(c, chip, '#803146', 3.5, '#ffbc80')
  shape(c, 'M-23 0 H26 L11 8 L6 5 L0 13 L-18 8Z', '#da5835', 0)
  for (const [u, v, r] of [[-36, 17, 3], [17, 18, 4], [-15, 29, 2], [-4, 42, 2], [44, 8, 2]]) {
    spot(c, u, v, r, r, '#f4834c')
  }
  c.restore()
}

export function weather(c: Pen): void {
  for (const [x, y, k] of [
    [87, 60, 1.2], [152, 60, 0.47], [760, 0, -0.8], [926, 120, -1.1], [853, 180, 0.5],
    [56, 300, 1], [332, 300, -0.3], [907, 420, -0.37], [944, 540, -1.2], [111, 720, 0.6],
    [299, 780, -0.47], [848, 780, 1.1], [785, 780, -0.32], [47, 780, -1.3],
  ]) rust(c, x, y, k)
  for (let i = 0; i < 65; i++) {
    const x = (i * 277) % 900 + 50
    const y = Math.floor(((i * 313) % 840) / 60) * 60
    const l = 2 + i % 9
    c.fillStyle = '#59204aac'
    c.fillRect(x, y + 2, l, 6 + i % 7)
    c.fillStyle = '#ffa777cc'
    c.fillRect(x - l * 0.6, y + 9, l, 2)
  }
}

function bolt(c: Pen, x: number, y: number): void {
  spot(c, x, y + 2, 11, 11, '#421336')
  spot(c, x, y, 8.5, 8.5, '#ff9d56')
  spot(c, x - 2, y - 3, 4.5, 3, '#fff8a5')
}

export function track(c: Pen, s: number): void {
  c.save()
  c.translate(500, 0)
  c.scale(s, 1)
  c.fillStyle = '#1c0a3680'
  c.fillRect(438, -60, 62, 960)
  const g = c.createLinearGradient(453, 0, 501, 0)
  g.addColorStop(0, '#63214e')
  g.addColorStop(0.19, '#ba3879')
  g.addColorStop(0.22, '#ff98b8')
  g.addColorStop(0.36, '#ff6689')
  g.addColorStop(0.83, '#bb2867')
  g.addColorStop(1, '#610e40')
  shape(c, 'M454 -60 H500 V906 H454Z', g, 7, '#300c3a')
  for (let y = 45; y < 900; y += 135) bolt(c, 478, y)
  c.restore()
}

export function foot(c: Pen): void {
  shape(c, 'M30 837 H970 V896 H30Z', wash(c, 837, 896, '#ff719e', '#c73275', '#852962'), 9, '#250e38')
  stroke(c, 'M34 847 H965', 5, '#ffab97')
  stroke(c, 'M34 885 H965', 5, '#541743')
  for (const x of [81, 348, 652, 919]) bolt(c, x, 864)
  for (const x of [110, 680]) {
    for (let i = 0; i < 5; i++) {
      c.save()
      c.translate(x + i * 42, 854)
      shape(c, 'M0 0 h23 l17 22 H17Z', '#ffbb57', 0)
      c.restore()
    }
  }
  const handle = 'M396 855 V818 Q396 802 413 802 H587 Q604 802 604 818 V855'
  const gold = wash(c, 795, 847, '#ffda67', '#ff993e', '#e8652e')
  stroke(c, 'M396 858 H604', 37, '#431341')
  stroke(c, handle, 39, '#310e3b')
  stroke(c, handle, 23, gold)
  stroke(c, 'M395 820 Q395 798 414 798 H580', 6, '#fff9c0')
  for (const x of [396, 604]) bolt(c, x, 856)
}
