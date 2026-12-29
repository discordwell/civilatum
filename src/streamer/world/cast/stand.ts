import { FLOATS, Sink, stamp, turned, WORLD } from '../../deadwatch/ending/mesh'
import { at, gold, ink, lathe, teal, white } from './paint'
import { cast, type Item, type Pose } from './catalogue'
import { studio } from '../../roll/props/studio'

function bounds(model: Sink, pitch = 0) {
  let top = -Infinity, bottom = Infinity, lo = Infinity, hi = -Infinity, radius = 0
  const c = Math.cos(pitch), a = Math.sin(pitch)
  for (let i = 0; i < model.n; i += FLOATS) {
    const x = model.data[i], y = model.data[i + 1], z = model.data[i + 2]
    top = Math.max(top, y * c - z * a)
    bottom = Math.min(bottom, y * c - z * a)
    lo = Math.min(lo, x)
    hi = Math.max(hi, x)
    radius = Math.max(radius, x * x + z * z)
  }
  return { top, bottom, lo, hi, radius: Math.sqrt(radius) }
}

export function preset(item: Item): Pose {
  return Object.fromEntries(item.knobs.map(([k, , v]) => [k, v ?? 0]))
}

function place(model: Sink, s: Sink, w: number, h: number, small: boolean, far: number) {
  const pitch = 0.33
  const layout = cast.map(item => {
    const f = turned([0, 0, 0], -item.yaw)
    s.clear()
    item.draw(s, f, { ...preset(item), far })
    const { top, bottom, lo, hi } = bounds(s, pitch)
    const scale = 60 / (top - bottom)
    return { item, f, scale, width: (hi - lo) * scale, left: lo * scale, center: (top + bottom) * scale / 2 }
  })
  const gap = small ? 32 : 23
  const positions: { item: Item, left: number, top: number, width: number, height: number }[] = []
  const rows: typeof layout[] = [[]]
  let rowWidth = 0
  for (const slot of layout) {
    if (small && rowWidth && rowWidth + slot.width + gap > w) {
      rows.push([])
      rowWidth = 0
    }
    rows[rows.length - 1].push(slot)
    rowWidth += slot.width + gap
  }
  model.clear()
  const spacing = Math.min(145, h / rows.length)
  rows.forEach((row, i) => {
    const rowSize = row.reduce((n, d) => n + d.width + gap, 0)
    const ratio = small ? 1 : w / rowSize
    let x = (gap - rowSize) / 2
    const y = spacing * (i - (rows.length - 1) / 2)
    for (const { item, f, scale, width, left, center } of row) {
      s.clear()
      item.draw(s, f, { ...preset(item), far })
      const z = (y + center - 30) / Math.sin(pitch)
      stamp(model, s, turned([(x - left) / 30, 0, z / 30], 0), scale / 30)
      positions.push({ item, left: w / 2 + (x - gap * 0.5) * ratio, width: (width + gap) * ratio,
        top: small ? h / 2 + y - 39 : 0, height: small ? 78 : h })
      x += width + gap
    }
  })
  return { pitch, positions, pixels: small ? 30 : 30 * w / rowWidth }
}

export function stand(canvas: HTMLCanvasElement) {
  const room = studio(canvas), { model } = room
  const temp = new Sink()
  let previous: Item | undefined, radius = 0, high = 0
  let sheet = '', row: ReturnType<typeof place>
  return {
    dispose: room.dispose,
    draw(item: Item, p: Pose, yaw: number, pitch: number, small: boolean) {
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return 0
      sheet = ''
      if (previous !== item) {
        model.clear()
        item.draw(model, WORLD, preset(item))
        const b = bounds(model)
        radius = b.radius
        high = b.top + (item.id === 'cone' || item.id === 'duckling' || item.id === 'seagull' ? 0.78 : 0)
        previous = item
      }
      model.clear()
      item.draw(model, WORLD, p)
      const count = model.n / FLOATS / 3
      if (small) {
        room.draw(yaw, pitch, 60, true, [])
        return count
      }
      const r = radius * 1.065
      const base = r * 0.105
      const b = bounds(model)
      lathe(model, WORLD, [[-base, r * 0.982], [-base * 0.71, r, teal], [-base * 0.31, r, gold],
        [-base * 0.15, r, white], [0, r * 0.984]], ink, 64, 0, 'top')
      lathe(model, at(WORLD, [0, 0.002, 0]), [[0, r * 0.911], [0, r * 0.928]], gold, 64, 0, 'none')
      // Keep jumping figures in a fixed shot. Reframe for a breakup or a flying driver.
      const top = Math.max(high, b.top / 1.08)
      const span = Math.max(r, b.radius / 1.076)
      const y = top * Math.cos(pitch), edge = span * Math.sin(pitch)
      const size = Math.max(y + edge * 1.56 + base, 2 * span * h / w, edge * 2 + base)
      room.draw(yaw, pitch, 0, true, [], { center: [0, (top - base) * 0.5, 0], height: size * 1.15, floor: -base })
      return count
    },
    lineup(small: boolean, far: number) {
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      const key = [w, h, small, far].join('/')
      if (sheet !== key) {
        row = place(model, temp, w, h, small, far)
        sheet = key
      }
      const { pitch, pixels, positions } = row
      room.draw(0, pitch, 0, true, [], { center: [0, 1 / Math.cos(pitch), 0], height: h / pixels, floor: 0 })
      return positions
    },
  }
}
