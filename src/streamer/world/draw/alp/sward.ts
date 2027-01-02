// The ground the meadow stands on, for draw/soil.ts: near by the dark between the blades, moss and last year's straw; further off the meadow itself, as a colour with a grain, for there it has no blades any more. The blades (blades.ts) have the same colours,
// so nobody sees where the ones end and the other begins.
import { BLOTS } from '../marks'
import { TUFTS } from './glsl'

/** Asks for SOWN, PATCHES and COMMON before it. */
export const SWARD = `
/** What looks through between the tufts (an art director, 2027-01-01: "earth #6B5A3C may show, never green paint"). */
const vec3 LOAM=vec3(.42,.355,.235);
/** What snow has lain on for half a year, and what a marmot has thrown out, is colder than the dust of a path, and dark from the wet. */
vec3 chilled(vec3 earth, vec4 g){ return mix(earth,vec3(.315,.26,.212),thawed(g)); }
float lush_=0., stand_=0., gust_=0.; // how much grows there, 0 on a path, 1 in the turf; and how much of it is high grass
/**
 * What lies there, as paint. \`own\`: what soil.ts would have painted; \`earth\`: what the path beside it is made of. Says how much of it is turf (mat_), and what grows there.
 */
vec3 sward(vec3 own, float id, vec3 earth, vec2 p, float far, float px, vec3 big, vec3 mid, out float mat_, out vec4 g){
  g=sown(p);
  mat_=0.;
  if(id!=1.&&id!=2.) return own;
  if(id==1.) own=chilled(earth,g);
  // In the middle of a path nothing grows, and nobody has to ask what.
  if(g.y<.004) return own;
  // Of the fine grain two sizes that never meet again, each turned another way: one alone came again every two metres, and from the hill the pasture was woven.
  vec3 small=textureLod(marks,vec3(p/9.,${BLOTS}.),0.).rgb, fine=mix(blots(mat2(.8,.6,-.6,.8)*p/2.3),blots(mat2(.45,-.89,.89,.45)*p/3.7+.3),.5), grit=blots(mat2(.94,.34,-.34,.94)*p/.83);
  fine=.5+(fine-.5)*1.4;
  float hem_=g.w+2.1*smoothstep(.42,.7,small.r*.6+mid.g*.4)+(small.g-.5)*2.4+(small.b-.5)*1.2;
  float worn=smoothstep(-.9,.9,hem_);
  lush_=g.y*worn;
  mat_=smoothstep(.12,.55,lush_+(fine.g-.5)*.35*(1.-smoothstep(.02,.1,px)));
  stand_=smoothstep(1.2,2.4,g.x);
  float tuft=mix(tufty(p),.7,stand_), wide_=1.-smoothstep(.25,.9,px);
  // Right before the lens the gaps between the tufts are the earth of a path, with its crumbs and cracks and what lies on them (floor.ts, land.ts): painted here they were a brown smear.
  // And so is the floor under high grass, where he rides on it: painted it was a blur right under his wheel (two art directors, 2027-01-01). What lies on it has a body (fallen.ts).
  float gap_=film.y>1.5?mix(smoothstep(-.02,.24,tuft+(fine.g-.5)*.3),1.,smoothstep(12.,30.,far)):1.;
  // Nor is there moss under the last tufts before a path, or where the snow has only just gone: as a green smear it crept out between them.
  if(film.y>.5) gap_*=mix(smoothstep(.3,1.5,hem_)*(1.-stand_)*(1.-.85*thawed(g)),1.,smoothstep(9.,24.,far));
  mat_*=gap_; lush_*=gap_;
  // Between the blades: moss where it is damp, straw, the dark.
  vec3 deep=mix(vec3(.33,.3,.15),vec3(.26,.35,.12),smoothstep(.3,.62,g.z+(fine.r-.5)*.5));
  // And where it stands low, between its tufts, the earth.
  deep=mix(deep,LOAM,.7*(1.-smoothstep(.06,.42,tuft)));
  deep*=.5+.5*fine.b+.45*grit.g;
  // Under a stand lies what has fallen in it: pale, or it would be a black hole where he has pressed it down.
  deep=mix(deep,vec3(.5,.44,.25)*(.6+.8*fine.b)*(.7+.5*grit.b),.6*smoothstep(1.2,3.5,g.x));
  // The meadow from afar: fresh and parched, and where it stands high the brown of its ears over it.
  float dry=(1.-smoothstep(.2,.62,g.z))*.5+(big.r-.5)*.7, high_=smoothstep(1.2,4.,g.x);
  vec3 low_=mix(vec3(.325,.46,.14),vec3(.415,.525,.17),clamp(.35+dry*.6+(mid.r-.5)*.5,0.,1.));
  vec3 tall_=mix(vec3(.33,.47,.165),vec3(.455,.52,.205),clamp(.4+dry*.5+(mid.b-.5)*.7,0.,1.));
  vec3 over=mix(low_,tall_,high_)*(.88+.5*(fine.r-.5)+.36*(blots(mat2(.6,.8,-.8,.6)*p/27.).b-.5)+.7*(grit.b-.5)*(1.-smoothstep(.04,.2,px)));
  // (Where few blades stand on it the ground is what one sees, and light tufts on dark were camouflage.)
  // Nor is it seen from far: there it is a breath lighter and darker, and from the roof the pasture had been army cloth (a stranger, 2027-01-01).
  float calm_=film.y>1.5?smoothstep(75.,145.,far):1.;
  over*=mix(.8,mix(mix(.42,1.05,smoothstep(.08,.72,tuft)),mix(.7,.88,tuft),calm_),wide_);
  gust_=gusts(p);
  over*=.94+.3*gust_;
  // Where snow has lain it lies flat and brown, as it was in October.
  float old_=thawed(g);
  deep=mix(deep,vec3(.43,.37,.25)*(.5+.55*fine.b+.3*grit.g),old_*.8);
  over=mix(over,vec3(.47,.42,.26)*(.75+.5*fine.r),old_*.7);
  // Where the machine is weak there are fewer blades over it, and it is they from nearer on.
  // At the best picture they stand so close, as far as there are any (meadow.ts, TURF), that the ground is what one sees between them: as bright as they are it was a carpet, and no blade before it was to be seen.
  float from=film.y>.5?-9.:-26., much=smoothstep(from,from+33.,far);
  if(film.y>1.5){
    // (From farther off one sees less of what lies there and more of the feet of them all: a deep green, and earth only where they stand lowest.)
    deep=mix(deep,mix(LOAM*(.6+.5*grit.g),over*.78,smoothstep(.04,.27,tuft)),smoothstep(9.,34.,far));
    much=smoothstep(${Math.round(TUFTS * 0.33)}.,${TUFTS}.,far);
  }
  vec3 c=mix(deep,over,much);
  // With fewer blades the ground has to be what the thick grass is taken together: at the same spots it was 0.6 times as light, a green sheet with single blades stuck in it (measured at the weakest level, 2027-01-01). Painted on it are strokes as long as a blade, two ways across each other.
  if(film.y<1.5){
    float near_=(1.-smoothstep(40.,140.,far))*(1.-old_);
    // (Right before the lens they are fine and faint, or they are scribble; from a few wheels on they may be broader.)
    float fine_=blots(vec2(p.x*.5-p.y*.87,p.y*.5+p.x*.87)*vec2(2.9,.44)+.4).b, broad_=blots(vec2(p.x*.9+p.y*.44,p.y*.9-p.x*.44)*vec2(1.15,.17)).g;
    float stroke_=mix(.8+.4*smoothstep(.25,.75,fine_),.7+.6*smoothstep(.25,.75,broad_),smoothstep(5.,18.,far));
    c*=mix(vec3(1.),(film.y>.5?vec3(1.42,1.34,1.4):vec3(1.44,1.35,1.39))*stroke_,near_);
  }
  // On the weakest machines the floor of a stand is earth at least by its colour: nothing lies on it there, and as bare turf it was a carpet.
  if(film.y<=.5) c=mix(c,LOAM*(.45+.55*fine.b+.45*grit.g),stand_*(1.-smoothstep(9.,20.,far)));
  // A field keeps something of its colour where no flower of it is drawn any more (from a hundred and twenty metres on): in flecks, as far as there is a grain to be seen. The blades over it have it on their tips (blades.ts).
  vec4 field_=fielded(p);
  float full=field_.a*smoothstep(45.,150.,far);
  c=mix(c,field_.rgb*(.86+.4*fine.g),full*mix(smoothstep(.3,.8,grit.g*.55+fine.r*.45+.1*full),.5,smoothstep(.05,.3,px)));
  return mix(own,c,mat_);
}
/** And in the light: from afar it is no floor but thousands of blades, that shine when the sun is behind them. */
vec3 swardLit(vec3 c, vec3 n, vec3 way, float sun, vec4 r, float far, vec4 g, vec2 p){
  // The tufts stand in each other's light: near by one looks down between them, from afar at what of them is uppermost.
  float high=min(g.x,1.05), low_=1.-smoothstep(1.2,2.4,g.x);
  c=moonseen(c,MOON_TAKES);
  if(film.y>1.5&&low_>0.&&far<160.) sun*=mix(1.,between_(p,mix(.04,rises(tufty(p))*high,smoothstep(65.,140.,far)),high),low_*(1.-smoothstep(85.,160.,far)));
  // And in the same patches of light as what grows on it, and the same quiet behind him.
  float side_, calm=quiet(eye+way*far,side_);
  sun*=mix(patchy(patched(p,gust_,far)),.5,calm);
  float into=max(dot(way,key),0.), slip=slanted(-dot(way,n),3.), off=smoothstep(4.,34.,far);
  vec3 gone=pow(max(c,vec3(1e-4)),vec3(.72,.7,.95))*vec3(1.02,1.12,.5);
  vec3 lit=glow*sun*(c*(.3+.55*max(dot(n,key),0.))+gone*off*(.1+.5*into*into*into)*(.4+.6*slip));
  // Sky that has been through other blades first (as in leafed, blades.ts).
  vec3 sky=shade*vec3(1.2,1.,.6);
  return lit+c*(sky*mix(1.05,1.1,off)*r.a+glow*.07*sun)+gone*sky*.12*off;
}
`
