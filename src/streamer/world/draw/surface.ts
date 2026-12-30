// How the paint looks: every still thing, every copy, everything that moves, and he. The land and the water have a front
// of their own (soil.ts, waves.ts). Written for the owner's Mac too: no pow, sqrt or log of less than nothing, and
// nothing that can be zero is normalized.
import { STUFF, type Style } from '../types'
import { AIR, MOST_BEAMS, MOST_PLACES } from './light'
import { BLOTS, HATCH, TILES } from './marks'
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
uniform highp sampler2DShadow nearShade, wideShade, liveShade;
const vec3 GREY3=vec3(.3,.59,.11);

vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
/** Which way a pattern lies on a face: along its two longest sides. */
vec2 flatten(vec3 q, vec3 m){
  vec3 a=abs(m);
  return a.y>.62?q.xz:a.x>a.z?vec2(q.z,-q.y):vec2(q.x,-q.y);
}
float tap(highp sampler2DShadow map, vec3 uv, float texel){
  vec2 o=vec2(.74,-.74)*texel;
  return .25*(texture(map,uv+vec3(o,0.))+texture(map,uv-vec3(o,0.))+texture(map,uv+vec3(o.xx,0.))+texture(map,uv-vec3(o.xx,0.)));
}
/** 1 in the sun, 0 in the shadow. */
float sunbeam(vec3 p, vec3 n){
  float slant=1.-max(dot(n,key),0.);
  vec3 a=(sunNear*vec4(p+n*sizes.x*(.8+2.2*slant),1.)).xyz;
  // Beyond its reach along the light too: from high up in the sky the ground is too far below it.
  float inner=1.-smoothstep(.9,.985,max(max(abs(a.x),abs(a.y)),abs(a.z)));
  float sharp=1., wide=1.;
  if(inner>0.) sharp=tap(nearShade,vec3(a.xy,a.z-.00012)*.5+.5,1./float(textureSize(nearShade,0).x));
  if(inner<1.){
    vec3 b=(sunFar*vec4(p+n*sizes.y*(.7+1.8*slant),1.)).xyz;
    float out_=smoothstep(.86,.99,max(max(abs(b.x),abs(b.y)),abs(b.z)));
    if(out_<1.){
      vec3 q=vec3(b.xy,b.z-.0004)*.5+.5;
      wide=min(tap(wideShade,q,1./float(textureSize(wideShade,0).x)),texture(liveShade,q));
      wide=mix(wide,1.,out_);
    }
  }
  return mix(wide,sharp,inner);
}
/** Paint in the light. */
vec3 painted(vec3 c, vec3 n, float sun){
  float l=dot(n,key);
  float sky=clamp(.6+.46*n.y,.12,1.);
  vec3 dim=mix(shade*vec3(.85,.66,.7),shade,sky);
  vec3 bright=mix(glow*vec3(.81,.78,.87),glow,l*.68+.32);
  float ramp=smoothstep(-.14,.18,l)*.47+smoothstep(-.24,.81,l)*.53;
  c*=mix(dim,bright,sun*ramp);
#if !AS_GREY
  c+=.06*vec3(1.,.46,.14)*max(0.,-n.y);
#endif
  return c;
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
  return lit+c*vec3(1.2,.94,.5)*most;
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
  return c*vec3(1.12,1.,.72)*k*(.5+.5*max(dot(n,-d),0.))*1.25*tide.w;
}
/** Far things pale: first towards a calm blue of the sky, then into the haze at its foot. */
vec3 hazy(vec3 c, float far, vec3 way, float y){
  float f=smoothstep(0.,1.,(far-glowFrom.w)/max(shadeTo.w-glowFrom.w,1.));
  f=1.-(1.-f)*(1.-f)*(1.-f*.5);
  float sunny=max(dot(way,key),0.);
  sunny*=sunny;
  vec3 deep=mix(low,top,.42)*mix(vec3(1.),glow,.25);
  float foot=exp(-max(y-max(sizes.w,-3.),0.)/22.);
  vec3 air=mix(deep,low,clamp(.22+.5*foot*foot+.55*f*f,0.,1.));
  air=mix(air,low*mix(vec3(1.),glow,.6),sunny*sunny*.5);
  float grey=dot(c,GREY3);
  c=mix(c,mix(vec3(grey),c,.6)*.75+.25*air,f*.7);
  return mix(c,air,f*.9);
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
  float wide=mix(.7,2.1,t/l), k=1.-smoothstep(wide*.55,wide,length(q-a*(t/l)));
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
#endif
uniform mat4 vp;
uniform float place;
${WIND}
out vec3 P,N,C,Q,M;
flat out vec3 O; // where the foot of a copy stands
flat out float S,W;
flat out vec4 D;
void main(){
  vec3 p=pos,n=norm;
  C=tint.rgb;
#ifdef LIVE
  S=stuff;
  D=vec4(0.,0.,0.,1.);
  // Whose ground it is on. Nobody but the smallest rectangle that holds it.
  for(int i=0;i<${MOST_PLACES};i++) if(spots[i].z>0. && (D.z==0.||spots[i].z<D.z) && length(p.xz-spots[i].xy)<spots[i].z*.8) D=spots[i];
  Q=p; M=n;
#else
  S=floor(tint.a*255.+.5);
  if(S==2.) C=C*2.-1.;
#endif
  W=-1.;
  O=vec3(1e6);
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
  if(S==${STUFF.leaves}.) p.xz+=vec2(sin(time*1.3+o.x+p.y*.4),sin(time*1.7+o.z))*.011*p.y*keyWind.w;
  Q=p*size+fract(o.xzx*.37)*7.;
  M=n;
  p=o+ax*p.x+ay*p.y+az*p.z;
  if(S==${STUFF.leaves}.){
    // A gust bends it over, the top the most.
    vec2 blown=windHere(o.xz);
    float up=min(max(p.y-o.y,0.),1.3), over=min(length(blown)*.1,.9);
    p.xz+=blown*.1*up*min(1.,up);
    p.y-=up*over*over*.5;
  }
  n=ax*n.x+ay*n.y+az*n.z;
  if(S!=2.) C*=d.rgb;
  W=length(whither(o)-eye);
  O=o;
  p.y+=swell(o.xz)*1.5;
#elif !defined(LIVE)
  D=place<-.5?vec4(0.,0.,0.,1.):spots[int(place)];
  Q=p; M=n;
  p.y+=swell(p.xz);
#endif
  P=p=whither(p); N=turnedBy(n);
  gl_Position=vp*vec4(p,1.);
#ifdef SHADOW
  if(S==${STUFF.nothing}.) gl_Position=vec4(2.,2.,2.,1.); // nothing throws no shadow
#endif
}`

const CHEESE = `
vec3 hole(vec3 c, vec2 p, float r) {
  float edge=length(p);
  if(edge>r+.026) return c;
  float d=length(p+vec2(.36,-.42)*r);
  vec3 pit=mix(vec3(.66,.235,.04),vec3(1.,.59,.04),smoothstep(.18,1.48,d/r));
  float band=smoothstep(r*.9,r*1.03,d);
  pit=mix(pit,vec3(.78,.31,.026),band*.53);
  vec3 rim=mix(c,vec3(1.,.964,.54),smoothstep(.01,.55,(p.x-p.y)/r));
  return mix(pit,mix(rim,c,smoothstep(r,r+.025,edge)),smoothstep(r-.008,r+.006,edge));
}
vec3 cheddar(vec2 p) {
  vec3 c=mix(vec3(1.,.824,.19),vec3(1.,.60,.055),smoothstep(.24,.93,length(p))*.7);
  c=hole(c,p-vec2(-.49,.34),.196);
  c=hole(c,p-vec2(.115,.615),.126);
  c=hole(c,p-vec2(.20,.085),.205);
  c=hole(c,p-vec2(.631,.29),.089);
  c=hole(c,p-vec2(.492,-.37),.149);
  c=hole(c,p-vec2(-.281,-.064),.078);
  c=hole(c,p-vec2(-.53,-.37),.139);
  c=hole(c,p-vec2(-.119,.362),.047);
  c=hole(c,p-vec2(.348,-.608),.046);
  return c;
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
flat in vec3 O;
flat in float S,W;
flat in vec4 D;
uniform float airy; // one goes through it: it must not hide him
uniform mat4 held; // turns what he rides back to where its pattern was drawn
out vec4 color;
${COMMON}
${CHEESE}
${CARDBOARD}
void main(){
  float K=S, pale=0.;
  // It keeps its colour in a plan (kept.ts).
  bool whole=K>99.5; // and falls through a hole in the world (kept.ts)
  if(whole) K-=100.;
  bool kept=K>49.5;
  if(kept) K-=50.;
  // Under every picture lie the checks of nothing. From below there is nothing to be seen of them either.
  if(piece>0&&(K==NOTHING||K==CUTTING||K==ARROW)) discard;
  if(K==NOTHING){ if(dot(N,P-eye)>0.) discard; color=vec4(nothing(),0.); return; }
  bool own_=whole||K==CUTTING||K==ARROW;
#ifndef HERO
  if(!own_&&cutaway(P)) discard;
#endif
  bool storm=K==CLOUD||K==CLOUDLIT;
  if(storm) K=K==CLOUD?MATT:FLAT;
  if(K>9.5 && K<19.5){ K-=10.; pale=1.; }
  vec3 n=N/max(length(N),.00001);
  if(cutMany.y>.5&&n.y>.6) n=heaved(n,P.xz);
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  // A flag has a back.
  if(dot(n,way)>0. && K==CLOTH) n=-n;
  vec3 c=K==CHEESE?cheddar(C.xy):C;
  vec3 at=P;
#ifndef HERO
  bool leafy=K==LEAVES||K==CLOTH;
  // Cut through: a tree shows its rings, a wall what it is filled with.
  bool open=!own_&&K!=CLOTH&&sliced(eye,P,n,at);
  if(open){
    float ring=length(at.xz-whither(O).xz), round_=O.x<1e5?sin(ring*21.+sin(at.y*1.7+at.x)*.8)*.5+.5:step(.5,fract((at.x+at.y+at.z)*1.6));
    c=mix(c,vec3(1.,.9,.72),K==LEAVES?.22:.5)*(1.-(O.x<1e5?.16:.07)*smoothstep(.3,.7,round_));
    K=MATT;
  }
#endif
#ifndef HERO
  float gone=airy>.5||leafy?thinned(P):0.;
  if(gone>0.){
    ivec2 b=ivec2(gl_FragCoord.xy);
    int m=((b.x&1)<<1|((b.x^b.y)&1))*4+(((b.x>>1)&1)<<1|(((b.x>>1)^(b.y>>1))&1));
    if(gone>(float(m)+.5)/16.) discard;
  }
#endif
  float ahead=storm||kept||K==ARROW?99.:finished(P,D);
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
  float ink=1., gloss=K==GLOSS?1.:0.;
#ifdef HERO
  vec3 q3=(held*vec4(P,1.)).xyz, m3=mat3(held)*n;
#else
  vec3 q3=Q, m3=M;
#endif
  vec2 q=flatten(q3,m3);
  bool raw=ahead<0.;
  bool drawn=!raw && K>19.5 && K!=GLOW;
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
    c*=1.-T.z*t.r*vec3(.42,.46,.36);
    c=mix(c,vec3(1.,.97,.86),T.w*t.g*.42);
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
    float wave=sin(P.x*7.+P.z*12.+time*3.)*.3+sin(P.z*9.-time*4.)*.45+sin(P.x*4.+P.z*4.+time*2.);
    if(n.y<.7) wave=sin(P.x*7.+P.z*12.+P.y+time*4.)*.3+sin(P.z*9.-P.x*5.+P.y*2.+time*8.)*.45+sin(P.x*4.+P.z*4.+P.y*1.5+time*6.);
    c=mix(c,vec3(.9,1,1),smoothstep(1.42,1.61,wave)*.95);
  }
  float own=dot(c,GREY3)-.5;
  if(raw) { c=plan(P,n,own); gloss=0.; K=MATT; }
  float sun=storm?1.:sunbeam(at,n);
  float l=dot(n,key);
  vec3 lit=painted(c,n,sun)+lamplight(c,P,n);
  vec3 toEye=-way;
  float h=max(dot(n,(key+toEye)/max(length(key+toEye),.00001)),0.);
  float e=abs(dot(n,toEye));
#ifdef HERO
  float sky=clamp(.6+.46*n.y,.12,1.);
  lit+=.06*c+glow*vec3(.9,.66,.3)*pow(max(1.-e,0.),3.)*.26*sky;
  lit+=.075*vec3(1.,.48,.15)*smoothstep(.56,.93,n.y);
#else
  float d=length(P.xz-foot.xz)/lay.w, down=foot.y-P.y;
  float under=smoothstep(-.5,.04,down)*(1.-smoothstep(.45,1.4,down))*foot.w;
  lit*=1.-(.26*exp(-1.6*d*d)+.34*exp(-9.*d*d))*under;
  lit=beamed(lit,c,P,n);
#endif
  if(gloss>0.) {
#ifdef HERO
    float bent=1.;
#else
    // A flat pane has the whole sun in it at once: there the glint is two or three slanting bars.
    float bent=smoothstep(.0004,.002,length(fwidth(N)));
#endif
    float glint=smoothstep(.958,.982,h)*mix(smoothstep(.62,.7,sin(dot(q3,vec3(3.1,3.5,3.1)))),1.,bent);
    lit+=gloss*glow*vec3(.9,.8,.63)*(.14*pow(max(h,0.),15.)+.77*glint)*sun;
    lit+=gloss*(low*.5+.4)*.26*smoothstep(.95,.99,n.y);
  }
#if AS_SUNSET
  // The low sun runs along every edge that stands against it.
  lit+=glow*vec3(1.,.5,.25)*pow(max(1.-e,0.),3.)*.5*max(dot(way,key)*.5+.5,0.)*(raw?0.:1.);
#endif
  if(K==FLAT||K==5.||K==GLOW) lit=c;
  if(K==GLOW) lit*=1.12;
  if(K==ARROW) lit=mix(lit,c*mix(vec3(1.),glow,.3),.84);
#ifndef HERO
  if(!own_) lit=marked(O.x>1e5&&n.y>.75?rung(lit,at):lit,at);
#endif
  // A wet bright rim where the colour is just running over it.
  if(ahead>-.0 && ahead<2.6) lit=mix(lit,mix(vec3(1.,.93,.55),vec3(1.),smoothstep(.0,.5,ahead)),(1.-smoothstep(.2,2.6,ahead))*.85);
  if(ahead>-1.3 && ahead<0.) lit*=.8;
#ifdef HERO
  // What of him is in the water looks like it, with a white line round him where it begins.
  float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1);
  lit=mix(lit,mix(vec3(.3,.78,.82),top,.35)*mix(shade,vec3(1.),.6),smoothstep(0.,.05,under)*.62);
  lit=mix(lit,vec3(1.,.99,.95),(1.-smoothstep(.03,.055,abs(under-.02)))*.9);
  color=vec4(lit,1.);
#else
  lit=mix(lit,vec3(dot(lit,GREY3)),.35*pale);
  lit=mix(lit,mix(low,vec3(.76,.875,.95),.4),.34*pale);
  float reach=W<0.?far:mix(far,W,.8);
  vec3 air=hazy(lit,storm?reach*.4:reach,way,P.y);
  lit=K==GLOW?mix(lit,air,.25):air;
  if(raw) ink=.62;
  if(pale>0.) ink*=.7;
  if(gone>0.) ink=0.;
  color=vec4(lit,.5*ink);
#endif
}`

/** Only its depth: for a shadow. */
export const NOTHING = 'void main(){}'
