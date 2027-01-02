import { add, type V3 } from '../../deadwatch/ending/mesh'
import type { Worm } from '../alp/worms'
import { DANCE, GNATS } from './alp/gnats'
import { MOST_WORMS } from './alp/lamps'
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
flat out float orb_; // 0: no glow-worm; 1: one, and 2 the glow round it
#if AS_ALP
uniform vec4 worms[${MOST_WORMS}]; // where each is, and how bright; and its size, 0 to 2, in whole numbers
uniform int wormy, glowing; // how many of them there are; 0: they themselves are drawn, 1: what glows round them, and all the rest
#endif
${COMMON}
${WIND}
#if AS_ALP
${DANCE}
${SHAFT}
#endif
vec3 roll(float n){ return fract(sin(vec3(n*12.9898,n*78.233,n*37.719))*43758.5453); }
void main(){
  int i=int(nth+.5), me=gl_InstanceID;
  orb_=0.;
#if AS_ALP
  if(me<wormy){
    // A round light with a glow about it, of one of three sizes, and the glow is a third of a wheel: never less than a pixel and a half, and a little before what it sits on, or the grass cuts it off.
    vec4 w=worms[me];
    float large=floor(w.w), glows=w.w-large;
    vec3 to=eye-w.xyz;
    float far_=max(length(to),.1), wide_=glowing>0?.4+.2*large:max(.03+.016*large,1.5*DRAWN*far_)*1.3;
    orb_=1.+float(glowing);
    U=(vec2(float((i<<1)&2),float(i&2))*2.-1.)*1.5;
    C=vec4(vec3(1.6,3.1,.42)*(glowing>0?1.:2.2)*(.5+glows),glows);
    gl_Position=vp*vec4(w.xyz+to/far_*min(.5,far_*.1)*float(glowing)+(right*U.x+up*U.y)*wide_,1.);
    return;
  }
  me-=wormy;
#endif
  float id=float(me);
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
  // (Before the open sky there is nothing that would make one shine: there it is a small dark speck, or the swarm by the trough was a cloud of round white dots: an art director, 2027-01-02.)
  float dark_=0.;
  if(gnat){ dark_=smoothstep(-.02,.05,way.y); seen=swarm.w*(1.-discNight.w)*mix((.16+.84*lit)*(.3+.7*to*to),.8,dark_)*step(.6,far); size=mix(.026+.012*s.x,.019+.009*s.x,dark_); }
#endif
  // And none is smaller than a pixel and a half: it is weaker instead.
  float least=1.5*DRAWN*far;
  seen*=min(1.,size*size/(least*least)); size=max(size,least);
  // At night some of them are glow-worms. (On the alp those are somebody: alp/worms.ts.)
#if AS_ALP
  const float worm=0.;
#else
  float worm=discNight.w*step(.93,s.y)*smoothstep(.2,.9,sin(time*(.6+s.x)+r.z*9.));
#endif
  C=vec4(mix(glow*vec3(1.,.93,.7)*2.2,vec3(2.2,3.6,.7)*2.,step(.01,worm)),clamp(seen+worm,0.,1.));
#if AS_ALP
  C.rgb=mix(C.rgb,(glow*.1+shade*.3)*vec3(.3,.25,.22),dark_);
#endif
  size*=1.+worm*1.6;
  U=vec2(float((i<<1)&2),float(i&2))*2.-1.;
  gl_Position=C.a<.01?vec4(2.,2.,2.,1.):vp*vec4(p+(right*U.x+up*U.y)*size*vec3(1.),1.);
}`
export const MOTE_FRAGMENT = `
${AIR}
in vec2 U;
in vec4 C;
flat in float orb_;
out vec4 color;
${COMMON}
void main(){
  float r=dot(U,U), a=C.a*exp(-r*3.2);
#if AS_ALP
  if(orb_>1.5) a=C.a*.13*exp(-r*3.4)*max(1.-r*.45,0.);
  else if(orb_>.5){ a=min(C.a*3.,1.)*(1.-smoothstep(.55,1.,sqrt(r))); if(a<.25) discard; }
#endif
  if(a<.01) discard;
  color=vec4(packed(C.rgb),a);
}`

/** `swarm`: the gnats of the alp (alp/gnats.ts): where, and how much of them. `worms`: its glow-worms. `dust`: all the rest too, and not they alone. */
export function drawMotes(gl: GL, p: Pass, view: View, cost: Counted, swarm?: readonly [number, number, number, number], worms: readonly Worm[] = [], dust = true): void {
  const many = (dust ? MANY + (swarm?.[3] ? GNATS : 0) : 0) + worms.length
  if (swarm) {
    gl.uniform4f(p.at('swarm'), ...swarm)
    p.int('wormy', worms.length)
    if (worms.length) gl.uniform4fv(p.at('worms'), worms.flatMap(({ at, glows, size }) => [...at, size + Math.min(0.999, glows)]))
    p.int('glowing', 1)
  }
  const mid: V3 = add(view.at, view.ahead, BOX * 0.42)
  gl.uniform3f(p.at('right'), ...view.right)
  gl.uniform3f(p.at('up'), ...view.up)
  gl.uniform3f(p.at('mid'), ...mid)
  whole(gl)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  // They themselves write down how far off they are. The lens asks that of each point (film.ts), and before a far wood it had made a hexagon of one that sat right beside him (two art directors, 2027-01-02).
  if (worms.length) {
    p.int('glowing', 0)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, worms.length)
    p.int('glowing', 1)
  }
  gl.depthMask(false)
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, many)
  gl.depthMask(true)
  gl.disable(gl.BLEND)
  cost.triangles += many + worms.length
  cost.calls += worms.length ? 2 : 1
}
