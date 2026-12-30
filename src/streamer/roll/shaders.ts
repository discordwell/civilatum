import { PALE, STAGE } from './types'

// Surface materials follow STUFF (types.ts). Guard every pow, sqrt and log with max(x,0.)
// and never normalize what can be zero.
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
uniform vec4 foot;
uniform float hero,time,size,test,scroll,passed;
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
  // Where the sun only grazes a side, that side would throw stripes on itself.
  float faces=max(dot(n,key),0.);
  uv.z-=.00069+.00055*(1.-faces)+.0015*(1.-smoothstep(0.,.3,faces));
  vec2 o=vec2(.74,-.74)/vec2(textureSize(shade,0));
  return .25*(texture(shade,uv+vec3(o,0.))+texture(shade,uv-vec3(o,0.))
    +texture(shade,uv+vec3(o.xx,0.))+texture(shade,uv-vec3(o.xx,0.)));
}
void main(){
  // PALE is what he cannot touch: paler, and towards the sky.
  float stage=floor(S/${STAGE}.);
  float material=S-${STAGE}.*stage;
  float pale=step(${PALE - 0.5},material), K=material-${PALE}.*pale;
  vec3 n=N/max(length(N),.00001);
  if(test>.5){
    vec3 paint=K==2.|| (hero>.5 && C.r>.9 && C.g<.45 && C.b<.3)?vec3(1.,.76,.09):C;
    color=vec4(paint*(.86+.14*n.y),hero);
    return;
  }
  if(K==5. && fract(time*.9)>.56) discard;
  float l=dot(n,key);
  float sh=sunbeam(n);
  float h=max(dot(n,(key+eye)/max(length(key+eye),.00001)),0.);
  float e=abs(dot(n,eye));
  vec3 c=K==2.?cheddar(C.xy):C;
  if(K==4.) {
    float wave=sin(P.x*7.+P.z*12.+time*3.)*.3+sin(P.z*9.-time*4.)*.45+sin(P.x*4.+P.z*4.+time*2.);
    if(n.y<.7) wave=sin(P.x*7.+P.z*12.+P.y+time*4.)*.3+sin(P.z*9.-P.x*5.+P.y*2.+time*8.)*.45+sin(P.x*4.+P.z*4.+P.y*1.5+time*6.);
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
    // The soft shadow right under him: on what he stands on, and not on whatever lies far below its edge.
    float d=length(P.xz-foot.xz), down=foot.y-P.y;
    float under=smoothstep(-.4,.04,down)*(1.-smoothstep(.45,1.1,down))*foot.w;
    lit*=1.-(.26*exp(-1.6*d*d)+.32*exp(-9.*d*d))*under;
  }
  if(K==1.) {
    // A flat pane has the whole sun in it at once: there the glint is two or three slanting bars.
    float bent=max(hero,smoothstep(.0004,.002,length(fwidth(N))));
    float glint=smoothstep(.958,.982,h)*mix(smoothstep(.62,.7,sin(dot(P,vec3(3.1,3.5,3.1)))),1.,bent);
    lit+=vec3(1.,.86,.63)*(.14*pow(max(h,0.),15.)+.77*glint)*sh;
    lit+=vec3(.8,.78,1.)*.26*smoothstep(.95,.99,n.y);
  }
  if(K==3.||K==5.) lit=c;
  vec3 air=mix(vec3(1.,.82,.63),vec3(.63,.82,1.),smoothstep(0.,23.,aim.y));
  float wide=smoothstep(19.,41.,size);
  // The station wagon, once he has passed it (heap/family.ts), is as pale as the rest.
  if(stage==1.) pale=max(pale,passed*(1.-wide));
  lit=mix(lit,vec3(dot(lit,vec3(.3,.59,.11))),.4*pale);
  lit=mix(lit,mix(air,vec3(.76,.875,.95),.68),.36*pale);
  float mist=smoothstep(.63*size,1.93*size,dot(aim-P,eye));
  float below=smoothstep(3.,13.,aim.y-P.y);
  if(hero<.5){
    float haze=max(mist*.91,below*.7)*(1.-wide);
    if(stage==2.) haze=(1.-smoothstep(220.,233.,scroll))*.78*(1.-wide);
    lit=mix(lit,mix(air,vec3(.58,.8,1.),smoothstep(19.,23.,aim.y)),haze);
    lit=mix(lit,vec3(1.,.74,.52),.14*(1.-smoothstep(-6.,2.,P.y)));
  }
  color=vec4(lit,hero);
}`
