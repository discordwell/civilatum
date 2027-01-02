// The crowns of the alp: leaves one by one, on twigs that bend. A place hands over where its handfuls of leaves grow (`Place.crown`, alp/flora/leaves.ts); here each becomes six leaves with a stalk, a fold and a tip that hangs, which turn their faces to the
// light, tremble, and let it through. Squares of the crown go into the picture finer or plainer by how far off they are.
import { INSIDE, SPRAY, WOOD, type Crown, type Now } from '../../alp/flora/leaves'
import type { State, V3, World } from '../../types'
import { sees, type Planes } from '../eye'
import { COVER_DEEP } from '../cover'
import { bindTexture, forNobody, pass, token, welded, type GL, type Pass } from '../gpu'
import type { Hides } from '../hidden'
import { AIR } from '../light'
import { BLOTS } from '../marks'
import { COMMON, PARTLY } from '../shade'
import { type Counted, type Much, type Part } from '../still'
import { lean } from '../lean'
import { spare } from '../spare'
import { styled } from '../surface'
import { bark, BARKED } from './bark'
import { LEAFLIGHT } from './blades'

/** Leaves to a handful. */
const LEAVES = 6
/** Half of what a handful may reach out from where it grows, wind and all. */
const REACH = 3.2
/** Metres of a square, and up to how many metres its leaves are drawn finely, well, and as leaves; farther off, and in a shadow, one is two triangles. */
const YARD = 9, UPTO = [11, 27, 92, Infinity] as const
/** A weak machine gets half of the handfuls, each so much larger; and a quarter. */
const FEWER = [1, 1.36, 1.85] as const
/** How many times halved they are on the alp's weaker machines (Much.leaner): in the picture, and where they only throw a shadow. */
const HALVED = { look: [0, 1, 1, 2], dark: [0, 1, 2, 2] } as const
/** Metres from the middle of the crown within which one looks at its bark. */
const TRUNK = 10
/** So far before the eye whoever goes with him may have him: what stands nearer than that, in metres, may be in his way and has to be able to go thin. */
const THIN = 12
/** So many times as coarse as all else it may be: most of it is behind leaves. */
const WOODEN = [1, 1.3, 1.6, 2] as const
/** And in a shadow, in metres, however near. */
const DIMLY = [0, 0.1, 0.25, 0.4] as const
/** Grains of its wood, in metres, for a weaker machine. */
const GRAINS = [0.1, 0.25, 0.4, 0.6, 1.2] as const
/** In those finer than this its honey stays as it is. */
const RUNS = 0.5
/** On a good machine such a part of what one could not tell there: at all of it the twigs before the sky were others. */
const WHOLE = 0.5
/** So much nearer its plainer leaves begin there. */
const SOONER = [1, 0.6, 0.45, 0.25] as const
/** The rows of a leaf, from the foot of its stalk to its tip, for each of the four; and whether it has a fold down its middle. */
const ROWS: readonly { at: readonly number[]; fold: boolean }[] = [
  { at: [-0.34, 0, 0.1, 0.24, 0.42, 0.6, 0.76, 0.9, 1], fold: true }, { at: [-0.34, 0, 0.26, 0.64, 1], fold: true }, { at: [0, 0.24, 0.66, 1], fold: false }, { at: [0, 0.4, 1], fold: false },
]

/** The slot of the bark: what stands there besides, only the copies want (paint.ts). */
const SCALES = 9

const MOVES = `
uniform vec4 give;    // how far the end of the branch that gives has gone; how many seconds ago somebody came down in the crown
uniform vec4 shaken;  // where, and how hard
vec4 roll(vec2 p){ vec4 q=fract(vec4(p.xyx,p.x+p.y)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
/** A gust goes through a crown from one side to the other: how strong it is there. */
float gusts(vec3 p){
  float a=textureLod(marks,vec3(p.xz/97.+p.y*.004-time*vec2(.031,.019)*keyWind.w,${BLOTS}.),0.).r, b=textureLod(marks,vec3(p.xz/31.+p.y*.011-time*vec2(.067,.041)*keyWind.w,${BLOTS}.),0.).g;
  return smoothstep(.38,.85,a*.62+b*.44);
}
/** What came down in it runs outwards through all the branches, and they come to rest. */
float shakes(vec3 p){
  if(shaken.w<=0.) return 0.;
  float d=length(p-shaken.xyz), t=give.w-d*.012;
  return t<0.?0.:shaken.w*exp(-t*1.5-d*.03);
}
vec3 sways(vec3 p, float limp, float gives, float gust, float shake){
  float k=limp*limp/(limp*limp+30.)+limp*.008;
  vec3 o=vec3(.84,-.16,.54)*(gust*1.05-.12)*keyWind.w;
  o+=vec3(sin(time*1.13+p.x*.13+p.y*.07),.7*sin(time*1.41+p.z*.17+p.x*.06),sin(time*.97+p.z*.12+p.y*.05))*(.09+.24*gust)*keyWind.w;
  o+=vec3(sin(time*17.+p.x*.7),1.4*sin(time*21.+p.z*.6),cos(time*19.+p.y*.8))*shake*.5;
  return o*k+give.xyz*gives*gives;
}
`

const LEAF_VERTEX = `
layout(location=0) in vec3 leaf;  // across, -1 to 1; along, 0 to 1 and less than nothing on its stalk; which one of its handful
layout(location=1) in vec4 spot;  // where that grows, and how limp the branch is
layout(location=2) in vec4 way_;  // which way; how large
layout(location=3) in vec3 own;   // how much of it gives, how open the sky is over it, a number of its own
${AIR}
uniform mat4 vp;
uniform float looks;  // 1 for who looks at it: what hangs between him and the eye is not there
uniform float grows;  // how much larger they are where there are fewer
${COMMON}
${MOVES}
#ifndef DARK
out vec4 P_s, N_u, T_v, C_o;
flat out vec2 own_;
#endif
void main(){
  float j=leaf.z, u=leaf.x, v=leaf.y;
  vec4 r=roll(vec2(own.z*977.,j*7.3+own.z*131.)), q=roll(vec2(j*3.1+own.z*419.,own.z*653.));
  float gust=gusts(spot.xyz), shake=shakes(spot.xyz), size=way_.w*grows;
  vec3 t=way_.xyz, o=spot.xyz+sways(spot.xyz,spot.w,own.x,gust,shake);
  // Round their twig, each two fifths of a turn on from the one before, the oldest farthest down.
  float a=j*2.513+own.z*6.2832+(r.x-.5)*.6, back=j/${LEAVES - 1}.;
  vec3 s0=abs(t.y)<.9?cross(t,vec3(0.,1.,0.)):cross(t,vec3(1.,0.,0.));
  s0/=max(length(s0),1e-3);
  vec3 side=s0*cos(a)+cross(s0,t)*sin(a);
  o+=(-t*back*1.25+side*.05)*size;
  vec3 D=t*(.85-.45*back)+side*(.5+.55*back)+(r.yzw-.5)*.55+vec3(0.,-.3,0.);
  // The wind turns it on its stalk, more than it moves it.
  float w1=time*(2.1+2.4*q.x)+q.y*6.28, w2=time*(3.3+2.*q.z)+q.w*6.28;
  D+=(side*sin(w1)+vec3(0.,1.,0.)*sin(w2))*(.03+.2*gust*keyWind.w+shake*.8);
  D/=max(length(D),1e-3);
  vec3 F=vec3(0.,.8,0.)+side*.3+key*.45+(q.xyz-.5)*1.25+cross(D,vec3(0.,1.,0.))*sin(w1*1.3+1.)*(.05+.42*gust*keyWind.w+shake);
  F-=D*dot(F,D);
  F/=max(length(F),1e-3);
  vec3 X=cross(D,F);
  float len=mix(1.12,1.68,r.w)*size, half_=len*mix(.29,.36,q.x), hang=mix(.05,.38,q.y*q.y), fold=mix(.12,.42,q.z);
  // It is not there: before the lens, and on the line from the eye to him.
  vec3 to=o-eye;
  float d=length(to);
#ifndef DARK
  float gone=smoothstep(1.4,3.2,d);
  if(heart.w>.5&&looks>.5){
    vec3 h=heart.xyz-eye;
    float l=max(length(h),.1), along_=dot(to,h)/l, off=length(to-h/l*along_);
    gone*=1.-(1.-smoothstep(1.5+.05*along_,2.7+.05*along_,off))*step(.2,along_)*(1.-smoothstep(l*.9,l*1.04,along_));
  }
  len*=gone; half_*=gone;
#endif
  float b=max(v,0.), wide=v<=0.?.03/max(half_,.05):1.9*sqrt(max(b*(1.-b),0.))*(1.12-.3*b)*(1.-.35*b*b*b);
  // A thing thinner than a pixel is not seen: its stalk.
  float e=u*wide*half_, wave=sin(b*11.+r.y*6.28+u*1.2)*.07*abs(u)*wide*len;
  vec3 P=o+D*(v+.34)*len-vec3(0.,1.,0.)*hang*b*b*len*.8+F*(abs(e)*fold+wave)+X*e;
#ifdef DARK
  gl_Position=vp*vec4(P,1.);
#else
  vec3 T=normalize(D-vec3(0.,1.,0.)*hang*b*1.6+1e-4), N=F-X*u*fold*1.1;
  N-=T*dot(N,T);
  N/=max(length(N),1e-3);
  // Mostly green; here and there one is yellow already, or has been bitten.
  vec3 c=mix(vec3(.235,.385,.125),vec3(.36,.475,.15),clamp(q.w*.75+.3*(1.-back)*(1.-back)+.1*(own.y-.4),0.,1.));
  c=mix(c,vec3(.2,.345,.17),step(.72,r.x)*.6);
  c=mix(c,vec3(.71,.59,.17),smoothstep(.972,.99,q.z));
  c*=.88+.26*r.z;
#ifdef NEAR_
  float sun=1.;
#else
  float sun=sunbeam(P,vec3(0.,1.,0.));
#endif
  P_s=vec4(P,sun);
  N_u=vec4(N,u);
  T_v=vec4(T,v);
  C_o=vec4(c,own.y);
  own_=vec2(r.x*61.+j,wide*half_);
  gl_Position=vp*vec4(P,1.);
#endif
}`

const LEAF_FRAGMENT = `
${AIR}
in vec4 P_s, N_u, T_v, C_o;
flat in vec2 own_;
out vec4 color;
${COMMON}
${LEAFLIGHT}
void main(){
  vec3 P=P_s.xyz, way=P-eye, c=C_o.rgb, n=N_u.xyz;
  float far=length(way), px=sizes.z*far, u=N_u.w, v=T_v.w, a=abs(u);
  way/=max(far,.001);
  n/=max(length(n),1e-3);
  bool under=dot(n,way)>0.;
  if(under) n=-n;
  float near_=1.-smoothstep(.006,.03,px), thin=.92, wax=under?.03:.2;
  // From below it is paler, and has down on it.
  if(under) c=mix(c,vec3(bright(c))*vec3(1.02,1.12,.86),.45)*1.18;
  if(near_>0.){
    // The rib, seven veins to a side that run out to the edge in a bow, and a net between them.
    float rib=1.-smoothstep(.03,.1,a), run=(v-.42*a+.12*a*a)*8.2, vein=smoothstep(.76,.97,cos(run*6.2832)), hill=.5-.5*cos(run*6.2832);
    vec3 net=texture(marks,vec3(vec2(u*.55,v*.9)+own_.x*.37,${BLOTS}.)).rgb;
    float lines=max(rib,vein*(1.-.5*a));
    c*=1.+near_*((under?.3:.42)*lines*.6+.16*(net.b-.5)-.05);
    thin*=1.-near_*.5*lines;
    // Between two veins it is puffed up.
    vec3 T=T_v.xyz, X=cross(n,T);
    n=normalize(n+near_*(T*sin(run*6.2832)*(under?-.2:.2)*(1.-rib)+X*sign(u)*-.12*sin(run*6.2832)));
    // Its edge is dry and has small teeth of light.
    c=mix(c,vec3(.5,.42,.2),near_*smoothstep(.9,1.,a)*.35);
    // Specks, and a dry tip.
    c=mix(c,vec3(.36,.24,.12),near_*smoothstep(.78,.84,net.r*.7+net.g*.3)*.7);
  }
  if(v<0.){ c=mix(vec3(.42,.46,.2),vec3(.5,.3,.2),.4); thin=.25; wax=.1; }
#ifdef NEAR_
  float sun=sunbeam(P,n);
#else
  float sun=P_s.w;
#endif
  flamesAt(P);
  // When the sun has gone nothing comes through a leaf any more, and its yellow goes: over a dusky meadow the tree had stood as at noon (an art director, 2027-01-02).
  vec3 own=lin(c), l=moonseen(own,MOON_TAKES);
  if(afterglow>0.){ l=mix(l,bright(l)*vec3(.8,1.,.95),(.6*afterglow)); sun*=1.-.6*afterglow; }
  vec3 t=sieved(l)*1.12;
  float open_=C_o.a;
  vec3 lit=leafed(l,t,n,way,sun,.3+.7*open_,thin,wax);
  // In a crown the light goes from leaf to leaf: what has been through one lights the next.
  lit+=l*glow*vec3(.42,.5,.13)*(.1+.34*open_)*(.6+.4*n.y);
  // A wet shine of the sky on the upper side, seen flat.
  if(!under){ float e=1.-max(dot(-way,n),0.); lit+=airAt(normalize(vec3(way.x,abs(way.y)*.3+.25,way.z)))*e*e*e*.16*open_; }
  if(lamps_>0.) lit+=lanterned(own,sieved(own)*thin,n);
  color=vec4(packed(hazy(lit,far,way,P.y)),SOLID);
}`

const WOOD_VERTEX = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec4 tint;  // its paint, and how old its bark is
layout(location=3) in vec2 own;   // how limp, and how much of it gives
${AIR}
uniform mat4 vp;
${COMMON}
${MOVES}
#ifdef DARK
#ifdef LOW
out vec3 P_;
#endif
#else
out vec4 P_a;
out vec3 N_v, C_v, Q_v;
out float gone_;
uniform float looks;
#endif
void main(){
  vec3 P=pos;
  if(own.x+own.y>0.) P+=sways(pos,own.x,own.y,gusts(pos),shakes(pos));
  if(own.x<0.){
    // One drop of the honey gets longer, and lets go, and comes up again; what it has let go of falls into what lies below (places/tree/hives.ts: -1 to 0 how much of the thread hangs on the drop, -2 what falls). Everything of it in the first two seconds of nine.
    float t=mod(time,9.), long_=smoothstep(0.,1.3,t)*(1.-smoothstep(1.3,1.4,t)), springs=t>1.4?-.3*exp(-(t-1.4)*5.)*cos((t-1.4)*16.):0.;
    if(own.x>-1.5) P.y+=own.x*.13*(long_+springs);
    else P.y-=t<1.35||t>2.7?80.:.13+8.*(t-1.35)*(t-1.35);
  }
#ifdef DARK
  gl_Position=vp*vec4(P,1.);
#ifdef LOW
  P_=P;
#endif
#else
  // Never thinner than half a pixel.
  if(tint.a<.2) P+=norm*max(DRAWN*length(P-eye)*.42-.05,0.);
  P_a=vec4(P,tint.a);
  gone_=0.;
  // A thin branch that would lie before him is not there while it does, nor a string of honey.
  if(heart.w>.5&&looks>.5&&(tint.a<.7||tint.a>2.5)){
    vec3 h=heart.xyz-eye, to=P-eye;
    float l=max(length(h),.1), a=dot(to,h)/l, off=length(to-h/l*a);
    gone_=(1.-smoothstep(1.5+.05*a,2.6+.05*a,off))*step(.2,a)*(1.-smoothstep(l*.86,l*.98,a));
    // What of the honey lies on something lies before him only for whoever sees it from behind: in the grass it had had a hole in it, and on the hive a run of it was cut off in the middle, beside him (2027-01-01, 2027-01-02). Only its strings hang free.
    if(tint.a>2.5&&tint.b<.5) gone_*=step(0.,dot(norm,to));
  }
  N_v=norm;
  C_v=tint.rgb;
  Q_v=pos;
  gl_Position=vp*vec4(P,1.);
#endif
}`
const WOOD_FRAGMENT = `
${AIR}
in vec4 P_a;
in vec3 N_v, C_v, Q_v;
in float gone_;
out vec4 color;
${COMMON}
${PARTLY}
${BARKED}
void main(){
  vec3 P=P_a.xyz, way=P-eye, n=N_v/max(length(N_v),1e-3), m=n, c=C_v;
  float far=length(way), age=min(P_a.w,1.), bare=smoothstep(1.02,1.3,P_a.w), inside=smoothstep(1.3,1.6,P_a.w), lies_in=inside*clamp((P_a.w-${INSIDE[0].toFixed(1)})*${(1 / (INSIDE[1] - INSIDE[0])).toFixed(2)},0.,1.), px=sizes.z*far;
  way/=max(far,.001);
  // Once for both, bark and honey: written out in each of them it is twice as long to compile.
  float sun=sunbeam(P,m);
  vec4 r=about(P,m);
  flamesAt(P);
  if(P_a.w>2.5){
    // Honey is as clear as glass and as brown as the way through it is long: a hand of it is gold, an arm is tea. It is water in how the sky lies on it, and wax in how the light that has got into it comes out again on the other side. Its paint says how much of
    // it there is, in metres; what lies under it, wood or earth; and whether it hangs there as a thread. Nothing in it is uneven: with grain in its skin it had been plastic with dots on it (an art director, twice).
    float face_=max(-dot(way,n),.06), e=1.-face_, string_=C_v.b, l=dot(n,key);
    // How far the light goes through it: bent at its skin, never flatter than so, down to what it lies on and up again; and through a thread once, at its middle as far as that is thick.
    float in_=sqrt(1.-(1.-face_*face_)*.44), path=C_v.r*mix(mix(1.85,2.1,C_v.g)/in_,1.5*in_,string_);
    // What gets through: of a finger of it next to everything but the blue, gold; of an arm a quarter, the brown of tea (#F2B23C and #8A4A0C over something pale).
    vec3 thin_=mix(mix(vec3(1.),vec3(.96,.53,.075),smoothstep(0.,.08,path)),vec3(.3,.09,.009),smoothstep(.1,.52,path));
    // Behind it: the boards, with their grain, out of place by as much as it bends the light; straw and earth; or, behind a thread, all that is round about, drawn together in its middle as in a glass rod, and dark at its two edges.
    float grain=blots(mix(vec2((Q_v.x+Q_v.z)*.04,Q_v.y*.9)+n.xy*C_v.r*.9,Q_v.xz*.35,C_v.g)).r;
    vec3 lies_=mix(vec3(.58,.54,.42),vec3(.78,.72,.56),smoothstep(.2,.8,grain));
    // What has run out lies on trodden earth, now a finger deep and now a hand: there it is tea, here gold, and where it ends it is clear, and the earth under it only wet. (Over something as pale as paper it was orange enamel: two art directors, 2027-01-02. With crumbs that one can count it was a pizza.)
    if(C_v.g>.5){
      vec3 own_=blots(Q_v.xz*.19+.2), crumbs=blots(Q_v.xz*.83+n.xz*.3);
      path=max(path*(.8+.42*smoothstep(.2,.8,own_.g)),.05);
      thin_=mix(mix(vec3(1.),vec3(1.,.67,.15),smoothstep(0.,.055,path)),vec3(.47,.15,.014),smoothstep(.12,.62,path));
      lies_=mix(vec3(.50,.40,.27),vec3(.72,.59,.42),smoothstep(0.,.06,C_v.r))*(1.+(.5*(crumbs.g-.5)+.34*(blots(Q_v.xz*2.9+n.xz*.3).r-.5))*(1.-.75*smoothstep(.08,.3,path)));
    }
    lies_=lin(lies_);
    // (In it light goes from one side to the other: a shadow on what has run out is soft and warm, and never the blue of the sky.)
    vec3 round_=dome(n)*r.a+r.rgb;
    round_=mix(round_,bright(round_)*vec3(1.25,.97,.62),.85*C_v.g);
    vec3 behind=lies_*(glow*mix(sun*max(l*.8+.2,0.),.38,.3*C_v.g)+round_*1.25);
    // (Of the sky only how bright it is: blue through gold is green.)
    vec3 rod=vec3(1.06,.97,.82)*(bright(airAt(normalize(vec3(way.x,.18-way.y*.3,way.z))))*.95+bright(shade)*.35)*max(r.a,.4)*smoothstep(.06,.55,face_);
    vec3 lit=mix(behind,rod,string_)*thin_;
    // Light that has got into it, and comes out where it is thin and turned away from the sun, as from wax; and next to nothing everywhere else, or it is paint.
    float away=smoothstep(.05,.85,-dot(normalize(n.xz+1e-4),normalize(key.xz+1e-4)))*mix(1.-n.y*n.y,1.,string_), into=max(dot(way,key),0.);
    vec3 gold=mix(vec3(.89,.44,.045),vec3(.27,.075,.006),smoothstep(.1,.42,path));
    lit+=gold*(1.-exp(-path*5.))*(1.-.2*C_v.g)*(glow*sun*(.05+.05*max(l,0.)+(.34+.3*string_)*away+.9*into*into*into)+(shade*.4*r.a+r.rgb*.6)*.42);
    // The sky on it, faint and warm (as much of it as on water, and blue over gold was mauve), and the sun as one thin line along a thread, one small pool on what lies flat.
    float h_=max(dot(n,halfway(way)),0.);
    lit+=mirrored(reflect(way,n),r,.02)*mix(vec3(1.,.86,.62),vec3(1.,.93,.76),C_v.g)*(.03+.10*C_v.g+.38*e*e*e*e*e)+glow*sun*(pow(h_,500.)*4.+pow(h_,90.)*.07);
    // And the brightest of the sky over it, as one soft crescent where it bulges: by that one sees that it is wet.
    float over_=max(dot(n,normalize(vec3(0.,1.15,0.)-way+.35*key)),0.);
    lit+=vec3(1.,.84,.52)*(shade*.55+glow*.3)*max(r.a,.35)*(.9*smoothstep(.97,.998,over_)+.24*pow(over_,22.))*(1.-.85*C_v.g);
    lit+=gold*(shade*.6+glow*.25)*max(r.a,.35)*e*e*.55;
    // By the moon it is brown, and only a lantern shows that it is gold: what gets through to the wood and back, light at its edge and dark where it is thick; what stays in it and glows; and the flame that lies in its skin. (Left all its yellow at night it had been a lemon on a blue meadow.)
    lit=mix(lit,bright(lit)*vec3(1.,.66,.3)*.55,.9*moonlight);
    if(lamps_>0.) lit+=lanterned(lies_*thin_*mix(.72,.3,smoothstep(.1,.3,path))*(1.-.6*string_)+gold*.12,gold*(1.-exp(-path*7.))*.4,n)+lampshine(n,way,90.)*.5;
    if(gone_>.5) discard;
    color=vec4(packed(hazy(lit,far,way,P.y)),SOLID);
    return;
  }
  // Moss is what is greener than bark can be.
  float moss=smoothstep(.02,.12,c.g-max(c.r,c.b)*1.02)*(1.-bare), rough=max(mix(.2,1.,age)*(1.-bare)*(1.-.75*moss),.55*inside);
  // The thinner the wood the smaller its scales.
  vec2 h=barked(Q_v,n,age>.55?1.:1.9,rough*mix(.75,.35,moss));
  vec3 a=blots(vec2(Q_v.x+Q_v.z*.7,Q_v.y-Q_v.z*.4)*.23), b=blots(vec2(Q_v.x-Q_v.z*.6,Q_v.y+Q_v.x*.3)*1.3), f=blots(mix(vec2(Q_v.x*.8-Q_v.z,Q_v.y*.35)*5.1,Q_v.xz*2.3,step(.6,abs(N_v.y))));
  float deep=smoothstep(.1,.42,h.x), up=N_v.y;
  // Every scale has a grey of its own; in the cracks it is red brown and dark.
  vec3 wood=c*(.84+.36*h.y*rough+.1*(1.-rough))*mix(vec3(1.),vec3(1.06,1.,.93),a.r);
  wood=mix(wood,c*vec3(.72,.55,.45),(1.-deep)*rough*.8);
  wood*=1.+(f.b-.5)*.3*(1.-smoothstep(.01,.05,px));
  // Lichen lies on the scales in rounds, grey green, a few of them yellow.
  vec3 d=blots(vec2(Q_v.x*.9+Q_v.z*.5,Q_v.y*.8+Q_v.z*.6)*.93), g=blots(vec2(Q_v.x*.7-Q_v.z*.8,Q_v.y+Q_v.z*.2)*2.9);
  float lies=smoothstep(.5,.72,d.g*.55+g.r*.3+a.g*.25)*(.45+.55*deep)*(1.-moss)*(1.-bare)*smoothstep(.12,.4,age);
  wood=mix(wood,mix(vec3(.49,.5,.42),vec3(.55,.47,.27),smoothstep(.6,.78,a.b))*(.82+.36*g.b),lies*.5);
  // Moss fills the cracks first, and then covers the scales.
  float fur=smoothstep(.16,.84,moss*1.25-.35*h.x+.16*(b.g-.5)+.34*(f.g-.5)); // (and frays: in patches of one size it was the coat of a soldier)
  vec3 green_=mix(vec3(.17,.25,.07),vec3(.4,.46,.13),clamp(b.g*.9+.3*(f.g-.5)+.15*up,0.,1.));
  // Bare wood is silver, with lines of honey along its grain.
  c=mix(wood,green_,fur);
  // (Its grain twice, neither of them so small that one sees the same piece again: inside the trunk that had been knitted.)
  if(bare>0.){
    vec2 q_=mix(vec2(Q_v.x*.8-Q_v.z,Q_v.y*.3),Q_v.xz*.8,step(.6,abs(N_v.y)));
    float grain=blots(q_*.41+.1).g*.4+blots(q_*1.27).r*.3+blots(q_*vec2(5.3,1.1)).b*.3;
    c=mix(c,C_v*mix(.8+.42*grain+.12*(a.g-.5),.45+1.1*smoothstep(.2,.8,grain),inside),bare);
  }
  n=normalize(mix(n,m+vec3(b.r-.5,.25,b.b-.5)*.9+vec3(f.g-.5,0.,f.r-.5)*.8,fur*.8));
  float dark=mix(.5+.5*deep,1.,max(fur,1.-rough));
  c=lin(c);
  // (In the hollow there is less of the day the deeper in one looks, and never none: what has come in goes on from wall to wall, and is warm by then.)
  r.a*=dark*(1.-.86*lies_in);
  sun*=1.-.7*lies_in;
  vec3 lit=painted(c,n,sun*mix(dark,1.,.35),r,fur*.5);
  // What the leaves over it have let through, and what the grass throws up.
  lit+=c*dark*(shade*vec3(.16,.16,.14)*(.75+.25*n.y)+glow*(vec3(.3,.36,.1)*.2*(.6+.4*n.y)+vec3(.34,.33,.15)*.22*(.55-.45*n.y)));
  // (Most of all when the sun has just gone: then somebody has lit the lamp in there, and it is the only warm thing far and wide.)
  lit+=c*inside*mix(1.,.6,lies_in)*(glow*vec3(.25,.16,.075)+shade*vec3(.15,.11,.08))*(1.+2.3*afterglow);
  // At its edge against the light, where it is rough, and in the moss.
  float e=1.-max(dot(-way,n),0.), into=max(dot(way,key),0.);
  lit+=(c*1.4+.012)*glow*sun*e*e*e*into*(.7+2.2*fur);
  lit=hazy((lit*besideHisFeet(P,sun)+lamplight(c,P,n))*underHim(P),far,way,P.y);
#ifdef HOLES
  // Where a pixel has one sample only, there is nothing to go thin in: it is there, or it is not; or it is in some of the pictures (steady.ts).
  if(again.z>.5){ if(gone_>0.) partly(1.-gone_); }else if(gone_>.5) discard;
  color=vec4(packed(lit),SOLID);
#else
  // In four steps, as everything goes that is in his way (surface.ts).
  color=vec4(packed(lit),gone_>0.?floor((1.-gone_)*4.+.5)*.25:SOLID);
#endif
}`
/** How low the lowest thing over each spot is, for the grass (cover.ts). */
const LOWEST = `
${AIR}
in vec3 P_;
uniform sampler2D heights;
void main(){
  vec2 g=(P_.xz+lay.x)/lay.y;
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  float y=mix(mix(texelFetch(heights,clamp(i,ivec2(0),m),0).r,texelFetch(heights,clamp(i+ivec2(1,0),ivec2(0),m),0).r,u.x),
    mix(texelFetch(heights,clamp(i+ivec2(0,1),ivec2(0),m),0).r,texelFetch(heights,clamp(i+1,ivec2(0),m),0).r,u.x),u.y);
  if(P_.y<y+.03||P_.y>y+${(COVER_DEEP / 8).toFixed(1)}) discard;
}`
const DARK = 'void main(){}'
interface Net { first: number; n: number }
interface Cell { from: number; n: number; mid: V3; r: number; /** Of the half that a weak machine leaves out. */ more: boolean }
/** `low`: for the grass, which must not come up through a root. */
type For = 'look' | 'dark' | 'low'

/** The leaves of a map: nothing at all where no place has any. */
export function crowns(gl: GL, w: World) {
  const grows = w.map.places.flatMap((p) => p.crown ?? [])
  let crown: Crown | null = null, now: Now | null = null
  const scales = bark(gl)
  let made: { fine: Pass; plain: Pass; dark: Pass; wood: Pass; darkWood: Pass; low: Pass } | null = null
  /** The wood for a picture without samples, made when there first is one: a program that can leave something out costs every picture (cuts.ts). */
  let holed: Pass | null = null
  const programs = () => {
    if (made) return made
    const s = styled('alp'), d = [...s, 'DARK']
    return (made = { fine: pass(gl, LEAF_VERTEX, LEAF_FRAGMENT, [...s, 'NEAR_']), plain: pass(gl, LEAF_VERTEX, LEAF_FRAGMENT, s), dark: pass(gl, LEAF_VERTEX, DARK, d), wood: pass(gl, WOOD_VERTEX, WOOD_FRAGMENT, s), darkWood: pass(gl, WOOD_VERTEX, DARK, d), low: pass(gl, WOOD_VERTEX, LOWEST, [...d, 'LOW']) })
  }
  const nets: Net[] = [], cells: Cell[] = [], fourth: Cell[] = []
  let leaves: WebGLVertexArrayObject | null = null, wood: WebGLVertexArrayObject | null = null, list: WebGLBuffer | null = null, fewest: WebGLBuffer | null = null, skin: WebGLBuffer | null = null
  /** Of all its wood, and of what stands still of it: the middle of a ball round it, and how large that is. */
  const round: { mid: V3; r: number }[] = []
  const buffers: WebGLBuffer[] = []
  const buffer = (data: Float32Array | Uint32Array | Uint8Array, kind: number = gl.ARRAY_BUFFER): WebGLBuffer => {
    const b = gl.createBuffer()!
    buffers.push(b)
    gl.bindBuffer(kind, b)
    gl.bufferData(kind, data, gl.STATIC_DRAW)
    return b
  }
  /** Square by square, so that a square is one run of the list. */
  function* sorted({ sprays }: Crown, cells: Cell[], halves: readonly number[], step: number): Generator<void, Float32Array> {
    const many = sprays.length / SPRAY, where = new Map<string, number[]>(), out = new Float32Array(sprays.length)
    let to = 0
    for (const half of halves) {
      where.clear()
      for (let i = half; i < many; i += step) {
        const o = i * SPRAY, k = [0, 1, 2].map((a) => Math.floor(sprays[o + a]! / YARD)).join()
        const had = where.get(k)
        if (had) had.push(i)
        else where.set(k, [i])
      }
      yield
      // Rows one way and back again, so that neighbours in the crown are neighbours in the list.
      for (const [, who] of [...where].sort(([a], [b]) => { const [p, q] = [a, b].map((s) => s.split(',').map(Number)) as [number[], number[]]; return p[1]! - q[1]! || p[2]! - q[2]! || (p[2]! & 1 ? q[0]! - p[0]! : p[0]! - q[0]!) })) {
        const mid = [0, 1, 2].map((a) => { const v = who.map((i) => sprays[i * SPRAY + a]!); return (Math.min(...v) + Math.max(...v)) / 2 }) as unknown as V3
        let r = 0
        const from = to
        for (const i of who) {
          const o = i * SPRAY
          r = Math.max(r, Math.hypot(sprays[o]! - mid[0], sprays[o + 1]! - mid[1], sprays[o + 2]! - mid[2]))
          out.set(sprays.subarray(o, o + SPRAY), to++ * SPRAY)
        }
        cells.push({ from, n: who.length, mid, r: r + REACH, more: half > 0 })
      }
    }
    return out.slice(0, to * SPRAY)
  }
  function* load(): Generator<unknown, void, void> {
    if (crown || !grows.length) return
    programs()
    const paints = scales.load()
    paints.next()
    // One of a map has a crown so far.
    const work = grows[0]!()
    for (;;) {
      const step = work.next()
      if (step.done) { crown = step.value; break }
      yield
    }
    // All of them, every other one in a second half that can be left out; and every fourth by itself, for the weakest machine.
    const all = yield* sorted(crown, cells, [0, 1], 2)
    yield
    const quarter = yield* sorted(crown, fourth, [0], 4)
    yield
    const net: number[] = []
    for (const { at, fold } of ROWS) {
      const first = net.length / 3
      for (let j = 0; j < LEAVES; j++) for (let i = 1; i < at.length; i++) {
        const [v0, v1] = [at[i - 1]!, at[i]!], foot = i === 1 && v0 === 0, tip = v1 === 1
        for (const side of fold ? [-1, 1] : [1]) {
          const o = fold ? 0 : -1
          // At its foot and at its tip it is a point.
          if (!foot) net.push(o, v0, j, tip ? 0 : o, v1, j, side, v0, j)
          if (!tip) net.push(foot ? 0 : side, v0, j, o, v1, j, side, v1, j)
        }
      }
      nets.push({ first, n: net.length / 3 - first })
    }
    leaves = gl.createVertexArray()
    gl.bindVertexArray(leaves)
    // Each corner of a leaf once: what it takes to say where it hangs is a good deal (LEAF_VERTEX).
    const { data, ix } = welded(new Uint8Array(new Float32Array(net).buffer), 12)
    buffer(ix, gl.ELEMENT_ARRAY_BUFFER)
    buffer(data)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    list = buffer(all)
    fewest = buffer(quarter)
    for (const i of [1, 2, 3]) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribDivisor(i, 1)
    }
    const { corners, order, stiff } = crown.wood
    for (const upto of [order.length, stiff]) {
      const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]
      for (let i = 0; i < upto; i++) for (let a = 0; a < 3; a++) { const v = corners[order[i]! * WOOD + a]!; low[a] = Math.min(low[a]!, v); high[a] = Math.max(high[a]!, v) }
      round.push({ mid: low.map((v, a) => (v + high[a]!) / 2) as unknown as V3, r: Math.hypot(...low.map((v, a) => (high[a]! - v) / 2)) })
    }
    yield
    skin = buffer(crown.wood.corners)
    wood = limbs(crown.wood.order)
    yield* paints
  }
  /** Its corners in some order of triangles. */
  const limbs = (order: Uint32Array): WebGLVertexArrayObject => {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, skin)
    for (const [i, n, at] of [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 2, 10]] as const) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, WOOD * 4, at * 4)
    }
    buffer(order, gl.ELEMENT_ARRAY_BUFFER)
    gl.bindVertexArray(null)
    return vao
  }
  const plainer: { vao: WebGLVertexArrayObject; stiff: number; all: number }[] = [], lists = spare(() => (plainer.length < GRAINS.length ? thinned(GRAINS[plainer.length]!) : null))
  /** What stands still of it first, as in the whole one, and each corner of that on its own surface; the thousands of twigs are only thinned. */
  function* thinned(grain: number): Generator<void> {
    const { corners, order, stiff } = crown!.wood, n = corners.length / WOOD, at = (i: number, a: number): number => corners[i * WOOD + a]!, ways = (i: number, a: number): number => corners[i * WOOD + 3 + a]!
    // (Honey hangs there in threads as thin as a finger, and he with his nose before it: with its corners laid together by a hand it was splinters on every weaker machine, 2027-01-02.)
    const wood_: number[] = [], honey: number[] = []
    for (let t = 0; t < stiff; t += 3) (grain < RUNS && at(order[t]!, 9) > 2.5 ? honey : wood_).push(order[t]!, order[t + 1]!, order[t + 2]!)
    const still = lean(n, at, wood_, grain, undefined, ways).lies
    yield
    const moves = lean(n, at, order.subarray(stiff), grain).lies, stands = still.length + honey.length, all = new Uint32Array(stands + moves.length)
    all.set(still)
    all.set(honey, still.length)
    all.set(moves, stands)
    plainer.push({ vao: limbs(all), stiff: stands, all: all.length })
  }
  /** Numbers `from` on, so many. */
  const run = ({ first, n }: Net, from: number, many: number, cost: Counted, list: WebGLBuffer | null): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, list)
    // Which way and how large; then limp comes after them in the list, and the shader wants it with the place.
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, SPRAY * 4, from * SPRAY * 4)
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, SPRAY * 4, (from * SPRAY + 4) * 4)
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, SPRAY * 4, (from * SPRAY + 8) * 4)
    gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, first * 4, many)
    cost.triangles += (n / 3) * many
    cost.calls++
  }
  return {
    load,
    /** The plainer nets of its wood, all of them. */
    *leaner(): Generator<void> { while (crown && plainer.length < GRAINS.length) yield* thinned(GRAINS[plainer.length]!) },
    follow(s: State): void { now = crown?.now(s) ?? null },
    /** All of it, once it has grown, for whoever works out the light that comes back from it (bounce/). */
    grown: (): Crown | null => crown,
    /** `begin` makes a program ready for this eye. */
    draw(what: For, begin: (p: Pass) => void, see: Planes, eye: V3, { plain, seen, leaner = 0, grain = [0, 0], holes = false }: Much, looks: boolean, cost: Counted, part?: Part, hides?: Hides | null): void {
      if (!crown || !leaves) return
      const p = programs(), few = leaner ? HALVED[what === 'look' ? 'look' : 'dark'][leaner]! : +(what === 'look' && seen < 1), told = (q: Pass): void => {
        begin(q)
        gl.uniform4f(q.at('give'), ...(now?.give ?? [0, 0, 0]), now?.shaken[3] ?? 0)
        gl.uniform4f(q.at('shaken'), now?.shaken[0] ?? 0, now?.shaken[1] ?? 0, now?.shaken[2] ?? 0, now?.shaken[4] ?? 0)
        gl.uniform1f(q.at('looks'), +looks)
        gl.uniform1f(q.at('grows'), FEWER[few]!)
      }
      // From far off all of it is there, only plainer; and in a shadow it is as plain as that from the start.
      if (what !== 'low') {
        const own = few > 1 ? fourth : cells, which = own.map(({ mid, r, more }, i): number => {
          if ((more && few) || (part && Math.floor((i * part.of) / own.length) !== part.i) || !sees(see, ...mid, r) || hides?.ball(...mid, r)) return -1
          if (what !== 'look') return 3
          const far = (Math.hypot(mid[0] - eye[0], mid[1] - eye[1], mid[2] - eye[2]) - r) / (leaner ? SOONER[leaner]! : plain)
          return UPTO.findIndex((to) => far < to)
        })
        gl.bindVertexArray(leaves)
        for (let step = 0; step < UPTO.length; step++) {
          if (!which.includes(step)) continue
          told(what === 'dark' ? p.dark : step ? p.plain : p.fine)
          for (let i = 0; i < own.length; i++) if (which[i] === step) {
            const { from } = own[i]!
            let n = own[i]!.n
            while (which[i + 1] === step) n += own[++i]!.n
            run(nets[step]!, from, n, cost, few > 1 ? fewest : list)
          }
        }
      }
      if (part && part.i) return
      // (Its finest leaves, and its foot in what the grass asks for, are there only for whoever stands under it.)
      if (forNobody(gl) && what !== 'dark') {
        told(what === 'low' ? p.low : p.fine)
        if (what === 'low') token(gl, wood)
        else {
          gl.bindVertexArray(leaves)
          run(nets[0]!, cells[0]!.from, 1, cost, list)
        }
      }
      const q = what === 'dark' ? p.darkWood : what === 'low' ? p.low : (holes ? Math.hypot(...([0, 1, 2] as const).map((a) => round[0]!.mid[a] - eye[a])) > round[0]!.r + THIN : seen > 0.5) ? p.wood : (holed ??= pass(gl, WOOD_VERTEX, WOOD_FRAGMENT, [...styled('alp'), 'HOLES']))
      const { mid, r } = round[what === 'look' ? 0 : 1]!
      if (!sees(see, ...mid, r) || hides?.ball(...mid, r)) return
      // Corners closer together than one can tell there are one, as everywhere (../lean.ts): from the other end of the alp it had been 104,000 triangles, as from below (2027-01-01).
      // (Its limbs reach far out over whoever comes near: on a weaker machine what counts is how far off the trunk is, on a good one how far off the nearest of them.)
      const may = leaner ? Math.max(what === 'look' ? 0 : DIMLY[leaner]!, grain[0], WOODEN[leaner]! * grain[1] * Math.max(0, Math.hypot(mid[0] - eye[0], mid[2] - eye[2]) - TRUNK)) : what === 'look' ? WHOLE * grain[1] * (Math.hypot(mid[0] - eye[0], mid[1] - eye[1], mid[2] - eye[2]) - r) : 0
      let net = -1
      while (net + 1 < GRAINS.length && GRAINS[net + 1]! <= may) net++
      if (net >= 0 && !plainer[net]) lists.later()
      while (net >= 0 && !plainer[net]) net--
      const { stiff, all } = plainer[net] ?? { stiff: crown.wood.stiff, all: crown.wood.order.length }, n = what === 'look' ? all : stiff
      told(q)
      if (what === 'look') {
        bindTexture(gl, SCALES, scales.picture())
        q.int('bark', SCALES)
      }
      gl.bindVertexArray(plainer[net]?.vao ?? wood)
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0)
      cost.triangles += n / 3
      cost.calls++
    },
    tries(): void {
      if (!grows.length) return
      programs()
      holed ??= pass(gl, WOOD_VERTEX, WOOD_FRAGMENT, [...styled('alp'), 'HOLES'])
    },
    dispose(): void {
      for (const b of buffers) gl.deleteBuffer(b)
      gl.deleteVertexArray(leaves)
      gl.deleteVertexArray(wood)
      for (const { vao } of plainer) gl.deleteVertexArray(vao)
      scales.dispose()
      for (const p of Object.values(made ?? {})) p.dispose()
      holed?.dispose()
    },
  }
}
