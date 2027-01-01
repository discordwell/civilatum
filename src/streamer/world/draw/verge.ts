// Where one floor ends and another begins: whatever lies on top has a thickness. Its edge is rounded and broken, below it runs a crack, beside it lies what has broken off, and what is loose has drifted over it here and
// there. All of it is only drawn, below the plane of the land: he rolls over it without feeling it, and it costs no corner (soil.ts).
import { FLOORS } from '../solid/floors'
import type { Floor } from '../types'
import { layerOf, RELIEFS } from './relief'

/** Which lies on which: the higher number on the lower one. Turf grows round a path of earth and hangs over it. */
export const LIES: Readonly<Record<Floor, number>> = {
  wood: 16, metal: 15, plate: 14, rubber: 13, road: 12, stone: 11, cloth: 10, paper: 9, card: 8, grass: 6, dirt: 5, mud: 4, sand: 3, wet: 2, ice: 1, glass: 1, cloud: 0, snow: 17,
}
/** How ragged it breaks (m), and how round its edge is (m). */
const BREAKS: Readonly<Partial<Record<Floor, readonly [ragged: number, round: number]>>> = {
  road: [0.3, 0.03], stone: [0.28, 0.04], dirt: [0.34, 0.05], mud: [0.3, 0.07], sand: [0.3, 0.08], grass: [0.34, 0.06], card: [0.2, 0.012], paper: [0.24, 0.01], wood: [0.05, 0.015], metal: [0.02, 0.012], plate: [0.02, 0.012],
}
const list = (of: (f: Floor) => string): string => FLOORS.map(of).join()

/** How thick (m); steps on the way down to it, and towards the sun. */
const THICK = 0.1, DOWN = 7, UP = 5

export const VERGE = `
const float LIES[${FLOORS.length}]=float[${FLOORS.length}](${list((f) => `${LIES[f]}.`)});
const vec2 BREAKS[${FLOORS.length}]=vec2[${FLOORS.length}](${list((f) => `vec2(${(BREAKS[f] ?? [0.2, 0.04]).map((v) => v.toFixed(3)).join()})`)});
const float THICK=${THICK};
// The edge near this pixel as a straight line: how far inside the upper floor it is (m), and which way that grows; how it breaks and how round it is; how much is loose there; how fine the tile has to be; and how far it has come apart, where a path ends (frays.ts).
float vIn, vLoose, vFine, vFray;
vec2 vTo, vAt, vHow;
/** At a point of the map. x: how high whatever lies there is, under the plane of the land; y: metres inside the slab; z: 1, it is the slab, 0, what lies beside it or has drifted over it. */
vec3 ledge(vec2 q){
#if AS_ALP
  // Nothing breaks there as asphalt does: earth crumbles, and has no pieces. (And its ground may ask for no picture more: soil.ts.)
  vec3 k_=blots(q/2.6);
  vec4 r=vec4(.5,.5,clamp(k_.r*.72+blots(q.yx/1.3).g*.28,0.,1.),.08+.12*k_.g);
#else
  vec4 r=textureLod(relief,vec3(q/${RELIEFS.broken[0].toFixed(1)},${layerOf('broken')}.),vFine);
#endif
  float s=vIn+dot(vTo,q-vAt)+(r.b-.5)*vHow.x, near_=1.-smoothstep(.1,.55,s);
  // At its end the pieces drift apart, and here and there one is gone.
  if(vFray>.01){ near_=max(near_,vFray); s=min(s,r.a*.25+.04-.2*vFray+(blots(q/.6).g-.5)*.16*vFray-step(fract(r.b*13.7),.8*vFray-.35)); }
  float t=clamp(1.-s/vHow.y,0.,1.);
  // Along its edge it has cracked, and each piece has settled as it liked.
#if AS_ALP
  // (Nobody there has a number: asked for one, soft hills were cut into steps, and every rock beside a path had a hem like burnt paper.)
  float slab=s<=0.?-1.:-vHow.y*(1.-sqrt(max(1.-t*t,0.)))-near_*.05*k_.b;
#else
  float slab=s<=0.?-1.:-vHow.y*(1.-sqrt(max(1.-t*t,0.)))-near_*(.012*(1.-smoothstep(.015,.07,r.a))+.04*fract(r.b*5.3));
#endif
  float ground=-THICK*(1.-smoothstep(.1,.75,-s))+vLoose*(1.-smoothstep(-.1,.03+2.2*vLoose,s));
  return ground>slab?vec3(min(ground,0.),s,0.):vec3(slab,s,1.);
}
/** What one sees there: x: 1 the slab; y: metres inside it; z: how low it lies; w: how much of the sun gets there. \`lean\`: how steep it is; \`side\`: 1 on the side of the slab; \`crack\`: 1 in the crack at its foot. */
vec4 verge(vec3 way, vec3 n, float px, out vec2 lean, out float side, out float crack){
  vec2 q=vAt;
  vec3 h=ledge(q);
  float y=min(h.x,0.), light=1., near_=1.-smoothstep(.02,.06,px);
  lean=vec2(0.); side=0.; crack=0.;
  if(near_<=0.) return vec4(smoothstep(-px,px,h.y),h.y,0.,1.);
  if(film.y>.5&&h.x<-.004){
    // On from the plane of the land, until one meets the side of the slab or the ground beside it.
    const float DOWN=THICK/${DOWN}.;
    float straight=-dot(way,n);
    vec2 run=(way.xz+n.xz*straight)/max(straight,.13);
    y=0.;
    for(int i=0;i<${DOWN};i++){
      y-=DOWN;
      h=ledge(q-run*y);
      if(h.x>=y) break;
    }
    float over_=y+DOWN;
    for(int i=0;i<3;i++){
      float mid=(y+over_)*.5;
      vec3 m=ledge(q-run*mid);
      if(m.x>=mid){ y=mid; h=m; } else over_=mid;
    }
    q-=run*y;
    side=h.z*smoothstep(.004,.016,h.x-y);
  }
  float e=max(.009,px*.6);
#if AS_ALP
  // (Asked in a loop whose end no compiler can know: written out four times it stood in the program of the ground four times.)
  vec4 high_=vec4(0.);
  int four=min(4,int(lay.z));
  for(int i=0;i<four;i++){ vec2 o=i<2?vec2(e,0.):vec2(0.,e); high_[i]=ledge((i&1)==0?q+o:q-o).x; }
  lean=clamp(vec2(high_.x-high_.y,high_.z-high_.w)/(2.*e),-3.,3.)*near_;
#else
  lean=clamp(vec2(ledge(q+vec2(e,0.)).x-ledge(q-vec2(e,0.)).x,ledge(q+vec2(0.,e)).x-ledge(q-vec2(0.,e)).x)/(2.*e),-3.,3.)*near_;
#endif
  // The side stands upright, all of it: asked point by point it was a zip of light and dark.
  lean=mix(lean,vTo*2.4,side);
  if(film.y>.5&&y<-.008){
    // From before the side, or it lies in its own shadow.
    vec2 at=q-vTo*.02*side;
    float straight=max(dot(key,n),.12);
    vec2 run=(key.xz-n.xz*straight)/straight;
    for(int i=0;i<${UP};i++){
      float t=-y*(float(i)+.6)/${UP}.;
      light=min(light,1.-smoothstep(.0,.014,ledge(at+run*t).x-y-t));
    }
  }
  if(h.z<.5) crack=(1.-smoothstep(.5,1.6,-h.y/max(px,.004)))*smoothstep(-.3*THICK,-.75*THICK,y);
  return vec4(mix(h.z,smoothstep(-px,px,h.y),1.-near_),h.y,y,mix(1.,light,near_));
}
/** What has broken off and lies about, the larger the nearer: how much of this pixel (x), how light (y), and how dark its shadow is beside it (z). */
vec3 bits(vec2 q, float off, float px, out vec2 dome){
  vec3 all=vec3(0.,1.,0.);
  dome=vec2(0.);
  vec2 sun=normalize(key.xz+vec2(1e-4,0.));
  for(int i=0;i<2;i++){
    float freq=i==0?3.4:7.7, aa=px*freq;
    if(aa>.5) continue;
    vec2 pos=q*freq+float(i)*vec2(3.7,9.1);
    vec3 seed=mould(floor(pos)+float(i)*31.);
    if(seed.z>(i==0?.3:.34)*exp(-max(off,0.)*(i==0?3.4:2.8))) continue;
    vec2 v=fract(pos)-.5-.36*(seed.xy-.5), a=abs(v), b=abs(v+sun*(.1+.14*seed.x));
    float r=.13+.2*seed.x, d=max(max(a.x,a.y*1.15),(a.x+a.y)*.74), k=1.-smoothstep(r-aa,r+aa,d);
    all.z=max(all.z,(1.-smoothstep(r*.8,r*1.1+aa,max(max(b.x,b.y*1.15),(b.x+b.y)*.74)))*(1.-smoothstep(.1,.32,aa)));
    k*=1.-smoothstep(.1,.32,aa);
    if(k>all.x){ all.x=k; all.y=.86+.4*seed.y; dome=v/r; }
  }
  return all;
}`
