// The air between the eye and what stands on the alp, and the cloud that lies round its foot (`hazy` in shade.ts, which knows only how far off a point is and how high). It wants AIR, HEAVEN and \`blots\` before it.
export const MISTY = `
vec3 misty(vec3 c, float far, vec3 way, float y){
  vec2 at=eye.xz+way.xz*far;
  vec3 air=alpSky(normalize(vec3(way.x,max(way.y,0.)*.35+.02,way.z)));
  // Light that hangs in the air: next to nothing over a stone's throw, and more of it the farther one looks.
  float lost=1.-exp(-max(far-glowFrom.w*.25,0.)/shadeTo.w*(1.6-.6*smoothstep(20.,120.,y)));
  // In the early morning it lies in the hollows, thin.
  if(alpDeep.w>0.){
    float low_=blots(at/260.+time*.0009).r*.7+blots(at/83.-time*.0017).g*.3;
    lost+=(1.-lost)*alpDeep.w*.42*smoothstep(.42,.75,low_)*(1.-exp(-max(far-34.,0.)*.007))*exp(-max(y-24.,0.)*.02);
  }
  c=mix(c,air,clamp(lost,0.,.95));
  // And the sea of clouds: whatever is lower than its top is in it.
  float top_=ALP_SEA.x+5.+9.*sin((at.x+alpDrift.x)*.00131+1.3)*sin((at.y+alpDrift.y)*.00107+.4)+13.*(blots((at+alpDrift.xy)/310.).r-.5)+7.*(blots((at+alpDrift.xy)/71.+.3).g-.5);
  float into=top_-y;
  if(into>-6.){
    float through=max(into+4.,0.)/max(eye.y>top_?abs(way.y):1.,.12);
    if(eye.y<top_) through=far;
    float in_=1.-exp(-min(through,far)*.05-max(into,0.)*.16), up=clamp(1.-into*.07,0.,1.);
    float side=max(dot(way,discNight.xyz),0.);
    c=mix(c,mix(alpDeep.rgb,alpHollow.rgb,.35+.65*up)+alpCrest.rgb*(.1+.4*side*side)*up*up,clamp(in_,0.,1.));
  }
  return c;
}
`
