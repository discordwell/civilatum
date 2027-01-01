// The floor of the wood (alp/places/wood/floor.ts): needles and moss, on a cloth that lies over the land and goes down under him.
import { AIR } from '../../light'
import { COMMON } from '../../shade'
import { WIND } from '../../wind'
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
void main(){
  vec3 way=P-eye;
  float far=length(way), px;
  way/=max(far,.001);
  px=sizes.z*far/max(abs(way.y)*.7+.3,.2);
  vec3 n=normalize(vec3(-L.x,1.,-L.y)), big=blots(P.xz/19.), mid=blots(P.xz/4.3+.4);
  float fine=1.-smoothstep(.015,.12,px);
  // Needles twice, turned against each other: so nobody sees where the tile begins anew.
  vec2 q=P.xz, q2=mat2(.8,.6,-.6,.8)*P.xz*.83+.37;
  vec4 a=tiled(q,${TILE.needles}.,${METRES.needles.toFixed(1)}), b=tiled(q2,${TILE.needles}.,${METRES.needles.toFixed(1)});
  float over=step(b.b+.25*(mid.r-.5),a.b);
  vec4 t=mix(b,a,over);
  vec2 ln=(t.rg*2.-1.);
  if(over<.5) ln=ln*mat2(.8,.6,-.6,.8);
  vec4 g=tiled(P.xz,${TILE.moss}.,${METRES.moss.toFixed(1)});
  // The young ones are red, the old ones grey; and a few came down green in the last storm.
  vec3 c=mix(vec3(.30,.205,.15),vec3(.545,.315,.17),smoothstep(.15,.85,t.a+.4*(big.r-.5)));
  c=mix(c,vec3(.66,.47,.27),step(.9,t.a)*.8);
  c=mix(c,vec3(.33,.37,.12),step(.965,fract(t.a*7.3))*.8);
  c*=mix(.86,mix(.22,1.16,smoothstep(.05,.8,t.b)),fine)*(.86+.28*mid.g);
  // Where one walks it is dark, and trodden small.
  c=mix(c,vec3(.27,.19,.14)*(.7+.6*t.b),W.y*.55);
  float green=smoothstep(.38,.6,W.x+(g.b-.45)*.5*fine-(t.b-.5)*.2*fine+(mid.b-.5)*.4);
  vec2 slope=mix(ln*1.25,(g.rg*2.-1.)*1.1,green)*fine;
  vec3 m=normalize(n+vec3(slope.x,0.,slope.y)*.9);
  float sun=sunbeam(P,n);
  vec4 r=about(P,n);
  float hole=mix(1.,.3+.7*smoothstep(.05,.7,t.b),fine);
  vec3 lit=softlit(lin(c),m,way,sun,vec4(r.rgb*hole,r.a*hole),.25);
  if(green>0.) lit=mix(lit,softlit(lin(mossy(g.a,g.b,big))*mix(1.,mix(.35,1.05,smoothstep(.1,.55,g.b)),fine),m,way,sun,r,1.),green);
  // Between the cushions it is dark.
  lit*=besideHisFeet(P,sun)*underHim(P);
  color=vec4(packed(hazy(lit+lamplight(lin(c),P,n),far,way,P.y)),SOLID);
}`
