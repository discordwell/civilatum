// How the paint looks: every still thing, every copy, everything that moves, and he. The land and the water have a front
// of their own (soil.ts, waves.ts). Written for the owner's Mac too: no pow, sqrt or log of less than nothing, and
// nothing that can be zero is normalized.
import { ALP } from '../alp/stuff'
import { ALPINE, ALPINE_LIVE } from './alp/look'
import { MAY, NO_COPY, OF } from './alp/families'
import { HIGH } from './alp/high'
import { KIN } from './alp/kin'
import { kraft } from '../things/packing'
import { STUFF, type Style } from '../types'
import { NEAR } from './eye'
import { GROWN, SWAYED } from './alp/grown'
import { UNCUT } from './kept'
import { AIR, MOST_PLACES } from './light'
import { FOLIAGE, HATCH, TILES } from './marks'
import { STEP, TIP } from './gpu'
import { GOING } from './way'
import { MATTER } from './matter'
import { READ } from './reading'
import { IS } from './said'
import { COMMON } from './shade'
import { FLOOR, THINS } from './strip'
import { WIND } from './wind'
import { WOODEN, WOODSTUFF } from './alp/grove/stuffs'

/** `#if`s in the shaders ask for a style by these. */
export const STYLES: Readonly<Record<Style, number>> = { trash: 0, grey: 1, 1985: 2, card: 3, toy: 4, sunset: 5, storm: 6, alp: 7 }
export const styled = (style: Style): string[] =>
  // The alp is painted with what the island can do, and with more: both of its names are set.
  ['TRASH', 'GREY', 'OLD', 'CARD', 'TOY', 'SUNSET', 'STORM', 'ALP'].map((name, i) => `AS_${name} ${+(i === STYLES[style] || (!i && style === 'alp'))}`)

export const VERTEX = `
${OF}
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec4 norm; // and a number of its own for each flat quad, or for a leaf how far along it (gpu.ts, pack)
layout(location=2) in vec4 tint;
#ifdef COPY
layout(location=4) in uint which;
uniform highp sampler2D frames;
#if !OF
uniform vec2 goes[${GOING}]; // those that are out of his way (way.ts): the number of the copy and one more, and how much of it is gone, 0 to 1; below 0, how much thinner it is
#endif
#endif
#ifdef LIVE
layout(location=3) in float stuff;
#else
layout(location=5) in vec4 lay_;
#endif
uniform mat4 vp;
uniform float place;
#ifdef HERO
uniform float behind; // drawn as if he stood so many metres nearer: for what one sees of him through things
#endif
${WIND}
${TIP}
${SWAYED}
out vec3 P,N,C,Q,M;
flat out vec3 O; // where the foot of a copy stands
flat out float S,W,own,gone_; // gone_: so much of it is out of his way, 0 to 1 (way.ts)
out float L;
flat out vec4 D;
out vec4 on; // where on its quad: metres along and across, and how long and wide that is; 0 for what has none (gpu.ts, pack)
void main(){
  vec3 p=pos,n=norm.xyz;
#ifdef LIVE
  own=0.;
  on=vec4(0.);
#else
  own=norm.w;
  on=lay_*${(1 / STEP).toFixed(9)};
#endif
  C=tint.rgb;
#ifdef LIVE
  S=stuff;
#ifdef DARK
  // What shines throws no shadow.
  if(S==${STUFF.glow}.||S==${STUFF.screen}.||S==${STUFF.pane}.||S==${STUFF.ice}.){ gl_Position=vec4(2.,2.,2.,1.); return; }
#endif
  D=vec4(0.,0.,0.,1.);
  // Whose ground it is on. Nobody but the smallest rectangle that holds it.
  for(int i=0;i<${MOST_PLACES};i++) if(spots[i].z>0. && (D.z==0.||spots[i].z<D.z) && length(p.xz-spots[i].xy)<spots[i].z*.8) D=spots[i];
  Q=p; M=n;
#else
  S=floor(tint.a*255.+.5);
  if(S==2.) C=C*2.-1.;
  bool grown=S==${ALP.grown}.; // alp/grown.ts: where on its leaf it is, and how much it sways
  if(grown) on=lay_;
#endif
  W=-1.; L=-1.; gone_=0.;
  O=vec3(1e6);
#ifdef COPY
#ifdef BOTH
  if(which>=${NO_COPY}u){
    int at_=int(which-${NO_COPY}u);
    D=at_==0?vec4(0.,0.,0.,1.):spots[at_-1];
    Q=p; M=n;
    if(grown) p+=swayed(p)*on.w/63.;
    p.y+=swell(p.xz);
  }else{
#endif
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
  if(!grown) on*=size;
  if(S==${STUFF.leaves}.){
    // Each leaf trembles by itself, at its tip.
    L=tipOf(norm.w);
    if(L>0.) p+=n*sin(time*(2.6+fract(pos.x*7.3)*2.)+pos.y*9.+pos.z*5.)*.045*L*L*keyWind.w;
  }
  p=o+ax*p.x+ay*p.y+az*p.z;
  if(S==${STUFF.leaves}.){
    // A gust bends it over, the top the most.
    vec2 blown=windHere(o.xz);
    float up=min(max(p.y-o.y,0.),1.3), over=min(length(blown)*.1,.9);
    p.xz+=blown*.1*up*min(1.,up);
    p.y-=up*over*over*.5;
  }
#ifdef AS_ALP
#if AS_ALP
  // What grows on the alp gives, the top of it the most: to the wind, and to him as he passes.
  if(S>=${ALP.petal}.&&S<=${ALP.stalk}.){
    vec2 blown=windHere(o.xz), off=p.xz-foot.xz;
    float up_=max(p.y-o.y,0.), away=length(off), k=(1.-smoothstep(.8,3.8,away))*(1.-smoothstep(3.5,6.,abs(p.y-foot.y-2.)));
    p.xz+=(blown*.012+.02*vec2(sin(time*1.7+o.x+up_*.3),cos(time*1.3+o.z+up_*.3)))*up_*keyWind.w;
    p.xz+=off/max(away,.4)*k*min(up_,3.)*.55;
    p.y-=k*min(up_,3.)*.3;
  }
#endif
#endif
  if(grown) p+=swayed(p)*on.w/63.;
  n=ax*n.x+ay*n.y+az*n.z;
  if(S!=2.) C*=d.rgb;
  W=length(whither(o)-eye);
  O=o;
#if !OF
  for(int k=0;k<${GOING};k++) if(int(goes[k].x)==i+1) gone_=goes[k].y;
  // Wire only gets thinner (Prop.thins).
  if(gone_<0.){ p+=n*.03*gone_; gone_=0.; }
#endif
  p.y+=swell(o.xz)*1.5;
#ifdef BOTH
  }
#endif
#elif !defined(LIVE)
  D=place<-.5?vec4(0.,0.,0.,1.):spots[int(place)];
  Q=p; M=n;
  if(grown) p+=swayed(p)*on.w/63.;
  p.y+=swell(p.xz);
#endif
  P=p=whither(p); N=turnedBy(n);
  gl_Position=vp*vec4(p,1.);
#ifdef SHADOW
  if(S==${STUFF.nothing}.||S==${STUFF.arrow + UNCUT}.) gl_Position=vec4(2.,2.,2.,1.); // nothing throws no shadow, nor does what is only a sign (kept.ts)
#endif
#ifndef HERO
  // Whoever checks the signs wants to see what is behind the letters (reading.ts, CHECKED).
  if(moment.z>.5&&(S==${STUFF.written}.||S==${STUFF.chalked}.||S==${STUFF.marker}.||S==${STUFF.written + 50}.||S==${STUFF.chalked + 50}.||S==${STUFF.marker + 50}.)) gl_Position=vec4(2.,2.,2.,1.);
#endif
#ifdef HERO
  if(behind>0.) gl_Position.z=gl_Position.w*(1.-2.*${NEAR}/max(gl_Position.w-behind,.3));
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
  vec3 kraft=vec3(${kraft.join(',')})*(.93+.14*blots(q/7.).g);
  float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b));
  float loud=smoothstep(.16,.42,hi-lo);
  // Brown is brown already.
  loud*=smoothstep(.1,.32,length(c/max(hi,.01)-vec3(${kraft.map(k => k / kraft[0]).join(',')})));
  vec3 pen=texture(marks,vec3((q+q.yx*vec2(.22,-.22))/2.3,${HATCH}.)).rgb;
  vec3 marker=mix(c,c*c,.35);
  c=mix(kraft,kraft*mix(vec3(1.),marker*1.2,.92),loud*smoothstep(.12,.5,pen.r)*(1.-bare));
  return mix(c,vec3(.23,.18,.2),(1.-smoothstep(.16,.34,hi))*.85);
}`

/**
 * How each material answers the light: how much it shines, how tight that shine is, how much light hangs in its nap (seen at its edge), and how far light goes into it.
 * What is not here is like the first.
 */
const FEEL: Readonly<Partial<Record<keyof typeof STUFF, readonly [shine: number, tight: number, nap: number, soft: number]>>> = {
  rubber: [0.092, 13, 0.12, 0.01],
  matt: [0.12, 14, 0.3, 0.1], gloss: [0.85, 70, 0.2, 0.2], cheese: [0.4, 26, 0.35, 0.75], water: [0.9, 90, 0, 0],
  grass: [0, 8, 0.4, 0.4], dirt: [0.03, 8, 0.1, 0], sand: [0.05, 10, 0.15, 0.1], road: [0.1, 9, 0.05, 0], stone: [0.08, 10, 0.1, 0], wood: [0.16, 16, 0.2, 0.05],
  card: [0.05, 7, 0.25, 0.1], paper: [0.04, 7, 0.25, 0.45], cloth: [0.02, 6, 0.9, 0.6], metal: [1.2, 46, 0.1, 0], glass: [1.5, 110, 0.1, 0.2],
  studs: [1, 74, 0.15, 0.1], tape: [0.55, 40, 0.1, 0.3], folder: [0.1, 12, 0.3, 0.2], crumple: [0.04, 7, 0.25, 0.45], leaves: [0.07, 9, 0.45, 0.9], fur: [0.03, 7, 1, 0.25],
}
const feel = [...Array(Math.max(...Object.values(STUFF)) + 1).keys()].map((n) => (Object.entries(STUFF).find(([, k]) => k === n)?.[0] ?? 'matt') as keyof typeof STUFF)
  .map((name) => `vec4(${(FEEL[name] ?? FEEL.matt!).map((v) => v.toFixed(2)).join()})`)

export const FRAGMENT = `
${OF}
${AIR}
in vec3 P,N,C,Q,M;
flat in vec3 O;
flat in float S,W,own,gone_;
in float L;           // along a leaf; less than nothing: no leaf
flat in vec4 D;
in vec4 on;
uniform float airy;  // one goes through it: it must not hide him
#if defined(CUT) && defined(LIVE)
uniform float panes; // 1: only what is of glass, over all that is there already; 0: all but that
#endif
uniform mat4 held;   // turns what he rides back to where its pattern was drawn
uniform float ghost; // how much of him one sees through things; 0: he himself
out vec4 color;
const vec4 FEEL[${feel.length}]=vec4[${feel.length}](${feel.join()});
${MAY}
${COMMON}
#if !OF
uniform float glass; // where a pixel has one sample (steady.ts), of what fades before him or before the lens: 1 only what is whole, 2 only what is not, which is laid over the picture at the end; 0: points of it are left out;
// 3: what stands round the free place before him, for a picture of its own (rims.ts); 4: his floor alone, in the free place too
float there_=1.; // how much of it is there
float paned(float cover){
  if(glass<.5||glass>3.5) return partly(cover);
  if(glass>2.5){ there_=cover; if(cover<.02) discard; return cover; }
  if(glass<1.5?cover<.999:cover>=.999||cover<.02) discard;
  return cover;
}
#endif
#if OF<5
${MATTER}
#endif
#if !OF
${CHEESE}
${CARDBOARD}
${READ}
#endif
#if AS_ALP && OF<5
#ifdef LIVE
${ALPINE_LIVE}
#else
${ALPINE}
#endif
#endif
#if AS_ALP && !OF
${HIGH}
#endif
#if AS_ALP && !defined(HERO) && !defined(LIVE) && (!OF || OF==5)
${GROWN}
#endif
#if AS_ALP && !defined(HERO) && (!OF || OF==6)
${WOODEN}
${WOODSTUFF}
#endif
#if OF && OF<5
${KIN}
#endif
#if AS_ALP && !OF && !defined(LIVE) && !defined(HERO)
#define RIMS
${THINS}
#endif
#if !OF
/**
 * Light that somebody holds before a sign: whatever the hour and the shade, its board (or chalk on a dark one) is so light that one can read it, and the one to be read now a little lighter. \`paint\` is how light it is painted.
 * What the light is like there, its colour and where it falls, stays.
 */
vec3 legible(vec3 lit, vec3 c, float paint, bool chalk){
  float now_=readNow(P), least=mix(chalk?.76:.3,chalk?.4:.165,discNight.w)*mix(1.,1.3,now_);
  float has=bright(lit)/max(bright(c),.002)*film.x, wants=min(least/max(paint,.03),.9), k=wants/max(has,.001);
  return lit*pow(1.+k*k*k*k,.25);
}
#endif
#ifdef RIMS
void looks();
void main(){
  if(glass>2.5){
    float far=1./gl_FragCoord.w;
    bool floor_=over_(far)<${FLOOR};
    if(gone_>.98||(glass>3.5?!floor_:floor_||thins(far,0.)<.004)) discard;
  }
  looks();
  if(glass>2.5&&glass<3.5) color.a=there_;
}
void looks(){
#else
void main(){
#endif
#if AS_ALP
  // Asked where the thing itself is, and not where each of its fibres looks: those lay in shadows of their own, as dark flecks. What is thin, a leaf or a petal, has its other side not in its own shadow; and a hat lets the
  // sun that falls on it through to what hangs under it.
  vec3 by_=N/max(length(N),.00001);
  bool thin_=MAY_GROWN&&S==${ALP.grown}.||MAY_LEAFY&&(S==${ALP.leaf}.||S==${ALP.petal}.);
  bool under_=MAY_WOODS&&S==${ALP.gill}.;
  sunHere=sunbeam(under_?P+vec3(key.x,max(key.y,.3),key.z)*2.6:thin_?P+key*.12:P,under_?vec3(0.,1.,0.):thin_&&dot(by_,key)<0.?-by_:by_);
  // (Some shapes look away from whoever stands before them, as the vault of the cellar does. What comes back is asked on the side one sees.)
  roundHere=about(P,dot(by_,P-eye)>.05*length(P-eye)?-by_:by_);
#endif
#if OF==5
  grown();
#elif OF==6
  wooden(color);
#elif OF
  kin(by_);
#else
#if AS_ALP && !defined(HERO) && !defined(LIVE)
  if(S==${ALP.grown}.){ grown(); return; }
#endif
  float K=S, pale=0.;
#if AS_ALP && !defined(HERO)
  if(wooden(color)) return;
#endif
#if AS_ALP
  // The alp's own stuffs (alp/stuff.ts, alp/look.ts). What is left of them here is only how the light goes on with them.
  int alp_=K>49.5&&K<99.5?int(K+.5):0;
  if(alp_>0) K=alp_==A_GLASS?GLASS:alp_==A_GLOW?GLOW:alp_==A_BRASS||alp_==A_IRON||alp_==A_TIN?METAL:MATT;
  float openA=1., beamA=1.;
  vec3 gleam=vec3(1.);
#endif
  // A screen has its own light, a pane is one of glass, and a window has a light behind it at night.
  bool pane=K==PANE, screen_=pane||K==SCREEN, room=K==WINDOW;
  if(screen_) K=FLAT;
  if(room) K=GLOSS;
  bool wire=K==WIRE;
  if(wire) K=METAL;
  // It keeps its colour in a plan (kept.ts).
  bool board=K>149.5, own_board=board&&K<199.5; // somebody has written on it, and there it keeps its colour in a plan too (kept.ts)
  if(board) K-=own_board?150.:200.;
  bool whole=K>99.5; // and falls through a hole in the world (kept.ts)
  if(whole) K-=100.;
  bool kept=K>49.5;
  if(kept) K-=50.;
  kept=kept||own_board;
  bool liner=K==LINER, marker=K==MARKER, ink=marker||K==WRITTEN, chalk=K==CHALKED;
  if(liner) K=CARD;
  if(ink) K=FLAT;
  if(chalk) K=MATT;
  // Under every picture lie the checks of nothing. From below there is nothing to be seen of them either.
#ifdef CUT
  if(piece>0&&K>36.5&&K<39.5) discard;
  if(K==NOTHING){ if(dot(N,P-eye)>0.) discard; color=vec4(packed(nothing()),SOLID); return; }
#endif
  bool arrow_=K==ARROW, own_=whole||arrow_||K==CUTTING;
  bool ice=K==ICE;
  if(ice||(K>36.5&&K<39.5)) K=MATT;
#ifndef HERO
  if(!own_&&cutaway(P)) discard;
#ifdef CUT
#ifdef LIVE
  if(pane!=(panes>.5)) discard;
#endif
#endif
#endif
  bool storm=K==CLOUD||K==CLOUDLIT;
  if(storm) K=K==CLOUD?MATT:FLAT;
  if(K>9.5 && K<19.5){ K-=10.; pale=1.; }
  vec3 n=N/max(length(N),.00001);
  if(cutMany.y>.5&&n.y>.6) n=heaved(n,P.xz);
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  // A flag has a back; and so have a petal and a leaf.
#if AS_ALP
  if(dot(n,way)>0. && (K==CLOTH||S==${ALP.petal}.||S==${ALP.leaf}.)) n=-n;
#else
  if(dot(n,way)>0. && K==CLOTH) n=-n;
#endif
  vec3 c=K==CHEESE?cheddar(C.xy):C;
  if(marker) c=vec3(C.rg,C.r*1.14);
#ifdef LIVE
  // The paper on which somebody says or wants something: also of whoever sits on his hats.
  bool said=K==FLAT&&${IS.paper};
  if(said) c.b=-C.b;
#endif
#if defined(LIVE) && !defined(HERO)
  bool flag=K==CLOTH&&C.b<0.;
  if(flag) c.b=-C.b;
  bool rolling=K==CRUMPLE&&C.b<0.;
  bool plank=K==WOOD&&C.b<0., sawn=plank&&C.b<-1.;
  if(plank) c=(-C.b-float(sawn))*vec3(1.,.686,.389);
  if(rolling) c=vec3(.82,.82,.795);
  // The face, cut edges and packing tape of a folding house. See flatPart.
  bool house=(K==CARD||K==TAPE)&&C.b<0.;
  bool cut=house&&K==CARD&&!liner;
  if(house) c=cut?vec3(.96,.85,.67):K==TAPE?vec3(.651,.486,.306):-C.b*vec3(${kraft.map(k => k / kraft[0]).join(',')});
#endif
  float cover=1.;
#if defined(LIVE) && !defined(HERO)
  if(ice){
    float much=min(length(N),1.);
    vec3 a=blots(P.xz/2.7), b=blots(P.xz/.83);
    float body=smoothstep(.02,.16,much+(b.g-.5)*.16);
    // Clear and dark in its middle, white with frost to its edge, and white threads where it has cracked.
    float frost=1.-smoothstep(.08,.5,much+(a.g-.5)*.3+(b.r-.5)*.3);
    float crack=(1.-smoothstep(0.,.016,abs(blots(P.xz/5.3+(b.gb-.5)*.03).g-.5)))*.75+(1.-smoothstep(0.,.013,abs(blots(P.zx/3.9).r-.52)))*.5;
    // Somebody has skated on it: short scratches that cross.
    float cut_=texture(marks,vec3(P.xz/2.3,${TILES[STUFF.card]![0]}.)).r;
    c=mix(mix(vec3(.42,.68,.78),vec3(.68,.87,.93),a.r),vec3(.95,.99,1.),clamp(max(frost,max(crack,cut_*.75)),0.,1.));
    n=normalize(n+vec3(a.r-.5,0.,a.b-.5)*.12+vec3(b.r-.5,0.,b.b-.5)*.07);
    K=GLOSS;
    if(film.y<.5){
      ivec2 g=ivec2(gl_FragCoord.xy);
      int m=((g.x&1)<<1|((g.x^g.y)&1))*4+(((g.x>>1)&1)<<1|(((g.x>>1)^(g.y>>1))&1));
      if(body<(float(m)+.5)/16.) discard;
    } else { cover=floor(body*4.+grainy())*.25; if(cover<=0.) discard; }
  }
#endif
#if defined(LIVE) && !defined(HERO)
  // Chalk on boards (places/flips/chalk): C.g is how hard it was pressed, and the length of its normal, .5 to 1, goes from one side of the stroke to the other. It stays on what stands out of the wood.
  if(K==FLAT&&${IS.chalk}){
    vec2 on_=vec2(dot(P.xz,vec2(-n.z,n.x)),P.y);
    float side=abs(length(N)*4.-3.), rough=mix(.3,1.,smoothstep(.2,.7,C.g));
    float body=C.g*(1.5-1.1*side*side)+rough*((blots(on_/vec2(.42,1.1)).r-.5)*1.3+(blots(on_/.19).g-.5)*1.1)-.12*rough+(blots(on_/vec2(5.3,.6)).r-.5)*(1.-rough)*.7;
    cover=floor(clamp(body,0.,1.)*4.+grainy())*.25;
    if(cover<=0.||(film.y<.5&&cover<.5)) discard;
    c=vec3(.9,.94,1.)*C.r;
  }
#endif
  float paint=board||chalk?bright(lin(c)):1.;
  vec3 at=P;
#ifndef HERO
  bool leafy=K==LEAVES||K==CLOTH;
  // Cut through: a tree shows its rings, a wall what it is filled with.
  bool open=!own_&&K!=CLOTH&&sliced(eye,P,n,at);
  if(open){
#ifdef COPY
    if(L>-.5) discard; // a leaf has no inside
#endif
    float ring=length(at.xz-whither(O).xz), round_=O.x<1e5?sin(ring*21.+sin(at.y*1.7+at.x)*.8)*.5+.5:step(.5,fract((at.x+at.y+at.z)*1.6));
    c=mix(c,vec3(1.,.9,.72),K==LEAVES?.22:.5)*(1.-(K==LEAVES?0.:O.x<1e5?.16:.07)*smoothstep(.3,.7,round_));
    K=MATT;
  }
#endif
#ifndef HERO
#ifdef COPY
  float gone=leafy?max(gone_,atLens(P)):gone_;
#else
  // What is there once, or drawn by hand, has no hole cut into it: one sees him through it (paint.ts).
  float gone=0.;
#endif
  if(wire){
    // In the climb the basket is open between him and the eye; out there its wires only go thin where they would hide him.
    float l=max(length(heart.xyz-eye),.01);
    gone=max(thinned(P),heart.w>1.?(heart.w-1.)*smoothstep(.1,.8,l-dot(P-eye,heart.xyz-eye)/l):0.);
  }
  if(gone>0.){
    // In four steps, for each pixel has four samples, and never between two of them: that would be dots.
#if AS_OLD
    if(gone>.5) discard;
#else
    if(film.y<.5){ if(gone>.5) discard; }
    else { cover=fourth(1.-gone); if(cover<=0.) discard; }
#endif
  }
#endif
  float ahead=storm||kept||arrow_||screen_?99.:finished(P,D);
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
#if AS_ALP
  const float left=999.; // No storm comes up here.
#else
  float left=storm?999.:before(P);
#endif
#if !AS_ALP
  if(left<0.){
#ifndef HERO
    if(dropped(P-n*.02,left)>0.) discard;
#endif
    // A window that is lit stays lit until it goes.
    if(K!=GLOW) ahead=-99.;
  }
#endif
#ifdef HERO
  vec3 q3=(held*vec4(P,1.)).xyz, m3=mat3(held)*n;
#else
  vec3 q3=Q, m3=M;
#endif
  vec2 q=flatten(q3,m3);
  bool raw=ahead<0.;
  bool drawn=!raw && K>19.5 && K!=GLOW;
#if AS_ALP
  drawn=drawn&&alp_==0;
#endif
  float close_=1.-smoothstep(12.,46.,far);
  vec3 stud=vec3(1.);
  float stretch=0.;
#if !AS_OLD && !AS_GREY && !AS_CARD
  vec3 leaf=vec3(.5);
  if(K==LEAVES&&!raw&&L<-.5){
    // Painted ones, from three sides, and where two meet the one that lies further out: a crown has no seams.
    vec3 a=abs(m3);
    a=a*a*a*a;
    a/=a.x+a.y+a.z+1e-4;
    vec3 u=texture(marks,vec3(q3.zy/2.3,${FOLIAGE}.)).rgb, v=texture(marks,vec3(q3.xz/2.3+.37,${FOLIAGE}.)).rgb, w=texture(marks,vec3(q3.xy/2.3+.71,${FOLIAGE}.)).rgb;
    vec3 k=vec3(u.r,v.r,w.r)*.3+a;
    leaf=k.x>k.y&&k.x>k.z?u:k.y>k.z?v:w;
  }
#endif
  vec4 how=FEEL[int(K+.5)];
#ifdef COPY
  // Thin, hot pink plastic on the neck and embossed feathers lets the light through.
  if(K==GLOSS&&C.r>.99&&C.b>C.g+.02&&C.g>.29&&C.b<.81) {
    how.w=.74;
    how.z=.32;
  }
#endif
#if defined(LIVE) && !defined(HERO)
  if(ice) how=vec4(1.5,140.,.1,.2);
#endif
#if AS_CARD
  // Its floor is plastic, its sea a cloth; paper and what the pen has written are what they are. All the rest is cardboard.
  bool itself=K==FLAT||K==STUDS||K==CLOTH||K==PAPER||K==GLOW;
#ifndef HERO
  drawn=drawn&&itself;
#endif
#endif
#if !AS_OLD
  vec2 mx=dFdx(q), my=dFdy(q);
  if(drawn&&K!=LEAVES){
    int i=int(K)-20;
    vec4 T=TILE[i];
#ifdef LIVE
#ifndef HERO
    T.zw*=0.;
#endif
#endif
    vec3 t=vec3(0.);
    if(T.z+T.w>0.) t=textureGrad(marks,vec3(q/T.y,T.x),mx/T.y,my/T.y).rgb;
#if AS_TOY
    t*=.5;
#endif
#if !AS_GREY && !defined(LIVE) && !defined(COPY)
    if(K==STUDS&&n.y>.96) stud=plate(P,way,far,sizes.z*far/max(-way.y,.15),true,n,c,how.x,q);
#endif
    c*=1.-T.z*t.r*vec3(.4,.42,.34);
    c=mix(c,vec3(1.,.97,.86),T.w*t.g*.3);
    how.x*=1.-.6*t.r;
  }
#ifndef LIVE
  // No big face is one colour: whoever painted it mixed anew now and then, and one sees the brush close by.
  if(!raw&&(K==LEAVES||K==FUR||K==DIRT||K==GRASS||K==GLASS||K==WATER)){
    vec3 a=blots(q/23.+S*.13), b=blots(q.yx/2.7), brush=texture(marks,vec3((q+q.yx*vec2(.31,-.31))/3.7,${HATCH}.)).rgb;
    float k=K==GLASS?.45:1.;
    c*=1.+k*(.16*(a.r-.5)+.09*(a.g-.5)+.05*(b.g-.5)*close_-.018*(brush.r-.35)*close_);
    c*=mix(vec3(1.),mix(vec3(.95,.99,1.05),vec3(1.05,1.01,.93),smoothstep(.25,.75,a.g)),k);
    how.x*=.7+.6*b.b;
  }
#endif
#endif
#if !AS_OLD && !AS_GREY && !defined(HERO)
  // Across the nib the centre runs a little dry. Fade the fine streaks when the stroke is small.
  float across=C.b, blur=fwidth(across);
  if(marker&&!raw){
    float dry=1.-smoothstep(.02,.18,blur);
    float edge=smoothstep(.31,.5,abs(across-.5));
    c*=1.+dry*(.07-.21*edge+.065*sin(48.*across)+.04*sin(89.*across));
  }
#ifdef LIVE
  // Take the drawing with the sheet when it turns. All this fits the ordinary moving vertex.
  float kind=house||K==WOOD||K==CLOTH||K==RUBBER||K==CRUMPLE?K:FLAT;
#if AS_ALP
  if(alp_>0) alpineLive(alp_,c,how,gleam);
#endif
  if(K==CLOTH&&C.r>.85&&C.b<.28&&abs(M.y)>.5) how=vec4(.34,32.,.1,.1);
  vec2 page=house||plank||rolling?C.xy:q;
  // The rally flags move across the wind. Measure along it so the weave travels with them.
  if(flag){
    page=vec2(dot(Q.xz,vec2(.8,.6)),Q.y);
    how.w=.92;
  }
  vec4 face=cut?vec4(page,1.,-C.b):sawn?vec4(page,.45,.24):vec4(0.);
#if AS_CARD
  if(!raw&&!itself){
    c=cardboard(c,kind==FLAT?q:page,0.);
    how=FEEL[26];
    if(kind!=FLAT) kind=CARD;
  }
#endif
  matter(raw?FLAT:kind,page,face,0.,P,far,n,c,how);
#else
  float kind=K;
#if AS_ALP
  if(alp_>0) kind=FLAT;
#endif
#if AS_CARD
  if(!raw&&!itself) { c=cardboard(c,q,0.); how=FEEL[26]; kind=CARD; }
#endif
  bool plain=raw||(K==STUDS&&n.y<.55);
  vec4 face=K==STUDS||liner||kind!=K?vec4(0.):on;
  matter(plain?FLAT:kind,q,face,own,P,far,n,c,how);
#if AS_ALP
  if(alp_>0&&alp_!=A_GLOW&&alp_!=A_SNOW&&alp_!=A_ICE&&alp_!=A_SHADE) alpineLook(alp_,q3,m3,on,own,P,way,far,n,c,how,openA,beamA,gleam);
#endif
  // A little of each stud presses through the tape on the plate.
  if(!plain&&kind==TAPE&&n.y>.95&&abs(P.y-4.01)<.003){
    vec2 from=mod(P.xz,.5)-.25;
    float r=length(from);
    float top_=1.-smoothstep(.125,.153,r), rim=smoothstep(.118,.15,r)*(1.-smoothstep(.15,.21,r));
    float near_=1.-smoothstep(8.,24.,far);
    n=normalize(n+vec3(from.x,0.,from.y)*rim*.8*near_);
    c*=1.-(.15*top_+.075*rim)*near_;
    how.xy=vec2(.49,86.);
    // A narrow reflection in the stretched film follows the eye. It breaks over a stud.
    if(on.w>.5){
      float band=on.y-.46*on.w+.14*way.x+.006*sin(on.x*6.)+.014*rim;
      float u=on.x/max(.01,on.z);
      float gaps=min(abs(u-.14),min(abs(u-.47),abs(u-.87)));
      float flash=(1.-smoothstep(0.,.009,abs(band)))*smoothstep(.019,.073,gaps);
      float fine=(1.-smoothstep(0.,.006,abs(band-.047)))*smoothstep(.03,.13,gaps);
      stretch=(.46*flash+.13*fine+.033*(1.-smoothstep(0.,.069,abs(band))))*(1.-.86*top_)*near_;
      stretch*=smoothstep(0.,.19,min(on.x,on.z-on.x));
    }
  }
#endif
  if(!raw&&kind==CRUMPLE&&c.r>c.g*.82) c*=mix(vec3(.51,.735,1.),vec3(1.),clamp(how.x*25.,0.,1.));
#endif
#if AS_ALP
  // (Also what of it sticks to his cheese.)
  float deep_=clamp((C.b-C.r)*2.4,0.,1.), stays_=1.;
  if(alp_==A_SNOW) stays_=firn(q3,m3,P,far,deep_,clamp((C.r-C.b)*3.1,0.,1.),n,c,how);
#endif
  // Rain makes everything that lies open shine.
  if(WET>0.) { how.x=max(how.x,1.1*WET*smoothstep(.3,.9,n.y)); how.y=mix(how.y,70.,WET); c*=1.-.22*WET*max(n.y,0.); }
#if AS_TOY
  if(K==MATT) how=vec4(.5,40.,.2,.1);
#endif
#if AS_STORM
  how.x+=.4*max(n.y,0.); how.y=max(how.y,50.);
#endif
#if !AS_OLD
  if(K==WATER&&n.y>.7){
    // A film of water, a trough, a wave that runs up the beach: it has ripples, and the sky in them.
    vec3 u=blots(P.xz/2.3+time*vec2(.03,.018)), v=blots(P.zx/1.1-time*vec2(.05,.03));
    n=normalize(n+vec3(u.b+v.g-1.,0.,u.g+v.b-1.)*.22);
    float net=max(0.,1.-abs(u.b+v.b-1.)*8.);
    c=mix(c,vec3(.93,.99,.97),net*.3)*(.9+.16*u.g);
  }else
#endif
  if(K==WATER) {
    float wave=sin(P.x*7.+P.z*12.+P.y+time*4.)*.3+sin(P.z*9.-P.x*5.+P.y*2.+time*8.)*.45+sin(P.x*4.+P.z*4.+P.y*1.5+time*6.);
    if(n.y>=.7) wave=sin(P.x*7.+P.z*12.+time*3.)*.3+sin(P.z*9.-time*4.)*.45+sin(P.x*4.+P.z*4.+time*2.);
    c=mix(c,vec3(.9,1,1),smoothstep(1.3,1.7,wave)*.95);
  }
  if(raw) { c=plan(P,n,dot(c,GREY3)-.5); how=vec4(0.,8.,.1,0.); K=MATT; }
  c=lin(c);
  // No paint is quite black, and none quite pure.
  if(!raw) {
#if !AS_OLD && !AS_GREY && !AS_CARD && !defined(HERO)
    if(K==GLOSS) c+=.003;
    else
#endif
    c=mix(c,vec3(bright(c)),.05)+.008;
#if AS_TRASH && !defined(HERO)
    if(K==ROAD) c=tarry(c,P);
#endif
#ifndef HERO
    if(!screen_&&!arrow_&&!storm&&K!=FLAT) c=yields(c,P);
#endif
  }
#if !AS_OLD
  if(K==LEAVES&&!raw){
    // Each leaf leans its own way and has a green of its own; the deeper it sits the darker it is.
#if !AS_GREY && !AS_CARD
    vec3 b=blots(q/3.1);
    if(L>-.5) c*=mix(vec3(.7,.86,.8),vec3(1.3,1.14,.7),clamp(.5+1.6*(b.g-.5)+.3*L,0.,1.));
    else {
      float lie=leaf.g-.55;
      n=normalize(n+vec3(lie,.35*(leaf.b-.4),fract(leaf.g*7.)-.5)*(.75*close_+.1));
      c*=mix(vec3(.66,.84,.76),vec3(1.24,1.1,.62),clamp(leaf.g*.85*close_+.12+.55*(b.g-.3),0.,1.));
      c*=mix(1.,mix(.36,1.16,clamp(leaf.r*.75+(leaf.b-.45)*.3,0.,1.)),1.-smoothstep(4.,24.,far)*.8);
    }
#endif
  }
#endif
#if AS_ALP
  float sun=storm?1.:sunHere;
  vec4 r=storm?vec4(shade*.2,1.):roundHere;
#else
  float sun=storm?1.:sunbeam(at,stud.y<1.||stud.z<1.?vec3(0.,1.,0.):n)*stud.y;
  vec4 r=storm?vec4(shade*.2,1.):about(P,n);
#endif
  r.a*=stud.z;
#if AS_ALP
  sun*=beamA;
  // What its neighbours throw at it has some of their colour, and not all; less of it where that is only guessed.
  r.rgb=mix(vec3(bright(r.rgb)),r.rgb,mix(.55,.68,alpBack.x));
  r*=openA;
#endif
#ifdef HERO
  // Whatever colour the roof over him has, he keeps his own.
  r.rgb=mix(r.rgb,vec3(bright(r.rgb)),.45)*.75;
#endif
  vec3 toEye=-way;
  float e=clamp(dot(n,toEye),0.,1.), l=dot(n,key);
#ifdef HERO
  vec3 to=sunward(n,toEye);
  vec2 lies=inwards(e);
#endif
  vec3 lit=painted(c,n,sun,r,how.w);
#ifdef HERO
  // Wherever he goes somebody holds a soft lamp for him, a little above the eye: in the shade one still sees his face.
  lit*=1.1;
  lit+=c*(glow*.42+shade*.65)*(1.-.8*sun*smoothstep(-.05,.4,l))*(.35+.65*max(dot(n,normalize(toEye+vec3(0.,.55,0.))),0.));
#endif
  lit+=lamplight(c,P,n)+lamped(c,P,n);
#if !AS_OLD
  // Light that comes through a leaf, a flag, a flamingo.
  if(how.w>.4){
    vec3 through=K==LEAVES&&L>-.5?c*mix(c,vec3(1.1,1.,.3)*bright(c)*2.,.45)*2.:c*c;
#if AS_ALP
    if(alp_==A_LEAF) through=mix(c,vec3(1.5,1.4,.24)*bright(c),.6)*2.1;
    else if(alp_==A_PETAL) through=c*1.25;
    else if(alp_>0) through=c*.6;
#endif
    lit+=through*glow*(how.w-.3)*1.5*(.35+.65*sun)*max(-l*.7+.3,0.)*(.4+.6*pow(max(dot(way,key),0.),3.));
  }
  // The nap at the edge of things holds the light: of the sun when it stands behind them, else of the sky.
  float edge=pow(1.-e,3.), back=max(dot(way,key)*.6+.4,0.);
  lit+=(c*.7+.05)*edge*how.z*(shade*1.5*r.a+glow*back*back*1.1*(.25+.75*sun));
  lit+=stretch*(glow*sun*.25+shade*.32);
  if(K==STUDS||K==TAPE) lit+=plastic(n,way,sun,r,how.xy)*stud.z;
  else if(how.x>0.){
    float shine=pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25);
    float fresnel=.04+.96*pow(1.-e,5.);
#if !AS_GREY && !AS_CARD && !defined(HERO)
    // The colour of the resin shows straight through. Only a grazing view picks up the sky.
    if(K==GLOSS) fresnel=.24*pow(max(1.-e,0.),7.);
#endif
    vec3 tone_=K==METAL?c*1.6:vec3(1.);
#if AS_ALP
    if(alp_>0) tone_=gleam;
#endif
    lit+=glow*tone_*shine*how.x*sun*(K==METAL?.55:.3);
    lit+=mirrored(reflect(way,n),r,.5/how.y*10.)*tone_*how.x*(K==METAL?.45:fresnel*.8);
  }
#endif
#if AS_ALP
  if(alp_==A_SNOW) lit=firnLit(lit,c,n,P,way,far,sun,r,deep_);
#ifndef HERO
  // The last of it, at its edge: grass and earth look through (what is so thin throws no shadow on them: places/rocks/snow.ts).
  if(alp_==A_SNOW&&stays_<1.){ cover=film.y>.5?floor(stays_*4.+grainy()*.9)*.25:step(.5,stays_); if(cover<=0.) discard; }
#endif
#endif
#if AS_ALP && !defined(HERO)
  if(alp_==A_SHADE){ lit=c*shade*.4; if(film.y>.5) cover=.5; else if(((int(gl_FragCoord.x)^int(gl_FragCoord.y))&1)==0) discard; }
  if(alp_==A_ICE){
    float body; lit=iceLit(c,n,P,way,sun,r,body);
    if(film.y>.5){ cover=again.z>.5?max(body,.1):max(floor(body*4.+grainy()*.9),1.)*.25; }
  }
#endif
#ifndef HERO
#if AS_TRASH && !AS_ALP
  // A road, and what lies as dark on one: tyre marks, tape, a lid.
  // What has a colour of its own keeps it: the red carpet at the filling station had become a grey one, and it is what shows the way there (2026-12-31).
  float most_=max(c.r,max(c.g,c.b)), least_=min(c.r,min(c.g,c.b));
  if(K==ROAD||(n.y>.8&&bright(c)<.12&&c.b<1.8*max(c.r,c.g)&&most_<2.6*least_+.03)) lit=ashen(lit,sun,P);
#endif
  // All of it, or what is smooth would shine under him too.
  lit=beamed(lit*besideHisFeet(P,sun),c,P,n);
#if AS_TRASH || AS_TOY || AS_SUNSET || AS_STORM
  if((board||chalk)&&!raw) lit=legible(lit,c,paint,chalk);
#endif
  lit*=underHim(P);
#else
#if !AS_OLD
  // The sky at his edges; and the side he turns from the sun, and the edge of light he has from it (shade.ts).
  lit+=(c*1.1+vec3(.05,.03,.012))*pow(1.-e,2.6)*(glow*(.18+.75*max(dot(way,key),0.)*(1.-worn_()))+shade*.6)*(.55+.45*n.y)*.7;
  if(K!=FLAT&&K!=GLOW&&!screen_) lit=turnedAway(lit,n,to,r,.8)+(ghost>0.?vec3(0.):edgeOfLight(lies,to,sun,7.));
#endif
#endif
#if defined(LIVE) && !defined(HERO) && !AS_OLD
  if(ice){
    // The sky lies in it, and here and there a grain of it flashes.
    vec3 bent=reflect(way,n);
    lit=mix(lit,mirrored(bent,r,.04)*1.15,(.1+.5*pow(1.-e,3.))*(1.-.6*c.r));
    vec2 g=floor(P.xz*13.);
    float h=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);
    lit+=glow*2.2*sun*smoothstep(.93,1.,fract(h+dot(way.xz,vec2(3.,2.3))))*step(.86,fract(h*17.))*(1.-smoothstep(9.,30.,far));
  }
#endif
#ifdef LIVE
  // Paper stands in the light as everything does; but whoever says something in the shade or at night is to be read there too.
  if(said) lit=mix(lit,byTheLight(c),.58); else
#endif
  if(K==FLAT||K==5.||K==GLOW) lit=c/film.x*(K==GLOW?1.9:1.)*(marker&&n.y>.7?underHim(P):1.);
#if AS_TRASH || AS_TOY || AS_SUNSET || AS_STORM
  // Ink lies in the same light as its board: painted as it is it had been as light as brown cardboard in the shade, and nobody could read it there (2026-12-31).
  if(ink) lit*=min(1.,bright(painted(vec3(1.),n,sun,r,0.)+lamplight(vec3(1.),P,n)+lamped(vec3(1.),P,n))*film.x);
#endif
#ifndef HERO
  // No lamp outshines him either while he is under it.
  if(K==GLOW) lit=yields(c,P)/film.x*1.9*mix(.62,1.,smoothstep(6.,10.,length(P-foot.xyz)));
#endif
  if(screen_){
    lit=c/film.x*1.08;
    // Glass: at its upper edge the sky lies in it.
#if !AS_OLD
    if(pane){ lit=mix(lit,mirrored(reflect(way,n),r,.05),.07+.5*pow(1.-e,4.)); cover=.76; }
#endif
  }
  if(room&&!raw){
    // One after the other they go on, and here and there nobody is at home.
    float who=fract(sin(dot(floor(P*.31),vec3(12.9898,78.233,37.719)))*43758.5453);
    lit=mix(lit,vec3(2.3,1.25,.42)/film.x*(.8+.3*blots(q/3.).r),smoothstep(who*.6+.2,who*.6+.3,discNight.w)*step(who,.84));
  }
#ifndef HERO
  // White as paper in any light.
  // (But where it lies on the air somebody stands on it, and his shadow with him: isle/finale.)
  if(arrow_) lit=mix(lit,c*BLANK*(n.y>.55?mix(.5,1.,sun):1.),.8);
  if(!own_) lit=marked(O.x>1e5&&n.y>.75?rung(lit,at):lit,at);
#endif
  lit=running(lit,ahead);
#ifdef HERO
  // What of him is in the water looks like it, with a white line round him where it begins.
  float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1);
  // Under it one still has to find him: then he is nearly all there, and only a little green.
  float dived=smoothstep(0.,.12,under);
  lit=mix(lit,mix(vec3(.06,.45,.5),top,.35)*(shade+glow*.3),dived*(ghost>0.?.3:.62));
  lit=mix(lit,(glow+shade)*.9,(1.-smoothstep(.03,.055,abs(under-.02)))*.9);
  // The picture knows where he is by its fourth number: nothing here, and 1 everywhere else; for 1985 the other way round (old.ts).
#if AS_OLD
  color=vec4(packed(lit),1.);
#else
  color=vec4(packed(lit),0.);
  // Behind something: lighter, and with a bright edge.
  if(ghost>0.) color=vec4(packed(lit*1.15+glow*(.12+.25*dived)*(1.-e)*(1.-e)),mix(ghost,.86,dived)+(1.-ghost)*.45*smoothstep(.45,.85,1.-e)*(1.-dived));
#endif
#else
  // What is far away on purpose is a pale picture of itself.
  if(pale>0.) lit=mix(mix(lit,vec3(bright(lit)),.35),airAt(vec3(way.x,.08,way.z)),.34);
  float reach=W<0.?far:mix(far,W,.8);
  vec3 air=hazy(lit,storm?reach*.4:reach,way,P.y);
  lit=K==GLOW?mix(lit,air,.25):screen_?mix(lit,air,.16):air;
#if AS_OLD
  cover=0.;
#endif
#if AS_ALP
  cover=paned(cover);
#endif
  color=vec4(packed(lit),cover);
#endif
#endif
}`

/** Only its depth: for a shadow. */
export const NOTHING = 'void main(){}'
