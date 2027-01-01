// The world round the eye as it looks from straight above: what light comes from each spot, and how high it is. From its smaller and softer copies every shader reads how much
// of the sky stands open over a point, and in which colour the ground and the neighbours throw light back at it (shade.ts, `about`). It is kept for some metres.
import { ALP } from '../alp/stuff'
import { AIR, MOST_PLACES } from './light'
import { floats, openTexture, pass, target, type GL, type Pass } from './gpu'
import { COMMON } from './shade'
import { LAND_VERTEX } from './soil'
import { VERTEX } from './surface'

/** Metres to each side of its middle, how far up and down it knows, how far the middle goes before it looks again, and points on a side. */
const HALF = 60, HIGH = 160, AGAIN = 9, LATE = 14, DOTS = 512, LID = 'lid'

const LIT = `
vec3 seen(vec3 c, vec3 n){
  if(n.y<0.) n=-n;
  return c*(glow*smoothstep(-.05,.7,dot(n,key))*sunbeam(P,n)+shade*.8);
}`
const THINGS = `
${AIR}
in vec3 P,N,C,Q,M;
flat in float S,W;
flat in vec4 D;
out vec4 color;
${COMMON}
${LIT}
void main(){
  float K=S>199.5?S-200.:S>149.5?S-150.:S>49.5?S-50.:S;
#if AS_ALP
  // The alp's own stuffs begin at 50, and none of them is the island's: its cut wood had been taken for cheese, and thrown yellow light at whatever stood beside it (2026-12-31).
  if(S>49.5&&S<99.5) K=S==${ALP.glow}.?GLOW:MATT;
#endif
  vec3 c=K==CHEESE?vec3(1.,.72,.12):C;
#if AS_ALP
  // The paint of a spruce says where on it one is (alp/places/wood/bark.ts); and nothing of the alp is a cheese.
  if(S>49.5) c=S==${ALP.spruce}.?mix(vec3(.38,.31,.26),vec3(.3,.4,.12),C.b):C;
#endif
#if AS_GREY
  c=vec3(dot(c,GREY3));
#else
  if(finished(P,D)<0.) c=vec3(.75);
#endif
  if(before(P)<0.||cutaway(P)) discard;
  c=lin(c);
  color=vec4(K==GLOW?c*4.:seen(c,N/max(length(N),1e-5)),P.y);
}`
const LAND = `
${AIR}
in vec3 P;
uniform sampler2D bed, floors, places;
out vec4 color;
${COMMON}
${LIT}
void main(){
  if(cutaway(P,true)) discard;
  vec2 g=(P.xz+lay.x)/lay.y;
  vec4 b=texture(bed,(g+.5)/lay.z);
  vec3 c=texelFetch(floors,clamp(ivec2(floor(g*FINER_+.5)),ivec2(0),textureSize(floors,0)-1),0).rgb;
  int whose=int(texelFetch(places,clamp(ivec2(floor(g+.5)),ivec2(0),ivec2(int(lay.z)-1)),0).r*255.+.5);
#if AS_GREY
  c=vec3(dot(c,GREY3));
#else
  if(whose<${MOST_PLACES}&&finished(P,spots[whose])<0.) c=vec3(.75);
#endif
  c=lin(c);
  float y=P.y;
  if(y<sizes.w){ c=mix(top,vec3(.05,.4,.42),.6); y=sizes.w; }
  color=vec4(seen(c,vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y)),y);
}`

export function above(gl: GL) {
  const can = floats(gl)
  const map = can ? target(gl, 'high') : null
  let known = '', at: [number, number, number, number] = [0, 0, 0, 0]
  return {
    picture: map?.color ?? null,
    /** The middle in x and z, and half a side: 0, there is none. */
    get over(): [number, number, number] { return [at[0], at[1], can && known ? HALF : 0] },
    /** Whether it has to look again. `about`: what else it depends on; `busy`: this picture has enough to do. */
    stale(x: number, y: number, z: number, about: string, always: boolean, busy: boolean): boolean {
      if (!can) return false
      if (!always && known === about && Math.hypot(x - at[0], z - at[1]) < (busy ? LATE : AGAIN) && Math.abs(y - at[2]) < HIGH / 3) return false
      known = about
      // Whole points, so that nothing crawls when it is drawn anew.
      const step = (2 * HALF) / DOTS * 8
      at = [Math.round(x / step) * step, Math.round(z / step) * step, y, 0]
      return true
    },
    /** As long as nobody can draw it and whoever plays is indoors: a roof over everything, and nothing lies open to the sky. The vault of the cellar had been as yellow as the morning outside (a stranger, 2027-01-01). */
    lid(x: number, y: number, z: number): void {
      if (!map || (known === LID && Math.hypot(x - at[0], z - at[1]) < LATE)) return
      known = LID
      at = [x, z, y, 0]
      map.begin(DOTS, DOTS)
      gl.clearColor(0.1, 0.1, 0.09, y + 30)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      openTexture(gl, map.color)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    draw(all: (vp: Float32Array) => void) {
      if (!map) return
      map.begin(DOTS, DOTS)
      gl.enable(gl.DEPTH_TEST)
      gl.clearColor(0.1, 0.3, 0.35, -1000)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const k = 1 / HALF
      all(new Float32Array([k, 0, 0, 0, 0, 0, -1 / HIGH, 0, 0, k, 0, 0, -at[0] * k, -at[1] * k, at[2] / HIGH, 1]))
      openTexture(gl, map.color)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    forget() { known = '' },
    dispose() { map?.dispose() },
  }
}
/** What draws it, for one style. */
export const fromAbove = (gl: GL, s: readonly string[], finer: number): { still: Pass; copy: Pass; land: Pass } | null => floats(gl) ? {
  still: pass(gl, VERTEX, THINGS, s), copy: pass(gl, VERTEX, THINGS, [...s, 'COPY']), land: pass(gl, LAND_VERTEX, LAND.replace('FINER_', `${finer}.`), s),
} : null
