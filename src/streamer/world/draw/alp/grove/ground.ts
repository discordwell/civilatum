// The floor of the wood (alp/places/wood/floor.ts): needles and moss, on a cloth that lies over the land and goes down under him.
import { AIR } from '../../light'
import { COMMON } from '../../shade'
import { WIND } from '../../wind'
import { EARTH_SHADE } from '../floor'
import { MOVED, SOWN } from '../glsl'
import { WOODEN } from './stuffs'
import { METRES, TILE } from './tiles'

export const GROUND_VERTEX = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec2 slope;
layout(location=2) in vec3 what; // moss, path, how high it lies over the land
uniform mat4 vp;
${COMMON}
${WIND}
${SOWN}
${MOVED}
out vec3 P, W;
out vec2 L;
out float flat_;
void main(){
  vec4 st=stirred(pos.xz);
  // Where he rolls it goes down, as far as the land and no farther, and comes up again behind him.
  flat_=clamp(st.z,0.,1.);
  // And where a cushion would hide him, or has the lens in it.
  flat_=max(flat_,max(sight(pos.xz).z,heart.w<.5?0.:1.-smoothstep(1.6,3.4,length(pos.xz-eye.xz))));
  P=pos;
  P.y-=max(clamp(st.z,0.,1.)*min(.10+.34*what.x,max(what.z-.035,0.)),flat_*max(what.z-.12,0.));
  L=slope*(1.-.6*flat_);
  W=what;
  gl_Position=vp*vec4(P,1.);
}`
export const GROUND_FRAGMENT = `
${AIR}
in vec3 P, W;
in vec2 L;
in float flat_;
out vec4 color;
${COMMON}
${WOODEN}
${EARTH_SHADE}
void main(){
  vec3 way=P-eye;
  float far=length(way), px;
  way/=max(far,.001);
  px=sizes.z*far/max(abs(way.y)*.7+.3,.2);
  vec3 n=normalize(vec3(-L.x,1.,-L.y)), big=blots(P.xz/19.), mid=blots(P.xz/4.3+.4);
  float fine=1.-smoothstep(.015,.12,px);
  // A hundred years of needles have become brown earth, and that lies as high as most of those that are still whole: so they are in it up to the middle, and only the last ones lie on top. Where one walks those too are trodden in.
  vec4 t=tiled(P.xz,${TILE.needles}.,${METRES.needles.toFixed(1)});
  // Where it ends it does not stop: its last needles lie singly on whatever is there.
  float hem_=clamp(W.z*9.,0.,1.);
  if(t.b<1.-1.25*hem_) discard;
  float press=W.y*.9, mould_=.5+.4*(mid.r-.5)+.36*(mid.b-.5)+.3*press-.5*(1.-hem_);
  vec2 ln=(t.rg*2.-1.);
  // (The same once more a needle's breadth nearer to the sun: whatever stands out there throws its shadow here.)
  float high_=t.b-mould_, near_=tiled(P.xz+normalize(key.xz+1e-4)*.035,${TILE.needles}.,${METRES.needles.toFixed(1)}).b-mould_;
  float whole_=smoothstep(-.02,.09,high_), under_=smoothstep(.06,.2,near_-max(high_,0.))*(1.-.6*press);
  // Moss, twice: turned and a little larger it stands between itself, now more of the one and now of the other, and nobody finds the same piece again.
  const mat2 TURN=mat2(.31,.95,-.95,.31);
  vec4 g=tiled(P.xz,${TILE.moss}.,${METRES.moss.toFixed(1)}), g2=tiled(TURN*P.xz*.77+.37,${TILE.moss}.,${METRES.moss.toFixed(1)});
  if(g2.b+(mid.r-.5)*.9>g.b) g=vec4(transpose(TURN)*(g2.rg*2.-1.)*.5+.5,g2.ba);
  // What it lies in: brown, with crumbs in it, here damp and there dry.
  vec3 earth_=mix(vec3(.4,.285,.2),vec3(.56,.42,.3),smoothstep(.3,.7,mid.g*.6+big.r*.4))*(1.+.7*(g.b-.45)*fine+.35*(t.b-.5)*fine);
  // The young ones are red, the old ones grey; and a few came down green in the last storm.
  vec3 c=mix(vec3(.36,.27,.2),vec3(.6,.37,.2),smoothstep(.15,.85,t.a+.4*(big.r-.5)));
  c=mix(c,vec3(.72,.53,.32),step(.88,t.a)*.8);
  c=mix(c,vec3(.33,.37,.12),step(.965,fract(t.a*7.3))*.8);
  // (From afar there are no needles any more, but there are still places where more of them lie.)
  whole_=mix(clamp(.45-1.5*(mould_-.55),0.,1.),whole_,fine);
  c=mix(earth_,c,whole_)*(1.-.5*under_*fine);
  // Where one walks it is trodden small, and pale with it.
  c=mix(c,vec3(.56,.43,.31)*(.8+.4*t.b),W.y*.6);
  float green=smoothstep(.38,.6,W.x+(g.b-.45)*.5*fine-(t.b-.5)*.2*fine+(mid.b-.5)*.4);
  vec2 slope=mix(ln*1.1*whole_*(1.-.5*press),(g.rg*2.-1.)*1.1,green)*fine;
  vec3 m=normalize(n+vec3(slope.x,0.,slope.y)*.9);
  float sun=sunbeam(P,n);
  vec4 r=about(P,n);
  float hole=mix(1.,.72+.28*whole_,fine);
  flamesAt(P);
  vec3 lit=softlit(lin(c),m,way,sun,vec4(earthLight(n,m,r,1.,3.3)*hole,0.),.25)+lin(c)*lastLight(P.xz,sun)*(.5+.5*hole);
  if(green>0.) lit=mix(lit,softlit(lin(mossy(g.a,g.b,big))*mix(.72,1.,green)*mix(1.,mix(.35,1.05,smoothstep(.1,.55,g.b)),fine),m,way,sun,r,1.),green);
  // Between the cushions it is dark.
  lit*=besideHisFeet(P,sun)*underHim(P);
  color=vec4(packed(hazy(lit+lamplight(lin(c),P,n),far,way,P.y)),SOLID);
}`
