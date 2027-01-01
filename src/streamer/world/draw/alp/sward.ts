// The ground the meadow stands on, for draw/soil.ts: near by the dark between the blades, moss and last year's straw; further off the meadow itself, as a colour with a grain, for there it has no blades any more. The blades (blades.ts) have the same colours,
// so nobody sees where the ones end and the other begins.
import { FLOWERS, type Flower } from '../../alp/flora/sown'
import { BLOTS } from '../marks'

/** What each is from afar: a fleck of its colour, as light. */
const FLECK: Readonly<Record<Flower, readonly [number, number, number]>> = {
  daisy: [0.86, 0.84, 0.76], clover: [0.66, 0.34, 0.46], dandelion: [0.86, 0.6, 0.06], clock: [0.7, 0.68, 0.6], buttercup: [0.86, 0.7, 0.06], bellflower: [0.44, 0.38, 0.74], yarrow: [0.8, 0.78, 0.7], plantain: [0.42, 0.34, 0.2],
  poppy: [0.8, 0.14, 0.05], cornflower: [0.24, 0.28, 0.74], sorrel: [0.6, 0.27, 0.15], aster: [0.52, 0.4, 0.74],
  gentian: [0.17, 0.286, 0.627], edelweiss: [0.78, 0.8, 0.72], campion: [0.72, 0.32, 0.48], houseleek: [0.4, 0.42, 0.26],
}
const flecks = (n: number): string => `mat4x3(${FLOWERS.slice(n * 4, n * 4 + 4).flatMap((f) => FLECK[f]).map((v) => v.toFixed(3)).join()})`

/** Asks for SOWN and COMMON before it. */
export const SWARD = `
/** What snow has lain on for half a year, and what a marmot has thrown out, is colder than the dust of a path, and dark from the wet. */
vec3 chilled(vec3 earth, vec4 g){ return mix(earth,vec3(.375,.325,.275),thawed(g)); }
/**
 * What lies there, as paint. \`own\`: what soil.ts would have painted; \`earth\`: what the path beside it is made of. Says how much of it is turf (mat_), and what grows there.
 */
vec3 sward(vec3 own, float id, vec3 earth, vec2 p, float far, float px, vec3 big, vec3 mid, out float mat_, out vec4 g){
  g=sown(p);
  mat_=0.;
  if(id!=1.&&id!=2.) return own;
  // Of the fine grain two sizes that never meet again, each turned another way: one alone came again every two metres, and from the hill the pasture was woven.
  vec3 small=textureLod(marks,vec3(p/9.,${BLOTS}.),0.).rgb, fine=mix(blots(mat2(.8,.6,-.6,.8)*p/2.3),blots(mat2(.45,-.89,.89,.45)*p/3.7+.3),.5), grit=blots(mat2(.94,.34,-.34,.94)*p/.83);
  fine=.5+(fine-.5)*1.4;
  float worn=smoothstep(-.9,.9,g.w+2.1*smoothstep(.42,.7,small.r*.6+mid.g*.4)+(small.g-.5)*2.4+(small.b-.5)*1.2);
  mat_=smoothstep(.12,.55,g.y*worn+(fine.g-.5)*.35*(1.-smoothstep(.02,.1,px)));
  if(id==1.) own=chilled(earth,g);
  // Between the blades: moss where it is damp, straw, the dark.
  vec3 deep=mix(vec3(.33,.3,.15),vec3(.26,.35,.12),smoothstep(.3,.62,g.z+(fine.r-.5)*.5));
  deep*=.5+.5*fine.b+.45*grit.g;
  // Under a stand lies what has fallen in it: pale, or it would be a black hole where he has pressed it down.
  deep=mix(deep,vec3(.5,.44,.25)*(.6+.8*fine.b)*(.7+.5*grit.b),.6*smoothstep(1.2,3.5,g.x));
  // The meadow from afar: fresh and parched, and where it stands high the brown of its ears over it.
  float dry=(1.-smoothstep(.2,.62,g.z))*.5+(big.r-.5)*.7, high_=smoothstep(1.2,4.,g.x);
  vec3 low_=mix(vec3(.3,.45,.13),vec3(.45,.55,.18),clamp(.35+dry*.6+(mid.r-.5)*.5,0.,1.));
  vec3 tall_=mix(vec3(.3,.46,.16),vec3(.5,.54,.22),clamp(.4+dry*.5+(mid.b-.5)*.7,0.,1.));
  vec3 over=mix(low_,tall_,high_)*(.88+.5*(fine.r-.5)+.36*(blots(mat2(.6,.8,-.8,.6)*p/27.).b-.5)+.7*(grit.b-.5)*(1.-smoothstep(.04,.2,px)));
  over*=.94+.3*gusts(p);
  // Where snow has lain it lies flat and brown, as it was in October.
  float old_=thawed(g);
  deep=mix(deep,vec3(.43,.37,.25)*(.5+.55*fine.b+.3*grit.g),old_*.8);
  over=mix(over,vec3(.47,.42,.26)*(.75+.5*fine.r),old_*.7);
  // Drifts of flowers keep their colour where no flower is drawn any more: as flecks, the smaller the farther off.
  if(far>18.){
    vec2 q=((p+lay.x)/lay.y+.5)/lay.z;
    vec4 a=textureLod(flora,vec3(q,1.),0.), b=textureLod(flora,vec3(q,2.),0.), c=textureLod(flora,vec3(q,3.),0.), d=textureLod(flora,vec3(q,4.),0.);
    vec3 sum=${flecks(0)}*a+${flecks(1)}*b+${flecks(2)}*c+${flecks(3)}*d;
    float much=dot(a+b+c+d,vec4(1.));
    // Each fleck no larger than a few heads, and where a pixel is as large as that the drift is a tint.
    float spot=blots(mat2(.71,-.7,.7,.71)*p/1.27+.4).g*.55+grit.r*.45, some=mix(smoothstep(.52,.66,spot),.3,smoothstep(.06,.26,px))*min(much*1.1,.72)*smoothstep(18.,60.,far);
    over=mix(over,sum/max(much,.01),some);
  }
  // Where the machine is weak there are fewer blades over it, and it is they from nearer on.
  float from=film.y>1.5?5.:film.y>.5?-9.:-26.;
  return mix(own,mix(deep,over,smoothstep(from,from+33.,far)),mat_);
}
/** And in the light: from afar it is no floor but thousands of blades, that shine when the sun is behind them. */
vec3 swardLit(vec3 c, vec3 n, vec3 way, float sun, vec4 r, float far, vec4 g){
  float into=max(dot(way,key),0.), slip=slanted(-dot(way,n),3.), off=smoothstep(4.,34.,far);
  vec3 gone=pow(max(c,vec3(1e-4)),vec3(.72,.7,.95))*vec3(1.02,1.12,.5);
  vec3 lit=glow*sun*(c*(.3+.55*max(dot(n,key),0.))+gone*off*(.1+.5*into*into*into)*(.4+.6*slip));
  return lit+c*(shade*mix(1.05,1.1,off)*r.a+glow*.07*sun)+gone*shade*.12*off;
}
`
