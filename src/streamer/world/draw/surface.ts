// How the paint looks: every still thing, every copy, everything that moves, and he. The land and the water have a front
// of their own (soil.ts, waves.ts). Written for the owner's Mac too: no pow, sqrt or log of less than nothing, and
// nothing that can be zero is normalized.
import { STUFF, type Style } from '../types'
import { NEAR } from './eye'
import { COAT, FUZZ, PUFF } from './flock'
import { AIR, MOST_BEAMS, MOST_PLACES } from './light'
import { BLOTS, HATCH, TILES } from './marks'
import { MATTER } from './matter'
import { SEA } from './resin'
import { SUN } from './sunshine'
import { CHEESE, CUT } from './wax'
import { WIND } from './wind'

const float = (n: number) => (Number.isInteger(n) ? `${n}.` : `${n}`)
/** `#if`s in the shaders ask for a style by these. */
export const STYLES: Readonly<Record<Style, number>> = { trash: 0, grey: 1, 1985: 2, card: 3, toy: 4, sunset: 5, storm: 6 }
export const styled = (style: Style): string[] =>
  ['TRASH', 'GREY', 'OLD', 'CARD', 'TOY', 'SUNSET', 'STORM'].map((name, i) => `AS_${name} ${+(i === STYLES[style])}`)

const stuffs = Object.entries(STUFF).map(([name, n]) => `const float ${name.toUpperCase()}=${n}.;`).join('\n')
const numbers = [...Array(15).keys()].map((i) => TILES[i + 20] ?? [0, 1, 0, 0, 0])

/** What all of them share: names for the materials, the tiles of strokes, shadow, haze, and the grey plan of a place. */
export const COMMON = `
${stuffs}
const vec4 TILE[15]=vec4[15](${numbers.map((t) => `vec4(${t.slice(0, 4).map(float).join()})`).join()});
const float LINES[15]=float[15](${numbers.map((t) => float(t[4]!)).join()});
uniform sampler2DArray marks;
${SUN}
vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
/** Which way a pattern lies on a face: along its two longest sides. */
vec2 flatten(vec3 q, vec3 m){
  vec3 a=abs(m);
  return a.y>.62?q.xz:a.x>a.z?vec2(q.z,-q.y):vec2(q.x,-q.y);
}
/** And in headlights: a cone with a brighter one in it, on the ground and on whatever stands in it. Where two of them meet the brighter one shows. */
vec3 beamed(vec3 lit, vec3 c, vec3 p, vec3 n){
  float most=0.;
  for(int i=0;i<${MOST_BEAMS};i++){
    vec4 from=beams[i*2];
    if(from.w<=0.) break;
    vec2 way=beams[i*2+1].xz;
    vec3 q=p-from.xyz;
    float d=dot(q.xz,way);
    if(d<0.||d>from.w) continue;
    float side=abs(q.z*way.x-q.x*way.y), wide=1.3+.3*d;
    float k=(1.-smoothstep(wide*.94,wide*1.04,side))*(.5+.5*(1.-smoothstep(wide*.6,wide*.66,side)));
    k*=smoothstep(0.,.5,d)*(1.-smoothstep(.45,1.,d/from.w))*(1.-smoothstep(.7,1.,q.y/(1.2+.24*d)))*(1.-smoothstep(.7,1.,-q.y/(3.+.35*d)));
    k*=max(smoothstep(.0,.2,-dot(n,q)/max(length(q),.01)),smoothstep(.6,.9,n.y));
    most=max(most,k);
  }
  return lit+linear(c)*vec3(3.4,2.3,1.05)*most;
}
/** What the lamp on his helmet throws on it, at night: a pool on the road 25 m long, brighter in its middle, and a little round his feet. */
vec3 lamplight(vec3 c, vec3 p, vec3 n){
  if(tide.w<=0.) return vec3(0.);
  vec2 to=vec2(cos(tide.z),-sin(tide.z));
  vec3 d=p-foot.xyz-vec3(to.x*.5,3.,to.y*.5);
  float r=max(length(d),.01);
  d/=r;
  float in_=dot(d,vec3(to.x*.985,-.174,to.y*.985));
  float k=(.45*smoothstep(.86,.9,in_)+.55*smoothstep(.945,.97,in_))*(1.-smoothstep(9.,29.,r))+.16*(1.-smoothstep(2.,7.,r));
  return linear(c)*vec3(3.1,2.2,1.15)*k*(.5+.5*max(dot(n,-d),0.))*tide.w;
}
/** Far things pale: first towards a calm blue of the sky, then into the haze at its foot. */
vec3 hazy(vec3 c, float far, vec3 way, float y){
  float dist=max(0.,far-.34*glowFrom.w)/max(shadeTo.w,1.);
  float valley=exp(-max(y-max(sizes.w,-3.),0.)*.033);
  float facing=max(dot(way,discNight.xyz),0.);
  float mist=dist*(.065+.14*valley)+dist*dist*(.59+.27*valley);
  float f=1.-exp(-mist);
  vec3 air=mix(low,top,.32-.12*valley);
  air=mix(air,glow*vec3(1.,.91,.82),.69*pow(max(facing,0.),5.));
  return linear(mix(sqrt(max(c,vec3(0.))),air,f*.96));
}
/** Metres that the colour has run past here, over a place that is being finished; less than nothing: still a plan. */
float finished(vec3 p, vec4 spot){
  if(spot.w>=1.) return 99.;
  if(spot.w<=0.) return -99.;
  float ragged=(blots(p.xz/31.).r-.5)*13.+(blots(p.xz/9.).g-.5)*4.;
  return spot.w*(spot.z+18.)-9.-length(p.xz-spot.xy)+ragged;
}
/** Metres before the front of the storm; less than nothing: it has eaten this. */
float before(vec3 p){ return eaten.y==0.?999.:(p.x-eaten.x)*eaten.y+(blots(p.xz/23.).r-.5)*6.; }
/** Above nothing: this metre of the plan has dropped out. edge is what goes just now. */
float dropped(vec3 p, float left){
  vec3 q=floor(p+.001);
  float h=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);
  return -left-eaten.z-h*eaten.w;
}
const vec3 SHEET=vec3(.965,.945,.89);
/** The lawn of a toy race track. */
float squares(vec2 p){
  vec2 s=sin(vec2(p.x+p.y*.35,p.y-p.x*.35)*.42);
  return smoothstep(-.03,.03,s.x*s.y);
}
#ifdef FRAGMENT
/** How much of it is left out, in a fine pattern, so that one sees him behind it. */
float thinned(vec3 p){
  if(heart.w<.5) return 0.;
  vec3 a=heart.xyz-eye, q=p-eye;
  float l=max(length(a),.01), t=dot(q,a)/l;
  if(t<.2||t>l-1.1) return 0.;
  // A flamingo an inch to the side of his ear should still be solid. A car needs more room.
  float wide=lay.w<1.5?mix(.05,.95,t/l):mix(.7,2.1,t/l);
  float k=1.-smoothstep(wide*.55,wide,length(q-a*(t/l)));
  return k*.84;
}
float gridline(vec2 p, float wide){
  vec2 w=max(fwidth(p),1e-5);
  vec2 d=abs(fract(p-.5)-.5);
  vec2 l=(1.-smoothstep(vec2(0.),w*1.2,d-wide))*(1.-smoothstep(.12,.45,w));
  return max(l.x,l.y);
}
/** Nobody has painted it yet: grey by which way it faces, and a line at every metre. */
vec3 plan(vec3 p, vec3 n, float own){
  vec3 a=abs(n);
  float face=a.y>.62?.84:a.x>a.z?.7:.76;
  vec2 q=flatten(p,n);
  float ten=gridline(q*.1,.004), one=gridline(q,.012);
  vec2 cell=floor(q*.5);
  float check=mod(cell.x+cell.y,2.)*(1.-smoothstep(.2,.8,max(fwidth(q.x),fwidth(q.y))));
  vec3 c=vec3(face)*vec3(.985,.995,1.02)-.028*check+own*.06;
  return mix(mix(c,vec3(.6,.64,.72),one*.55),vec3(.45,.5,.62),ten*.7);
}
#endif
`

export const VERTEX = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec4 tint;
#ifdef COPY
layout(location=4) in uint which;
uniform highp sampler2D frames;
#endif
#ifdef LIVE
layout(location=3) in float stuff;
#ifdef HERO
flat out float tuft;
uniform float layers;
uniform int first;
uniform bool behind;
#endif
#else
layout(location=3) in vec2 edge;
out vec2 E;
flat out vec2 H;
#endif
uniform mat4 vp;
uniform float place;
${WIND}
out vec3 P,N,C,Q,M;
flat out float S,W;
flat out vec4 D;
void main(){
  vec3 p=pos,n=norm;
  C=tint.rgb;
#ifdef LIVE
  S=stuff;
  Q=p; M=n;
  D=vec4(0.,0.,0.,1.);
  W=-1.;
  ${COAT}
  ${CUT}
  // Whose ground it is on. Nobody but the smallest rectangle that holds it.
  for(int i=0;i<${MOST_PLACES};i++) if(spots[i].z>0. && (D.z==0.||spots[i].z<D.z) && length(p.xz-spots[i].xy)<spots[i].z*.8) D=spots[i];
#else
  E=edge*.001; H=abs(E);
  S=floor(tint.a*255.+.5);
  if(S==2.) C=C*2.-1.;
#endif
  W=-1.;
#ifdef COPY
  int i=int(which);
  ivec2 t=ivec2((i&255)*4,i>>8);
  vec4 a=texelFetch(frames,t,0),b=texelFetch(frames,t+ivec2(1,0),0),c=texelFetch(frames,t+ivec2(2,0),0),d=texelFetch(frames,t+ivec2(3,0),0);
  // o, x, y, z and the tint: 3 + 9 + 3 numbers, and its place.
  vec3 o=a.xyz, ax=vec3(a.w,b.xy), ay=vec3(b.zw,c.x), az=c.yzw;
  float size=max(length(ay),1e-4);
  D=d.w<-.5?vec4(0.,0.,0.,1.):spots[int(d.w)];
  if(D.w<1.){
    // It jumps for joy when the colour reaches it.
    float f=D.w*(D.z+18.)-9.-length(o.xz-D.xy);
    float hop=f>0.?exp(-f*.3)*sin(f*1.3):0.;
    p.y*=1.+.5*hop;
    p.xz*=1.-.22*hop;
  }
  // Trees sway, the higher the more.
  if(S==${STUFF.leaves}.||(S>=47.&&S<50.)) p.xz+=vec2(sin(time*1.3+o.x+p.y*.4),sin(time*1.7+o.z))*.011*p.y*keyWind.w;
  Q=p*size+fract(o.xzx*.37)*7.;
  M=n;
  p=o+ax*p.x+ay*p.y+az*p.z;
  if(S==${STUFF.leaves}.||(S>=47.&&S<50.)){
    // A gust bends it over, the top the most.
    vec2 blown=windHere(o.xz);
    float up=min(max(p.y-o.y,0.),1.3), over=min(length(blown)*.1,.9);
    p.xz+=blown*.1*up*min(1.,up);
    p.y-=up*over*over*.5;
  }
  n=ax*n.x+ay*n.y+az*n.z;
  if(S!=2.) C*=d.rgb;
  W=length(o-eye);
  ${PUFF}
#elif !defined(LIVE)
  D=place<-.5?vec4(0.,0.,0.,1.):spots[int(place)];
  Q=p; M=n;
#endif
  P=p; N=n;
  gl_Position=vp*vec4(p,1.);
#ifdef HERO
  // A small intersection with the ground need not shine through his own shadow.
  if(behind) gl_Position.z-=2.*${NEAR}*.48/max(.1,gl_Position.w-.48);
#endif
}`

/** Everything in the style of cardboard: brown, and what colour it should have had put on with a marker pen. */
export const CARDBOARD = `
vec3 cardboard(vec3 c, vec2 q, float bare){
  vec3 t=texture(marks,vec3(q/1.9,${TILES[STUFF.card]![0]}.)).rgb;
  vec3 kraft=vec3(.82,.63,.43)*(.93+.14*blots(q/7.).g);
  kraft=kraft*(1.-.16*t.r)+vec3(.12,.1,.07)*t.g;
  float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b));
  float loud=smoothstep(.16,.42,hi-lo);
  // Brown is brown already.
  loud*=smoothstep(.1,.32,length(c/max(hi,.01)-vec3(1.,.77,.52)));
  vec3 pen=texture(marks,vec3((q+q.yx*vec2(.22,-.22))/2.3,${HATCH}.)).rgb;
  vec3 marker=mix(c,c*c,.35);
  c=mix(kraft,kraft*mix(vec3(1.),marker*1.2,.92),loud*smoothstep(.12,.5,pen.r)*(1.-bare));
  return mix(c,vec3(.23,.18,.2),(1.-smoothstep(.16,.34,hi))*.85);
}`

export const FRAGMENT = `
${AIR}
in vec3 P,N,C,Q,M;
flat in float S,W;
flat in vec4 D;
#ifndef LIVE
in vec2 E;
flat in vec2 H;
#endif
uniform float airy; // one goes through it: it must not hide him
#ifdef HERO
flat in float tuft;
#endif
uniform bool behind;
uniform mat4 held; // turns what he rides back to where its pattern was drawn
out vec4 color;
${COMMON}
#if defined(LIVE) && !defined(HERO) && AS_TRASH
${SEA}
#endif
${CHEESE}
${MATTER}
${CARDBOARD}
void main(){
  float edge=1.;
  vec3 across=vec3(0.);
#ifndef LIVE
  vec2 from=H-abs(E);
  if(min(H.x,H.y)>.004){
    edge=min(from.x,from.y);
    vec3 a=dFdx(P), b=dFdy(P), g=cross(a,b);
    across=unit(cross(g,b)*dFdx(edge)+cross(a,g)*dFdy(edge));
  }
#endif
  float K=S, pale=0.;
  // It keeps its colour in a plan (kept.ts).
  bool kept=K>49.5;
  if(kept) K-=50.;
  bool storm=K==CLOUD||K==CLOUDLIT;
  if(storm) K=K==CLOUD?MATT:FLAT;
  if(K>9.5 && K<19.5){ K-=10.; pale=1.; }
  vec3 n=N/max(length(N),.00001);
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  // A flag has a back.
  if(dot(n,way)>0. && K==CLOTH) n=-n;
  vec3 c=K==CHEESE?cheddar(C):C;
  ${FUZZ}
#ifdef COPY
  if(K==LEAVES&&H.x==0.&&length(E)>0.&&length(E)>.76+nap(Q.xy/2.).b*.64+blots(Q.yz/.82).b*.2) discard;
#endif
#ifndef HERO
  float gone=airy>.5||K==LEAVES||K==CLOTH?thinned(P):0.;
  if(gone>noise(gl_FragCoord.xy)) discard;
#endif
  float ahead=storm||kept?99.:finished(P,D);
#if AS_GREY
  // The pen, and what is drawn with one of the pale materials (ten more), are there already: that one keeps its colour.
  bool there=pale>.5||K==FLAT;
#ifndef HERO
  if(pale<.5) c=vec3(dot(c,GREY3));
#endif
  ahead=there?99.:-99.;
  pale=0.;
#endif
#ifdef HERO
  ahead=99.;
#endif
  float left=storm?999.:before(P);
  if(left<0.){
#ifndef HERO
    if(dropped(P-n*.02,left)>0.) discard;
#endif
    // A window that is lit stays lit until it goes.
    if(K!=GLOW) ahead=-99.;
  }
  float gloss=K==GLOSS?1.:0.;
#ifdef HERO
  vec3 q3=(held*vec4(P,1.)).xyz, m3=mat3(held)*n;
#else
  vec3 q3=Q, m3=M;
#endif
  vec2 q=K==CHEESE?C.xy:flatten(q3,m3);
  if(K==LEAVES) q=q3.xz+q3.y*vec2(.53,-.72);
  bool raw=ahead<0.;
  bool drawn=!raw && K>19.5 && K!=GLOW && K!=LEAVES;
#if AS_CARD
  // Its floor is plastic, its sea a cloth; paper and what the pen has written are what they are. All the rest is cardboard.
  bool itself=K==FLAT||K==STUDS||K==CLOTH||K==PAPER||K==GLOW;
#ifndef HERO
  drawn=drawn&&itself;
#endif
#endif
  if(drawn){
#if !AS_OLD
    int i=int(K)-20;
    vec4 T=TILE[i];
#ifdef LIVE
#ifndef HERO
    T.zw*=0.;
#endif
#endif
    vec3 t=texture(marks,vec3(q/T.y,T.x)).rgb;
#if AS_TOY
    t*=.4;
#endif
    c*=1.-T.z*t.r*vec3(.34,.36,.30);
    c=mix(c,vec3(1.,.97,.86),T.w*t.g*.24);
    c=mix(c,c*vec3(.38,.3,.4),LINES[i]*t.b);
#endif
    if(K==METAL||K==GLASS) gloss=.8;
  }
#if AS_CARD
#ifndef HERO
  if(!raw && !itself) { c=cardboard(c,q,0.); gloss=0.; }
#endif
#endif
#if AS_TOY
  if(K==MATT) gloss=max(gloss,.45);
#endif
#if AS_STORM
  gloss=max(gloss,.3*max(n.y,0.));
#endif
  if(K==WATER) {
#if defined(LIVE) && !defined(HERO) && AS_TRASH
    if(n.y>.99&&abs(P.y-sizes.w)<1.5&&!raw){
      vec3 wave=sea(P,vec2(0.),way,far,c.r,vec4(0.));
      color=expose(hazy(wave,far,way,P.y),0.);
      return;
    }
#endif
    float wave=sin(P.x*7.+P.z*12.+time*3.)*.3+sin(P.z*9.-time*4.)*.45+sin(P.x*4.+P.z*4.+time*2.);
    if(n.y<.7) wave=sin(P.x*7.+P.z*12.+P.y+time*4.)*.3+sin(P.z*9.-P.x*5.+P.y*2.+time*8.)*.45+sin(P.x*4.+P.z*4.+P.y*1.5+time*6.);
    c=mix(c,vec3(.9,1,1),smoothstep(1.42,1.61,wave)*.95);
  }
  float own=dot(c,GREY3)-.5;
  if(raw) { c=plan(P,n,own); gloss=0.; K=MATT; }
  vec3 geometric=n;
#if !AS_OLD
  float px=far*sizes.z;
  if(!raw&&K!=GLOW&&K!=FLAT){
#if defined(LIVE) && !defined(HERO)
    // Moving things have no fixed pattern space.
    if(K==GLOSS) gloss=.93;
#else
    textureOf(K,q,P,edge,across,px,c,n,gloss);
#endif
  }
#endif
  float sun=storm?1.:sunbeam(P,geometric);
  vec3 lit=lightOf(c,P,n,sun)+lamplight(c,P,n)+polish(K,c,n,way,gloss,sun);
#ifdef HERO
  float e=clamp(abs(dot(n,way)),0.,1.);
  float fresnel=pow(max(1.-e,0.),3.);
#if !AS_OLD && !AS_GREY
  float side=smoothstep(-.33,.52,dot(n,key));
  float day=1.-discNight.w;
  vec3 rim=linear(low)*(.1+.12*n.y)+sunshine()*(.13+.76*sun)*side;
  lit+=linear(c)*mix(vec3(.19,.139,.101),vec3(.079,.063,.056),sun*side);
  lit+=fresnel*fresnel*rim*smoothstep(.17,.6,c.r);
  if(K==CHEESE) {
    float through=sun*max(0.,-dot(n,key))*smoothstep(.0,.8,dot(way,key));
    lit+=linear(c)*vec3(.23,.15,.012)*day+vec3(.38,.185,.013)*through*day;
  }
  if(tuft>0.) lit+=tuft*linear(c)*(.09+.16*sun)*day;
#endif
#else
  lit=beamed(lit,c,P,n)*contact(P);
#endif
  if(K==FLAT||K==5.||K==GLOW){
    color=expose(linear(c),K==GLOW?3.:2.);
    return;
  }
  // A wet bright rim where the colour is just running over it.
  if(ahead>-.0 && ahead<2.6) lit=mix(lit,mix(vec3(1.,.93,.55),vec3(1.),smoothstep(.0,.5,ahead)),(1.-smoothstep(.2,2.6,ahead))*.85);
  if(ahead>-1.3 && ahead<0.) lit*=.8;
#ifdef HERO
  // What of him is in the water looks like it, with a white line round him where it begins.
  float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1);
  lit=mix(lit,mix(vec3(.3,.78,.82),top,.35)*mix(shade,vec3(1.),.6),smoothstep(0.,.05,under)*.62);
  lit=mix(lit,vec3(1.,.99,.95),(1.-smoothstep(.03,.055,abs(under-.02)))*.9);
  if(behind) lit=mix(lit,vec3(.28,.65,.94),.38)+fresnel*vec3(1.1,.89,.52);
  color=expose(lit,1.);
#else
  lit=mix(lit,vec3(dot(lit,GREY3)),.35*pale);
  lit=mix(lit,mix(low,vec3(.76,.875,.95),.4),.34*pale);
  float reach=W<0.?far:mix(far,W,.8);
  color=expose(hazy(lit,storm?reach*.4:reach,way,P.y),0.);
#endif
}`

/** Only its depth: for a shadow. */
export const NOTHING = 'void main(){}'
