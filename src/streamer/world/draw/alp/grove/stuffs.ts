// What things in the wood of the alp are made of, for draw/surface.ts and for the wood's own painter: the bark of a spruce with what grows on it, moss, needles. All of it is lit here, in the wood's own light (light.ts).
import { ALP } from '../../../alp/stuff'
import { LONG, ROUND } from '../../../alp/places/wood/bark'
import { METRES, TILE } from './tiles'

/** The slot of the tiles, behind all others. */
export const WOODY = 18

/** It asks for COMMON before it, and for \`woody\`, the tiles. Only in a fragment. */
export const WOODEN = `
uniform sampler2DArray woody; // tiles.ts
vec4 tiled(vec2 p, float which, float metres){ return texture(woody,vec3(p/metres,which)); }
/** A side that is as flat as its triangle, with what its tile says: \`uv\` is how the tile lies on it. */
vec3 carved(vec3 n, vec3 p, vec2 uv, vec2 slope){
  vec3 px=dFdx(p), py=dFdy(p);
  vec2 ux=dFdx(uv), uy=dFdy(uv);
  vec3 a=cross(py,n), b=cross(n,px), T=a*ux.x+b*uy.x, B=a*ux.y+b*uy.y;
  float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-14));
  vec3 q=n+(T*slope.x+B*slope.y)*m;
  return q/max(length(q),1e-4);
}
/** The greens of moss: \`own\` is a number of the star it belongs to, \`high\` how far up in it, \`big\` where on the map one is. */
vec3 mossy(float own, float high, vec3 big){
  vec3 deep=vec3(.07,.12,.025), fresh=mix(vec3(.23,.36,.055),vec3(.43,.52,.10),smoothstep(.3,.75,big.g+.35*(own-.5)));
  // One kind is blue in its green, and one goes to gold.
  fresh=mix(fresh,vec3(.24,.37,.17),smoothstep(.56,.72,big.r));
  fresh=mix(fresh,vec3(.52,.49,.12),smoothstep(.66,.8,big.b)*.7);
  return mix(deep,fresh*(.78+.44*own),smoothstep(.1,.85,high));
}
/** Soft things in the light: it goes into them, and against it their tips burn. */
vec3 softlit(vec3 c, vec3 n, vec3 way, float sun, vec4 r, float soft){
  float l=dot(n,key), into=max(dot(way,key),0.), e=1.-max(dot(n,-way),0.);
  vec3 gone=pow(max(c,vec3(1e-4)),vec3(.75,.72,.95))*vec3(1.,1.1,.5);
  vec3 lit=glow*sun*(c*mix(max(l,0.),.5+.5*l,.45*soft)+gone*soft*(.10+.9*into*into*into)*(.35+.65*e));
  return lit+c*(dome(n)*r.a+r.rgb)+gone*soft*e*e*(shade*.22*r.a+r.rgb*.5);
}
/** Bark: \`p\` is where on the trunk, round it and along it in metres, \`moss\` how green it is there. */
vec3 sprucebark(vec3 P, vec3 n, vec2 p, float moss, vec3 way, float far, float px){
  vec3 big=blots(P.xz/5.3+P.y*.13), mid=blots(vec2(P.x+P.z,P.y)/2.1);
  vec4 t=tiled(p,${TILE.bark}.,${METRES.bark.toFixed(1)}), g=tiled(p*1.07+.3,${TILE.moss}.,${METRES.moss.toFixed(1)});
  float fine=1.-smoothstep(.02,.16,px);
  // Grey scales, brown where one has come off, dark between them.
  vec3 c=mix(vec3(.33,.225,.165),vec3(.49,.43,.385),smoothstep(.25,.72,t.b+.35*(t.a-.5)));
  c=mix(c,vec3(.47,.31,.215),smoothstep(.6,.95,t.a)*.6);
  c*=mix(.9,mix(.3,1.12,smoothstep(.02,.45,t.b)),fine)*(.84+.3*big.r);
  // Lichen, in pale rounds.
  float spots=smoothstep(.62,.7,mid.g*.7+t.a*.2+.12*big.b);
  c=mix(c,vec3(.53,.58,.48)*(.8+.4*t.b),spots*.55);
  float green=smoothstep(.36,.62,moss+(g.b-.45)*.55-(t.b-.4)*.3+(mid.r-.5)*.35);
  vec2 slope=mix((t.rg*2.-1.)*1.5,(g.rg*2.-1.)*1.2,green)*fine;
  vec3 m=carved(n,P,p,slope);
  float sun=sunbeam(P,n);
  vec4 r=about(P,n);
  float hole=mix(1.,smoothstep(0.,.4,t.b)*.75+.25,fine);
  vec3 lit=painted(lin(c),m,sun,vec4(r.rgb*hole,r.a*hole),.05);
  // What is smooth of it takes a little of the sky, seen from the side.
  float e=1.-max(dot(m,-way),0.);
  lit+=(shade*r.a+r.rgb)*.10*e*e*e*(1.-green);
  if(green>0.) lit=mix(lit,softlit(lin(mossy(g.a,g.b,big))*mix(.45,1.,smoothstep(.1,.5,g.b)),m,way,sun,r,1.),green);
  return lit;
}
`
/** In draw/surface.ts, before anything of the island's is asked. */
export const WOODSTUFF = `
bool wooden(out vec4 color){
  if(S!=${ALP.spruce}.) return false;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec3 lit=sprucebark(P,N/max(length(N),1e-5),vec2(C.r*${ROUND.toFixed(1)},C.g*${LONG.toFixed(2)}),C.b,way,far,sizes.z*far);
  color=vec4(packed(hazy(lit*besideHisFeet(P,1.)*underHim(P)+lamplight(vec3(.12,.1,.07),P,N),far,way,P.y)),SOLID);
  return true;
}
`
