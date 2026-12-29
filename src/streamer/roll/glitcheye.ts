import type { V3 } from '../deadwatch/ending/mesh'
import { COURSES, courseOf, floor, gapAt, nextGap } from './course'
import { clamp, ease, mix } from './math'
import { point, spotAt } from './model'
import { below } from './shape'
import { has } from './state'
import type { Look, Shot, State } from './types'

// What the bugs do to the eye: camera.ts asks `wished` where to look, paint.ts asks `through` what becomes of the finished shot,
// and the last pass over the picture (ink.ts) has GLITCH in it.

const since = (s: State, tick: number) => (s.tick - tick) / 60

/** How far the picture is rolled over: a whip of half a second, a little too far and back. */
export function rolled(s: State, calm = false) {
  const { over } = s.odd
  if (!has(s, 'controlsFlip') || !over.tick) return 0
  const u = calm ? 1 : clamp(since(s, over.tick) / 0.6)
  const k = 1 + 2.5 * (u - 1) ** 3 + 1.5 * (u - 1) ** 2
  return Math.PI * (over.on ? k : 1 + k)
}
/** Upside down, your face lies over the opposite corner of what is drawn: the look as the eye has to lay it out. */
export function overhead(s: State, look: Look): Look {
  const { face } = look
  if (!face || !has(s, 'controlsFlip') || !s.odd.over.on) return look
  return { ...look, face: { ...face, x: 1 - face.x - face.w, y: 1 - face.y - face.h } }
}
/** How far the cheese has swollen over the picture, 0 to 1. */
export function inside(s: State, calm = false) {
  const o = s.odd.inside
  if (!has(s, 'cameraInside') || !o.tick) return 0
  const u = calm ? 1 : ease(since(s, o.tick) / 0.5)
  return o.on ? u : 1 - u
}
/** Up there the sky is black. */
const night = (s: State) => s.odd.moon ? ease((s.height - s.odd.from - 2) / 5) : 0

/** Where the eye would like to look, changed: up with him, and closer to a small cheese. */
export function wished<W extends { at: V3; turn: number; size: number }>(s: State, want: W): W {
  if (s.fall) return want
  const c = courseOf(s)
  let { at, size } = want
  // Upside down he jumps towards your face, and what a viewer asks stands over that: there the way goes from him, and he stays.
  const over = (1 - Math.cos(rolled(s))) / 2
  if (over) at = spotAt([want.turn, c.shape.rad(s.x) + s.z * 0.35, mix(floor(c, s.x), s.height, mix(0.54, 1, over))])
  if (s.odd.moon) {
    // All the way up with him, and out with him as he comes over the next turn.
    const k = ease(s.air / 0.8)
    at = spotAt([want.turn, c.shape.rad(s.x) + s.z * mix(0.35, 1, k), mix(floor(c, s.x), s.height, mix(0.54, 1, k))])
    size = mix(size, 17, ease((s.height - s.odd.from) / 8))
  }
  size *= mix(0.8, 1, s.radius)
  // The planks and the thin air lie where the gaps are.
  const plain = COURSES[s.course]
  if (c.gaps !== plain.gaps) {
    const g = nextGap(plain, s.x)
    if (gapAt(plain, s.x) || (g && (g.from - s.x) / Math.max(1.5, s.speed) < 1.5)) size = Math.max(size, 12)
  }
  return { ...want, at, size }
}

/** Come up a turn by a jump to the moon he is a hundred metres on at once: where he was, and how much of it the eye still has. */
export function cameFrom(s: State): [x: number, much: number] {
  if (!s.odd.twist) return [s.x, 0]
  const x = below(courseOf(s).shape, s.x)
  return [x, clamp(s.odd.twist / (x - s.x || 1))]
}

/** The shot as the bugs have it. */
export function through(s: State, shot: Shot, aspect: number, look: Look): Shot {
  if (!s.bugs.length) return shot
  const { vp } = shot
  // A cube comes down with a thud four times a turn, and a giant shakes the ground.
  if (!look.calm && !s.fall) {
    const thud = since(s, s.thud), came = since(s, s.landed)
    let j = 0
    if (has(s, 'cubeWheel') && thud < 0.4) j += 0.024 * Math.exp(-thud * 13) * Math.cos(thud * 38)
    if (has(s, 'mouseGiant')) j += 0.075 * Math.exp(-came * 5) * Math.cos(came * 42) + 0.005 * Math.abs(Math.sin(s.gait)) * clamp(s.speed / 3)
    vp[13] -= j
  }
  const p = point(courseOf(s), s.x, s.height + s.radius, s.z)
  const on = (row: number) => vp[row] * p[0] + vp[4 + row] * p[1] + vp[8 + row] * p[2] + vp[12 + row]
  const hub = [0.5 + on(0) / 2, 0.5 + on(1) / 2, s.angle] as const
  const roll = rolled(s, look.calm)
  if (roll) {
    const [k, n] = [Math.cos(roll), Math.sin(roll)]
    for (let i = 0; i < 16; i += 4) {
      const [u, v] = [vp[i] * aspect, vp[i + 1]]
      vp[i] = (u * k - v * n) / aspect
      vp[i + 1] = u * n + v * k
    }
  }
  return { ...shot, roll, inside: inside(s, look.calm), night: night(s), hub }
}

/**
 * For ink.ts. `turnedBack`: the same place of the sky while the picture is rolled over. `moonlit`: the sky by night, with stars
 * and a moon of the obvious stuff. `within`: the picture through the holes of the cheese, which swells from the wheel's own
 * place until it is all there is; whoever is outside throws his shadow on it.
 */
export const GLITCH = `
uniform float roll,inside,night;
uniform vec3 hub;
mat2 spun(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
vec2 turnedBack(vec2 v){
  if(roll==0.) return v;
  vec2 k=vec2(size.x/size.y,1.);
  return spun(-roll)*((v-.5)*k)/k+.5;
}
vec3 moonlit(vec3 c, vec2 v){
  if(night<=0.) return c;
  vec2 p=vec2(v.x*size.x/size.y,v.y);
  vec3 dark=mix(vec3(.16,.13,.38),vec3(.035,.03,.13),smoothstep(.1,.9,v.y));
  for(int i=0;i<2;i++){
    vec2 q=p*(7.+float(i)*4.)+float(i)*3.7;
    vec2 id=floor(q);
    float k=hash(id*7.3+2.1);
    vec2 d=abs(fract(q)-.5-(vec2(hash(id+4.4),hash(id+9.2))-.5)*.6);
    float star=max(0.,.055+.05*k-d.x-d.y-7.*d.x*d.y);
    dark+=step(.55,k)*smoothstep(0.,.03,star)*vec3(1.,.97,.8);
  }
  vec2 m=(p-vec2(size.x/size.y*.74,.74))/.15;
  float r=length(m);
  vec3 cheese=mix(vec3(1.,.9,.46),vec3(.98,.75,.2),smoothstep(-.6,.9,dot(m,vec2(.6,-.6))));
  float pits=min(min(length(m-vec2(-.35,.3))-.24,length(m-vec2(.32,.42))-.13),min(length(m-vec2(.25,-.28))-.27,length(m-vec2(-.42,-.4))-.12));
  cheese=mix(vec3(.86,.55,.12),cheese,smoothstep(-.02,.02,pits));
  dark=mix(dark,cheese,1.-smoothstep(.97,1.,r));
  dark+=vec3(1.,.8,.4)*.16*exp(-3.*max(r-1.,0.))*step(1.,r);
  return mix(c,dark,night);
}
vec3 within(vec3 c, vec2 v, float hero){
  if(inside<=0.) return c;
  float k=inside*inside;
  vec2 mid=mix(hub.xy,vec2(.5,.52),k);
  vec2 p=(v-mid)*vec2(size.x/size.y,1.)*2.;
  vec2 q=spun(hub.z)*p/mix(.2,2.35,k);
  float r=length(q);
  if(r>1.) return c;
  float open=9.;
  vec3 holes[11]=vec3[11](vec3(-.49,.34,.215),vec3(.115,.615,.17),vec3(.2,.085,.235),vec3(.631,.29,.13),vec3(.492,-.37,.17),
    vec3(-.281,-.064,.12),vec3(-.53,-.37,.165),vec3(-.119,.362,.07),vec3(.348,-.608,.08),vec3(-.76,.02,.09),vec3(.77,-.06,.075));
  for(int i=0;i<11;i++) open=min(open,length(q-holes[i].xy)-holes[i].z);
  // The missing wedge: once a turn one sees out.
  vec2 w=vec2(abs(q.x),-q.y);
  open=min(open,dot(w,vec2(.828,-.561)));
  if(open<-.012) return c;
  float glow=.5+.5*dot(normalize(q+vec2(1e-4)),vec2(-.5,.86));
  vec3 y=mix(vec3(1.,.70,.13),vec3(1.,.86,.34),glow*r+.25*(1.-r));
  float grainy=hash(floor(q*90.));
  y+=(grainy-.5)*.03;
  // Light comes in round every hole; behind the cheese goes his shadow.
  y=mix(vec3(.80,.40,.05),y,smoothstep(-.012,.05,open));
  y+=vec3(.16,.13,.05)*exp(-9.*max(open,0.));
  y*=1.-.30*hero-.12*(1.-dot(c,vec3(.3,.59,.11)));
  y=mix(y,vec3(.72,.12,.1),smoothstep(.93,.96,r));
  return y;
}`
