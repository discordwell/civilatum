// Red wax, the paper on it and the rime, in whatever light there is. None of it asks which cheese it lies on, what net that has or what is drawn on its label: a wheel says for each point what it is (the numbers at the head of
// `WAXED`) and asks these. draw/alp/wheel.ts is the one he rides, and kin.ts asks `redwax` for those on the shelves of the cellar.

/** It wants AIR and the numbers of the alp (`moonlight`) before it. */
export const REDWAX = `
/** So much light on red wax where no sun is: always the same red. The film puts a breath of blue into all that is dark, and the sky has more of it: there wax was aubergine (two art directors, 2027-01-02). \`least\`: what comes out of it again however little there is. */
vec3 redwax(float e,float least){ return sqrt(e*e+least*least)*vec3(1.,mix(.066,.05,moonlight),.042)+vec3(0.,.0012*(1.-moonlight),0.)/film.x; }
`

export const WAXED = `
${REDWAX}
uniform vec3 rimed;   // how much rime there is on it, 0 to 1; how far that has thawed to drops (worn.ts); and whether \`crusted\` says anything
uniform uvec4 crusted[4]; // place by place round it, in sixteen steps: in the first two what has packed there, in the others how wet the wax is (hero/snowed.ts)
// How much of this point is wax and how much the label; how much it is where the side goes over into the tread, 0 to 1; how much sun it has, and by night none; and what the tiles say here, small, middle and large.
float wax_, paper_=0., bend_=0., inSun_=1., blot_=.5;
vec4 mid_, tiny_;

/** Wax is the same red everywhere, and its label is paper. Both had been counted in the colour of their light: the wax was aubergine in the cellar and a boiled sweet by the moon, the paper amber there and gone here (two art directors, 2027-01-02).
 * Where no sun is the red keeps its hue, and neither of them is ever quite dark: what light there is has gone in and comes out again, most of it on the side it has come from. In the sun both are as the sun has them. */
vec3 waxen(vec3 lit,vec3 n,float open_){
  vec3 from=key;
  float to=.5+.3*dot(n,from)+.2*clamp(dot(P-pose[0][3].xyz,from)/max(length(pose[0][0].xyz),.01),-1.,1.);
  float least=mix(.22,.98,to*to)*(.4+.6*open_)/film.x, e=lit.r*mix(1.,.5,moonlight*(1.-colours_)), sunny=smoothstep(.14,.36,e*film.x)*mix(1.,inSun_,.7)*(1.-moonlight);
  vec3 red=mix(redwax(e,.236*least),mix(lit,e*vec3(1.,.046,.06),.68),sunny);
  vec3 hue=glow/max(glow.r,max(glow.g,glow.b)), dry=paint_*least*1.3*mix(vec3(1.),hue,.55)*(1.-.35*moonlight);
  // (And by day it is ivory, under a blue sky too.)
  vec3 page=mix(sqrt(lit*lit+dry*dry),lit,.8*inSun_)*mix(vec3(1.05,1.,.87),vec3(1.),moonlight);
  // (And the cheese is butter: pink in the evening, it had been meat.)
  vec3 curd=mix(lit,bright(lit)*vec3(1.42,.98,.42),.45+.3*(1.-inSun_));
  return mix(mix(curd,page,paper_),red,wax_);
}
/** What of the world stands in it. In the shade that is the sky, and as blue as that it lay over the red as a bloom lies on a plum. */
vec3 dulled(vec3 world_){
  return mix(world_,bright(world_)*mix(vec3(1.08,.91,.83),vec3(1.1,.5,.34),wax_*(1.-inSun_)),.74+.26*wax_*(1.-inSun_));
}
/** And what is left of a gloss there: broad, soft and as red as the wax, for the light has been in it. Without it wax in the cellar was matte plastic (a stranger, 2027-01-02). */
vec3 satin(vec3 n,vec3 towards){ return vec3(.12,.0125,.0105)/film.x*wax_*(1.-inSun_)*(1.-.65*moonlight)*pow(sat(dot(n,towards)),9.); }
/** The moon on it: one narrow line along the shoulder, where that looks towards it, and nothing of it on the label, which it had wiped out. How much of a point is that line. */
float moonline(vec3 n,vec3 V){
  float from=sat(dot(n,safe(V*.35+key+vec3(0.,.25,0.))));
  return moonlight*wax_*bend_*pow(from,5.)*(1.-.5*colours_)*(.72+.5*(mid_.b-.5));
}
/** Rime, only where it finds hold: in the dents, along the strip, round the label. Thick in the middle and thin at its rim. All over the wax in flecks of one size it had been salami (two art directors, 2027-01-02). How much of it is on a point, and how dark it is below its edge.
 * \`far_\`: from the middle of a side; \`side\`: from the middle of the tread. */
vec2 rimeAt(float far_,float side,float blot){
  float strip=exp(-sq((side-.092)/.02)), ring=exp(-sq((far_-.655)/.032))*step(.3,side), dent=smoothstep(.56,.74,.6*mid_.b+.4*blot);
  float holds=max(dent,max(.8*strip,.8*ring))+1.15*(mid_.b-.5)+.7*(blot-.5)+(.14+.31*ring)*(tiny_.b-.5)-mix(1.1,.12,rimed.x);
  return vec2(smoothstep(0.,.55,holds),smoothstep(-.14,0.,holds)*(1.-smoothstep(0.,.16,holds)))*wax_*smoothstep(0.,.12,rimed.x);
}
float stepOf(int row,int i){ return float((crusted[row*2+(i>>5)][(i>>3)&3]>>uint((i&7)*4))&15u)/15.; }
/** What those say \`a\` radians round from the tab: 0 how much has packed there, 1 how wet it is. */
float roundAt(int row,float a){ float u=a*10.18592, i=floor(u); return mix(stepOf(row,int(i)&63),stepOf(row,(int(i)+1)&63),u-i); }
/** Snow that has packed on the tread, as thin as his sole: along the strip, in the dents, and where there is much of it in soft plates, the red between them. How high it stands over the wax, in wheels; less than nothing: there is none. \`much\`: of that place round the wheel; \`soft\`: a tile without its fine grain. (With edges as fine as the tiles have them it was white paint that flakes.) */
float crustAt(float side,float much,float soft){
  float strip=exp(-sq((side-.082)/.04)), high=2.1*(soft-.5)+.16*(mid_.b-.5)+.34*strip*much-1.1*smoothstep(.34,.5,side)+mix(-1.1,.08,much);
  return .15*high;
}
/** And what it becomes: drops, that stand where it has lain. \`at\`: a place on the wax, in wheels; \`to\`: towards the light, the same way. */
vec3 dropped(vec3 lit,vec2 at,vec2 to,float sun,float px){
  float seen=rimed.y*wax_*(1.-smoothstep(.006,.022,px));
  if(seen<=0.) return lit;
  vec2 q=at*13., cell=floor(q), dice=fract(sin(vec2(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1))))*43758.5453);
  float large=.14+.26*dice.x*dice.y;
  vec2 o=(q-cell-.5-(dice-.5)*.4)/large;
  float l=length(o), there=(1.-smoothstep(.8,1.,l))*step(dice.x+.25*(tiny_.b-.5),.42*seen);
  // Dark towards the light and bright on the other side, for it is a lens; and the light itself stands in it.
  lit*=mix(1.,.72-.5*dot(o,to)*.9,there);
  return lit+(glow*(.15+.85*sun)+shade*.5)*there*(.9*spot((o-to*.45)*4.2)+.05*sat(-dot(o,to)));
}
`
