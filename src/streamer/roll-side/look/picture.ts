// The whole picture: the Heap that never changes, the few things on it that do, and the mouse.
import { Sink, WORLD, hex, within, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { CAR, FLAG, LONG, START, WAGON, placeAt, startOf } from '../course'
import { dipAt, wheelAt } from '../state'
import type { Moment, RollInput, RollState } from '../types'
import { act, createActor, feel, pull, spring, wheelFrame } from './acting'
import { createCamera, watch } from './camera'
import { blow, createDust, drawDust, kick, stars, trail } from './dust'
import { buildHeap } from './heap'
import { GREEN, boxCar, canvas, cone, flagCloth, wagon } from './junk'
import { put } from './kit'
import { bodyFrame, drawMouse, drawSign } from './mouse'
import { makeStage, type Item, type Still } from './stage'
import { makeWheel } from './wheel'

/** Where the words of the sign go: the middle, as shares of the box, a unit's size as a share of its height, and how far it is turned. */
export interface Words {
  x: number
  y: number
  unit: number
  turn: number
}
export interface Picture {
  /** Gives back where the sign is, when the mouse is missing. */
  draw(s: RollState, input: RollInput, happened: readonly Moment[], dt: number, near?: number): Words | null
  dispose(): void
}

export function makePicture(canvasEl: HTMLCanvasElement): Picture | null {
  const stage = makeStage(canvasEl)
  if (!stage) return null
  const make = (draw: (s: Sink) => void): Still => {
    const s = new Sink()
    draw(s)
    return stage.still(s)
  }
  const heap = stage.still(buildHeap())
  const wheel = stage.still(makeWheel())
  const cube = stage.still(makeWheel(true))
  const [box, cloth, car, hat] = [
    make((s) => wagon(s, WORLD)),
    make((s) => canvas(s, WORLD, WAGON.to - WAGON.from + 0.1, 1)),
    make((s) => boxCar(s, WORLD)),
    make((s) => cone(s, WORLD)),
  ]
  const loose = new Sink()
  const [actor, camera, dust] = [createActor(), createCamera(), createDust()]
  const [springy, bump] = [spring(), spring()]
  let run: RollState | null = null
  let puffs = 0
  let flash = 0
  const wagonX = LONG - (WAGON.from + WAGON.to) / 2
  const wagonZ = placeAt(startOf(WAGON.shelf) + WAGON.from).z
  const carX = (CAR.from + CAR.to) / 2
  const carZ = placeAt(startOf(CAR.shelf) + CAR.from).z

  return {
    draw(s, input, happened, dt, near) {
      if (run !== s) {
        // A new run: nothing of the last one hangs in the air.
        run = s
        Object.assign(actor, createActor())
        Object.assign(camera, createCamera())
        dust.specks = []
      }
      for (const m of happened) {
        feel(actor, m.kind, m.size)
        kick(dust, m)
        if (m.kind === 'boing') springy.v -= 5 + m.size * 0.5
        if (m.kind === 'honk') bump.v -= 4
        if (m.kind === 'thunk') {
          camera.shake = 0.7
          flash = 0.1
        }
        if (m.kind === 'gap') camera.shake = Math.max(camera.shake, 0.12 + 0.02 * m.size)
        if (m.kind === 'bounce' || m.kind === 'bonk')
          camera.shake = Math.max(camera.shake, Math.min(0.8, m.size * 0.07))
        if (m.kind === 'land' && m.size > 6) camera.shake = Math.max(camera.shake, m.size * 0.045)
      }
      flash = Math.max(0, flash - dt * 0.6)
      const pose = act(s, actor, input, dt)
      const w = wheelAt(s)
      const p = placeAt(s.s)
      if (s.ground && Math.abs(s.u) > 3.6 && (puffs += dt * (Math.abs(s.u) - 2.6) * 4) > 1) {
        puffs = 0
        trail(
          dust,
          [w.x - p.tx * Math.sign(s.u) * 0.5, w.y - 0.95, w.z + 0.2],
          [-p.tx * s.u * 0.4, 0, -p.tz * s.u * 0.4],
          Math.abs(s.u) / 5,
        )
      }
      blow(dust, dt)

      const walks = s.breaks.includes('walks')
      const items: Item[] = []
      const f: Frame = walks ? { ...put(START, 1 + 0, 0, 0, 0, 0.6) } : wheelFrame(s, actor)
      if (s.breaks.includes('cube') && !s.fall) {
        const h = 0.88 * (Math.abs(Math.sin(s.turn)) + Math.abs(Math.cos(s.turn)))
        items.push([cube, { ...f, o: [f.o[0], f.o[1] + (s.ground ? h - 1 : 0), f.o[2]] }])
      } else items.push([s.breaks.includes('cube') ? cube : wheel, f])
      const sag = pull(springy, 0, 260, 9, dt)
      const foot = WAGON.top - 0.1
      items.push([box, put(wagonX, 2.1, wagonZ, 0, 0, 0.012 * Math.sin(s.t * 1.7) + sag * 0.04)])
      const tall = Math.max(0.35, 1 + sag * 0.55)
      items.push([cloth, { ...put(wagonX, 3.13, wagonZ), y: [0, (foot - 3.05) * tall, 0] }])
      const down = pull(bump, 0, 240, 8, dt)
      items.push([
        car,
        {
          ...put(carX, CAR.floor + 0.02 + Math.max(-0.12, down * 0.3), carZ, 0, 0, down * 0.12),
          y: [0, 1 + down * 0.25, 0],
        },
      ])
      for (const c of s.cones) items.push([hat, within(put(c.x, c.y, c.z, 0, 0, -c.a), put(0, c.up ? 0 : -0.3, 0))])

      loose.clear()
      let board: V3 | null = null
      if (s.breaks.includes('noMouse')) board = drawSign(loose, pose)
      else {
        drawMouse(loose, pose)
        if (s.fall && s.fall.stage === 'dizzy') {
          const h = bodyFrame(pose.at, pose.up, pose.ahead)
          stars(loose, [h.o[0] + h.y[0] * 1.5, h.o[1] + 1.55, h.o[2]], s.t, hex(0xffd21f))
        }
      }
      const poleAt = placeAt(startOf(FLAG.shelf) + FLAG.at)
      const won = s.phase === 'goal' ? 1.25 : 1
      flagCloth(loose, [poleAt.x + 0.05, FLAG.height + 3.5, poleAt.z - 1.1], 2.1 * won, 1.15 * won, s.t, GREEN)
      drawDust(loose, dust)

      const c = watch(camera, s, dt, canvasEl.clientWidth, canvasEl.clientHeight, near)
      const under: [number, number, number, number][] = [[w.x, w.y - dipAt(s) - 0.7, w.z, 1.05]]
      if (s.fall) under.push([s.fall.mouse.x, s.fall.mouse.y, s.fall.mouse.z, 0.7])
      if (walks) under[0] = [w.x, w.y, w.z, 0.6]
      stage.draw({ ...c, time: s.t, blobs: under, flash }, heap, items, loose)
      return board && { ...stage.spot(board), turn: Math.atan2(pose.up[0], pose.up[1]) }
    },
    dispose() {
      for (const m of [heap, wheel, cube, box, cloth, car, hat]) m.dispose()
      stage.dispose()
    },
  }
}
