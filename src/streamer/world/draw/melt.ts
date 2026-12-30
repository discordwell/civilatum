// What a warm cheese leaves behind on the ground: a smear of itself, as wide as the tread, that lies there wet and shining and draws together into drops
// as it cools. Laid over the finished picture by draw/puffs.ts; where it lies says fx/.
import { COLD, type Fx } from '../fx/memory'
import { NEAR } from './eye'
import { AIR } from './light'
import { BLOTS } from './marks'
import { LIGHT } from './shade'

export const MELT_VERTEX = `
${AIR}
layout(location=0) in vec4 where;  // a point of its edge; -1 the left one, 1 the right
layout(location=1) in vec4 across; // to its right, one metre; how many metres along it is
layout(location=2) in vec4 above;  // up from the ground; how much of it there is
layout(location=3) in float cold;  // 0 just laid down, 1 gone
uniform mat4 vp;
out vec3 p, right, up;
out vec2 q;
out float deep, much, old;
void main(){
  p=where.xyz; q=vec2(across.w,where.w); right=across.xyz; up=above.xyz; much=above.w; old=cold;
  gl_Position=vp*vec4(p,1.); deep=gl_Position.w;
}`

export const MELT = `
${AIR}
in vec3 p, right, up;
in vec2 q;
in float deep, much, old;
uniform highp sampler2D depth;
uniform highp sampler2DShadow nearShade;
uniform sampler2DArray marks;
uniform vec2 size;
out vec4 color;
${LIGHT}
/** How thick it is there, along and across; below 0 there is none. It thins to the sides, in tongues, and what is left at the end are drops. */
float thick(vec2 q){
  vec3 a=texture(marks,vec3(q.x*.23,q.y*.19,${BLOTS}.)).rgb, b=texture(marks,vec3(q.x*.7+.37,q.y*.55,${BLOTS}.)).rgb;
  float x=abs(q.y);
  return much*(1.1-1.5*x*x)-1.25*old*old+(a.r-.5)*(.5+1.5*x)+(b.g-.5)*(.2+1.1*x+.6*old)-.9*smoothstep(.8,1.,x);
}
void main(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  float on=1.-smoothstep(.2+.03*deep,.5+.06*deep,abs(world-deep));
  float h=thick(q);
  vec3 ahead=cross(up,right);
  vec2 sunward=vec2(dot(key,ahead),dot(key,right)*2.4);
  if(on<.01||h<-.3) discard;
  float e=.05+.004*deep;
  // It stands up round like a drop: steep at its edge, nearly flat in the middle.
  float hx=thick(q+vec2(e,0.)), hy=thick(q+vec2(0.,e*2.4));
  float r=sqrt(clamp(h,.004,1.)), rx=sqrt(clamp(hx,.004,1.)), ry=sqrt(clamp(hy,.004,1.));
  vec3 wave=texture(marks,vec3(q.x*.9,q.y*.4,${BLOTS}.)).rgb-.5;
  vec3 n=normalize(up+(ahead*(r-rx)+right*(r-ry))*.085/e+(ahead*wave.r+right*wave.b)*.55);
  vec3 s=(sunNear*vec4(p+up*.1,1.)).xyz;
  float sun=max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?texture(nearShade,s*.5+.5):1.;
  float body=smoothstep(0.,.035+.004*deep,h);
  // Beside it, away from the sun, its own small shadow.
  float dark=smoothstep(0.,.2,thick(q+sunward*.12))*(1.-body)*.34*sun;
  float l=max(dot(n,key),0.);
  vec3 to=normalize(eye-p), half_=normalize(to+key);
  vec3 paint=mix(vec3(1.,.9,.48),vec3(1.,.76,.15),clamp(h*1.5,0.,1.));
  // The light goes into it and comes out again beside.
  vec3 c=lin(paint)*(glow*sun*(.34+.95*l)+shade*(.8+.4*n.y));
  float wet=1.-.75*smoothstep(.25,.9,old);
  c+=glow*sun*wet*(1.6*pow(max(dot(n,half_),0.),90.)+.22*pow(max(dot(n,half_),0.),10.));
  c+=mix(low,top,.4)*wet*(.03+.5*pow(1.-max(dot(n,to),0.),4.));
  float a=max(body,dark)*on;
  if(a<.004) discard;
  color=vec4(packed(mix(vec3(0.),c,body/max(max(body,dark),.001))),a);
}`

/** How many numbers a corner takes. */
export const MELTS = 13
/** Its corners, written into `g` from the start; how many there are. */
export function smear(g: Float32Array, { melt }: Fx, tick: number): number {
  let n = 0
  const most = Math.floor(g.length / MELTS)
  for (let i = 1; i < melt.length && n + 6 <= most; i++) {
    const [a, b] = [melt[i - 1]!, melt[i]!]
    if (b.cut) continue
    const old = (m: typeof a): number => Math.min(1, (tick - m.tick) / (COLD * 60))
    const [u, v] = [old(a), old(b)]
    for (const [m, x, k] of [[a, -1, u], [a, 1, u], [b, 1, v], [a, -1, u], [b, 1, v], [b, -1, v]] as const) {
      const w = m.half * x
      g.set([m.at[0] + m.right[0] * w, m.at[1] + m.right[1] * w, m.at[2] + m.right[2] * w, x, m.right[0], m.right[1], m.right[2], m.along, m.up[0], m.up[1], m.up[2], m.much, k], n++ * MELTS)
    }
  }
  return n
}
