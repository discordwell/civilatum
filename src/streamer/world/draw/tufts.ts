// Grass that stands up: small fans of blades round the eye, on whatever is grass. Nobody keeps a list of them: each comes
// from its place on the map alone, so it is always the same one there.
import { floorNo } from '../solid/floors'
import type { Land, V3 } from '../types'
import { COVER_DEEP } from './cover'
import type { View } from './eye'
import type { GL, Pass } from './gpu'
import { AIR, MOST_PLACES } from './light'
import { BLOTS } from './marks'
import { FINER } from './paintwork'
import type { Counted } from './still'
import { COMMON } from './surface'
import { WIND } from './wind'

/** Metres from one to the next, how many to a side of the square they are looked for in, and how many blades each has. */
const APART = 0.66, MANY = 78, BLADES = 5
const REACH = (APART * MANY) / 2
/** So far from the eye the last of them has shrunk to nothing. */
const LAST = REACH * 1.25

export const TUFT_VERTEX = `
${AIR}
layout(location=0) in vec3 blade; // from side to side, up, which one
uniform mat4 vp;
uniform vec2 corner;
uniform int across;
uniform highp sampler2D heights;
uniform sampler2D floors, bed, places;
uniform highp sampler2D cover;
uniform vec4 covered; // its middle, half a side, the lowest height it knows
out vec3 P;
out vec4 C;
flat out vec3 N;
${COMMON}
${WIND}
vec4 roll(vec2 p){ vec4 q=fract(vec4(p.xyx,p.x+p.y)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  P=vec3(0.); C=vec4(0.); N=vec3(0.,1.,0.);
  vec2 cell=corner+vec2(gl_InstanceID%across,gl_InstanceID/across);
  vec4 r=roll(cell);
  vec2 at=(cell+.5+(r.xy-.5)*.95)*${APART};
  vec2 g=(at+lay.x)/lay.y;
  if(min(g.x,g.y)<0.||max(g.x,g.y)>lay.z-1.) return;
  vec4 f=texelFetch(floors,ivec2(floor(g*${FINER}.+.5)),0);
  if(floor(f.a*255.+.5)!=1.) return;
  vec4 b=textureLod(bed,(g+.5)/lay.z,0.);
  N=vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y);
  if(N.y<.82) return;
  vec3 big=textureLod(marks,vec3(at/71.,${BLOTS}.),0.).rgb, mid=textureLod(marks,vec3(at/17.,${BLOTS}.),0.).rgb;
  float thick=smoothstep(.32,.62,mid.g+.25*(big.b-.5));
  if(r.z>.42+.58*thick) return;
  float d=length(at-eye.xz), size=(.2+.34*thick*r.w+.12*r.w)*(1.-smoothstep(${(REACH * 0.62).toFixed(1)},${LAST.toFixed(1)},d));
  if(texelFetch(places,ivec2(floor(g)),0).g>.5) return;
  if(before(vec3(at.x,0.,at.y))<0.) return;
  int whose=int(texelFetch(places,ivec2(floor(g+.5)),0).r*255.+.5);
  if(whose<${MOST_PLACES}){
    float ahead=finished(vec3(at.x,0.,at.y),spots[whose]);
    if(ahead<=0.) return;
    size*=smoothstep(0.,1.6,ahead)*(1.+.9*exp(-ahead*.5)*sin(ahead*1.1));
  }
#if AS_TOY
  size*=.55;
#endif
  if(size<.02) return;
  float tone=smoothstep(.47,.535,big.r+.16*(mid.r-.5));
#if AS_TOY
  tone=squares(at);
#endif
  vec3 c=f.rgb*mix(vec3(.87,.93,.93),vec3(1.06,1.03,.9),tone);
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  float y=mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,min(i+ivec2(1,0),m),0).r,u.x),
    mix(texelFetch(heights,min(i+ivec2(0,1),m),0).r,texelFetch(heights,min(i+ivec2(1,1),m),0).r,u.x),u.y);
  // Not through what lies on it.
  vec2 v=(at-covered.xy)/covered.z*.5+.5, w=vec2(.16,-.1)/covered.z;
  float lowest=min(textureLod(cover,v,0.).r,min(textureLod(cover,v+w,0.).r,textureLod(cover,v-w,0.).r))*${COVER_DEEP}.+covered.w;
  if(lowest<y+size*1.15) return;
  // A fan of blades, the outer ones lower and bent.
  float k=blade.z-${(BLADES - 1) / 2}., turn=r.x*6.283;
  vec2 side=vec2(cos(turn),sin(turn));
  float tall=size*(1.-.17*abs(k))*(.8+.4*fract(r.y*7.+blade.z*.37));
  vec2 over=side*k*(.1+.34*blade.y*blade.y)*size+vec2(-side.y,side.x)*(fract(r.w*5.+blade.z*.61)-.5)*size*.5*blade.y;
  over+=side*blade.x*.085*size*2.2*(1.-blade.y);
  float gust=sin(time*2.1+at.x*.23+at.y*.17)+.5*sin(time*4.7+at.x*.9);
  over+=vec2(.8,.6)*gust*.1*size*blade.y*keyWind.w;
  // A gust lays it flat, and one sees its pale side.
  vec2 blown=windHere(at);
  float flat_=min(length(blown)*.13,.8);
  over+=blown*.13*tall*blade.y;
  c*=1.+.3*flat_;
  // It lies down where he rolls.
  vec2 from=at-foot.xz;
  float press=(1.-smoothstep(.45,1.5,length(from)/lay.w))*foot.w;
  over+=from/max(length(from),.2)*press*tall*.8*blade.y;
  y+=swell(at);
  P=vec3(at.x+over.x,y-.03+tall*blade.y*(1.-.75*max(press,flat_*.8))-dot(over,N.xz)/N.y,at.y+over.y);
  C=vec4(mix(c*vec3(.93,.95,.9),c*vec3(1.12,1.1,.9)+vec3(.05,.05,.0),blade.y*(.55+.45*r.z)),blade.y);
  gl_Position=vp*vec4(P,1.);
}`

export const TUFT_FRAGMENT = `
${AIR}
in vec3 P;
in vec4 C;
flat in vec3 N;
out vec4 color;
${COMMON}
void main(){
  if(cutaway(P,true)) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float sun=sunbeam(P,N);
  vec3 lit=painted(C.rgb,N,sun)+lamplight(C.rgb,P,N);
  // The light comes through the tips when one looks towards the sun.
  lit+=C.rgb*glow*max(dot(way,key),0.)*.35*C.a*sun;
  float d=length(P.xz-foot.xz)/lay.w, down=foot.y-P.y;
  lit*=1.-(.26*exp(-1.6*d*d)+.3*exp(-9.*d*d))*foot.w*(1.-smoothstep(.45,1.4,down));
  lit=beamed(lit,C.rgb,P,vec3(0.,1.,0.));
  color=vec4(hazy(marked(rung(lit,P),P),far,way,P.y),.4);
}`

/** They stand round a point some way before the eye. */
export function middle(eye: V3, ahead: V3): [x: number, z: number] {
  const l = Math.hypot(ahead[0], ahead[2]) || 1
  return [eye[0] + (ahead[0] / l) * REACH * 0.8, eye[2] + (ahead[2] / l) * REACH * 0.8]
}

/** The rows and columns of them that can be in the picture: the box round the piece of the ground one sees. */
function field({ at, ahead, right, up, wide, high }: View): { x0: number; z0: number; wide: number; deep: number } {
  const cell = (v: number): number => Math.floor(v / APART)
  // Through the lower corners of the picture one sees furthest to the sides.
  const rays = [-1, 1].map((k) => [0, 2].map((a) => ahead[a]! + right[a]! * wide * k - up[a]! * high))
  const long = rays.map(([x, z]) => Math.hypot(x!, z!))
  const [[ax, az], [bx, bz]] = rays.map(([x, z], i) => [x! / (long[i]! || 1), z! / (long[i]! || 1)]) as [[number, number], [number, number]]
  if (Math.min(...long) < 0.3 || ax * bx + az * bz < -0.6) {
    // Looking down there are no sides.
    const [x, z] = middle(at, ahead)
    return { x0: cell(x) - MANY / 2, z0: cell(z) - MANY / 2, wide: MANY, deep: MANY }
  }
  let [x0, x1, z0, z1] = [0, 0, 0, 0]
  for (let i = 0; i <= 6; i++) {
    const [x, z] = [ax + ((bx - ax) * i) / 6, az + ((bz - az) * i) / 6]
    const l = LAST / Math.hypot(x, z)
    ;[x0, x1, z0, z1] = [Math.min(x0, x * l), Math.max(x1, x * l), Math.min(z0, z * l), Math.max(z1, z * l)]
  }
  const [i0, i1, j0, j1] = [cell(at[0] + x0 - 1.5), cell(at[0] + x1 + 1.5), cell(at[2] + z0 - 1.5), cell(at[2] + z1 + 1.5)]
  return { x0: i0, z0: j0, wide: i1 - i0 + 1, deep: j1 - j0 + 1 }
}

const GRASS = floorNo('grass')
/** Whether any of them can stand there: on the mountain, the plate and the beach there is no grass far and wide. */
export function grows({ half, side, cell, floor }: Land, x: number, z: number): boolean {
  const on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
  for (let j = on(z - REACH); j <= on(z + REACH); j += 2) for (let i = on(x - REACH); i <= on(x + REACH); i += 2) if (floor[j * side + i] === GRASS) return true
  return false
}

export function tufts(gl: GL) {
  const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  const out: number[] = []
  for (let i = 0; i < BLADES; i++) out.push(-1, 0, i, 1, 0, i, 0, 1, i)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  return {
    /** Before the eye. The pass is in use, with what it asks of the land bound. */
    draw(p: Pass, view: View, cost: Counted) {
      const { x0, z0, wide, deep } = field(view)
      gl.uniform2f(p.at('corner'), x0, z0)
      gl.uniform1i(p.at('across'), wide)
      gl.bindVertexArray(vao)
      // They cover the ground and one another, but leave the pen no edge to go round.
      gl.depthMask(false)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, BLADES * 3, wide * deep)
      gl.depthMask(true)
      cost.triangles += BLADES * wide * deep
      cost.calls++
    },
    dispose() {
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vbo)
    },
  }
}
