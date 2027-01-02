// The light in the wood of the alp. Its crowns keep the sun away, and what comes down between them comes down in shafts that somebody has composed (alp/places/wood/plan.ts): so it is dark in there, and one sees where one should look. Every program of
// the style `alp` asks here (shade.ts: `sunbeam`, `about`, `hazy`), and whoever stands outside of the wood pays for one distance.
import { KNOT, LOG, LOGBED, LOGWAY, ROOFS, SHAFTS, SOFT, STEEP } from '../../../alp/places/wood/plan'
import { BLOTS } from '../../marks'

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : `${n}`)
const X = ROOFS.reduce((s, r) => s + r[0], 0) / ROOFS.length, Z = ROOFS.reduce((s, r) => s + r[1], 0) / ROOFS.length
/** A round that has all of it in it. */
const ALL = Math.max(...ROOFS.map(([x, z, r]) => Math.hypot(x - X, z - Z) + r))

const v3 = (v: readonly number[]): string => `vec3(${v.map((n) => f(+n.toFixed(4))).join()})`

/** The mist between the trunks, for whoever needs nothing else of the wood: the mountain behind it (peaks.ts). */
export const WOODMIST = `
const vec3 WOOD_=vec3(${f(+X.toFixed(1))},${f(+Z.toFixed(1))},${f(Math.ceil(ALL))});
/** What hangs in the air between the trunks: so much of the way through the wood goes the eye, and what stands farther off is paler, in a green that has come through needles. \`far\` metres along \`way\`. */
vec3 woodmist(vec3 c, float far, vec3 way, float y){
  vec2 o=eye.xz-WOOD_.xy, w=way.xz;
  float a=max(dot(w,w),1e-4), b=dot(o,w), d=b*b-a*(dot(o,o)-WOOD_.z*WOOD_.z);
  if(d<=0.) return c;
  d=sqrt(d);
  float from=max((-b-d)/a,0.), to=min((-b+d)/a,far), long_=to-from;
  if(long_<=0.) return c;
  // It lies on the ground, and is gone as high as a house.
  float y0=eye.y+way.y*from, y1=eye.y+way.y*to, mid=.5*(y0+y1);
  float thick=exp(-max(mid-74.,0.)*.018);
  float f=1.-exp(-long_*.0062*thick*mix(.16,1.,smoothstep(18.,125.,long_)));
  float s=max(dot(way,discNight.xyz),0.);
  // Green near the ground, and warmer the more sun there is behind it.
  vec3 air=(shade*vec3(.135,.25,.205)+glow*vec3(.050,.055,.026)+glow*vec3(.34,.27,.13)*pow(s,4.))*(.7+.6*smoothstep(-.1,.35,way.y));
  // At night the moon hangs in it, and the trunks stand before that one behind the other.
  air=mix(air,shade*vec3(.33,.4,.47)+glow*(.03+.145*s*s*s*s),moonlight);
  return mix(c,air,mix(f,min(f*1.5,.9),moonlight));
}
`

/** It asks for AIR, COMMON's \`marks\` and HEAVEN before it. */
export const WOODLIGHT = `
${WOODMIST}
const vec3 ROOFS_[${ROOFS.length}]=vec3[${ROOFS.length}](${ROOFS.map((r) => `vec3(${r.map(f).join()})`).join()});
const vec4 SHAFTS_[${SHAFTS.length}]=vec4[${SHAFTS.length}](${SHAFTS.map((s) => `vec4(${s.map(f).join()})`).join()});
/** How much of a roof the crowns are over a point: 0 none, 1 deep in the wood. */
float roofed_(vec2 p){
  vec2 d=p-WOOD_.xy;
  if(dot(d,d)>WOOD_.z*WOOD_.z) return 0.;
  float open_=1.;
  for(int i=0;i<${ROOFS.length};i++) open_*=1.-smoothstep(0.,${f(SOFT)},ROOFS_[i].z-length(p-ROOFS_[i].xy));
  return 1.-open_;
}
/** Towards the sun, as it comes in here. */
vec3 falls_(){
  float flat_=max(length(key.xz),1e-3);
  return normalize(vec3(key.x/flat_,max(key.y/flat_,${f(STEEP)}),key.z/flat_));
}
const vec3 KNOT_=${v3(KNOT.from)};
/** How much sun there is at a point under the roof: 1 in a shaft, 0 beside it. Its edge is that of leaves. */
float shafts_(vec3 p){
  vec3 to=falls_(), a=normalize(vec3(-to.z,0.,to.x)), b=cross(to,a);
  vec2 q=vec2(dot(p,a),dot(p,b));
  float torn=textureLod(marks,vec3(q/11.,${BLOTS}.),0.).g*.62+textureLod(marks,vec3(q/3.7+.3,${BLOTS}.),0.).b*.38, sum=0.;
  for(int i=0;i<${SHAFTS.length};i++){
    vec3 d=p-SHAFTS_[i].xyz, w=i==${KNOT.nth}?KNOT_:to;
    d-=w*dot(d,w);
    float r=length(d)/SHAFTS_[i].w;
    if(r<1.5) sum=max(sum,1.-smoothstep(.62,1.02,r+(torn-.5)*.9));
  }
  // And small change everywhere: coins of light that the needles let through.
  float coin=smoothstep(.73,.79,textureLod(marks,vec3(q/6.1+.7,${BLOTS}.),0.).b*.55+textureLod(marks,vec3(q/17.+.2,${BLOTS}.),0.).r*.45);
  return max(sum,coin*.5);
}
/** A point in the axes of the fallen trunk: to its side and up from its middle, and how far along it. */
vec3 inLog_(vec3 p){
  vec2 q=p.xz-vec2(${LOG.from.map(f).join()});
  const vec2 W=vec2(${f(+LOGWAY.dx.toFixed(5))},${f(+LOGWAY.dz.toFixed(5))});
  float ahead=dot(q,W);
  return vec3(q.x*W.y-q.y*W.x,p.y-${f(+(LOGBED[0] + LOG.up).toFixed(3))}+ahead*${f(+((LOGBED[0] - LOGBED[1]) / LOGWAY.l).toFixed(5))},ahead);
}
/** The one light in there: what comes through its knot-hole, and he stands in its way. (His shadow as of two balls, himself and his wheel: no map of shadows knows this light.) */
float knotted_(vec3 p){
  vec3 d=p-SHAFTS_[${KNOT.nth}].xyz;
  d-=KNOT_*dot(d,KNOT_);
  float lit=1.-smoothstep(.72,1.04,length(d)/SHAFTS_[${KNOT.nth}].w+(textureLod(marks,vec3(d.xz/3.1+.4,${BLOTS}.),0.).g-.5)*.4);
  if(lit>0.&&heart.w>.5) for(int i=0;i<2;i++){
    vec3 h=heart.xyz-vec3(0.,1.7*float(i),0.)-p;
    float t=dot(h,KNOT_);
    lit*=1.-smoothstep(1.3,2.1,t)*(1.-smoothstep(.75,1.25,length(h-KNOT_*t)));
  }
  return lit;
}
/** The sun in the wood at a point, where \`near_\` of it is left by what stands close by. In the trunk it is another one, but for its two mouths. */
float woodsun_(vec3 p, float near_){
  vec3 q=inLog_(p);
  float in_=dot(q.xy,q.xy)<${f(+(((LOG.in + LOG.out) / 2) ** 2).toFixed(2))}?smoothstep(1.,4.,q.z)*(1.-smoothstep(${f(+(LOGWAY.l - 6).toFixed(2))},${f(+(LOGWAY.l - 2).toFixed(2))},q.z)):0.;
float knot=in_>0.?knotted_(p):0.;
  return in_>=1.?knot:mix(near_*shafts_(p),knot,in_);
}
/** And of the sky: a third of it, green, and more from the side where the wood is open. */
vec4 woodsky(vec4 r, vec3 p, vec3 n, float roof_){
  float side=.5+.5*dot(n,normalize(vec3(key.x,.25,key.z)));
  vec3 round_=shade*vec3(.045,.072,.05)+glow*vec3(.10,.088,.045)*side*side*side;
  // (By the moon nobody sees green, and under the crowns it is dark but not black: an eye has got used to it.)
  round_=mix(round_,vec3(bright(round_))*vec3(.75,1.,1.35),moonlight);
  return mix(r,vec4(r.rgb*.5+round_,r.a*(mix(.23,.45,moonlight)+.21*max(n.y,0.))),roof_);
}
`
