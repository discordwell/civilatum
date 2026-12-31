// What a warm cheese leaves behind on the ground: a smear of itself, as wide as the tread, that lies there wet and shining and draws together into drops
// as it cools. Laid over the finished picture by draw/puffs.ts; where it lies says fx/.
import { COLD, type Fx } from '../fx/memory'
import { NEAR } from './eye'
import { AIR } from './light'
import { LIGHT } from './shade'

export const MELT_VERTEX = `
${AIR}
layout(location=0) in vec4 where;  // a point of its edge; -1 the left one, 1 the right
layout(location=1) in vec4 across; // to its right, one metre; how many metres along it is
layout(location=2) in vec4 above;  // up from the ground; how much of it there is
layout(location=3) in vec2 cold;   // 0 just laid down, 1 gone; 1 on grass
uniform mat4 vp;
out vec3 p, right, up;
out vec2 q;
out float deep, much, old, torn;
void main(){
  p=where.xyz; q=vec2(across.w,where.w); right=across.xyz; up=above.xyz; much=above.w; old=cold.x; torn=cold.y;
  gl_Position=vp*vec4(p,1.); deep=gl_Position.w;
}`

export const MELT = `
${AIR}
in vec3 p, right, up;
in vec2 q;
in float deep, much, old, torn;
uniform highp sampler2D depth;
uniform highp sampler2DShadow nearShade;
uniform vec2 size;
out vec4 color;
${LIGHT}
float die(vec2 i){ return fract(sin(dot(mod(i,289.),vec2(12.99,78.23)))*4375.85); }
/** Soft lumps, 0 to 1. */
float lumps(vec2 q){
  vec2 i=floor(q), f=fract(q); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(die(i),die(i+vec2(1.,0.)),f.x),mix(die(i+vec2(0.,1.)),die(i+1.),f.x),f.y);
}
/** How thick it is there, along and across; below 0 there is none. It thins to the sides, in tongues, and what is left at the end are drops. */
float thick(vec2 q){
  float a=lumps(vec2(q.x*1.7,q.y*1.6+7.))-.5, b=lumps(vec2(q.x*5.3+3.,q.y*2.7))-.5;
  float x=abs(q.y), late=old*old;
  float h=much*(1.1-1.4*x*x)-1.25*late+a*(.35+1.5*x)+b*(.12+.55*x+1.9*late)-.9*smoothstep(.82,1.,x);
  // In grass it is caught by the blades: lumps, and threads from one to the next, along the way he went.
  if(torn>0.) h+=torn*((lumps(vec2(q.x*3.1,q.y*4.3+11.))-.62)*2.1+(lumps(vec2(q.x*1.3+5.,q.y*9.))-.5)*1.1);
  // It has holes: only by them one knows what it is ("looks like something nasty", a stranger on a phone, 2026-12-31).
  vec2 g=vec2(q.x*2.1,q.y*1.05+.5+.5*mod(floor(q.x*2.1),2.)), i=floor(g);
  float d=length(g-i-.5-.36*(vec2(die(i),die(i+31.))-.5)), r=.13+.2*die(i+57.);
  return min(h,(d/r-1.)*.8);
}
void main(){
  float world=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  float on=1.-smoothstep(mix(.2,.05,torn)+.03*deep,mix(.5,.2,torn)+.06*deep,abs(world-deep));
  float h=thick(q);
  vec3 ahead=cross(up,right);
  vec2 sunward=vec2(dot(key,ahead),dot(key,right)*2.4);
  if(on<.01||h<-.3) discard;
  // It stands up round like a drop: steep at its edge, nearly flat in the middle.
  float e=.045+.004*deep;
  float r=sqrt(clamp(h,.002,1.)), rx=sqrt(clamp(thick(q+vec2(e,0.)),.002,1.)), ry=sqrt(clamp(thick(q+vec2(0.,e*2.)),.002,1.));
  vec3 n=normalize(up+(ahead*(r-rx)+right*(r-ry))*.34/e);
  vec3 s=(sunNear*vec4(p+up*.1,1.)).xyz;
  // What flies over it hardly darkens it: it lets the light through.
  float sun=max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?1.-.6*(1.-texture(nearShade,s*.5+.5)):1.;
  float body=smoothstep(0.,.035+.004*deep,h);
  // Beside it, away from the sun, its own small shadow.
  float dark=smoothstep(0.,.2,thick(q+sunward*.12))*(1.-body)*.34*sun;
  float l=max(dot(n,key),0.);
  vec3 to=normalize(eye-p), half_=normalize(to+key);
  // Where the light goes in it comes out again beside, warmer: the side away from the sun is orange and never grey.
  // (In grass there is less of it, and most of what one sees is what shines through.)
  vec3 paint=mix(vec3(1.,.69,.17),vec3(1.,.87-.08*torn,.38-.2*torn),smoothstep(-.15,.4,l));
  vec3 c=lin(paint)*(glow*sun*(.4+.9*l)+shade*(.95+.45*n.y));
  // Brown it never is, whatever the light: as bright as cheese at least.
  c+=lin(paint)*max(.3/film.x-bright(c),0.);
  float wet=1.-.7*smoothstep(.3,.9,old), shines=max(dot(n,half_),0.);
  wet*=1.-.6*torn;
  c+=glow*sun*wet*(.85*smoothstep(.955,.985,shines)+.12*pow(shines,8.));
  c+=low*wet*(.16-.12*torn)*pow(1.-max(dot(n,to),0.),4.);
  float a=max(body,dark)*on;
  if(a<.004) discard;
  color=vec4(packed(mix(vec3(0.),c,body/max(max(body,dark),.001))),a);
}`

/** How many numbers a corner takes. */
export const MELTS = 14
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
      g.set([m.at[0] + m.right[0] * w, m.at[1] + m.right[1] * w, m.at[2] + m.right[2] * w, x, m.right[0], m.right[1], m.right[2], m.along, m.up[0], m.up[1], m.up[2], m.much, k, m.torn], n++ * MELTS)
    }
  }
  return n
}
