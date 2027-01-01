// What the film makes of the light on the alp, instead of the island's (film.ts): the curve of a print, which has room for a sun and for a hollow in the shade in one picture. It wants LIGHT (shade.ts) before it.
export const ALP_FILM = `
/** A foot, a short straight piece, and a very long shoulder: the crest of a cloud before the sun is still a cloud. */
vec3 printed(vec3 x){
  const float M=.2, L=.3, C=1.28;
  const float L0=(1.-M)*L, S0=M+L0, S1=M+L0, C2=1./(1.-S1);
  vec3 w0=1.-smoothstep(vec3(0.),vec3(M),x), w2=step(vec3(S0),x), w1=1.-w0-w2;
  vec3 foot_=M*pow(max(x/M,0.),vec3(C)), long_=1.-(1.-S1)*exp(-C2*(x-S0)*.82);
  return foot_*w0+x*w1+long_*w2;
}
vec3 developed(vec3 c, float night){
  // In the light of the moon an eye sees hardly any colour, and what it sees is blue.
  float dim_=bright(c);
  c=mix(c,dim_*vec3(.74,.93,1.32),.5*night*(1.-smoothstep(.04,.5,dim_)));
  // Very bright light runs out into white on every film, but by way of gold.
  float b=bright(c);
  c=mix(c,b*vec3(1.1,1.,.76),smoothstep(1.4,14.,b)*.7);
  float most=max(max(c.r,c.g),max(c.b,1e-4));
  c=mix(printed(c),c*(printed(vec3(most)).r/most),.5);
  float g=bright(c);
  // The shade a little towards blue, the light a little towards gold.
  c+=vec3(-.004,.0005,.011)*smoothstep(0.,.03,g)*(1.-smoothstep(.02,.3,g))+vec3(.012,.003,-.014)*smoothstep(.35,.95,g);
  c=max(mix(vec3(g),c,1.+.16*(1.-smoothstep(.45,.95,g))),0.);
  // What is green has hardly any blue in it, and under a white sun that burns on a film: a hillside of moss was a traffic light. All of it goes the same way, blade, moss, bean and crown: some blue comes in, more where it is dark and where it is very
  // bright, and less light; what is nearly yellow, the tips, keeps most of its own.
  float leaf_=alpHeap.w*smoothstep(0.,.3,1.-c.r/max(c.g,1e-4)), blue_=c.g*mix(.28,.17,smoothstep(0.,.14,c.g))+.12*c.g*smoothstep(.3,.7,c.g);
  c=mix(c,vec3(c.r,mix(c.g,c.r,.3),max(c.b,blue_)),leaf_);
  return dis(min(c,1.));
}
`
