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

const BLADES = 5, REACH = 25, LAST = 31

export const TUFT_VERTEX = `
${AIR}
layout(location=0) in vec3 blade; // from side to side, up, which one
uniform mat4 vp;
uniform vec2 corner;
uniform int across;
uniform vec2 spacing;
uniform highp sampler2D heights;
uniform sampler2D places;
uniform highp sampler2D cover;

out vec3 P;
out vec4 C;
out vec3 N;
flat out float sun;
out vec2 bud;
${COMMON}
${WIND}
vec4 roll(vec2 p){ vec4 q=fract(vec4(p.xyx,p.x+p.y)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  P=vec3(0.); C=vec4(0.); N=vec3(0.,1.,0.); sun=1.; bud=vec2(0.);
  vec2 cell=corner+vec2(gl_InstanceID%across,gl_InstanceID/across);
  vec4 r=roll(cell);
  vec2 at=(cell+r.xy)*spacing.x;
  float d=length(at-eye.xz);
  if(d>spacing.y||blade.z==5.&&r.z>.056) return;
  vec2 g=(at+lay.x)/lay.y;
  if(min(g.x,g.y)<0.||max(g.x,g.y)>lay.z-1.) return;
  vec4 f=texelFetch(floors,ivec2(floor(g*${FINER}.+.5)),0);
  if(floor(f.a*255.+.5)!=1.) return;
  vec4 slope=textureLod(bed,(g+.5)/lay.z,0.);
  N=vec3(slope.x,sqrt(max(1.-dot(slope.xy,slope.xy),.01)),slope.y);
  if(N.y<.82) return;
  vec3 big=textureLod(marks,vec3(at/71.,${BLOTS}.),0.).rgb, mid=textureLod(marks,vec3(at/17.,${BLOTS}.),0.).rgb;
  float thick=smoothstep(.32,.62,mid.g+.25*(big.b-.5));
  float fade=1.-smoothstep(spacing.y*.42,spacing.y,d);
  float size=(.19+.23*r.w+.115*thick)*fade;
  if(size<.056) return;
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
  vec3 c=f.rgb*vec3(.82,.88,.91)*(.91+mid.g*.15)*mix(vec3(.87,.93,.93),vec3(1.06,1.03,.9),tone);
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  // Match the two triangles of the land, even where the ground turns sharply.
  float base=texelFetch(heights,i,0).r, end=texelFetch(heights,min(i+1,m),0).r;
  float other=texelFetch(heights,min(i+(u.x>u.y?ivec2(1,0):ivec2(0,1)),m),0).r;
  float y=base*(1.-max(u.x,u.y))+end*min(u.x,u.y)+other*abs(u.x-u.y);
  // Not through what lies on it.
  vec2 v=(at-covered.xy)/max(covered.z,.01)*.5+.5, w=vec2(.16,-.1)/max(covered.z,.01);
  float lowest=min(textureLod(cover,v,0.).r,min(textureLod(cover,v+w,0.).r,textureLod(cover,v-w,0.).r))*${COVER_DEEP}.+covered.w;
  if(lowest<y+size*1.15) return;
  vec2 side=vec2(cos(r.x*6.28),sin(r.x*6.28));
  vec2 front=vec2(-side.y,side.x);
  vec2 toEye=eye.xz-at;
  vec2 cross_=vec2(-toEye.y,toEye.x)/max(.01,length(toEye));
  bool flower=blade.z==5.;
  float i_=flower?2.:blade.z;
  float k=i_-2., up=flower?1.:blade.y, b=fract(r.y*7.+i_*.37);
  float tall=size*(1.-.14*abs(k))*(.69+.56*b);
  vec2 over=side*k*(.115+.19*up)*size+front*(fract(r.w*5.+i_*.61)-.5)*size*.64*up;
  if(!flower) over+=(cross_+.52*side)*blade.x*(.058+.035*b)*size*(1.-up);
  float gust=sin(time*2.1+at.x*.43+at.y*.27)+.5*sin(time*4.7+at.x*.9+at.y*.3);
  vec2 blown=windHere(at)+vec2(.85,.54)*gust*keyWind.w;
  float flat_=min(length(blown)*.12,.8);
  over+=blown*.17*tall*up;
  vec2 from=at-foot.xz;
  // The last second of his roll, reconstructed from his motion so a replay needs no history.
  float age=clamp(-dot(from,motion.xy)/max(.01,dot(motion.xy,motion.xy)),0.,motion.z);
  vec2 track=from+motion.xy*age;
  float press=(1.-smoothstep(.38,1.02,length(track)/lay.w))*foot.w*(1.-smoothstep(.05,1.2,age));
  over+=track/max(length(track),.16)*press*tall*1.22*up;
  float h=tall*up*(1.-.83*max(press,flat_*.8));
  P=vec3(at.x+over.x,y-.027+h-dot(over,N.xz)/N.y,at.y+over.y);
  sun=sunbeam(vec3(at.x,y+.068,at.y),N);
  N=unit(N+vec3(front.x,.0,front.y)*(b-.5)*.62);
  float lit=up*fade;
  c*=mix(vec3(.92,.96,.96),vec3(.74,.83,.87),fade);
  c+=f.rgb*vec3(.51,.39,.14)*lit*(.73+.51*r.w);
  if(flower){
    float radius=size*.156;
    if(blade.y>.5) bud=vec2(0.,2.);
    else bud=vec2(blade.x*1.74,-1.);
    P+=vec3(bud.x*cross_.x,bud.y*.94,bud.x*cross_.y)*radius;
    c=r.z<.012?vec3(1.,.56,.43):r.z<.02?vec3(1.,.85,.17):vec3(1.,.99,.88);
  }
  C=vec4(c,lit);
  gl_Position=vp*vec4(P,1.);
}`

export const TUFT_FRAGMENT = `
${AIR}
in vec3 P;
in vec4 C;
in vec3 N;
flat in float sun;
in vec2 bud;
out vec4 color;
${COMMON}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec3 c=C.rgb;
  if(dot(bud,bud)>0.){
    float r=length(bud);
    if(r>.78+.21*cos(5.*atan(bud.y,bud.x))) discard;
    c=mix(vec3(1.,.57,.04),c,smoothstep(.32,.44,r));
  }
  vec3 lit=lightOf(c,P,N,sun)+lamplight(c,P,N);
  lit+=linear(c)*sunshine()*(.16+.49*max(dot(way,key),0.))*C.a*sun;
  lit=beamed(lit,c,P,N)*contact(P);
  color=expose(hazy(lit,far,way,P.y),0.);
}`

/** They stand round a point some way before the eye. */
export function middle(eye: V3, ahead: V3): [x: number, z: number] {
  const l = Math.hypot(ahead[0], ahead[2]) || 1
  return [eye[0] + (ahead[0] / l) * REACH * 0.8, eye[2] + (ahead[2] / l) * REACH * 0.8]
}

/** The rows and columns of them that can be in the picture: the box round the piece of the ground one sees. */
function field({ at, ahead, right, up, wide, high }: View, apart: number, last: number) {
  const cell = (v: number): number => Math.floor(v / apart)
  // Through the lower corners of the picture one sees furthest to the sides.
  const rays = [-1, 1].map((k) => [0, 2].map((a) => ahead[a]! + right[a]! * wide * k - up[a]! * high))
  const long = rays.map(([x, z]) => Math.hypot(x!, z!))
  const [[ax, az], [bx, bz]] = rays.map(([x, z], i) => [x! / (long[i]! || 1), z! / (long[i]! || 1)]) as [[number, number], [number, number]]
  if (Math.min(...long) < 0.3 || ax * bx + az * bz < -0.6) {
    // Looking down there are no sides.
    const m = Math.ceil(last / apart * 0.6)
    return { x0: cell(at[0]) - m, z0: cell(at[2]) - m, wide: m * 2, deep: m * 2 }
  }
  let [x0, x1, z0, z1] = [0, 0, 0, 0]
  for (let i = 0; i <= 6; i++) {
    const [x, z] = [ax + ((bx - ax) * i) / 6, az + ((bz - az) * i) / 6]
    const l = last / Math.hypot(x, z)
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
  for (let i = 0; i <= BLADES; i++) out.push(-1, 0, i, 1, 0, i, 0, 1, i)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  return {
    /** Before the eye. The pass is in use, with what it asks of the land bound. */
    draw(p: Pass, view: View, cost: Counted, level: number) {
      gl.bindVertexArray(vao)
      const sow = (apart: number, last: number, flowers: boolean) => {
        const { x0, z0, wide, deep } = field(view, apart, last)
        gl.uniform2f(p.at('spacing'), apart, last)
        gl.uniform2f(p.at('corner'), x0, z0)
        gl.uniform1i(p.at('across'), wide)
        const count = BLADES + Number(flowers)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, count * 3, wide * deep)
        cost.triangles += count * wide * deep
        cost.calls++
      }
      if (level === 0) sow(0.41, LAST, false)
      sow([0.18, 0.285, 0.4][level]!, level === 0 ? 14 : 19, true)
    },
    dispose() {
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vbo)
    },
  }
}
