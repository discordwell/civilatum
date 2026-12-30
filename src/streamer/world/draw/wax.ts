// The exposed flesh in roll/cheese is a plain pair of quads. Give it its own coordinates
// in the order Sink.quad writes them, so the small pits move with it, even when he leans.
export const CUT = `
#ifdef HERO
  if(S==0.&&length(C-vec3(1.,.67843,.1098))<.002){
    int j=(gl_VertexID-first)%6;
    S=2.;
    C=vec3(j==0||j==3||j==5?0.:.92,j==0||j==1||j==3?.485:-.485,2.);
  }
#endif`

// The dimples on the two faces and the running surface turn with the cheese.
export const CHEESE = `
vec3 hole(vec3 c, vec2 p, float r) {
  float edge=length(p);
  if(edge>r+.026) return c;
  float d=length(p+vec2(.36,-.42)*r);
  vec3 pit=mix(vec3(.43,.155,.012),vec3(1.,.64,.042),smoothstep(.42,1.68,d/r));
  float band=smoothstep(r*.9,r*1.03,d);
  pit=mix(pit,vec3(.78,.31,.026),band*.53);
  vec3 rim=mix(c,vec3(1.,.964,.54),smoothstep(.01,.55,(p.x-p.y)/r));
  return mix(pit,mix(rim,c,smoothstep(r,r+.025,edge)),smoothstep(r-.008,r+.006,edge));
}
vec3 cheddar(vec3 face) {
  vec2 p=face.xy;
  if(face.z>1.5){
    vec3 cut=mix(vec3(.86,.51,.07),vec3(.99,.727,.08),smoothstep(.0,.79,p.x));
    cut=hole(cut,p-vec2(.21,.23),.073);
    cut=hole(cut,p-vec2(.495,-.12),.14);
    cut=hole(cut,p-vec2(.642,.223),.045);
    return hole(cut,p-vec2(.81,-.35),.069);
  }
  vec3 c=mix(vec3(1.,.878,.16),vec3(1.,.672,.04),smoothstep(.24,.93,length(p))*.7);
  c=hole(c,p-vec2(-.49,.34),.196);
  c=hole(c,p-vec2(.115,.615),.126);
  c=hole(c,p-vec2(.20,.085),.205);
  c=hole(c,p-vec2(.631,.29),.089);
  c=hole(c,p-vec2(.492,-.37),.149);
  c=hole(c,p-vec2(-.281,-.064),.078);
  c=hole(c,p-vec2(-.53,-.37),.139);
  c=hole(c,p-vec2(-.119,.362),.047);
  c=hole(c,p-vec2(.348,-.608),.046);
  return c;
}`

