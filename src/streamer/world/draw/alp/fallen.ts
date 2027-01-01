// What lies on the earth under high grass, and where snow has lain: single dead blades, criss-cross, each with a shadow of its own. Nobody keeps a list of them: each comes from its place on the map alone, as the blades that stand (blades.ts), which have the same light.
// (As paint it had been brush strokes on the ground, and under him a blur: two art directors, 2027-01-01.)
import { PLACED } from './blades'

/** With CASTS the same blades once more, as the shadow each throws: laid on the ground where the sun puts it, and a little broader, for it is soft. */
export const FALLEN_VERTEX = `
layout(location=0) in vec4 blade; // from side to side, along, which one of its handful, 0
uniform vec4 shape;   // how broad, how long, how many of them there are, how far they lie round their middle
${PLACED}
#ifdef CASTS
out vec3 K_a;         // from side to side, along, how dark
void none(){ gl_Position=vec4(2.,2.,2.,1.); K_a=vec3(0.); }
#else
out vec4 P_u, N_v, S_s, C_a;
flat out vec2 own_;
void none(){ gl_Position=vec4(2.,2.,2.,1.); P_u=N_v=S_s=C_a=vec4(0.); own_=vec2(0.); }
#endif
void main(){
  vec2 cell=corner+vec2(gl_InstanceID%across,gl_InstanceID/across);
  vec4 r=roll(cell+ring.w*91.), k=roll(cell*1.7+blade.z*13.+ring.w*37.), e=roll(cell*2.3+blade.z*29.+ring.w*17.);
  vec2 at=(cell+.5+(r.xy-.5)*.96)*ring.x+(k.xy-.5)*shape.w;
  float d=length(at-eye.xz), size=ringed(d,r.z);
  if(size<.02||max(abs(at.x),abs(at.y))>lay.x-4.) { none(); return; }
  vec4 g=sown(at);
  // Under a stand lies what has fallen in it (not at its rim, where turf stands through it and leaves dashes of it), and where the snow has just gone what stood there in October.
  if(k.z>shape.z*max(smoothstep(2.,3.4,g.x),.8*thawed(g))*smoothstep(.1,.5,g.y)) { none(); return; }
  float y=ground(at);
  if(room(at,y)<.35) { none(); return; }
  float long_=mix(1.1,3.1,k.w*k.w)*mix(.36,1.,smoothstep(1.,3.,g.x))*shape.y*size, broad=mix(.035,.1,e.x)*mix(.6,1.,smoothstep(1.,3.,g.x))*shape.x, turn=e.y*6.283, up=blade.y;
  vec2 way=vec2(cos(turn),sin(turn)), beside=vec2(-way.y,way.x);
  // It is bent to one side, lies on what is there already, and one end of it has curled up.
  float bow=(e.z-.5)*.3*long_, t=up*2.-1.;
  vec2 q=at+way*long_*.5*t+beside*bow*(1.-t*t);
  float pressed=clamp(stirred(q).z*1.6,0.,1.), high=.018+(.04*k.x+(.03+.15*e.w*e.w)*(1.-t*t)+.09*e.x*e.x*max(t,0.)*max(t,0.))*(1.-.85*pressed);
  vec2 along_=normalize(way-beside*bow*4.*t/max(long_,.1)), side_=vec2(-along_.y,along_.x);
  float w=max(broad*(1.-up*up*up)*mix(.2,1.,smoothstep(0.,.1+.1*k.x,up)),DRAWN*d*.6*min((1.-up)*7.,1.));
#ifdef CASTS
  // The sun stands low: what is a finger over the ground has its shadow a hand beside it.
  q+=side_*blade.x*(w*.5+.035+high*.12)-key.xz/max(key.y,.28)*high;
  vec3 P=vec3(q.x,ground(q)+.008,q.y);
  float sun=stemmy(P+key*.3,through_(q,.05,vec2(0.)))*sunbeam(P+vec3(0.,.1,0.),vec3(0.,1.,0.));
  K_a=vec3(blade.x,up,mix(.24,.62,sun)*size*(1.-smoothstep(9.,17.,d)));
  gl_Position=vp*vec4(P,1.);
#else
  q+=side_*blade.x*w*.5;
  vec3 P=vec3(q.x,ground(q)+high,q.y), T=vec3(along_.x,0.,along_.y), S=vec3(side_.x,(e.w-.5)*.5,side_.y);
  S/=max(length(S),.1);
  float light=stemmy(P+key*.3,through_(q,.1,vec2(0.)));
  // Bleached by one winter or by two, and darker where it has begun to rot.
  vec3 c=mix(vec3(.72,.63,.4),vec3(.8,.73,.51),k.x)*mix(1.,.66,step(.78,e.z)*(1.-.5*up));
  // (In the shade too it is straw: what light gets down there has been through the blades, as on the earth under it, land.ts.)
  c*=mix(vec3(1.02,.92,.83),vec3(.97,.94,.88),light);
  P_u=vec4(P,up);
  N_v=vec4(cross(S,T)*(cross(S,T).y<0.?-1.:1.),blade.x);
  S_s=vec4(S,light*sunbeam(P+vec3(0.,.1,0.),vec3(0.,1.,0.)));
  C_a=vec4(c,mix(.7,1.,light));
  own_=vec2(long_,k.z*61.+r.y*17.);
  gl_Position=vp*vec4(P,1.);
#endif
}`

/** Laid over the ground as it stands in the picture: it takes from its light (the picture is packed, shade.ts: half of that is a quarter of the light). */
export const FALLEN_SHADOW = `
in vec3 K_a;
out vec4 color;
void main(){
  float a=abs(K_a.x);
  color=vec4(vec3(1.-K_a.z*(1.-smoothstep(.25,1.,a))*smoothstep(0.,.06,K_a.y)*(1.-smoothstep(.8,1.,K_a.y))),1.);
}`
