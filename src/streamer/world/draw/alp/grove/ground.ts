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
layout(location=2) in vec4 what; // moss, path, how high it lies over the land; how much is swept together there
uniform mat4 vp;
${COMMON}
${WIND}
${SOWN}
${MOVED}
out vec3 P, W;
out vec2 L;
out float heap_;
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
  W=what.xyz;
  heap_=what.w;
  gl_Position=vp*vec4(P,1.);
}`
export const GROUND_FRAGMENT = `
${AIR}
in vec3 P, W;
in vec2 L;
in float heap_;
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
  float fine=1.-smoothstep(.015,.12,px), thin_=1.-smoothstep(.007,.03,px);
  // Needles, twice, turned and not as large: whichever lies higher is the one that is seen, and nobody finds the same piece again.
  const mat2 ASKEW=mat2(.53,.848,-.848,.53);
  vec2 sunward_=normalize(key.xz+1e-4)*.021;
  vec4 t=tiled(P.xz,${TILE.litter}.,${METRES.litter.toFixed(1)}), t2=tiled(ASKEW*P.xz*1.13+.41,${TILE.litter}.,${METRES.litter.toFixed(1)});
  float above_=max(tiled(P.xz+sunward_,${TILE.litter}.,${METRES.litter.toFixed(1)}).b,tiled(ASKEW*(P.xz+sunward_)*1.13+.41,${TILE.litter}.,${METRES.litter.toFixed(1)}).b);
  if(t2.b>t.b) t=vec4(transpose(ASKEW)*(t2.rg*2.-1.)*.5+.5,t2.ba);
  // Under the thick of a drift they have gone to a dark felt, that frays where it ends.
  float felt_=0.;
  // Where it ends it does not stop: its last needles lie singly on whatever is there.
  float hem_=clamp(W.z*9.,0.,1.);
  // Rain and feet have swept them together (an art director, 2027-01-02: everywhere as many of them, and all of them the same): a third of the ground is bare earth with one here and there, a third has a thin cover, and on a third they lie thick, above all against whatever they could not get past.
  vec3 near2_=blots(P.xz/2.1+.7);
  float drift_=.5*mid.r+.3*big.b+.2*mid.g+.14*(near2_.b-.5)+.3*heap_-.07*W.y*(1.-heap_), swept_=smoothstep(.36,.7,drift_)*smoothstep(0.,.35,hem_);
  felt_=smoothstep(.66,.8,swept_+.5*(near2_.b-.5)+.5*(blots(P.zx/.67).b-.5));
  // How high one has to lie to be seen: all of them in a drift, on bare earth only the last that fell.
  float mould_=mix(.93,.05,swept_);
  // (And on a path one sees the earth of that wherever none lies, with its cracks, in a drift too: so it ends needle by needle. Laid out with an earth of its own it was a patch of old paint. From afar it is ragged instead.)
  if(hem_<.98&&(t.b<1.-2.6*hem_||(thin_>.4?max(t.b,above_)<mould_-.01&&felt_<.5:swept_<.12+.5*near2_.b+.42*blots(P.zx/.67).b))) discard;
  float press=W.y*.9;
  vec2 ln=(t.rg*2.-1.);
  float high_=t.b-mould_, whole_=smoothstep(-.015,.02,high_), under_=smoothstep(.05,.16,above_-max(t.b,mould_))*smoothstep(-.02,.02,above_-mould_);
  // Moss, twice: turned and a little larger it stands between itself, now more of the one and now of the other, and nobody finds the same piece again.
  const mat2 TURN=mat2(.31,.95,-.95,.31);
  vec4 g=tiled(P.xz,${TILE.moss}.,${METRES.moss.toFixed(1)}), g2=tiled(TURN*P.xz*.77+.37,${TILE.moss}.,${METRES.moss.toFixed(1)});
  if(g2.b+(mid.r-.5)*.9>g.b) g=vec4(transpose(TURN)*(g2.rg*2.-1.)*.5+.5,g2.ba);
  // What it lies in: brown, with crumbs in it, here damp and there dry.
  vec3 earth_=mix(vec3(.36,.25,.175),vec3(.5,.37,.26),smoothstep(.3,.7,mid.g*.6+big.r*.4))*(1.+(.7*(g.b-.45)+.5*(g2.a-.5))*fine);
  // Those that fell last are light and lie on top; what is under them goes to grey and then to earth; and a few came down green in the last storm.
  float late_=smoothstep(.35,.95,t.b);
  vec3 c=mix(mix(vec3(.27,.195,.145),vec3(.4,.28,.195),t.a),mix(mix(vec3(.4,.25,.165),vec3(.47,.375,.285),step(.6,fract(t.a*5.3))),vec3(.62,.43,.28),t.a*t.a),late_);
  c=mix(c,vec3(.7,.53,.34),step(.95,t.a)*late_*.7);
  c=mix(c,vec3(.36,.37,.17),step(.968,fract(t.a*7.3))*.8);
  // (From afar there are no needles any more, but there are still places where more of them lie.)
  whole_=mix(.86*(1.-smoothstep(.35,.95,mould_))+.03,whole_,thin_);
  c=mix(vec3(.35,.232,.152)*(.84+.36*near2_.b),c,thin_);
  // In a drift one looks down between them into the dark.
  c=mix(mix(earth_*mix(1.,.62,swept_),vec3(.2,.122,.078)*(.8+.5*near2_.b),felt_),c,whole_)*(1.-.7*under_*thin_);
  // Where one walks the earth is trodden small, and pale with it.
  c=mix(c,vec3(.56,.43,.31)*(1.+.5*(g.b-.45)*fine),W.y*.6*(1.-.85*whole_)*(1.-swept_));
  float green=smoothstep(.38,.6,W.x+(g.b-.45)*.5*fine-(t.b-.5)*.2*fine+(mid.b-.5)*.4);
  vec2 slope=mix(ln*1.1*whole_*(1.-.3*press)*thin_,(g.rg*2.-1.)*1.1,green)*fine;
  vec3 m=normalize(n+vec3(slope.x,0.,slope.y)*.9);
  float sun=sunbeam(P,n);
  vec4 r=about(P,n);
  float hole=mix(1.,.72+.28*whole_,fine);
  flamesAt(P);
  vec3 lit=softlit(lin(c),m,way,sun,vec4(earthLight(n,m,r,1.,3.3)*hole,0.),.1)+lin(c)*lastLight(P.xz,sun)*(.5+.5*hole);
  if(green>0.) lit=mix(lit,softlit(lin(mossy(g.a,g.b,big))*mix(.72,1.,green)*mix(1.,mix(.35,1.05,smoothstep(.1,.55,g.b)),fine),m,way,sun,r,1.),green);
  // Between the cushions it is dark.
  lit*=besideHisFeet(P,sun)*underHim(P);
  color=vec4(packed(hazy(lit+lamplight(lin(c),P,n),far,way,P.y)),SOLID);
}`
