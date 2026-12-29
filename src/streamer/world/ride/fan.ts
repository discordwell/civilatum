import { atIn, box, hex, tube, turned, type Ring, type V3 } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { STUFF, type Actor, type Site } from '../types'

// A fan as high as a house that blows across the way, all the time, and every two and a half seconds as hard as it can. One sees it
// coming: the blades get going first, then the ribbons on its grille stand out, and streaks of air run across the way.

const C = { blue: hex(0x3f9be0), dark: hex(0x3a4a63), steel: hex(0x8492a6), white: hex(0xfff6e6), red: hex(0xf0543f), yellow: hex(0xffc93c) } as const
const HIGH = 3.2
/** Metres a second in the middle of a gust; half the size of the box it blows in; and how long before the gust the blades start. */
const BLOWS = 27, HALF: V3 = [9, 4, 5], EARLY = 0.5

/** 0 to 1: how hard it blows, `t` seconds into the run. */
const gust = (t: number): number => 0.5 + 0.5 * Math.max(0, Math.sin(((((t % 2.5) + 2.5) % 2.5) / 1.8) * Math.PI)) ** 0.6

interface FanMe { turn: number; fast: number }

export function fan(site: Site, at: V3): void {
  const f = turned([at[0], HIGH, at[2]], 0)
  const ring = (r: number, x: number): Ring => ({ o: atIn(f, [x, 0, 0]), x: [0, 1, 0], z: [0, 0, 1], rx: r, rz: r })
  site.draw((s) => {
    // A drum that is open in front, and dark behind the blades.
    tube(s, [ring(3, -0.8), ring(3.2, 0.2), ring(2.95, 0.6)], { c: C.blue, stuff: STUFF.gloss, segs: 28, caps: false })
    tube(s, [ring(2.95, 0.6), ring(2.8, 0.55), ring(2.8, -0.6)], { c: C.dark, stuff: STUFF.matt, segs: 28, caps: false })
    tube(s, [ring(3, -0.62), ring(3, -0.8)], { c: C.dark, stuff: STUFF.matt, segs: 28 })
    box(s, turned([at[0] - 0.3, 0.2, at[2]], 0), [1.4, 0.3, 2.2], C.steel, STUFF.metal)
  }, { solid: true, floor: 'metal' })
  site.air({ id: 'fan', at: [at[0] + HALF[0], 3, at[2]], half: HALF, blow: (t) => [BLOWS * gust(t), 0, 0] })
  const blades: Actor<FanMe> = {
    id: 'fan', at,
    begin: () => ({ turn: 0, fast: 0 }),
    step(me, s) {
      const want = Math.max(gust(s.tick / 60 + EARLY), gust(s.tick / 60)) * 22
      me.fast += (want - me.fast) * (want > me.fast ? 0.09 : 0.018)
      me.turn = (me.turn + me.fast / 60) % (Math.PI * 2)
    },
    draw(me, sink, s) {
      const t = s.tick / 60
      const now = gust(t)
      for (let k = 0; k < 3; k++) {
        const a = me.turn + (k / 3) * Math.PI * 2
        const out = turned([at[0] + 0.05, HIGH + Math.sin(a) * 1.5, at[2] + Math.cos(a) * 1.5], 0, -a, 0)
        // Each blade stands a little across, like a ship's screw.
        const [c, n] = [Math.cos(0.5), Math.sin(0.5)]
        const x: V3 = [out.x[0] * c + out.y[0] * n, out.x[1] * c + out.y[1] * n, out.x[2] * c + out.y[2] * n]
        const y: V3 = [out.y[0] * c - out.x[0] * n, out.y[1] * c - out.x[1] * n, out.y[2] * c - out.x[2] * n]
        box(sink, { ...out, x, y }, [0.07, 0.72, 1.15], k ? C.white : C.yellow, STUFF.flat)
      }
      tube(sink, [ring(0.42, -0.3), ring(0.46, 0.2), ring(0.2, 0.42)], { c: C.red, stuff: STUFF.gloss, segs: 14 })
      // The grille, and ribbons on it.
      for (const r of [1.15, 2.1]) tube(sink, [ring(r + 0.05, 0.62), ring(r + 0.05, 0.7), ring(r - 0.05, 0.7), ring(r - 0.05, 0.62)], { c: C.steel, stuff: STUFF.metal, segs: 24, caps: false })
      for (let k = 0; k < 4; k++) box(sink, turned([at[0] + 0.66, HIGH, at[2]], 0, (k / 4) * Math.PI, 0), [0.04, 0.04, 2.9], C.steel, STUFF.metal)
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + 0.3
        const from: V3 = [at[0] + 0.72, HIGH + Math.sin(a) * 2.1, at[2] + Math.cos(a) * 2.1]
        ribbon(from, clamp(now * 1.3 + me.fast * 0.012), t * 17 + k * 2.1, k % 2 ? C.red : C.white)
      }
      if (now > 0.12) for (let i = 0; i < 12; i++) streak(i)

      function ribbon(o: V3, up: number, wave: number, c: typeof C.red): void {
        const n = 7
        const point = (j: number): V3 => {
          const u = j / n
          const [ahead, down] = [2.5 * u * up, 1.5 * u * (1 - up) + 0.5 * u * u * up]
          return [o[0] + ahead + 0.04 * j * (1 - up), o[1] - down + Math.sin(wave - j * 1.1) * 0.24 * u * up, o[2] + Math.cos(wave * 0.8 - j) * 0.16 * u]
        }
        for (let j = 0; j < n; j++) {
          const [p, q] = [point(j), point(j + 1)]
          const [w0, w1] = [0.13, j === n - 1 ? 0.02 : 0.13]
          for (const side of [1, -1]) sink.quad([p[0], p[1], p[2] - w0], [p[0], p[1], p[2] + w0], [q[0], q[1], q[2] + w1], [q[0], q[1], q[2] - w1], [0, side, 0], c, STUFF.flat)
        }
      }
      /** A long thin stroke of white that crosses the way in half a second. */
      function streak(i: number): void {
        const u = (t * (1.5 + (i % 3) * 0.25) + i * 0.37) % 1
        const [y, z] = [0.7 + ((i * 0.618) % 1) * 4.6, at[2] + (((i * 0.382) % 1) - 0.5) * 6.4]
        const [long, thick] = [2.6 * now, 0.055 * now * Math.sin(u * Math.PI)]
        if (thick < 0.008) return
        const x = at[0] + 1.2 + u * 16
        box(sink, turned([x, y + Math.sin(u * 5 + i) * 0.2, z], 0), [long / 2, thick, thick], C.white, STUFF.flat)
      }
    },
  }
  site.actor(blades)
}
