export const CANDLE = `
const vec3 flameHue=vec3(1.,.435,.117);
// The light pools are disjoint. A soft source, as wide as the lantern and the ground it lights.
vec4 candleAt(vec3 p){
  for(int i=0;i<3;i++){
    vec4 a=alpCandles[i];
    if(a.w==0.) break;
    vec3 d=a.xyz-p;
    float r=dot(d,d);
    if(r<81.){
      float fall=(1.-smoothstep(12.,81.,r))*44./(8.+r);
      return vec4(d*inversesqrt(max(r,.01)),fall*a.w);
    }
  }
  return vec4(0.);
}
// Project the wheel and the head along the ray to the wick. The penumbra widens with distance.
float acrossFlame(vec3 p,vec3 to){
  vec3 q=foot.xyz+vec3(0.,1.08,0.)-p;
  float t=dot(q,to);
  vec3 v=q-t*to;
  float width=.14+.13*max(t,0.);
  float a=dot(v.xz,vec2(sin(tide.z),cos(tide.z)));
  float disc=dot(v,v)+1.8*a*a;
  float dark=(1.-smoothstep(.76-width,1.02+width,disc))*smoothstep(.04,.72,t);
  q.y+=1.92;
  t=dot(q,to);
  v=q-t*to;
  float head=(1.-smoothstep(.23-width,.56+width,dot(v,v)))*smoothstep(.1,.75,t);
  float behind=dot(foot.xyz-alpCandles[0].xyz,to);
  return 1.-.91*max(dark,head)*(1.-smoothstep(-1.,0.,behind));
}
vec3 candleOn(vec3 c,vec3 p,vec3 n,float thin){
  vec4 a=candleAt(p);
  if(a.w==0.) return vec3(0.);
  float l=dot(n,a.xyz);
  float side=.13+1.06*max(l,0.)+thin*(.22+.52*max(-l,0.));
  return c*flameHue*(a.w*side*acrossFlame(p,a.xyz));
}
`
