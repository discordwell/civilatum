// The lit surface of everything, by the numbers of STUFF (types.ts). Chips that take no invalid number: max(x,0.) before
// every pow, sqrt and log, and never normalize what can be zero.
export const vertex = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float stuff;
uniform mat4 vp,sun;
out vec3 P,N,C;
out vec3 light;
flat out float S;
void main(){
  P=pos; N=norm; C=tint; S=stuff;
  gl_Position=vp*vec4(pos,1.);
  light=(sun*vec4(pos,1.)).xyz*.5+.5;
}`

/** What lies over the finished picture: its own colour, thin. */
export const veil = `
in vec3 C;
out vec4 color;
void main(){ color=vec4(C,.72); }`

export const surface = `
in vec3 P,N,C,light;
flat in float S;
uniform vec3 eye,key,aim;
uniform float hero,time,size;
uniform highp sampler2DShadow shade;
out vec4 color;

vec3 hole(vec3 c, vec2 p, float r) {
  float edge=length(p);
  if(edge>r+.026) return c;
  float d=length(p+vec2(.36,-.42)*r);
  vec3 pit=mix(vec3(.66,.235,.04),vec3(1.,.59,.04),smoothstep(.18,1.48,d/r));
  float band=smoothstep(r*.9,r*1.03,d);
  pit=mix(pit,vec3(.78,.31,.026),band*.53);
  vec3 rim=mix(c,vec3(1.,.964,.54),smoothstep(.01,.55,(p.x-p.y)/r));
  return mix(pit,mix(rim,c,smoothstep(r,r+.025,edge)),smoothstep(r-.008,r+.006,edge));
}

vec3 cheddar(vec2 p) {
  vec3 c=mix(vec3(1.,.824,.19),vec3(1.,.60,.055),smoothstep(.24,.93,length(p))*.7);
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
}
float sunbeam(vec3 n) {
  vec3 uv=light;
  if(any(greaterThan(abs(uv.xy-.5),vec2(.49)))) return 1.;
  uv.z-=.00069+.00055*(1.-max(dot(n,key),0.));
  vec2 o=vec2(.74,-.74)/vec2(textureSize(shade,0));
  return .25*(texture(shade,uv+vec3(o,0.))+texture(shade,uv-vec3(o,0.))
    +texture(shade,uv+vec3(o.xx,0.))+texture(shade,uv-vec3(o.xx,0.)));
}
void main(){
  // Ten more is what he cannot touch: paler, and towards the sky.
  float pale=step(9.5,S), K=S-10.*pale;
  vec3 n=normalize(N);
  float l=dot(n,key);
  float sh=sunbeam(n);
  float h=max(dot(n,normalize(key+eye)),0.);
  float e=abs(dot(n,eye));
  vec3 c=K==2.?cheddar(C.xy):C;
  if(K==4.) {
    float wave=sin(P.x*7.+P.z*12.+time*3.)*.3+sin(P.z*9.-time*4.)*.45+sin(P.x*4.+P.z*4.+time*2.);
    c=mix(c,vec3(.9,1,1),smoothstep(1.42,1.61,wave)*.95);
  }
  float sky=clamp(.6+.46*n.y,.12,1.);
  vec3 ambient=mix(vec3(.61,.49,.62),vec3(.75,.82,.97),sky);
  vec3 sunny=mix(vec3(.91,.84,.87),vec3(1.13,1.08,1.),l*.68+.32);
  float ramp=smoothstep(-.14,.18,l)*.47+smoothstep(-.24,.81,l)*.53;
  vec3 lit=c*mix(ambient,sunny,sh*ramp);
  lit+=.07*vec3(1.,.46,.14)*max(0.,-n.y);
  if(hero>.5){
    lit+=.06*c + vec3(1.,.72,.3)*pow(max(1.-e,0.),3.)*.26*sky;
    lit+=.075*vec3(1.,.48,.15)*smoothstep(.56,.93,n.y);
  }else{
    float d=length(P.xz-aim.xz);
    float under=smoothstep(-.4,.04,aim.y-P.y);
    lit*=1.-(.26*exp(-1.6*d*d)+.32*exp(-9.*d*d))*under;
  }
  if(K==1.) {
    lit+=vec3(1.,.86,.63)*(.14*pow(h,15.)+.77*smoothstep(.958,.982,h))*sh;
    lit+=vec3(.8,.78,1.)*.26*smoothstep(.95,.99,n.y);
  }
  if(K==3.) lit=c;
  if(pale>.5){ lit=mix(vec3(dot(lit,vec3(.3,.59,.11))),lit,.6); lit=mix(lit,vec3(.76,.875,.95),.36); }
  float mist=smoothstep(.5*size,2.4*size,dot(aim-P,eye));
  if(hero<.5) lit=mix(lit,vec3(.76,.912,.987),mist*.92);
  color=vec4(lit,hero);
}`
