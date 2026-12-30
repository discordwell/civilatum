import type { State, World } from '../types'
import { headway } from '../ride/splat'
import { within } from '../fx/print'
import { bindTexture, type GL, type Pass } from './gpu'

// Where he has been: for each spot of the ground the moment he rolled over it, in a picture that goes round and round under the whole map. Grass lies down there and
// gets up again, sand and mud keep a groove for a while.

const DOTS = 256
/** Metres a point of it covers. */
const STEP = 0.25
/** Seconds after which nothing is left of it. */
const LASTS = { grass: 7, sand: 26 }

export const TREAD = `
uniform highp sampler2D tread;
/** 1 where he has just been, down to 0. */
float trodden(vec2 p, float lasts){
  vec2 g=p/${STEP}-.5, i=floor(g), f=g-i;
  float sum=0.;
  for(int k=0;k<4;k++){
    vec2 o=vec2(k&1,k>>1);
    float t=time-texelFetch(tread,ivec2(mod(i+o,${DOTS}.)),0).r;
    sum+=(t<0.?0.:max(1.-t/lasts,0.))*mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y);
  }
  return sum;
}
const float GRASS_UP=${LASTS.grass}., SAND_UP=${LASTS.sand}.;`

const NEVER = -1e4

export function tread(gl: GL) {
  const tex = gl.createTexture()
  const data = new Float32Array(DOTS * DOTS).fill(NEVER)
  bindTexture(gl, 0, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, DOTS, DOTS, 0, gl.RED, gl.FLOAT, data)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k!, v!)
  let last: { w: World; tick: number; x: number; z: number } | null = null
  /** The tick at which what lies under ice and ink was pressed down last. */
  let held = 0
  /** Under the ice of the storm cloud (hats/works/voice.ts) no blade gets up again before it has melted, and none under what a marker has written on them (isle/pocket/pen.ts). */
  const holds = (s: State): void => {
    const ink = s.gifts?.ink
    if ((!s.slick?.length && !ink?.length) || (s.tick >= held && s.tick < held + 12)) return
    held = s.tick
    const rows = new Set<number>()
    const down = (x: number, z: number, wide: number): void => {
      if (Math.hypot(x - s.ride.at[0], z - s.ride.at[2]) > (DOTS * STEP) / 2 - wide - 1) return
      for (let j = Math.floor((z - wide) / STEP); j <= (z + wide) / STEP; j++) for (let i = Math.floor((x - wide) / STEP); i <= (x + wide) / STEP; i++) {
        if (Math.hypot((i + 0.5) * STEP - x, (j + 0.5) * STEP - z) > wide) continue
        data[wrap(j) * DOTS + wrap(i)] = s.tick / 60
        rows.add(wrap(j))
      }
    }
    for (const { at: [x, , z], r, ice } of s.slick ?? []) if (ice !== undefined) down(x, z, r * 1.3)
    for (const d of ink ?? []) for (let i = 1; i < d.length; i += 3) down(d[i]!, d[i + 2]!, 0.42)
    if (rows.size) upload(rows)
  }
  const wrap = (i: number): number => ((i % DOTS) + DOTS) % DOTS
  /** The tick of the last fall whose shape is in it. */
  let shape = -1
  const upload = (rows: Iterable<number>): void => {
    bindTexture(gl, 0, tex)
    for (const j of rows) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j, DOTS, 1, gl.RED, gl.FLOAT, data, j * DOTS)
  }
  /** He has come down hard on something soft: all of him, and not only a rut. */
  function press(s: State): void {
    const f = s.fall, h = f?.hit
    if (!h || h.how !== 'shape' || h.tick === shape) return
    shape = h.tick
    const rows = new Set<number>(), [x, , z] = h.at, R = 2.2
    for (let j = Math.floor((z - R) / STEP); j <= (z + R) / STEP; j++) for (let i = Math.floor((x - R) / STEP); i <= (x + R) / STEP; i++) {
      if (!within(((i + 0.5) * STEP - x) / 0.84, ((j + 0.5) * STEP - z) / 0.84, headway(f))) continue
      data[wrap(j) * DOTS + wrap(i)] = s.tick / 60
      rows.add(wrap(j))
    }
    upload(rows)
  }
  return {
    follow(w: World, s: State) {
      const { ride, tick } = s
      const [x, , z] = ride.at
      if (!last || last.w !== w || tick < last.tick) {
        data.fill(NEVER)
        bindTexture(gl, 0, tex)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DOTS, DOTS, gl.RED, gl.FLOAT, data)
        last = { w, tick, x, z }
      }
      holds(s)
      press(s)
      const far = Math.hypot(x - last.x, z - last.z)
      if (tick === last.tick || ride.air > 2 || s.fall) {
        if (ride.air > 2 || s.fall) last = { w, tick, x, z }
        return
      }
      const car = ride.kind !== 'wheel', wide = car ? 0.55 : 0.5
      const [sx, sz] = [Math.sin(ride.yaw), Math.cos(ride.yaw)]
      const rows = new Set<number>()
      const steps = far > 12 ? 0 : Math.max(1, Math.ceil(far / STEP))
      for (let n = 0; n <= steps; n++) {
        const u = steps ? n / steps : 1
        for (const side of car ? [-1.3, 1.3] : [0]) {
          const [px, pz] = [last.x + (x - last.x) * u + sx * side, last.z + (z - last.z) * u + sz * side]
          for (let j = Math.floor((pz - wide) / STEP); j <= (pz + wide) / STEP; j++) for (let i = Math.floor((px - wide) / STEP); i <= (px + wide) / STEP; i++) {
            if (Math.hypot((i + 0.5) * STEP - px, (j + 0.5) * STEP - pz) > wide) continue
            data[wrap(j) * DOTS + wrap(i)] = tick / 60
            rows.add(wrap(j))
          }
        }
      }
      last = { w, tick, x, z }
      upload(rows)
    },
    bind(p: Pass) {
      if (!p.at('tread')) return
      bindTexture(gl, 13, tex)
      gl.uniform1i(p.at('tread'), 13)
    },
    dispose() { gl.deleteTexture(tex) },
  }
}
