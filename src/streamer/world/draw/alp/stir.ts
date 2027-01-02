// The grass answers him: a square of springs round him, each a spot of the meadow that is pushed aside as he comes, swings back when he has gone, and lies flat for a while where his wheel has been. As draw/tread.ts it lives beside the state and is
// worked out from where he is, so a film makes the same one again.
import type { State, World } from '../../types'
import { cheeseOf } from '../../ride/skid'
import { bindTexture, openTexture, type GL, type Pass } from '../gpu'

/** Points on a side, and metres from one to the next. The square goes round and round under the whole map. */
const DOTS = 96, STEP = 0.5
/** How stiff a spot is, how soon it comes to rest, and in how many seconds what lies flat has got up by two thirds. */
const STIFF = 26, DAMP = 1.9, RISES = 8
/** Metres round his wheel in which it is pushed, and in which it lies flat: a track a hand broader than his cheese, or the blades beside it close over it before anybody has seen it. */
const PUSH = 2.3, FLAT = 1.45
/** How far what lies flat leans the way he went. As long as it lies it does: a track has a direction (two art directors, 2027-01-02). */
const COMBED = 0.9
/** Ticks made up for at once, at the most: whoever looks again after a minute sees what the last second has done. */
const MOST = 90
const DT = 1 / 60

export function stir(gl: GL) {
  const tex = gl.createTexture()
  /** Which way it leans (x, z), how fast that changes, how flat it lies. */
  const x = new Float32Array(DOTS * DOTS), z = x.slice(), u = x.slice(), v = x.slice(), flat = x.slice(), wayX = x.slice(), wayZ = x.slice(), data = new Float32Array(DOTS * DOTS * 4)
  openTexture(gl, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, DOTS, DOTS, 0, gl.RGBA, gl.FLOAT, data)
  for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k!, w!)
  let last: { w: World; tick: number; x: number; z: number } | null = null
  let awake = false
  const wrap = (i: number): number => ((i % DOTS) + DOTS) % DOTS
  /** All springs, once. */
  const swing = (): void => {
    const calm = Math.exp(-DT / RISES), drag = 1 - DAMP * DT
    let most = 0
    for (let k = 0; k < x.length; k++) {
      const a = x[k]!, b = z[k]!
      if (!a && !b && !flat[k]) continue
      const lies = flat[k]! * COMBED, c = (u[k]! - STIFF * (a - wayX[k]! * lies) * DT) * drag, d = (v[k]! - STIFF * (b - wayZ[k]! * lies) * DT) * drag
      u[k] = c
      v[k] = d
      x[k] = a + c * DT
      z[k] = b + d * DT
      flat[k]! *= calm
      const much = Math.abs(a) + Math.abs(b) + Math.abs(c) + flat[k]!
      if (much < 0.004) x[k] = z[k] = u[k] = v[k] = flat[k] = 0
      else if (much > most) most = much
    }
    awake = most > 0
  }
  /** Something round is at (px, pz), and has come from (vx, vz) metres a tick. */
  const push = (px: number, pz: number, vx: number, vz: number, wide: number, low: number): void => {
    const speed = Math.hypot(vx, vz), fast = Math.min(1, speed / 0.12)
    for (let j = Math.floor((pz - wide) / STEP); j <= (pz + wide) / STEP; j++) for (let i = Math.floor((px - wide) / STEP); i <= (px + wide) / STEP; i++) {
      const [dx, dz] = [i * STEP - px, j * STEP - pz], far = Math.hypot(dx, dz)
      if (far > wide) continue
      const k = wrap(j) * DOTS + wrap(i), near = 1 - far / wide, l = Math.max(far, 0.25)
      // Aside, and a little along with him: it is his bow wave.
      const much = near * (0.55 + 0.75 * fast), tx = (dx / l) * much + vx * 2.2 * near, tz = (dz / l) * much + vz * 2.2 * near
      const soon = 0.22 + 0.4 * near
      u[k]! += (tx - x[k]!) * soon * 9
      v[k]! += (tz - z[k]!) * soon * 9
      x[k]! += (tx - x[k]!) * soon * 0.5
      z[k]! += (tz - z[k]!) * soon * 0.5
      if (far < low) {
        flat[k] = Math.max(flat[k]!, Math.min(1, (low - far) / (low * 0.45)))
        if (speed > 0.01) [wayX[k], wayZ[k]] = [vx / speed, vz / speed]
      }
      awake = true
    }
  }
  return {
    follow(w: World, s: State) {
      const { ride, fall, tick } = s, on = fall ? cheeseOf(s, fall).at : ride.at
      const fresh = !last || last.w !== w || tick < last.tick || Math.hypot(on[0] - last.x, on[2] - last.z) > (tick - last.tick + 1) * 1.2
      if (fresh) {
        for (const a of [x, z, u, v, flat, wayX, wayZ]) a.fill(0)
        last = { w, tick, x: on[0], z: on[2] }
        awake = false
      }
      const { x: fx, z: fz, tick: from } = last!, ticks = Math.min(MOST, tick - from)
      if (!ticks && !fresh) return
      const [sx, sz] = [(on[0] - fx) / Math.max(1, tick - from), (on[2] - fz) / Math.max(1, tick - from)]
      const low = fall ? 0 : ride.air
      for (let n = 1; n <= Math.max(1, ticks); n++) {
        if (awake) swing()
        const back = ticks - n
        if (low < 1.6) push(on[0] - sx * back, on[2] - sz * back, sx, sz, fall ? 2.9 : PUSH, fall ? 1.9 : FLAT)
        if (fall && fall.him.at[1] - on[1] < 2) push(fall.him.at[0], fall.him.at[2], 0, 0, 2.2, 1.4)
      }
      last = { w, tick, x: on[0], z: on[2] }
      for (let k = 0; k < x.length; k++) {
        data[k * 4] = x[k]!
        data[k * 4 + 1] = z[k]!
        data[k * 4 + 2] = flat[k]!
      }
      openTexture(gl, tex)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DOTS, DOTS, gl.RGBA, gl.FLOAT, data)
    },
    bind(p: Pass, slot: number) {
      if (!p.at('stir')) return
      bindTexture(gl, slot, tex)
      p.int('stir', slot)
      gl.uniform3f(p.at('stirAt'), 1 / (DOTS * STEP), 0.5 / DOTS, 1)
    },
    dispose() { gl.deleteTexture(tex) },
  }
}
