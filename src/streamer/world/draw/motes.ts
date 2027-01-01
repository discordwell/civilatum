import { add, type V3 } from '../../deadwatch/ending/mesh'
import { DANCE, GNATS } from './alp/gnats'
import { SHAFT } from './alp/shaft'
import type { View } from './eye'
import { whole, type GL, type Pass } from './gpu'
import { AIR } from './light'
import { COMMON } from './shade'
import type { Counted } from './still'
import { WIND } from './wind'
import { DOOR } from '../alp/places/yard/stone'

const float = (n: number) => (Number.isInteger(n) ? `${n}.` : `${n}`)

// Pollen and dust that hang in the light round the eye. Nobody keeps a list: a box of them goes with him, and whichever leaves it on one side comes in on the other.

const MANY = 420, BOX = 26

export const MOTE_VERTEX = `
${AIR}
uniform mat4 vp;
uniform vec3 right, up, mid;
layout(location=0) in float nth;
out vec2 U;
out vec4 C;
${COMMON}
${WIND}
#if AS_ALP
${DANCE}
${SHAFT}
#endif
vec3 roll(float n){ return fract(sin(vec3(n*12.9898,n*78.233,n*37.719))*43758.5453); }
void main(){
  float id=float(gl_InstanceID);
  vec3 r=roll(id+1.), s=roll(id+901.);
  float t=time*keyWind.w;
  // It drifts with the wind, and each has a dance of its own.
  vec3 p=r*${BOX}.+vec3(.55,.0,.35)*t*(.5+s.x)+vec3(sin(t*.7*s.y+r.x*6.),sin(t*.5+r.y*9.)*.7,cos(t*.6*s.z+r.z*6.))*.7;
  p=mod(p-mid+${BOX / 2}.,${BOX}.)+mid-${BOX / 2}.;
#if AS_ALP
  bool gnat=id>=${MANY}.;
  if(gnat) p=swarm.xyz+dance(r,s,t);
#endif
  vec2 blown=windHere(p.xz);
  float far=length(p-eye), edge=length((p-mid)/${BOX / 2}.);
  float lit=0.;
  vec3 a=(sunNear*vec4(p,1.)).xyz;
  if(max(max(abs(a.x),abs(a.y)),abs(a.z))<.98) lit=texture(nearShade,a*.5+.5);
  else { vec3 b=(sunFar*vec4(p,1.)).xyz; lit=texture(wideShade,b*.5+.5); }
#if AS_ALP
  if(gap.z>0.&&p.z<${float(DOOR.in)}) lit=let_(p.xy+slope_()*(${float(DOOR.in)}-p.z),open_(slope_()),${float(DOOR.in)}-p.z);
#endif
  vec3 way=(p-eye)/max(far,.1);
  float to=max(dot(way,key),0.);
  // Big soft ones by the lens, small ones where he is.
  float size=(.012+.022*s.x*s.x)*(1.8-smoothstep(1.2,4.,far)*.8);
  float seen=lit*(.10+1.5*to*to*to)*smoothstep(.7,1.8,far)*(1.-smoothstep(.75,1.,edge))*(.4+.6*s.z)*(1.-.8*discNight.w)*film.z;
  // Before a bright sky by day there is nothing for them to light up: there they were white dots of one pixel, as on a broken screen (an art director, 2026-12-31).
  seen*=1.-.94*smoothstep(-.03,.07,way.y)*(1.-discNight.w)*smoothstep(.12,.4,bright(low));
#if AS_ALP
  // Out over the clouds there is no pollen, and before them it would be a hole in the picture.
  float along_;
  seen*=smoothstep(-2.,9.,alpEdge(p.xz,along_))*mix(1.,.35,smoothstep(-.2,-.02,way.y));
  // They are the brighter the more they have the sun behind them, and at night they sleep.
  if(gnat){ seen=swarm.w*(1.-discNight.w)*(.16+.84*lit)*(.3+.7*to*to)*step(.6,far); size=.045+.02*s.x; }
#endif
  // And none is smaller than a pixel and a half: it is weaker instead.
  float least=1.5*DRAWN*far;
  seen*=min(1.,size*size/(least*least)); size=max(size,least);
  // At night some of them are glow-worms.
  float worm=discNight.w*step(.93,s.y)*smoothstep(.2,.9,sin(time*(.6+s.x)+r.z*9.));
#if AS_ALP
  // (Most of them sit on a blade: blades.ts. In the air there are a few, and each is green and no star.)
  worm*=smoothstep(4.,16.,alpEdge(p.xz,along_))*float(!gnat)*mix(1.,step(.975,s.y),alpNight.x);
  vec3 WORM=mix(vec3(4.4,7.2,1.4),vec3(1.1,2.5,.2),alpNight.x);
#else
  const vec3 WORM=vec3(4.4,7.2,1.4);
#endif
  C=vec4(mix(glow*vec3(1.,.93,.7)*2.2,WORM,step(.01,worm)),clamp(seen+worm,0.,1.));
  size*=1.+worm*1.6;
  int i=int(nth+.5);
  U=vec2(float((i<<1)&2),float(i&2))*2.-1.;
  gl_Position=C.a<.01?vec4(2.,2.,2.,1.):vp*vec4(p+(right*U.x+up*U.y)*size*vec3(1.),1.);
}`
export const MOTE_FRAGMENT = `
${AIR}
in vec2 U;
in vec4 C;
out vec4 color;
${COMMON}
void main(){
  float r=dot(U,U), a=C.a*exp(-r*3.2);
  if(a<.01) discard;
  color=vec4(packed(C.rgb),a);
}`

/** `swarm`: the gnats of the alp (alp/gnats.ts): where, and how much of them. */
export function drawMotes(gl: GL, p: Pass, view: View, cost: Counted, swarm?: readonly [number, number, number, number]): void {
  const many = MANY + (swarm?.[3] ? GNATS : 0)
  if (swarm) gl.uniform4f(p.at('swarm'), ...swarm)
  const mid: V3 = add(view.at, view.ahead, BOX * 0.42)
  gl.uniform3f(p.at('right'), ...view.right)
  gl.uniform3f(p.at('up'), ...view.up)
  gl.uniform3f(p.at('mid'), ...mid)
  whole(gl)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.depthMask(false)
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, many)
  gl.depthMask(true)
  gl.disable(gl.BLEND)
  cost.triangles += many
  cost.calls++
}
