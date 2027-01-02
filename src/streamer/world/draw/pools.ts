// What the rain has left lying on a road: flat water that shows the world over it. The world is drawn once more from below the water (paint.ts `below`), half as fine, and here
// that picture is laid onto the ground where the place says there is water (`Place.pools`). In it a place may have more than there is up here.
import { FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { hills } from '../land/noise'
import type { Pools, Shot, State, Style, World } from '../types'
import { planes, seesBox, type View } from './eye'
import { bindTexture, breath, forNobody, grid, pass, target, whole, type GL, type Pass } from './gpu'
import { AIR, MOST_PLACES } from './light'
import { COMMON } from './shade'
import type { Counted } from './still'
import { styled } from './surface'

/** Metres a point of the picture of how deep it is covers; how far over its own level the water is drawn, over the lines of the road; and up to how far over it the world is
 * left out from below: the ground beside the road is a little higher, and from down there it had been a lid. */
const STEP = 0.25, OVER = 0.055, LID = 0.14
/** So many rings run away over it at a time. */
const RINGS = 10

const VERTEX = `
${AIR}
layout(location=0) in float nth; // which of its four corners
uniform mat4 vp;
uniform vec4 lies;   // its middle in x and z, how high, how long
uniform vec3 way;    // along it, and how wide
out vec3 P;
out vec2 U;
void main(){
  int i=int(nth+.5);
  vec2 q=vec2(i&1,i>>1)*2.-1.;
  U=q*.5+.5;
  vec2 g=lies.xy+way.xy*q.x*lies.w+vec2(-way.y,way.x)*q.y*way.z;
  P=vec3(g.x,lies.z,g.y);
  gl_Position=vp*vec4(P,1.);
}`

const FRAGMENT = `
${AIR}
in vec3 P;
in vec2 U;
uniform sampler2D deep, other;
uniform vec4 ripples[${RINGS}];   // where it began, seconds since, how strong
uniform vec2 size;
uniform vec3 right;
uniform int whose;
out vec4 color;
${COMMON}
void main(){
  if(cutaway(P,true)||finished(P,spots[whose])<0.) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float px=sizes.z*far/max(-way.y,.05);
  // The edge of a puddle is a line on a map: ragged, and quite sharp.
  float edge=texture(deep,U).r+((blots(P.xz/6.3).r-.5)*.16+(blots(P.zx/1.7).g-.5)*.07)*(1.-smoothstep(.6,3.,px));
  float w=max(fwidth(edge),.012), pool=smoothstep(.5-w,.5+w,edge), damp=smoothstep(.14,.5,edge);
  if(damp<=.004) discard;
  // A breath of wind on it, and rings.
  vec2 lean=((blots(P.xz/4.3+vec2(time*.017,-time*.011)).rg-.5)*.019+(blots(P.zx/1.9-vec2(time*.026,time*.017)).gb-.5)*.007*(1.-smoothstep(4.,22.,far)))*(.3+.7*keyWind.w)*(1.-.5*smoothstep(12.,45.,far));
  float lit_=0.;
  for(int i=0;i<${RINGS};i++){
    vec4 r=ripples[i];
    if(r.w<=0.) continue;
    vec2 d=P.xz-r.xy;
    float l=max(length(d),.05), at_=l-.35-r.z*2.1, k=r.w*exp(-r.z*1.5)*exp(-at_*at_*mix(5.,1.6,min(r.z,1.)))*(1.-smoothstep(.12,.5,px));
    float s=sin(at_*(9.-min(r.z,2.)*2.));
    lean+=d/l*s*k*.1;
    lit_+=max(s,0.)*k;
  }
  vec2 to=vec2(dot(lean,right.xz),-dot(lean,normalize(way.xz+vec2(1e-5))))*vec2(.8*size.y/size.x,1.5);
  vec2 uv=gl_FragCoord.xy/size;
  // Still water shows it as it is. What is only wet draws it out, up and down, as lamps lie on a road at night.
  vec3 clear_=unpacked(texture(other,clamp(uv+to,.002,.998)).rgb);
  vec3 long_=vec3(0.);
  float rough=(blots(P.xz/.63).b-.5)*.03;
  for(int i=0;i<5;i++) long_+=min(unpacked(texture(other,clamp(uv+to+vec2(rough*.35,(float(i)-1.6)*.021+rough),.002,.998)).rgb),vec3(3.));
  long_*=.2;
  float slip=pow(1.-max(-way.y,0.),2.4), shows=mix(.36,.97,slip);
  // As dark as it is where one looks down into it: the road drinks the light.
  float a=max(shows,.62)*pool;
  vec3 c=clear_*shows/max(shows,.62)+glow*lit_*.05;
  float b=damp*mix(.38,.62,slip)*(1.-pool), all_=a+b;
  c=(c*a+long_*(.18+.75*slip)*b)/max(all_,.001);
  // A bright line where it stands against the edge.
  float hem=(1.-smoothstep(0.,w+.05,abs(edge-.53)))*(1.-smoothstep(.06,.3,px));
  c+=airAt(vec3(way.x,.35,way.z))*hem*.10;
  color=vec4(packed(c),min(all_,1.));
}`

/** A frame that lies flat: along it, and to its right. */
const wayOf = (yaw: number): [x: number, z: number] => [Math.cos(yaw), -Math.sin(yaw)]

/** The eye as the water sees it: as far below as it is above, so that every point of the water is where it was in the picture. What is under the water is cut off. */
export function below(view: View, y: number): View {
  const flip = (v: V3): V3 => [v[0], -v[1], v[2]]
  const at: V3 = [view.at[0], 2 * y - view.at[1], view.at[2]], right = flip(view.right), up = flip(view.up), ahead = flip(view.ahead)
  const vp = new Float32Array(16)
  for (const r of [0, 1, 3]) {
    const [a, b, c, d] = [view.vp[r]!, view.vp[4 + r]!, view.vp[8 + r]!, view.vp[12 + r]!]
    vp[r] = a
    vp[4 + r] = -b
    vp[8 + r] = c
    vp[12 + r] = d + 2 * y * b
  }
  // The near side of the picture lies in the water: z + w is the height over it, times what still has the whole sky before the far end.
  const steep = Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => ahead[1] + right[1] * view.wide * i! + up[1] * view.high * j!), 0.05)
  const k = 2 / steep
  for (let c = 0; c < 4; c++) vp[c * 4 + 2] = (c === 1 ? k : c === 3 ? -k * (y + LID) : 0) - vp[c * 4 + 3]!
  return { ...view, at, right, up, ahead, vp }
}

/** Corners that are sent, and drawn as whatever moves is (moving.ts `stream`). */
interface Corners { fill(m: Sink): void; draw(from: number, to: number): void; dispose(): void }

/** A part of the picture as a picture of its own: for whoever asks what is to be seen in it. */
export function cropped(vp: Float32Array, [x0, y0, x1, y1]: readonly number[]): Float32Array {
  const out = new Float32Array(vp), [w, h] = [x1! - x0!, y1! - y0!]
  for (let c = 0; c < 16; c += 4) {
    out[c] = (vp[c]! * 2 - vp[c + 3]! * (x0! + x1!)) / w
    out[c + 1] = (vp[c + 1]! * 2 - vp[c + 3]! * (y0! + y1!)) / h
  }
  return out
}

/** `stands`, `lives`: room for what is only down there, that which never changes and that which does. */
export function pools(gl: GL, stands: Corners, lives: Corners) {
  const picture = target(gl, 'picture')
  const programs = new Map<string, Pass>()
  const sink = new Sink()
  let many = 0
  let of: { w: World; it: Pools; whose: number; deep: WebGLTexture; box: readonly [V3, V3] } | null = null
  let had: World | null = null
  const me = {
    picture,
    /** The water of this picture, if there is any in it. */
    on: null as Pools | null,
    /** Where in the picture it can be: from left and below to right and above, -1 to 1. */
    part: [-1, -1, 1, 1] as [number, number, number, number],
    /** How deep it is everywhere, as a picture; and what there is in it that is not up here. */
    *load(w: World): Generator<unknown, void, void> {
      if (had === w) return
      had = w
      if (of) gl.deleteTexture(of.deep)
      of = null
      const whose = w.map.places.findIndex((p) => p.pools), it = w.map.places[whose]?.pools
      if (!it || whose >= MOST_PLACES) return
      const { at: [x, y, z], yaw, long, wide } = it, [c, s] = wayOf(yaw), [n, m] = [Math.round((2 * long) / STEP), Math.round((2 * wide) / STEP)]
      const data = new Uint8Array(n * m), tired = breath()
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) {
          const [a, b] = [((i + 0.5) / n) * 2 * long - long, ((j + 0.5) / m) * 2 * wide - wide], [px, pz] = [x + c * a - s * b, z + s * a + c * b]
          data[j * n + i] = Math.round(Math.max(0, Math.min(1, it.deep(px, pz) + hills(px / 1.9, pz / 1.9, 91) * 0.09)) * 255)
        }
        if (tired()) yield
      }
      const deep = grid(gl, 'r8', n, m, data, true)
      const [ex, ez] = [Math.abs(c) * long + Math.abs(s) * wide, Math.abs(s) * long + Math.abs(c) * wide]
      if (it.still) {
        const m = new Sink()
        it.still(m)
        stands.fill(m)
        many = m.n / FLOATS
        yield
      } else many = 0
      of = { w, it, whose, deep, box: [[x - ex, y - 0.1, z - ez], [x + ex, y + 0.1, z + ez]] }
    },
    /** Is any of it in sight? Then the world is wanted from below; and where in the picture. */
    look(w: World, view: View): Pools | null {
      for (const _ of me.load(w));
      me.on = null
      if (!of || view.at[1] < of.it.at[1] + 0.3 || !seesBox(planes(view.vp), ...of.box)) return null
      const { at: [x, y, z], yaw, long, wide } = of.it, [c, s] = wayOf(yaw), { vp } = view
      let [x0, y0, x1, y1] = [1, 1, -1, -1]
      // Along its edges and through its middle; what is behind the eye goes out of the picture below and to both sides.
      for (let i = 0; i <= 16; i++) for (const k of [-1, 0, 1]) {
        const [a, b] = [(i / 8 - 1) * long, k * wide], [px, pz] = [x + c * a - s * b, z + s * a + c * b]
        const row = (r: number): number => vp[r]! * px + vp[4 + r]! * y + vp[8 + r]! * pz + vp[12 + r]!
        const deep = row(3)
        if (deep < 0.4) {
          y0 = -1
          continue
        }
        const [u, v] = [row(0) / deep, row(1) / deep]
        x0 = Math.min(x0, u)
        x1 = Math.max(x1, u)
        y0 = Math.min(y0, v)
        y1 = Math.max(y1, v)
      }
      if (y0 <= -1) [x0, x1] = [-1, 1]
      const by = 0.12
      me.part = [Math.max(-1, x0 - by), Math.max(-1, y0 - by), Math.min(1, x1 + by), Math.min(1, y1 + by)]
      if (me.part[2] <= me.part[0] || me.part[3] <= me.part[1]) return null
      return (me.on = of.it)
    },
    /** What is only down there. */
    more(cost: Counted, s: State, shot: Shot, w: World) {
      if (!of) return
      sink.clear()
      of.it.live?.(sink, s, shot, w)
      lives.fill(sink)
      for (const [corners, n] of [[stands, many], [lives, sink.n / FLOATS]] as const) if (n) {
        corners.draw(0, n)
        cost.triangles += n / 3
        cost.calls++
      }
    },
    program(style: Style, cut: boolean): Pass {
      const key = `${style}${cut ? ' cut' : ''}`
      if (!programs.has(key)) programs.set(key, pass(gl, VERTEX, FRAGMENT, cut ? [...styled(style), 'CUT'] : styled(style)))
      return programs.get(key)!
    },
    /** The water itself, over the ground that is there already. `cut`: whether the arrow has something in its hand there (cuts.ts). */
    draw(style: Style, cut: (low: V3, high: V3) => boolean, begin: (p: Pass) => void, view: View, width: number, height: number, s: State, cost: Counted) {
      const on = me.on && of
      if (!on && !forNobody(gl)) return
      const p = this.program(style, !!on && cut(...on.box))
      begin(p)
      const { at: [x, y, z], yaw, long, wide } = on ? on.it : { at: [0, 0, 0], yaw: 0, long: 1, wide: 1 }
      bindTexture(gl, 9, on ? on.deep : null)
      p.int('deep', 9)
      bindTexture(gl, 14, picture.color)
      p.int('other', 14)
      gl.uniform4f(p.at('lies'), x, z, y + OVER, long)
      gl.uniform3f(p.at('way'), ...wayOf(yaw), wide)
      gl.uniform2f(p.at('size'), width, height)
      gl.uniform3f(p.at('right'), ...view.right)
      p.int('whose', on ? on.whose : 0)
      const rings = on ? on.it.rings?.(s) ?? [] : [], all = new Float32Array(RINGS * 4)
      rings.slice(-RINGS).forEach((r, i) => all.set(r, i * 4))
      gl.uniform4fv(p.at('ripples'), all)
      whole(gl)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      gl.colorMask(true, true, true, false)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.colorMask(true, true, true, true)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      cost.triangles += 2
      cost.calls++
    },
    dispose() {
      picture.dispose()
      stands.dispose()
      lives.dispose()
      if (of) gl.deleteTexture(of.deep)
      for (const p of programs.values()) p.dispose()
    },
  }
  return me
}
