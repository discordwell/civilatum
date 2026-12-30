// A little empty island. Even on the contact sheet the bead sees the same sky.
import { add, dirIn, Sink, turned, WORLD } from '../../deadwatch/ending/mesh'
import { LIGHTS } from '../draw/light'
import { painter } from '../draw/paint'
import type { State, V3, World } from '../types'
import { world } from './demo'

const room = {
  ...world, map: { ...world.map, weather: LIGHTS.trash, sea: null, places: [] },
  copies: [], loose: [], airs: [],
  land: { half: 64, cell: 16, side: 9, y: new Float32Array(81).fill(-0.014),
    floor: new Uint8Array(81).fill(9), place: new Uint8Array(81).fill(255),
    tint: Float32Array.from({ length: 243 }, (_, i) => [0.54, 0.72, 0.83][i % 3]!) },
} as unknown as World

const stand = { ...room, land: { ...room.land, y: new Float32Array(81).fill(-0.253) } }

export function studio(canvas: HTMLCanvasElement) {
  const view = painter(canvas)
  const model = new Sink()
  return {
    model,
    draw(s: State, yaw: number, pitch: number, center: V3, height: number, start: number) {
      const f = turned(center, yaw, -pitch)
      const eye = { at: add(center, f.z, 9 * height), aim: center, up: WORLD.y, wide: 2 * Math.atan(1 / 18) }
      const width = Math.ceil(canvas.clientWidth * 1.5), high = Math.ceil(canvas.clientHeight * 1.5)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== high) canvas.height = high
      const weather = { sun: dirIn(f, [-0.52, 0.76, 0.59]), clouds: 0, haze: [225, 460] as const }
      const stage = canvas.ariaLabel === 'Turntable' ? stand : room
      view.draw(stage, s, eye, model, start, { style: s.style ?? undefined, weather })
      return view.cost.parts.he ?? 0
    },
    dispose: view.dispose,
  }
}
