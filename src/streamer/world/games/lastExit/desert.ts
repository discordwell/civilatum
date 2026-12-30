// The desert: a church, telephone poles all the way on the right, a filling station the road goes through, and two hairpins up a red
// cliff from which one sees what is coming.
import { atIn, hex, mul, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, line, white } from '../../../roll/props/kit'
import { cactus, cactusSolid, church, rock, rockSolid, skull, tumbleweed } from '../../places/exit/roadside'
import { canopy, canopySolid, kiosk, kioskSolid, oddments, priceBoard, priceSolid, pump, pumpSolid, WARM } from '../../places/exit/station'
import { pole, poleSolid } from '../../places/exit/wires'
import { board, write } from '../../signs'
import { STUFF, type LooseKind, type Place, type Prop } from '../../types'
import { at as wayAt, beside, clear, FROM, GAP } from './way'

/** Where Mom pulls the handbrake: the car stands under the canopy. */
export const STOP = 690
export const CHURCH = 486
/** The loo is to the right of the canopy, its door towards the road. */
export const LOO = { way: STOP + 3, off: 15.5 }

const here = (way: number, off: number, up = 0, turn = 0): Frame => turned(beside(way, off, up), wayAt(way).yaw + turn)

const CACTI: Prop[] = [0, 1, 2].map((m) => ({ id: `lastExit.cactus${m}`, seen: 260, draw: (s) => cactus(s, WORLD, m), solid: (s) => cactusSolid(s, WORLD, m) }))
const ROCKS: Prop[] = [0, 1, 2].map((m) => ({ id: `lastExit.rock${m}`, seen: 400, draw: (s) => rock(s, WORLD, m), solid: (s) => rockSolid(s, WORLD) }))
const SKULL: Prop = { id: 'lastExit.skull', seen: 120, draw: (s) => skull(s) }
const BUSH: LooseKind = { id: 'lastExit.bush', shape: 'ball', half: [0.62, 0.62, 0.62], mass: 0.03, bounce: 0.6, noise: 'twigs', back: 0, draw: (s) => tumbleweed(s) }

/** A telephone pole each so many metres, on the right, from the bridge to the top of the cliff. */
const APART = 41
export const POLES: readonly number[] = Array.from({ length: 11 }, (_, i) => FROM.desert + 6 + i * APART).filter((w) => Math.abs(w - STOP) > 13 && w < FROM.climb + 60 && clear(beside(w, 17.5)[0], beside(w, 17.5)[2], 12))
const POLE_OFF = 17.5, POLE_HIGH = 9.5
export const poleAt = (way: number): V3 => beside(way, POLE_OFF)

/** A table mountain: it stands far off and is never reached. */
function mesa(s: Sink, f: Frame, r: number, high: number, k: number) {
  const bands = [[0, 1.25, 0xb14b3a], [0.3, 1.02, 0xc9573f], [0.42, 1, 0xe37a4c], [0.72, 0.93, 0xc9573f], [0.8, 0.96, 0xf09a5e], [1, 0.9, 0xf4b072]] as const
  const n = 13
  const p = (j: number, i: number): V3 => {
    const [y, w] = bands[j]!, a = (i / n) * Math.PI * 2, q = r * w * (1 + 0.17 * Math.sin(i * 2.3 + k) + 0.1 * Math.sin(i * 4.7 + k * 2))
    return atIn(f, [Math.cos(a) * q * 1.5, y * high, Math.sin(a) * q])
  }
  for (let j = 0; j < bands.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2
    s.quad(p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i), [Math.cos(a) * 0.94, 0.34, Math.sin(a) * 0.94], hex(bands[j]![2]), STUFF.stone)
  }
  for (let i = 1; i < n - 1; i++) s.quad(p(5, 0), p(5, i), p(5, i + 1), p(5, i + 1), [0, 1, 0], hex(0xf4b072), 0)
}

/** A billboard on two legs. One reads it on the way. */
function billboard(s: Sink, f: Frame, text: string, seed: number, tint = white) {
  for (const z of [-2.6, 2.6]) line(s, f, [0, -0.5, z], [0, 3.2, z], 0.16, hex(0x7a4a3a), 6)
  block(s, at(f, [0, 4.6, 0]), [0.14, 1.7, 4], tint, 0.05)
  block(s, at(f, [0.04, 4.6, 0]), [0.14, 1.82, 4.12], hex(0x7a4a3a), 0.05)
  write(s, at(f, [-0.17, 4.6, 0], -Math.PI / 2), text, { high: 1.05, wide: 7.2, tall: 2.9, lines: 2, seed })
}

export const desert: Place = {
  id: 'desert', file: 'last exit', x: 0, z: 0, rx: 0, rz: 0,
  *build(site) {
    const dice = site.dice
    // ---- poles and wires
    site.draw((s) => { for (const w of POLES) pole(s, { ...here(w, POLE_OFF), o: ground(site, poleAt(w)) }, POLE_HIGH) }, { seen: 500 })
    site.draw((s) => { for (const w of POLES) poleSolid(s, { ...here(w, POLE_OFF), o: ground(site, poleAt(w)) }, POLE_HIGH) }, { solid: 'only' })
    yield
    // ---- the church, left
    const c = here(CHURCH, -21, 0, 0)
    const chapel = turned([c.o[0], site.land(c.o[0], c.o[2]), c.o[2]], wayAt(CHURCH).yaw - Math.PI / 2)
    site.draw((s) => church(s, chapel), { solid: true, seen: 500 })
    // ---- the filling station: the road goes through under its canopy
    const mid = here(STOP, 0)
    // Twice as high as any other: somebody has been here before with a tower on his roof.
    const lane: Frame = { o: mid.o, x: mul(mid.x, 1.12), y: mul(mid.y, 1.92), z: mul(mid.z, 1.2) }
    site.draw((s) => {
      canopy(s, lane, 1)
      pump(s, at(mid, [-1.6, 0, 7.6]))
      pump(s, at(mid, [2.4, 0, 7.6]))
      oddments(s, at(mid, [5.2, 0, 8.4]))
      kiosk(s, at(mid, [-1, 0, -14.5], -Math.PI / 2), 1)
      priceBoard(s, at(mid, [-21, 0, 15.5], Math.PI))
      write(s, at(mid, [-21.27, 7.2, 15.5], -Math.PI / 2), 'GAS\nyes', { high: 1.15, wide: 3.6, tall: 2.7, lines: 2, seed: 3, colour: WARM, stuff: STUFF.glow })
      // A flat place of concrete for all that.
      block(s, at(mid, [0, -0.13, 9.5]), [13, 0.16, 6.6], hex(0xd9b8a4), 0.05, STUFF.stone)
      block(s, at(mid, [-1, -0.13, -9]), [10, 0.16, 5.2], hex(0xd9b8a4), 0.05, STUFF.stone)
    }, { seen: 500 })
    site.draw((s) => {
      canopySolid(s, lane)
      pumpSolid(s, at(mid, [-1.6, 0, 7.6]))
      pumpSolid(s, at(mid, [2.4, 0, 7.6]))
      kioskSolid(s, at(mid, [-1, 0, -14.5], -Math.PI / 2))
      priceSolid(s, at(mid, [-21, 0, 15.5], Math.PI))
      block(s, at(mid, [0, -0.13, 9.5]), [13, 0.16, 6.6], white, 0.05)
      block(s, at(mid, [-1, -0.13, -9]), [10, 0.16, 5.2], white, 0.05)
    }, { solid: 'only' })
    yield
    // ---- what grows and lies there
    for (let w = FROM.desert + 8; w < FROM.climb + 40; w += 9) for (const side of [-1, 1]) {
      if (Math.abs(w - STOP) < 30 || (side < 0 && Math.abs(w - CHURCH) < 17)) continue
      const far = side > 0 ? 14 + dice() * 24 : 11 + dice() * 24
      if (side > 0 && Math.abs(far - POLE_OFF) < 2.5) continue
      const [x, , z] = beside(w + dice() * 7, side * far), what = dice()
      if (!clear(x, z, 9.5)) continue
      if (what < 0.5) site.put(CACTI[Math.floor(dice() * 3)]!, x, z, { yaw: dice() * 6, size: 0.8 + dice() * 0.6 })
      else if (what < 0.86) site.put(ROCKS[Math.floor(dice() * 3)]!, x, z, { yaw: dice() * 6, size: 0.4 + dice() * 1.1 })
      else if (what < 0.93) site.put(SKULL, x, z, { yaw: dice() * 6 })
      else site.loose(BUSH, x, z)
    }
    for (let i = 0; i < 9; i++) {
      const [x, , z] = beside(FROM.desert + 30 + i * 33, (dice() - 0.5) * 16)
      if (Math.abs(FROM.desert + 30 + i * 33 - STOP) > 20) site.loose(BUSH, x, z)
    }
    yield
    // ---- far off
    site.draw((s) => {
      for (const [x, z, r, h, k] of [[-120, -150, 26, 34, 1], [10, -175, 34, 46, 2], [120, -160, 22, 30, 3], [-60, 190, 30, 38, 4], [70, 205, 38, 52, 5], [200, 190, 26, 36, 6], [-190, 150, 20, 26, 7], [250, -170, 30, 40, 8]] as const)
        mesa(s, turned([x, 0, z], k), r, h, k)
    }, { seen: 900 })
    // ---- the hairpins: VIEW, and an arrow to nothing
    const v = here(FROM.climb + 128, 8.4, 0, -0.5)
    const view = board('VIEW →', 'wood', { post: 1.6 })
    site.put(view, v.o[0], v.o[2], { yaw: wayAt(FROM.climb + 128).yaw + Math.PI })
    // How far it is to where they are going, by its name. A stranger drove for minutes and did not know (2026-12-29).
    const there = [1100, 900, 600, 300].map((m, i) => [1500 - m, [13, 14, 13, 14][i]!, `THERE ${m} m`, 11 + i] as const)
    for (const [w, off, text, seed] of [[FROM.desert + 62, -16, 'NO GAS FOR 200 m', 2], [FROM.climb + 14, 14, 'YOU ARE LEAVING', 5], ...there, [GAP.from - 44, 11, 'THERE: OTHER SIDE', 17]] as const) {
      const f = here(w, off)
      site.draw((s) => billboard(s, { ...f, o: ground(site, f.o) }, text, seed), { solid: true, seen: 400 })
    }
  },
}
const ground = (site: { land(x: number, z: number): number }, p: V3): V3 => [p[0], site.land(p[0], p[2]) || p[1], p[2]]
