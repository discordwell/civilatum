// The light one sees in the air of the wood: a shaft for each place where the sun comes down (alp/places/wood/plan.ts), and the dust that hangs in it. Each is a leaning pillar whose far side is drawn; for every point of it the way of the eye through the
// pillar is known in one go, and looked at in a few places. So it costs what a fog costs, and only where there is one.
import { AIR } from '../../light'
import { CROSSES, KNOT } from '../../../alp/places/wood/plan'
import { NEAR } from '../../eye'
import type { GL } from '../../gpu'
import { BLOTS } from '../../marks'
import { COMMON } from '../../shade'

/** Metres of it one sees, from its foot up; how many sides the pillar has, and how much wider than the light in it it is. */
const LONG = 105, SIDES = 9, WIDER = 1.32
/** Grains of dust in each. */
export const DUST = 90

/** The pillar: a corner of it is a number round it and whether it is above. */
export function pillar(): Float32Array {
  const out: number[] = []
  for (let i = 0; i < SIDES; i++) { const [a, b] = [i, i + 1]; out.push(a, 0, b, 0, b, 1, a, 0, b, 1, a, 1) }
  // It is shut below and above, or whoever looks down through it sees none of its light.
  for (let i = 1; i < SIDES - 1; i++) out.push(0, 0, i + 1, 0, i, 0, 0, 1, i, 1, i + 1, 1)
  return Float32Array.from(out)
}
export const PILLAR = SIDES * 6 + (SIDES - 2) * 6

const AXES = `
/** (That through the knot-hole of the fallen trunk has a way of its own.) */
void axes(int nth, out vec3 to, out vec3 a, out vec3 b){ to=nth==${KNOT.nth}?KNOT_:falls_(); a=normalize(vec3(-to.z,0.,to.x)); b=cross(to,a); }
`
export const SHAFT_VERTEX = `
layout(location=0) in vec2 corner;
layout(location=1) in vec4 shaft;
${AIR}
uniform mat4 vp;
${COMMON}
${AXES}
flat out vec4 F;
flat out float thick_;
flat out int nth_;
out vec3 at_;
void main(){
  nth_=gl_InstanceID;
  thick_=nth_==${CROSSES}?5.5:nth_==${KNOT.nth}?3.6:1.;
  vec3 to,a,b;
  axes(nth_,to,a,b);
  float r=corner.x*${(2 * Math.PI / SIDES).toFixed(6)}, k=shaft.w*${WIDER};
  F=shaft;
  at_=shaft.xyz+(a*cos(r)+b*sin(r))*k*${(1 / Math.cos(Math.PI / SIDES)).toFixed(4)}+to*(corner.y>.5?${LONG}.:-shaft.w*1.4);
  gl_Position=vp*vec4(at_,1.);
}`
const DEPTH = `
uniform highp sampler2D depth;
uniform vec3 ahead;
uniform vec2 size;
/** Metres along a way at which something stands. */
float stands(vec3 way){ return ${NEAR}/max(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r,1e-6)/max(dot(way,ahead),.05); }
`
/** How a beam is laid over the picture: it adds light to what is behind it and takes none away. Laid over it like a veil it had been a dark bar before the bright mist, and in the evening before all of the sky (two art directors, 2027-01-01). Its colour comes out as strong as it is there. */
export const shines = (gl: Pick<GL, 'blendFunc' | 'ONE' | 'ONE_MINUS_SRC_COLOR'>): void => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
export const SHAFT_FRAGMENT = `
${AIR}
flat in vec4 F;
flat in float thick_;
flat in int nth_;
in vec3 at_;
uniform float steps;
out vec4 color;
${COMMON}
${AXES}
${DEPTH}
void main(){
  vec3 to,a,b, way=normalize(at_-eye), d=eye-F.xyz;
  axes(nth_,to,a,b);
  vec2 o=vec2(dot(d,a),dot(d,b)), w=vec2(dot(way,a),dot(way,b));
  float R=F.w*${WIDER}, A=max(dot(w,w),1e-5), B=dot(o,w), C=dot(o,o)-R*R, q=B*B-A*C;
  if(q<=0.) discard;
  q=sqrt(q);
  float t0=max((-B-q)/A,.3), t1=min((-B+q)/A,stands(way)), s0=dot(d,to), s=dot(way,to);
  // And not below its foot, nor above the crowns.
  if(abs(s)>1e-4){ float lo=(-F.w*1.2-s0)/s, hi=(${LONG}.-s0)/s; t0=max(t0,min(lo,hi)); t1=min(t1,max(lo,hi)); }
  if(t1<=t0) discard;
  float sum=0., n=steps, dt=(t1-t0)/n, t=t0+dt*fract(grainy()+.5);
  for(int i=0;i<8;i++){
    if(float(i)>=n) break;
    vec2 p=o+w*t;
    float up=s0+s*t;
    vec3 P=eye+way*t;
    // The same leaves stand in its way as before the light on the ground (light.ts, shafts_).
    vec2 g=vec2(dot(P,a),dot(P,b));
    float torn=textureLod(marks,vec3(g/11.,${BLOTS}.),0.).g*.62+textureLod(marks,vec3(g/3.7+.3,${BLOTS}.),0.).b*.38;
    float in_=1.-smoothstep(.5,1.16,length(p)/F.w+(torn-.5)*1.15);
    // Threads in it, that run the way it falls, and dust that drifts through.
    float thread=textureLod(marks,vec3(g/2.3+.11,${BLOTS}.),0.).r, dust=textureLod(marks,vec3(vec2(up*.021-time*.006,(g.x+g.y)*.05+time*.004),${BLOTS}.),0.).g;
    sum+=in_*(.45+1.1*thread)*(.4+1.2*dust)*exp(-max(up,0.)*.011)*smoothstep(-F.w*1.2,F.w*.5,up);
    t+=dt;
  }
  float into=max(dot(way,to),0.), side=.62+1.7*into*into*into*into;
  float much=sum*dt*.034*side*thick_;
  // It comes out of the mist and goes into it again.
  much*=smoothstep(1.,9.,t1)*(1.-.35*smoothstep(60.,150.,t0));
  float cover=(1.-exp(-much))*(nth_==${CROSSES}?.6:.95);
  // When the sun has gone there is none: what was left of it stood as dark bars before the bright clouds (two art directors, 2027-01-01). The moon's stay.
  cover*=max(smoothstep(-.02,.05,discNight.y),discNight.w);
  // It is laid on as light and never as paint (\`shines\`): whatever is behind it is as bright as it was, or brighter.
  vec3 lit=glow*mix(nth_==${CROSSES}?vec3(.7,.56,.36):vec3(.68,.57,.39),vec3(.5,.55,.6),moonlight);
  color=vec4(packed(lit)*cover,1.);
}`

export const DUST_VERTEX = `
layout(location=0) in float nth;
layout(location=1) in vec4 shaft;
${AIR}
uniform mat4 vp;
uniform vec3 right, up;
${COMMON}
${AXES}
out vec2 U;
out vec4 C_;
void main(){
  vec3 to,a,b;
  axes(gl_InstanceID/${DUST},to,a,b);
  int id=gl_InstanceID%${DUST};
  vec4 r=fract(sin(vec4(float(id)*12.9898+shaft.x,float(id)*78.233+shaft.z,float(id)*37.719+shaft.x*.3,float(id)*4.137+shaft.z*.7))*43758.5453);
  float t=time*keyWind.w;
  // Each goes its own way through the light, sinks and is lifted again.
  float h=fract(r.x+t*.004*(r.y-.35))*34.;
  vec2 q=(vec2(cos(r.y*6.28),sin(r.y*6.28))*sqrt(r.z)+.22*vec2(sin(t*.23*(.5+r.w)+r.x*30.),cos(t*.19*(.5+r.x)+r.w*30.)))*shaft.w;
  vec3 P=shaft.xyz+to*h+a*q.x+b*q.y+vec3(0.,.25*sin(t*.5+r.w*20.),0.);
  vec3 way=P-eye;
  float far=length(way), into=max(dot(way/far,to),0.);
  float size=.018+.035*r.w*r.w, px=DRAWN*far*1.2;
  // One that turns its flat side to the sun flashes.
  float flash=pow(.5+.5*sin(t*(.9+2.*r.z)+r.x*40.),14.);
  float seen=(.16+.9*flash)*(.5+1.4*into*into*into)*(1.-smoothstep(.6,1.,length(q)/shaft.w))*smoothstep(1.2,3.,far)*(1.-smoothstep(50.,80.,far));
  seen*=min(1.,size*size/(px*px)*1.6);
  size=max(size,px);
  C_=vec4(glow*mix(vec3(1.5,1.35,.95),vec3(1.2),moonlight),seen*(1.-.6*moonlight));
  int i=int(nth+.5);
  U=vec2(float(i&1),float(i>>1))*2.-1.;
  gl_Position=seen<.01?vec4(2.,2.,2.,1.):vp*vec4(P+(right*U.x+up*U.y)*size,1.);
}`
export const DUST_FRAGMENT = `
${AIR}
in vec2 U;
in vec4 C_;
out vec4 color;
${COMMON}
${DEPTH}
void main(){
  float r=dot(U,U), a=C_.a*exp(-r*2.6)*(1.-smoothstep(.7,1.,r));
  if(a<.004||${NEAR}/max(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r,1e-6)<${NEAR}/max(1.-gl_FragCoord.z,1e-6)) discard;
  color=vec4(packed(C_.rgb),min(a,1.));
}`
