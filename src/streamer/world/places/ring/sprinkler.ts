import { add, along, hex, stamp, tube, turned, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, partOf, puff } from '../../../roll/props/kit'
import { hash } from '../../land/noise'
import { STUFF, type Actor, type Prop, type Site } from '../../types'

// The sprinkler in the meadow, as large as a garden one is to him, and it has been on since the first day. In its spray stands the rainbow (rainbow.ts). Its hose goes through half the meadow to the
// road, and there it lies: nobody has ever put it on a tap.

const AT = [-49, 131.5] as const, HIGH = 2.1
const GREEN = hex(0x1d8f6a), BRASS = hex(0xe0a73c), RED = hex(0xe8452f), HOSE = hex(0xf2683c), BAND = hex(0xffd9a0), WET = hex(0xe2f3fb)
const ARMS = 3, LONG = 2.3
/** Once round in so many seconds; how fast the water leaves, how steep, and how it falls. */
const ROUND = 4.2, FAST = 14.5, STEEP = 0.92, FALLS = 11.5
/** A drop every so many ticks from each arm, and so many of them in the air. */
const EVERY = 2, DROPS = 62
const { flat, gloss, metal, rubber } = STUFF

/** The way the hose goes, from the sprinkler to the edge of the road to the mountain: with a loop, as one that has been thrown there. */
const WAY: readonly (readonly [x: number, z: number])[] = [[-47.4, 130.6], [-43, 127.6], [-38.5, 128.8], [-35, 132], [-31.6, 130.4], [-31.4, 126.4], [-35, 125.2], [-36.6, 128.4], [-32.6, 131.8], [-27, 130.6], [-23.4, 126.6], [-18.6, 126], [-15, 128.6]]
function hose(site: Site): Prop {
  const smooth: V3[] = []
  for (let i = 0; i < WAY.length - 1; i++) for (let k = 0; k < 7; k++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => WAY[Math.min(WAY.length - 1, Math.max(0, i + j))]!) as [typeof WAY[0], typeof WAY[0], typeof WAY[0], typeof WAY[0]]
    const u = k / 7, at = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u)
    const [x, z] = [at(0), at(1)]
    // Where it crosses itself it lies on itself.
    smooth.push([x - AT[0], site.land(x, z) - site.land(...AT) + (i === 8 && k < 4 ? 0.44 : 0.14), z - AT[1]])
  }
  return {
    id: 'ring.hose', seen: 170,
    draw(s) {
      tube(s, along(smooth, () => 0.19, [0, 1, 0]), { c: HOSE, segs: 9, stuff: rubber })
      // A light stripe along it, as such hoses have one.
      tube(s, along(smooth.map((p): V3 => [p[0], p[1] + 0.155, p[2]]), () => 0.07, [0, 1, 0]), { c: BAND, segs: 4, caps: false, stuff: rubber })
      const [p, q] = [smooth.at(-2)!, smooth.at(-1)!], way = unit([q[0] - p[0], 0, q[2] - p[2]])
      tube(s, along([add(q, way, -0.1), add(q, way, 0.5), add(q, way, 0.52), add(q, way, 0.85)], (u) => (u < 0.5 ? 0.24 : 0.29), [0, 1, 0]), { c: BRASS, segs: 9, stuff: metal })
    },
    far(s) { tube(s, along(smooth.filter((_, i) => i % 3 === 0), () => 0.19, [0, 1, 0]), { c: HOSE, segs: 4, caps: false, stuff: rubber }) },
  }
}

const turns = (tick: number): number => (tick / 60 / ROUND) * Math.PI * 2
/** What stands still of it, and what goes round. */
const foot = (s: Sink): void => {
  lathe(s, turned([0, 0, 0], 0), [[0, 1.7, GREEN], [0.16, 1.75], [0.34, 1.5], [0.5, 0.62], [1.3, 0.42], [1.42, 0.55, BRASS], [1.66, 0.55]], GREEN, 20, gloss)
  for (let i = 0; i < 6; i++) puff(s, turned([Math.cos(i * 1.047) * 1.42, 0.3, Math.sin(i * 1.047) * 1.42], 0), [0.16, 0.12, 0.16], BRASS, 7, metal)
}
const head = (s: Sink): void => {
  lathe(s, turned([0, 0, 0], 0), [[-0.4, 0.4, RED], [-0.1, 0.62], [0.2, 0.55], [0.42, 0.2]], RED, 16, gloss)
  for (let k = 0; k < ARMS; k++) {
    const a = (k / ARMS) * Math.PI * 2
    // Each arm bends back against the way it goes.
    const p = (r: number, y: number, by: number): V3 => [Math.cos(a - by) * r, y, -Math.sin(a - by) * r]
    tube(s, along([p(0.3, 0, 0), p(1.2, 0.05, 0), p(1.9, 0.15, 0.05), p(LONG, 0.5, 0.18)], (u) => 0.17 - 0.05 * u, [0, 1, 0]), { c: BRASS, segs: 8, stuff: metal })
    puff(s, turned(p(LONG, 0.56, 0.2), 0), [0.19, 0.19, 0.19], RED, 8, gloss)
  }
}

export function sprinkler(site: Site): void {
  const [x, z] = AT, y = site.land(x, z)
  site.put(hose(site), x, z)
  const still = partOf(foot), round = partOf(head)
  const me: Actor<0> = {
    id: 'ring.sprinkler', at: [x, y, z], wakes: 150, seen: 190, sudden: true,
    begin: () => 0,
    step() {},
    body: () => [{ shape: 'post', f: turned([x, y + 0.8, z], 0), half: [1.1, 1, 1.1], floor: 'metal' }],
    draw(_me, sink, s, shot) {
      stamp(sink, still, turned([x, y - 0.05, z], 0))
      stamp(sink, round, turned([x, y + HIGH - 0.1, z], turns(s.tick)))
      const far = Math.hypot(shot.at[0] - x, shot.at[2] - z) > 90, first = Math.floor(s.tick / EVERY)
      for (let k = 0; k < ARMS; k++) for (let j = 0; j < DROPS; j += far ? 2 : 1) {
        const n = first - j, t = (s.tick - n * EVERY) / 60, [a, b, c] = [hash(n, k, 81), hash(n, k, 82), hash(n, k, 83)]
        // It leaves the arm where that was then, and drifts apart on its way.
        const way = turns(n * EVERY) + (k / ARMS) * Math.PI * 2 - 0.25 + (a - 0.5) * 0.16, v = FAST * (0.86 + 0.2 * b), [level, up] = [v * Math.cos(STEEP), v * Math.sin(STEEP)]
        const r = LONG + level * t, o: V3 = [x + Math.cos(way) * r, y + HIGH + 0.6 + up * t - FALLS * t * t / 2, z - Math.sin(way) * r]
        if (o[1] < site.land(o[0], o[2]) + 0.05) continue
        drop(sink, o, unit([Math.cos(way) * level, up - FALLS * t, -Math.sin(way) * level]), 0.028 + 0.03 * c + 0.012 * t, 0.3 + 0.35 * b, WET)
      }
    },
  }
  site.actor(me)
}
/** A bead of water, drawn out along its way. */
export function drop(s: Sink, o: V3, way: V3, r: number, long: number, c: RGB): void {
  // One that falls straight down has no side of its own.
  const u: V3 = Math.hypot(way[0], way[2]) < 0.01 ? [1, 0, 0] : unit([way[2], 0, -way[0]]), v: V3 = [way[1] * u[2] - way[2] * u[1], way[2] * u[0] - way[0] * u[2], way[0] * u[1] - way[1] * u[0]]
  const [p, q] = [add(o, way, long), add(o, way, -long)], side = [u, v, [-u[0], -u[1], -u[2]] as V3, [-v[0], -v[1], -v[2]] as V3]
  s.room(24)
  for (let i = 0; i < 4; i++) {
    const [a, b] = [side[i]!, side[(i + 1) % 4]!], n = unit(add(a, b))
    for (const e of [p, q]) for (const w of [e, add(o, a, r), add(o, b, r)]) s.corner(w[0], w[1], w[2], n[0], n[1], n[2], c, flat)
  }
}
