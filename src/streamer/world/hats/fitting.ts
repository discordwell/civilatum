import { fleshed } from '../cast/craft/flesh'
import { add, atIn, clamp, dot, FLOATS, Sink, stamp, sub, turned, unit, type Frame,
  type V3 } from '../../deadwatch/ending/mesh'
import { cheese } from '../../roll/cheese'
import { figure, headOf } from '../../roll/mouse'
import { standing } from '../../roll/pose'
import { at } from '../../roll/props/kit'
import { studio } from '../../roll/props/studio'
import { create } from '../../roll/state'
import { T } from '../../roll/tuning'
import type { Hat } from '../types'
import { hats } from './index'
import { scale } from './millinery'

// One exposure for the whole sticker sheet. Each sticker is a view of the actual mesh, under the props' light.
export function stickers(canvas: HTMLCanvasElement, icons: HTMLCanvasElement[]) {
  const room = studio(canvas, true)
  const lens = turned([0, 0, 0], 0, -0.24)
  let part = new Sink()
  const bounds = (axis: V3) => {
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < part.n; i += FLOATS) {
      const d = dot(axis, [part.data[i], part.data[i + 1], part.data[i + 2]])
      lo = Math.min(lo, d)
      hi = Math.max(hi, d)
    }
    return { mid: (hi + lo) / 2, size: hi - lo }
  }
  const angles: Record<string, number> = {
    duck: 0.53, windsock: 0.38, cuckoo: 1.25, jack: 0.916,
    box: 1.28, goggles: 1.32, viking: 1.28, dad: 0.28, teapot: 0.31, anvil: 0.36, fish: 1.03, light: 0.819,
  }
  hats.forEach((h, i) => {
    part.clear()
    h.draw(part, 0.42, { speed: 6, turn: 0.43, thunk: 1, squeak: 0.85 })
    part = fleshed(part, 2)
    const yaw = angles[h.id] ?? 0.64
    const view = turned([0, 0, 0], yaw, -0.24)
    const x = bounds(view.x), y = bounds(view.y)
    const k = 0.77 / Math.max(x.size, y.size)
    const u = i % 6 - 2.5, v = 2 - Math.floor(i / 6)
    const o = atIn(lens, [u - k * x.mid, v - k * y.mid, 0])
    stamp(room.model, part, turned(o, -yaw), k)
  })
  // Wait for a painted frame before copying (a suspended renderer can give us an empty canvas).
  const gl = canvas.getContext('webgl2')!
  const pixel = new Uint8Array(4)
  let frame = 0
  function expose() {
    room.draw(0, 0.24, 0, true, [], { center: lens.o, height: 5 })
    const size = canvas.width / 6
    gl.readPixels(size / 2, size * 4.5, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    if (!pixel[3]) {
      frame = requestAnimationFrame(expose)
      return
    }
    icons.forEach((icon, i) => {
      const sx = i % 6 * size, sy = Math.floor(i / 6) * size
      icon.width = icon.height = size
      icon.getContext('2d')!.drawImage(canvas, sx, sy, size, size, 0, 0, size, size)
    })
    room.dispose()
  }
  frame = requestAnimationFrame(expose)
  return () => {
    cancelAnimationFrame(frame)
    if (!pixel[3]) room.dispose()
  }
}

// Set broad things a little askew to show the handle of the pot and both lenses of the glasses.
const jaunty: Record<string, number> = { teapot: 0.68, dad: 0.69, anvil: 0.47, windsock: 0.51, duck: 0.187 }

// Bottom and top each have their own tilt. Interpolate across the brim so a broad, flat surface
// (the box, the anvil) stays flush with the next one even during a bend.
function balance(model: Sink, part: Sink, base: Frame, top: Frame, hat: Hat, scale: number, width: number) {
  const yaw = jaunty[hat.id] ?? 0
  const f = at(base, [0, 0, 0], yaw), g = at(top, [0, 0, 0], yaw)
  const up = unit(add(base.y, top.y))
  const start = model.n
  stamp(model, part, { ...f, y: up }, [width, scale, width])
  const dx = sub(g.x, f.x), dz = sub(g.z, f.z)
  const d = part.data
  for (let i = 0; i < part.n; i += FLOATS) {
    const u = d[i + 1] / hat.tall * width
    for (let j = 0; j < 3; j++) model.data[start + i + j] += (d[i] * dx[j] + d[i + 2] * dz[j]) * u
  }
  top.o = add(base.o, up, hat.tall * scale)
  return top
}

export function fitting(canvas: HTMLCanvasElement) {
  const room = studio(canvas)
  const state = create()
  let part = new Sink()
  const view = { yaw: 0.09, pitch: 0.265, turn: 1.28, t: 0, squeaked: -10 }
  function draw(stack: Hat[], speed: number) {
    const { t, turn, yaw, pitch } = view
    const { model } = room
    model.clear()
    const lean = 0.17 * Math.sin(2 * t) + 0.067 * Math.sin(t * 3.6)
    const thunk = clamp(1 - Math.abs(Math.sin(turn / 2)) * 3)
    const squeak = Math.sin(Math.PI * clamp((t - view.squeaked) / 0.38))
    const heavy = stack.some(h => h.id === 'anvil')
    const p = standing()
    p.coil = heavy ? 0.36 : 0
    p.side = lean * 0.29
    p.cock = 0.053 * Math.cos(2.4 * t)
    p.turn += 0.44 * lean - 0.032
    p.nod += 0.07 * squeak
    p.mouth = squeak
    p.up += 0.02 * Math.sin(t * 3.5) - 0.05 * thunk
    p.wide = heavy ? 0.86 : 0
    // Walk over the gap, and let the whole wheel drop onto the cut edge at the bottom.
    const angle = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))
    const hub = 0.012 + Math.cos(Math.max(0, T.wedge - angle))
    const step = clamp(speed / 3)
    const gap = clamp((angle - Math.PI + 2 * T.wedge) / T.wedge)
    const swing = 0.185 * Math.sin(turn * 2) * step
    for (const i of [0, 1] as const) {
      const k = 2 * i - 1
      const a = k * (0.559 * gap + swing * (1 - gap))
      const lift = Math.max(0, k * Math.cos(2 * turn)) * step * (1 - gap) * 0.156
      p.feet[i] = [0.079 + Math.sin(a), Math.cos(a) - 0.922 + lift, 0.238 * k]
      p.toes[i] = -a
    }
    p.up -= gap * 0.125
    p.hands = [[0.43 - swing, -0.086 + 0.39 * lean, -0.625], [0.33 + swing, 0.071 - lean + 0.2 * squeak, 0.57]]
    state.tick = Math.round(t * 60)
    cheese(model, turned([0, hub, 0], 0, 0, turn))
    const feet = turned([0, hub + 0.988, 0], 0)
    figure(model, feet, p, state)
    const helmet = at(headOf(feet, p), [-0.039, 0.251, 0], 0, 0, 0.11)
    const o = atIn(helmet, [0, 0.615, 0])
    const height = stack.reduce((sum, h) => sum + h.tall, 0)
    const size = Math.min(1 / scale, 4.25 / height)
    const width = size * (1 + clamp(1 - size) * 0.31)
    const tilt = (u: number) => {
      const sway = t * 2 - u * Math.min(2.9, 0.26 * stack.length)
      const reach = stack.length > 1 ? u * 0.196 : 0
      return turned(o, p.yaw + p.turn, (0.11 + reach) * Math.sin(sway),
        0.057 + (0.086 + reach) * Math.sin(sway - 1.3))
    }
    let base = tilt(0), risen = 0
    for (const h of stack) {
      part.clear()
      h.draw(part, t, { speed, lean, turn, thunk, squeak })
      part = fleshed(part, 2)
      risen += h.tall
      const top = tilt(stack.length === 1 ? 0 : risen / height)
      base = balance(model, part, base, top, h, size, width)
    }
    // Keep the floor still when he blinks, bends or wobbles. Leave room for his tail and the whole brim.
    const high = 4.1 + size * height
    const span = stack.some(h => h.id === 'sombrero') ? 4.8 : 3.65
    room.draw(yaw, pitch, 0, true, [], {
      center: [-0.12, high / 2, 0],
      height: Math.max(high * 1.13, span * canvas.clientHeight / canvas.clientWidth),
    })
  }
  return { draw, view, dispose: room.dispose }
}
