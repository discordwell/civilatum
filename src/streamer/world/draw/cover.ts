// What lies on the land round the eye, seen from below: how low the lowest thing over each spot is. Grass asks it, so that none
// comes up through a floor, a plate or a box, and yet grows on under a bridge.
import { AIR } from './light'
import { pass, target, type GL, type Pass } from './gpu'
import { VERTEX } from './surface'

/** Metres to each side of its middle, how far down and up from there it looks, and how far the middle goes before it looks again. */
const HALF = 35, HIGH = 50, AGAIN = 6, LATE = 8
const DOTS = 512

const LOWEST = `
${AIR}
in vec3 P,N,C,Q,M;
flat in float S,W;
flat in vec4 D;
uniform highp sampler2D heights;
out vec4 paint;
void main(){
  vec2 g=(P.xz+lay.x)/lay.y;
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  float y=mix(mix(texelFetch(heights,clamp(i,ivec2(0),m),0).r,texelFetch(heights,clamp(i+ivec2(1,0),ivec2(0),m),0).r,u.x),
    mix(texelFetch(heights,clamp(i+ivec2(0,1),ivec2(0),m),0).r,texelFetch(heights,clamp(i+1,ivec2(0),m),0).r,u.x),u.y);
  if(P.y<y+.035) discard;
  paint=vec4(clamp(C,0.,1.),1.);
}`

export interface Cover {
  still: Pass
  copy: Pass
  color: WebGLTexture | null
  depth: WebGLTexture | null
  /** The middle, half a side, and the lowest height it knows: what a shader needs to read it. */
  at: readonly [x: number, z: number, half: number, low: number]
  /** Looks again if the middle has moved far enough, a few metres later if this picture is `busy`; `draw` puts everything down with the matrix it is given. */
  look(x: number, y: number, z: number, always: boolean, busy: boolean, draw: (vp: Float32Array) => void): void
  known(): boolean
  forget(): void
  dispose(): void
}
/** Metres from the lowest to the highest it knows. */
export const COVER_DEEP = 2 * HIGH

export function cover(gl: GL): Cover {
  const still = pass(gl, VERTEX, LOWEST), copy = pass(gl, VERTEX, LOWEST, ['COPY'])
  const map = target(gl, 'cover')
  let known = false
  const me: Cover = {
    still, copy, color: map.color, depth: map.depth, at: [0, 0, HALF, 0],
    look(x, y, z, always, busy, draw) {
      if (known && !always && Math.hypot(x - me.at[0], z - me.at[1]) < (busy ? LATE : AGAIN) && Math.abs(y - HIGH - me.at[3]) < HIGH / 2) return
      known = true
      me.at = [x, z, HALF, y - HIGH]
      const k = 1 / HALF
      map.begin(DOTS, DOTS)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT)
      draw(new Float32Array([k, 0, 0, 0, 0, 0, 1 / HIGH, 0, 0, k, 0, 0, -x * k, -z * k, -y / HIGH, 1]))
      // The blurred colour of whatever lies just above the lawn, for reflected light.
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, map.color)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    known: () => known,
    forget() { known = false },
    dispose() {
      still.dispose()
      copy.dispose()
      map.dispose()
    },
  }
  return me
}
