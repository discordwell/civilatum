import type { State, World } from '../types'
import { cheeseOf } from '../ride/skid'
import { headway } from '../ride/splat'
import { within } from '../fx/print'
import { bindTexture, openTexture, type GL, type Pass } from './gpu'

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
  // Nine points and not four: a track that runs aslant over them had a saw's edge.
  vec2 g=p/${STEP}, i=floor(g), f=g-i;
  vec2 w[3]=vec2[3](.5*(1.-f)*(1.-f),.5+f*(1.-f),.5*f*f);
  float sum=0.;
  for(int k=0;k<9;k++){
    ivec2 o=ivec2(k%3,k/3);
    float t=time-texelFetch(tread,ivec2(mod(i+vec2(o)-1.,${DOTS}.)),0).r;
    sum+=(t<0.?0.:max(1.-t/lasts,0.))*w[o.x].x*w[o.y].y;
  }
  return sum;
}
const float GRASS_UP=${LASTS.grass}., SAND_UP=${LASTS.sand}.;`

const NEVER = -1e4

export function tread(gl: GL) {
  const tex = gl.createTexture()
  const data = new Float32Array(DOTS * DOTS).fill(NEVER)
  openTexture(gl, tex)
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
    for (const d of ink ?? []) for (let i = 1; i < d.length; i += 3) {
      // Its points lie up to a metre apart.
      const [x, z] = [d[i]!, d[i + 2]!], [a, b] = i > 3 ? [d[i - 3]!, d[i - 1]!] : [x, z], n = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) / 0.4))
      for (let k = 1; k <= n; k++) down(a + ((x - a) * k) / n, b + ((z - b) * k) / n, 0.42)
    }
    if (rows.size) upload(rows)
  }
  const wrap = (i: number): number => ((i % DOTS) + DOTS) % DOTS
  /** The tick of the last fall whose shape is in it. */
  let shape = -1
  const upload = (rows: Iterable<number>): void => {
    openTexture(gl, tex)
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
  /** The tick at which what lies there after a fall was pressed down last. */
  let lay = 0
  /** He and his wheel lie in the grass: the blades lie down round them, or one sees neither. */
  const lies = (w: World, s: State): void => {
    const { fall: f, tick } = s
    if (!f || (tick >= lay && tick < lay + 5)) return
    lay = tick
    const rows = new Set<number>()
    for (const [[x, y, z], wide] of [[cheeseOf(s, f).at, 2.1], [f.him.at, 1.3]] as const) {
      const ground = w.solid.under(x, y + 0.6, z)?.y ?? -Infinity
      if (y - ground > 1.5) continue
      for (let j = Math.floor((z - wide) / STEP); j <= (z + wide) / STEP; j++) for (let i = Math.floor((x - wide) / STEP); i <= (x + wide) / STEP; i++) {
        // Flat round it, and less and less towards the rim.
        const far = Math.hypot((i + 0.5) * STEP - x, (j + 0.5) * STEP - z) / wide, k = wrap(j) * DOTS + wrap(i), then = tick / 60 - Math.max(0, far - 0.7) * 3.3 * LASTS.grass
        if (far > 1 || data[k]! > then) continue
        data[k] = then
        rows.add(wrap(j))
      }
    }
    if (rows.size) upload(rows)
  }
  return {
    follow(w: World, s: State) {
      const { ride, tick } = s
      const [x, , z] = ride.at
      if (!last || last.w !== w || tick < last.tick) {
        data.fill(NEVER)
        openTexture(gl, tex)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DOTS, DOTS, gl.RED, gl.FLOAT, data)
        last = { w, tick, x, z }
      }
      holds(s)
      press(s)
      lies(w, s)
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
          const out = wide + STEP / 2
          for (let j = Math.floor((pz - out) / STEP); j <= (pz + out) / STEP; j++) for (let i = Math.floor((px - out) / STEP); i <= (px + out) / STEP; i++) {
            // A point at its rim is only pressed as far as it is covered, as if that had been a while ago: all or nothing makes a saw's edge of a track that runs aslant.
            const much = Math.min(1, (out - Math.hypot((i + 0.5) * STEP - px, (j + 0.5) * STEP - pz)) / STEP), k = wrap(j) * DOTS + wrap(i), then = tick / 60 - (1 - much) * LASTS.sand
            if (much <= 0 || data[k]! > then) continue
            data[k] = then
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
      p.int('tread', 13)
    },
    dispose() { gl.deleteTexture(tex) },
  }
}
