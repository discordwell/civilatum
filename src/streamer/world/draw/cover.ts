// What lies on the land round the eye, seen from below: how low the lowest thing over each spot is. Grass asks it, so that none
// comes up through a floor, a plate or a box, and yet grows on under a bridge.
import { AIR } from './light'
import { pass, target, type GL, type Pass } from './gpu'
import type { Part } from './still'
import { VERTEX } from './surface'
import { byTurns, type ByTurns, type Turn } from './turns'

/** Metres to each side of its middle, how far down and up from there it looks, and how far the middle goes before it looks again. */
const HALF = 35, HIGH = 50, AGAIN = 6, LATE = 8
const DOTS = 512

const LOWEST = `
${AIR}
in vec3 P,N,C,Q,M;
flat in float S,W;
flat in vec4 D;
uniform sampler2D heights;
void main(){
  vec2 g=(P.xz+lay.x)/lay.y;
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  float y=mix(mix(texelFetch(heights,clamp(i,ivec2(0),m),0).r,texelFetch(heights,clamp(i+ivec2(1,0),ivec2(0),m),0).r,u.x),
    mix(texelFetch(heights,clamp(i+ivec2(0,1),ivec2(0),m),0).r,texelFetch(heights,clamp(i+1,ivec2(0),m),0).r,u.x),u.y);
  // What is painted on the ground does not count. Of what was set down on it a sheet of paper does, and that is no higher than this.
#ifdef COPY
  if(P.y<y+.004) discard;
#else
  if(P.y<y+.035) discard;
#endif
}`

export interface Cover {
  still: Pass
  copy: Pass
  depth: WebGLTexture | null
  /** The middle, half a side, and the lowest height it knows: what a shader needs to read it. */
  at: readonly [x: number, z: number, half: number, low: number]
  /** Looks again if the middle has moved far enough, a few metres later if this picture is `busy`, and in so many `parts`; `draw` puts everything down with the matrix it is given. */
  look(x: number, y: number, z: number, always: boolean, busy: boolean, parts: number, turn: Turn, draw: (vp: Float32Array, part?: Part) => void): void
  /** In which it is kept (turns.ts). */
  map: ByTurns<Cover['at']>
  forget(): void
  dispose(): void
}
/** Metres from the lowest to the highest it knows. */
export const COVER_DEEP = 2 * HIGH

export function cover(gl: GL): Cover {
  const still = pass(gl, VERTEX, LOWEST), copy = pass(gl, VERTEX, LOWEST, ['COPY'])
  const map = byTurns<Cover['at']>(() => target(gl, 'depth'))
  return {
    still, copy, map,
    get depth() { return map.shown.depth },
    get at() { return map.of ?? [0, 0, HALF, 0] },
    look(x, y, z, always, busy, parts, turn, draw) {
      const was = map.of, far = was ? Math.hypot(x - was[0], z - was[1]) : Infinity, due = always || !was || far >= (busy ? LATE : AGAIN) || Math.abs(y - HIGH - was[3]) >= HIGH / 2
      map.plan(due ? [x, z, HALF, y - HIGH] : null, far < HALF / 2 ? parts : 1, turn, (it) => Math.hypot(x - it[0], z - it[1]) < HALF / 2)
      map.draw((to, fresh) => {
        to.begin(DOTS, DOTS)
        if (fresh) gl.clear(gl.DEPTH_BUFFER_BIT)
      }, ([x, z, , low], part) => {
        const k = 1 / HALF
        draw(new Float32Array([k, 0, 0, 0, 0, 0, 1 / HIGH, 0, 0, k, 0, 0, -x * k, -z * k, -(low + HIGH) / HIGH, 1]), part)
      })
    },
    forget() { map.forget() },
    dispose() {
      still.dispose()
      copy.dispose()
      map.dispose()
    },
  }
}
