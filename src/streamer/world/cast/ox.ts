import { at, atIn, clamp, mix3, mul, pink, puff, tau, unit, type Frame, type Sink, type V3, type View } from './paint'
import type { Live } from './craft/alive'
import { collar, daisy as flower, oxen, type Leg } from './figures/ox'
import { aim, type Gaze } from './pose'

export interface OxPose extends View, Gaze {
  step?: number
  run?: number
  graze?: number
  refuse?: number
  chew?: number
  toss?: number
  sit?: number
  flat?: number
  leap?: number
  ears?: number
  sleep?: number
  eat?: number
  sneeze?: number
  swell?: number
  daisy?: number
  /** Which of the herd (figures/ox.ts, COATS); the first is Greg. */
  coat?: number
  /** He sees somebody, blinks and breathes (craft/alive.ts). */
  live?: Live
  tongue?: number
  /** Nothing under him: his legs go on, each in its turn, 0 to 1. */
  swim?: number
}

export function ox(s: Sink, f: Frame, p: OxPose = {}) {
  const { step = 0, run = 0, daisy = 1, tongue = 0, graze = 0, refuse = 0, chew = 0, toss = 0, flat = 0, leap = 0,
    sleep = 0, sneeze = 0, ears = 0, eat = 0, swim = 0 } = p
  const sit = Math.max(p.sit ?? 0, flat), fat = clamp((p.swell ?? 1) - 1, 0, 1.2)
  const t = step * tau, motion = (1 - refuse) * (1 - graze) * (1 - sit) * (1 - leap)
  const lift = motion * (0.056 + 0.266 * run) * Math.abs(Math.sin(t))
  const g = at(f, [0, lift, 0], 0, 0, (refuse * 0.139 + run * motion * Math.sin(t) * 0.077) * (1 - sit))
  const h = 1.468 - 0.593 * sit - 0.5 * flat + fat * 0.78
  const rx = 1.657 - 0.19 * sit + 0.39 * fat, rz = 1.033 + 0.172 * sit + fat
  const ry = 1.119 - 0.244 * sit - 0.5 * flat + fat * 0.87
  const middle = at(g, [-0.331, h, 0])
  const spread = Math.max(leap, flat)
  // In front and behind, right and left of each.
  const legs = [1, -1].flatMap((a) => [1, -1].map((k): Leg => {
    const stride = Math.sin(t + k * run * 0.374) * k * a
    const dx = motion * stride * (0.292 + 0.374 * run) + a * refuse * 0.216
    const x = a * (0.938 - (sit - flat) * 0.148 + fat * 0.19 + 1.17 * spread) - 0.339 + dx
    const y = motion * Math.max(0, k * a * Math.cos(t)) * (0.26 + 0.32 * run)
    const kick = swim * 0.74 * Math.sin(t + (k > 0 ? 0 : Math.PI) + (a > 0 ? 0 : 1.9))
    const hoof = at(f, [x, y + 0.24 * sit + 0.116 * flat + 1.22 * leap + 0.37 * fat, k * (0.58 + 0.27 * sit + 0.48 * flat + fat * 0.58)],
      0, k * (refuse * 0.148 + (sit - flat) * 0.42), dx * 0.643 + kick + a * (1.44 * spread + 0.13 * flat - 0.83 * (sit - flat)))
    const length = 1.356 + lift - 0.64 * (sit - flat)
    // Sitting, his thighs are inside him.
    const hip = mix3(atIn(hoof, [0, length, 0]), atIn(middle, [a * 0.72 + 0.12, -0.12, k * 0.5]), sit)
    return { hoof, hip, knee: mix3(atIn(hoof, [0.1 * run * motion * Math.max(0, stride), length * 0.5, 0]), mix3(hip, hoof.o, 0.6), sit) }
  })) as [Leg, Leg, Leg, Leg]
  const rump = at(middle, [-rx * 0.95, ry * 0.28, 0], 0, 0.592 * Math.sin(t) + refuse * 0.69,
    -0.41 - run - leap + sit * 0.79 - flat * 1.79)
  const down = Math.max(graze, 0.91 * Math.sin(eat * Math.PI)) * (1 - sit)
  const root = at(g, [0.697 + fat * 0.56, h + 0.358 - down * 0.336 - sit * 0.386, 0])
  const { yaw, pitch } = aim(root, p)
  const turn = clamp(yaw + refuse * 0.41 * Math.sin(t), -1.92, 1.92)
  const nod = (-0.194 - down * 0.559 - sleep * 0.32 + toss * 0.814 - sneeze * 0.48) * (1 - sit)
  const neck = at(root, [0.15 * Math.abs(turn), 0, -0.45 * Math.sin(turn)], turn, 0,
    nod + clamp(pitch, -0.53, 0.66))
  const head = at(neck, [0.77 - sit * 0.405 + flat * 0.26, 0.221 - sit * 0.21, 0], 0, 0, down * 0.377)
  const scale: V3 = [1 - 0.323 * sit, 1 - 0.41 * sit - 0.332 * flat, 1 - 0.092 * sit]
  const chewing = Math.max(chew, Math.abs(Math.sin(eat * 13)))
  const stretch = (q: Frame, [a, b, c]: V3): Frame => ({ o: q.o, x: mul(q.x, a), y: mul(q.y, b), z: mul(q.z, c) })
  const { head: seen, jaw } = oxen(s, {
    body: stretch(at(middle, [0.09, 0.03, 0]), [rx / 1.72, ry / 1.1, rz / 1.05]), head: stretch(head, scale), legs, coat: p.coat,
    tail: [rump.o, atIn(rump, [-0.12, -0.5 + sit * 0.3, 0]), atIn(rump, [-0.26, -1.02 + sit * 0.62, 0])],
    chew: chewing + sneeze * 1.6, ears: ears - sneeze, live: p.live,
    mien: { shut: Math.max(sleep, sneeze, refuse * 0.55), wide: Math.max(leap, toss), gaze: p.live ? undefined : [0, 0] },
  })
  if (sit < 0.7) collar(s, stretch(at(neck, [-0.05, 0, 0]), [0.95, 0.95, 0.97]), [down * 0.658 + 0.3 * motion * Math.sin(t * 2), 0.25 * motion * Math.sin(t)])
  if (tongue) puff(s, at(jaw, [0.473, 0, -0.24], 0, 0, -1.16), [0.39 * tongue, 0.105, 0.18], pink)
  if (daisy && eat < 0.99) flower(s, at(jaw, [0.24 - eat * 0.61, 0.14, 0.4 - eat * 0.48], -0.72, 0, 0.26 - 0.49 * chewing))
  const crown = at(seen, [0, 0.884, 0])
  return { crown: { ...crown, x: unit(crown.x), y: unit(crown.y), z: unit(crown.z) }, neck, back: at(middle, [0, ry, 0]) }
}
