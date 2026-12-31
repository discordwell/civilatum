// The ground the meadow stands on, for draw/soil.ts: near by the dark between the blades, moss and last year's straw; further off the meadow itself, as a colour with a grain, for there it has no blades any more. The blades (blades.ts) have the same colours,
// so nobody sees where the ones end and the other begins.
import { BLOTS } from '../marks'

/** Asks for SOWN and COMMON before it. */
export const SWARD = `
/**
 * What lies there, as paint. \`own\`: what soil.ts would have painted; \`earth\`: what the path beside it is made of. Says how much of it is turf (mat_), and what grows there.
 */
vec3 sward(vec3 own, float id, vec3 earth, vec2 p, float far, float px, vec3 big, vec3 mid, out float mat_, out vec4 g){
  g=sown(p);
  mat_=0.;
  if(id!=1.&&id!=2.) return own;
  vec3 small=textureLod(marks,vec3(p/9.,${BLOTS}.),0.).rgb, fine=blots(p/1.9);
  float worn=smoothstep(-.9,.9,g.w+2.1*smoothstep(.42,.7,small.r*.6+mid.g*.4)+(small.g-.5)*2.4+(small.b-.5)*1.2);
  mat_=smoothstep(.12,.55,g.y*worn+(fine.g-.5)*.35*(1.-smoothstep(.02,.1,px)));
  if(id==1.) own=earth;
  // Between the blades: moss where it is damp, straw, the dark.
  vec3 deep=mix(vec3(.25,.24,.11),vec3(.2,.29,.09),smoothstep(.3,.62,g.z+(fine.r-.5)*.5));
  deep*=.72+.5*fine.b;
  // The meadow from afar: fresh and parched, and where it stands high the brown of its ears over it.
  float dry=smoothstep(.62,.2,g.z)*.5+(big.r-.5)*.7, high_=smoothstep(1.2,4.,g.x);
  vec3 low_=mix(vec3(.3,.45,.13),vec3(.45,.55,.18),clamp(.35+dry*.6+(mid.r-.5)*.5,0.,1.));
  vec3 tall_=mix(vec3(.34,.45,.16),vec3(.5,.5,.24),clamp(.4+dry*.5+(mid.b-.5)*.7,0.,1.));
  vec3 over=mix(low_,tall_,high_)*(.9+.24*(fine.r-.5)+.3*(small.b-.5));
  return mix(own,mix(deep,over,smoothstep(5.,38.,far)),mat_);
}
/** And in the light: from afar it is no floor but thousands of blades, that shine when the sun is behind them. */
vec3 swardLit(vec3 c, vec3 n, vec3 way, float sun, vec4 r, float far, vec4 g){
  float into=max(dot(way,key),0.), slip=slanted(-dot(way,n),3.), off=smoothstep(4.,34.,far);
  vec3 gone=pow(max(c,vec3(1e-4)),vec3(.72,.7,.95))*vec3(1.02,1.12,.5);
  vec3 lit=glow*sun*(c*(.3+.55*max(dot(n,key),0.))+gone*off*(.1+.5*into*into*into)*(.4+.6*slip));
  return lit+c*(shade*mix(.42,.95,off)*r.a+glow*.07*sun)+gone*shade*.12*off;
}
`
