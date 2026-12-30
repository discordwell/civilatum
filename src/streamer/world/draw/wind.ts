import type { State, V3, World } from '../types'
import type { Pass } from './gpu'
import { bindTexture } from './gpu'

// The moving air round the eye (World.airs: gusts, fans, a storm that breathes), as a small picture of metres a second, so that
// one sees the grass lie down before it pushes him.

const SIDE = 34
const STEP = 5
/** What has been blown down gets up again in a second: how much of the wind so many seconds ago one still sees. */
const AFTER = [[0, 1], [0.3, 0.85], [0.6, 0.6], [0.9, 0.35], [1.2, 0.15]] as const

/** The windsock's: metres round him, metres a second it blows and its gusts run, metres from one to the next (times two pi). */
const SOCK = { far: 60, blows: 11, runs: 27, long: 5.5 }

export const WIND = `
uniform sampler2D wind;
uniform vec3 windAt; // its middle; 1 if any air moves in it
vec2 windHere(vec2 p){
  if(windAt.z<.5) return vec2(0.);
  vec2 u=(p-windAt.xy)/${(SIDE * STEP).toFixed(1)}+.5;
  if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) return vec2(0.);
  return textureLod(wind,u,0.).rg;
}`

export function wind(gl: WebGL2RenderingContext) {
  const tex = gl.createTexture()
  const data = new Float32Array(SIDE * SIDE * 2)
  bindTexture(gl, 0, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, SIDE, SIDE, 0, gl.RG, gl.FLOAT, data)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k!, v!)
  let at: [number, number, number] = [0, 0, 0], then = -1
  return {
    follow(w: World, s: State, eye: V3) {
      const [mx, mz] = [Math.round(eye[0] / STEP) * STEP, Math.round(eye[2] / STEP) * STEP]
      // It blows on for two ticks as it did.
      if (then >= 0 && s.tick - then < 2 && s.tick >= then && at[0] === mx && at[1] === mz) return
      then = s.tick
      const from = [mx - (SIDE * STEP) / 2 + STEP / 2, mz - (SIDE * STEP) / 2 + STEP / 2]
      let any = false
      for (const a of w.airs) {
        const [i0, i1] = [a.at[0] - a.half[0], a.at[0] + a.half[0]].map((x, k) => Math.min(SIDE - 1, Math.max(0, (k ? Math.floor : Math.ceil)((x - from[0]!) / STEP))))
        const [j0, j1] = [a.at[2] - a.half[2], a.at[2] + a.half[2]].map((z, k) => Math.min(SIDE - 1, Math.max(0, (k ? Math.floor : Math.ceil)((z - from[1]!) / STEP))))
        if (Math.abs(a.at[0] - mx) > a.half[0] + (SIDE * STEP) / 2 || Math.abs(a.at[2] - mz) > a.half[2] + (SIDE * STEP) / 2) continue
        for (let j = j0!; j <= j1!; j++) for (let i = i0!; i <= i1!; i++) {
          const p: V3 = [from[0]! + i * STEP, a.at[1], from[1]! + j * STEP]
          let [x, z] = [0, 0]
          for (const [late, much] of AFTER) {
            const b = a.blow(s.tick / 60 - late, s.seed, p)
            if (Math.hypot(b[0], b[2]) * much > Math.hypot(x, z)) [x, z] = [b[0] * much, b[2] * much]
          }
          if (!x && !z) continue
          if (!any) data.fill(0)
          any = true
          data[(j * SIDE + i) * 2] += x
          data[(j * SIDE + i) * 2 + 1] += z
        }
      }
      // The wind that comes along with the windsock on his head (hats/works/air.ts): one sees each gust run ahead of him over the lawn.
      const sock = s.top?.id === 'windsock' && !s.fall ? s.top.on : 0
      if (sock > 0.05) {
        if (!any) data.fill(0)
        any = true
        const [hx, , hz] = s.ride.at, [ax, az] = [Math.cos(s.ride.yaw), -Math.sin(s.ride.yaw)]
        for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
          const [x, z] = [from[0]! + i * STEP - hx, from[1]! + j * STEP - hz], far = Math.hypot(x, z)
          if (far > SOCK.far) continue
          const wave = Math.max(0, Math.sin((x * ax + z * az - (s.tick / 60) * SOCK.runs) / SOCK.long))
          const k = sock * SOCK.blows * (0.25 + 0.75 * wave * wave) * Math.min(1, (SOCK.far - far) / 15)
          data[(j * SIDE + i) * 2] += ax * k
          data[(j * SIDE + i) * 2 + 1] += az * k
        }
      }
      at = [mx, mz, +any]
      if (!any) return
      bindTexture(gl, 10, tex)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RG, gl.FLOAT, data)
    },
    bind(p: Pass) {
      if (!p.at('wind')) return
      bindTexture(gl, 10, tex)
      gl.uniform1i(p.at('wind'), 10)
      gl.uniform3f(p.at('windAt'), ...at)
    },
    /**
     * For a pass in which nothing bends, a shadow's: the sampler has to have a texture of its kind all the same. Left alone it read whatever slot 0 held, in the first
     * picture a shadow map, and WebGL dropped every tree out of the shadows, which are then kept until the eye has gone ten metres (2026-12-29).
     */
    calm(p: Pass) {
      if (!p.at('wind')) return
      bindTexture(gl, 10, tex)
      gl.uniform1i(p.at('wind'), 10)
    },
    dispose() { gl.deleteTexture(tex) },
  }
}
