// Red wax and the paper on it, in whatever light there is. None of it asks which cheese it lies on, what net that has or what is drawn on its label: a wheel says for each point what it is (the numbers at the head of
// `WAXED`) and asks these. draw/alp/wheel.ts is the one he rides, and kin.ts asks `redwax` for those on the shelves of the cellar.

/** It wants AIR before it. */
export const REDWAX = `
/** So much light on red wax where no sun is: always the same red. The film puts a breath of blue into all that is dark, and the sky has more of it: there wax was aubergine (two art directors, 2027-01-02). \`least\`: what comes out of it again however little there is. */
vec3 redwax(float e,float least){ return sqrt(e*e+least*least)*vec3(1.,.066,.042)+vec3(0.,.0012,0.)/film.x; }
`

export const WAXED = `
${REDWAX}
// How much of this point is wax and how much the label; how much it is where the side goes over into the tread, 0 to 1; how much sun it has; and what the tiles say here, small, middle and large.
float wax_, paper_=0., bend_=0., inSun_=1., blot_=.5;
vec4 mid_, tiny_;

/** Wax is the same red everywhere, and its label is paper. Both had been counted in the colour of their light: the wax was aubergine in the cellar and a boiled sweet by the moon, the paper amber there and gone here (two art directors, 2027-01-02).
 * Where no sun is the red keeps its hue, and neither of them is ever quite dark: what light there is has gone in and comes out again, most of it on the side it has come from. In the sun both are as the sun has them. */
vec3 waxen(vec3 lit,vec3 n,float open_){
  vec3 from=key;
  float to=.5+.3*dot(n,from)+.2*clamp(dot(P-pose[0][3].xyz,from)/max(length(pose[0][0].xyz),.01),-1.,1.);
  float least=mix(.22,.98,to*to)*(.4+.6*open_)/film.x, e=lit.r*mix(1.,.62,moonlight*(1.-colours_)), sunny=smoothstep(.14,.36,e*film.x)*mix(1.,inSun_,.7)*(1.-moonlight);
  vec3 red=mix(redwax(e,.236*least),mix(lit,e*vec3(1.,.046,.06),.68),sunny);
  vec3 hue=glow/max(glow.r,max(glow.g,glow.b)), dry=paint_*least*mix(vec3(1.),hue,.55)*(1.-.35*moonlight);
  // (And by day it is ivory, under a blue sky too.)
  vec3 page=mix(sqrt(lit*lit+dry*dry),lit,.8*inSun_*(1.-moonlight))*mix(vec3(1.05,1.,.87),vec3(1.),moonlight);
  return mix(mix(lit,page,paper_),red,wax_);
}
/** What of the world stands in it. In the shade that is the sky, and as blue as that it lay over the red as a bloom lies on a plum. */
vec3 dulled(vec3 world_){
  return mix(world_,bright(world_)*mix(vec3(1.08,.91,.83),vec3(1.1,.5,.34),wax_*(1.-inSun_)),.74+.26*wax_*(1.-inSun_));
}
/** The moon on it: one narrow line along the shoulder, where that looks towards it, and nothing of it on the label, which it had wiped out. How much of a point is that line. */
float moonline(vec3 n,vec3 V){
  float from=sat(dot(n,safe(V*.35+key+vec3(0.,.25,0.))));
  return moonlight*wax_*bend_*pow(from,5.)*(1.-.5*colours_)*(.72+.5*(mid_.b-.5));
}
`
