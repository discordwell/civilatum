// What the film makes of the light on the alp, instead of the island's (film.ts): the curve of a print, which has room for a sun and for a hollow in the shade in one picture. It wants LIGHT (shade.ts) before it.
/** What is green has next to no colour by the moon; `dim_` is how bright it is. It wants LIGHT and ALP before it. */
export const MOONLEAF = `
vec3 moonleaf(vec3 c, float dim_){
  float leaves=smoothstep(.01,.21,(c.g-max(c.r,c.b))/max(c.g,.01));
  // (As light as all the rest that stands in the moon it was frost: a blade drinks some of it.)
  return mix(c,dim_*vec3(.44,.63,.88),moonlight*leaves*(1.-smoothstep(.5,1.,dim_)));
}
`
export const ALP_FILM = `
${MOONLEAF}
/** A foot, a short straight piece, and a very long shoulder: the crest of a cloud before the sun is still a cloud. */
vec3 printed(vec3 x){
  const float M=.2, L=.3, C=1.28;
  const float L0=(1.-M)*L, S0=M+L0, S1=M+L0, C2=1./(1.-S1);
  vec3 w0=1.-smoothstep(vec3(0.),vec3(M),x), w2=step(vec3(S0),x), w1=1.-w0-w2;
  vec3 foot_=M*pow(max(x/M,0.),vec3(C)), long_=1.-(1.-S1)*exp(-C2*(x-S0)*.82);
  return foot_*w0+x*w1+long_*w2;
}
vec3 developed(vec3 c, float night){
  // What is as red as wax or a poppy: below it gets no blue for being in the shade, or it is aubergine there (two art directors, 2027-01-02).
  float red_=smoothstep(.72,.88,1.-max(c.g,c.b)/max(c.r,1e-4));
  // In the light of the moon an eye sees hardly any colour, and what it sees is blue.
  float dim_=bright(c);
  float blue=.5*night*(1.-smoothstep(.04,.5,dim_));
  c=mix(c,dim_*vec3(.74,.93,1.32),blue*(1.-moonlight));
  if(moonlight>0.){
    float dark=1.-smoothstep(.015,.24,dim_);
    c=moonleaf(c,dim_);
    c+=vec3(.003,.006,.014)*dark*moonlight;
  }
  // Very bright light runs out into white on every film, but by way of gold.
  float b=bright(c);
  // And what is brighter still, the sun itself, is white: it had been cream in the middle and paler round that.
  float burnt_=smoothstep(4.,24.,b);
  c=mix(c,b*mix(vec3(1.1,1.,.76),vec3(1.),burnt_),smoothstep(1.4,14.,b)*mix(.7,1.,burnt_));
  float most=max(max(c.r,c.g),max(c.b,1e-4));
  c=mix(printed(c),c*(printed(vec3(most)).r/most),.5);
  float g=bright(c);
  // The shade a little towards blue, the light a little towards gold.
  c+=vec3(-.004,.0005,.011)*smoothstep(0.,.03,g)*(1.-smoothstep(.02,.3,g))+vec3(.012,.003,-.014)*smoothstep(.35,.95,g);
  c=max(mix(vec3(g),c,1.+.16*(1.-smoothstep(.45,.95,g))),0.);
  // What is green has hardly any blue in it, and that burns on a film: a hillside of moss was a traffic light, and the median of all our greens was as full as paint (0.72 of 1; in the game beside ours 0.45: an art director, 2027-01-01).
  // No green is fuller than 0.55, at no hour: blade, moss, bean and crown get their blue from here, and the brighter it is the paler, as the tips are in the sun. What is yellow (he, a buttercup, straw) is none, nor what is blue: the sky had gone violet of it.
  float leaf_=smoothstep(-.1,.12,1.-c.r/max(c.g,1e-4))*(1.-smoothstep(.5,.9,c.b/max(c.g,1e-4))), blue_=c.g*(.15+.11*smoothstep(.12,.6,c.g));
  c=mix(c,vec3(mix(c.r,c.g,.22),mix(c.g,c.r,.16),max(c.b,blue_)),leaf_);
  // When the sun has gone the sky over the meadow is violet, and that is all the light it has: as green as at noon it had been lit from somewhere else (an art director, twice, 2027-01-01).
  // (And darker than he is by then: meadow, apple tree and firs are all of them green things in the last light. As blue as the sky they had been slate, and he stood in even grey-green: it is moss that an eye sees there. Two art directors, 2027-01-02.)
  c=mix(c,bright(c)*mix(vec3(.63,.8,.49),vec3(.58,.73,.82),moonlight),leaf_*.72*smoothstep(.02,.12,night)*(1.-.8*smoothstep(.3,.9,night)));
  // (Nor any less of it than that: in full sun the gold of the light had taken the last of its blue, and the cheese was orange on the bridge and crimson two turns on: an art director, 2027-01-02.)
  c.b=mix(c.b,clamp(c.b,.02*c.r,.048*c.r+.002),red_);
  return dis(min(c,1.));
}
`
