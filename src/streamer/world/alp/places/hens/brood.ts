import { add, clamp, dice, turned, type V3 } from '../../../../deadwatch/ending/mesh'
import { drawChick } from '../../folk/shapes/chick'
import { rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { wrap } from '../../../ride/tuning'
import type { Actor, Site, State } from '../../../types'
import { hung } from '../../hung'
import { ALP } from '../../stuff'
import { cord, flowing } from '../yard/form'
import { EAST, HOUSE } from './plan'
import { CHICKS } from './straw'

// The sixth nest, in the corner by the window: three who hatched a week after the others and are not let out yet, and the stable lantern that somebody has hung over them, for warmth. It burns day and night. (Five older ones run about the yard: alp/folk/chicks.ts.)

const SMALL = 0.94
/** Each: where in the nest, which way it sits there while nobody comes, and how deep. In a row across the way from which he comes, so none sits behind another. */
const THREE: readonly { x: number; z: number; yaw: number; sits: number }[] = [{ x: 0.12, z: 0.12, yaw: -2.5, sits: 0.05 }, { x: -0.6, z: -0.82, yaw: -2.2, sits: 0.5 }, { x: 0.68, z: 0.9, yaw: -2, sits: 0.35 }]
/** Where it hangs from, on an iron that is driven into the rail: a little before them, so their faces have it. */
const HOOK: V3 = [CHICKS[0] + 0.3, HOUSE.floor + 7.9, CHICKS[2] + 1.5]
/** Metres at which the first one sees him, and the other two. */
const SEES = [22, 11] as const
interface Brood { next: number; /** How far it has looked up, for each. */ up: number[] }
const night = (s: State): number => rise(0.45, 0.75, s.night ?? 0)

const brood: Actor<Brood> = {
  id: 'hens.brood', at: CHICKS, wakes: 60, seen: 60, hears: 24,
  begin: () => ({ next: 120, up: [0, 0, 0] }),
  step(me, s) {
    const him = s.fall?.him.at ?? s.ride.at, far = Math.hypot(him[0] - CHICKS[0], him[2] - CHICKS[2]), here = him[1] > HOUSE.floor - 1 && him[1] < HOUSE.floor + 9, sleepy = night(s)
    // The first one is always awake; the others look up as he comes near, one after the other.
    me.up = me.up.map((u, i) => { const sees = here && far < (i ? SEES[1] - i : SEES[0]) * (1 - 0.5 * sleepy); return clamp(u + (sees ? 1 / (18 + 14 * i) : -1 / 90)) })
    if (here && far < SEES[0] && s.tick > me.next) { me.next = s.tick + 70 + Math.floor(dice(s.tick) * 170); say(s, 'chick-peeps', 1, CHICKS, 0.4, 'brood') }
  },
  heard(me, s) { me.next = s.tick + 12 },
  draw(me, sink, s) {
    const him = s.fall?.him.at ?? s.ride.at, sleepy = night(s), t = s.tick
    THREE.forEach((c, i) => {
      const o: V3 = [CHICKS[0] + c.x, CHICKS[1] + 0.5, CHICKS[2] + c.z], up = me.up[i]!, bears = wrap(Math.atan2(o[2] - him[2], him[0] - o[0]) - c.yaw)
      // What it does for itself: one dozes, one pecks at a straw, and now and then each turns its head.
      const own = 0.5 * Math.sin(Math.floor(t / 130 + i * 0.4) * 2.3 + i), pecks = i === 2 && !sleepy ? Math.max(0, Math.sin(t / 9)) * rise(0.55, 0.8, Math.sin(t / 97)) : 0
      const body = clamp(bears, -0.5, 0.5) * up
      drawChick(sink, scaled(o, c.yaw + body), {
        now: t / 60, seed: 40 + i * 9, sits: Math.min(1, c.sits * (1 - 0.6 * up) + 0.6 * sleepy), turn: (1 - up) * own + up * clamp(bears - body, -1.2, 1.2), nod: (1 - up) * (0.1 + 0.7 * pecks) + up * -0.12, tilt: up * 0.28 * Math.sin(Math.floor(t / 80 + i * 0.6) * 2.1),
        gape: clamp(1 - Math.abs(t - me.next + 166 - i * 9) / 8) * (i < 2 ? 1 : 0), shut: Math.max(i === 1 ? 0.75 * (1 - up) : 0, 0.85 * sleepy * (1 - up)), flaps: 0,
      })
    })
  },
  body: () => THREE.map((c) => ({ shape: 'ball', f: turned(add(CHICKS, [c.x, 1, c.z]), c.yaw), half: [0.5, 0.5, 0.5], floor: 'cloth' })),
}
function scaled(o: V3, yaw: number): ReturnType<typeof turned> {
  const f = turned(o, yaw), k = (v: V3): V3 => [v[0] * SMALL, v[1] * SMALL, v[2] * SMALL]
  return { o: f.o, x: k(f.x), y: k(f.y), z: k(f.z) }
}

export function sixth(site: Site): void {
  const iron = [0.13, 0.12, 0.115] as const, [x, y, z] = HOOK
  // Out of the rail of the eastern wall, with a strut.
  site.draw((s) => {
    cord(s, flowing([[EAST - 0.5, y + 0.5, z + 0.1], [x + 0.9, y + 0.62, z], [x + 0.1, y + 0.45, z], [x - 0.12, y + 0.1, z], [x, y - 0.06, z]], 4), 0.1, iron, ALP.iron, 6)
    cord(s, flowing([[EAST - 0.5, y - 1, z + 0.1], [EAST - 0.95, y + 0.1, z], [x + 1, y + 0.55, z]], 4), 0.08, iron, ALP.iron, 6)
  }, { seen: 60 })
  hung(site, { id: 'hens.lamp', at: HOOK, pool: [CHICKS[0] - 0.3, CHICKS[1], CHICKS[2] + 1.1], r: 7.4, burns: () => 1, strong: 2.5, seen: 60 })
  site.actor(brood)
}
