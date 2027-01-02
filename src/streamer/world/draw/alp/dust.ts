// Dust, mist, powder and pollen from near by, and what falls out of them: grains, clots, crumbs, blades (spray.ts). A cloud is lumps of the ground in the light: it has a lit side and one in its own shade, it rolls as it opens, it is torn from outside inwards until nothing is left, and the sun that stands behind it comes through where it is thin.
import { NEAR } from '../eye'
import { AIR } from '../light'
import { BLOTS } from '../marks'
import { HEAVEN, LIGHT } from '../shade'
import { FLIES, SUNNY } from './splash'

export const SOFT_VERTEX = `
${AIR}
layout(location=0) in vec4 from;   // where it begins, and in which tick
layout(location=1) in vec4 fast;   // how fast, and how many seconds there is any of it
layout(location=2) in vec4 what;   // how large, how fast that grows, how thick, its own number
layout(location=3) in vec4 tint;   // its colour, and what it is (fx/alp/thrown.ts SOFT)
layout(location=4) in float nth;
${FLIES}
${SUNNY}
out vec2 q;
out vec3 P;
flat out vec4 A;       // how much of its time is over, how large, how thick, its own number
flat out vec4 C;       // its colour, what it is
flat out vec2 L;       // sun on it, seconds
void main(){
  float t=(tick-from.w)/60., u=t/fast.w;
  if(what.z<=0.||t<0.||u>1.){ gl_Position=GONE; return; }
  // The air holds it back at once, and takes it along.
  float slows=(1.-exp(-3.4*t))/3.4, gone=t*t/(t+.9);
  vec3 p=from.xyz+fast.xyz*slows+vec3(.84,.16,.54)*1.1*keyWind.w*gone*(tint.w==3.?1.6:tint.w==4.?.25:1.);
  float r=what.x+what.y*(1.-exp(-2.2*t))/2.2;
  // Low and broad: it runs along the ground more than it rises.
  p.y+=r*.42;
  q=vec2(mod(nth,2.),floor(nth*.5))*2.-1.;
  P=p+(right*q.x+up*q.y*(tint.w<.5?.74:1.))*r;
  A=vec4(u,r,what.z*clears(p),what.w); C=tint; L=vec2(.12+.88*sunny(p+vec3(0.,.15,0.)),t);
  gl_Position=vp*vec4(P,1.);
}`
export const SOFT = `
${AIR}
in vec2 q;
in vec3 P;
flat in vec4 A;
flat in vec4 C;
flat in vec2 L;
out vec4 color;
${LIGHT}
${HEAVEN}
uniform sampler2DArray marks;
uniform highp sampler2D depth;
uniform vec2 size;
uniform vec3 right, up;
vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
/** How much there is of it at a point of its disc: lumps that turn as it rolls, smaller ones on them, and less and less of all of it. */
float much(vec2 p, float fine){
  float a=A.w*6.283+L.y*(.9-1.8*step(.5,A.w)), c=cos(a), s=sin(a);
  vec2 w=mat2(c,s,-s,c)*p*A.y;
  float n=blots(w*.3+A.w*vec2(5.7,3.3)).g, m=blots(w*.95+A.w*vec2(2.1,7.9)).r;
  float r=length(p);
  return (1.-smoothstep(.1,1.,r))*1.25+(n-.5)*1.2+(m-.5)*.85*fine-mix(.14,1.15,pow(A.x,.85));
}
void main(){
  float r=dot(q,q);
  if(r>=1.) discard;
  float at_=1./gl_FragCoord.w, room=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6)-at_;
  vec3 way=normalize(P-eye);
  float against=max(dot(way,key),0.), d=much(q,1.), rim_=1.-smoothstep(.55,1.,r);
  float body=smoothstep(0.,.8,d)*rim_;
  float a=body*A.z*smoothstep(0.,.05,A.x)*smoothstep(0.,1.,(room+.04)/(A.y*.95))*smoothstep(.8,2.6,at_);
  // Of a mist one sees next to nothing but against the light.
  if(C.w>.5&&C.w<1.5) a*=.22+.78*pow(against,3.);
  if(C.w>3.5) a*=max(L.x-.12,0.)*1.1;
  if(a<.004) discard;
  // Towards the sun there is so much more of it in the way.
  vec2 to=vec2(dot(key,right),dot(key,up));
  float before_=max(much(q+to*.34,0.),0.), lit=L.x*exp(-before_*1.5);
  vec3 c=lin(C.rgb);
  vec3 light;
  if(C.w<.5||C.w>3.5) light=c*(glow*(lit*.9+.12*L.x)+vec3(bright(shade))*vec3(1.02,.99,.9)*(.58+.3*q.y*up.y))+c*glow*vec3(1.1,.92,.68)*L.x*pow(against,4.)*(1.-.75*smoothstep(.1,.8,d))*2.2;
  else if(C.w<1.5) light=c*(glow*L.x*(.34+.3*lit+3.4*pow(against,5.)*(1.-.6*body))+shade*.72);
  else if(C.w<2.5){
    light=c*(glow*(lit*.7+.16*L.x+1.5*L.x*pow(against,4.)*(1.-.6*body))+shade*.72);
    // Crystals in it turn their faces to the sun, each for a moment.
    // (Round, and smaller than their places: as squares they were confetti.)
    vec2 i=floor(q*A.y*30.), o_=q*A.y*30.-i-.5;
    float h=fract(sin(dot(i,vec2(12.99,78.23))+A.w*91.)*43758.5453);
    light+=glow*L.x*step(.955,h)*(1.-smoothstep(.08,.34,length(o_)))*pow(.5+.5*sin(L.y*26.+h*900.),6.)*9.;
  }
  else light=c*(glow*L.x*(.6+1.2*against*against)+shade*.6);
  color=vec4(packed(light),min(a,.96));
}`

export const BIT_VERTEX = `
${AIR}
layout(location=0) in vec4 from;   // where it left, and in which tick
layout(location=1) in vec4 fast;   // how fast, and how many seconds until it is down
layout(location=2) in vec4 what;   // how large, what it is (fx/alp/thrown.ts BIT), its own number, how many seconds there is any of it
layout(location=3) in vec4 tint;
layout(location=4) in float nth;
${FLIES}
${SUNNY}
out vec2 q;
out vec3 P;
flat out vec3 X, Y;
out vec3 N;
flat out vec4 A;       // what it is, its own number, sun, how many points it is wide
flat out vec3 C;
void main(){
  float t=(tick-from.w)/60., own=what.z;
  if(what.x<=0.||t<0.||t>what.w){ gl_Position=GONE; return; }
  bool leaf=what.y>3.5;
  // Heavy, it flies, hops once, and lies. A blade sails: the air holds it, and it turns as it goes down.
  vec3 p; float turns=t;
  if(leaf){
    float k=what.y>5.5?4.2:2.6, sinks=what.y>5.5?1.1:1.9, s=min(t,fast.w), e=(1.-exp(-k*s))/k;
    p=from.xyz+vec3(fast.x,fast.y+sinks,fast.z)*e-vec3(0.,sinks*s,0.)+vec3(sin(s*5.+own*30.),0.,cos(s*4.3+own*50.))*.09*s;
    turns=s;
  }else{
    float s=min(t,fast.w), over=max(t-fast.w,0.), hop=what.y==1.||what.y==3.?0.:(G*fast.w-fast.y)*.3, h=min(over,2.*hop/G);
    p=from.xyz+fast.xyz*s-vec3(0.,.5*G*s*s,0.);
    p+=vec3(fast.x,0.,fast.z)*.42*h+vec3(0.,hop*h-.5*G*h*h,0.);
    turns=s+h;
  }
  float size_=what.x*(1.-smoothstep(what.w-.4,what.w,t)), far=dot(p-eye,cross(up,right)), least=DRAWN*max(far,.1)*.6;
  // Right before the lens it would be as large as he is.
  size_*=smoothstep(.9,2.,far);
  float i=floor(nth*.5), v=i/4.*2.-1., u=mod(nth,2.)*2.-1.;
  q=vec2(u,v);
  if(leaf){
    float lies=step(fast.w,t), a=own*6.283+turns*(3.+5.*own)*(1.-.0*lies), b=turns*(4.+7.*fract(own*7.))*(own<.5?1.:-1.);
    vec3 x=vec3(cos(a),0.,sin(a)), y=vec3(-x.z,0.,x.x);
    float pitch=lies>.5?0.:b;
    vec3 along=x*cos(pitch)+vec3(0.,sin(pitch),0.), n=normalize(cross(y,along));
    float long_=what.y>5.5?size_:what.y>4.5?size_*1.3:size_, wide_=max(what.y>5.5?size_*.62:size_*(what.y>4.5?.045:.085)*(1.-.8*max(v,0.)*step(what.y,4.5)),least);
    float bends=(what.y>4.5&&what.y<5.5?.12:.5)*(v*v)*long_*(lies>.5?.25:1.);
    P=p+along*v*long_+y*u*wide_+n*bends+vec3(0.,.02,0.);
    N=normalize(n-along*v*.7); X=y; Y=along;
    A=vec4(what.y,own,sunny(p+vec3(0.,.1,0.)),wide_/(DRAWN*max(far,.1)));
  }else{
    float r=max(size_,least);
    X=right; Y=up;
    P=p+(right*u+up*v)*r+vec3(0.,size_*.45,0.);
    N=-normalize(p-eye);
    A=vec4(what.y,what.y==2.?own+turns*(.9+own):own,sunny(p+vec3(0.,.12,0.)),r/(DRAWN*max(far,.1)));
  }
  C=tint.rgb;
  gl_Position=size_<=0.?GONE:vp*vec4(P,1.);
}`
export const BIT = `
${AIR}
in vec2 q;
in vec3 P;
flat in vec3 X, Y;
in vec3 N;
flat in vec4 A;
flat in vec3 C;
out vec4 color;
${LIGHT}
${HEAVEN}
uniform sampler2DArray marks;
uniform highp sampler2D depth;
uniform vec2 size;
vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
void main(){
  float at_=1./gl_FragCoord.w, there_=${NEAR}/max(1.-texture(depth,gl_FragCoord.xy/size).r,1e-6);
  if(there_<at_-.03) discard;
  vec3 way=normalize(P-eye), c=lin(C), n=normalize(N);
  float a=1., against=max(dot(way,key),0.);
  vec3 light, round_=mix(shade,vec3(bright(shade))*vec3(1.05,1.,.9),.65); // so small, it has as much light from the ground as from the sky
  if(A.x>3.5){
    if(dot(n,way)>0.) n=-n;
    // A stalk is round.
    if(A.x>4.5&&A.x<5.5) n=normalize(n*sqrt(max(1.-q.x*q.x,.04))+X*q.x*.95);
    float l=dot(n,key);
    if(A.x>5.5){ float d=length(vec2(q.x,q.y+.18*q.x*q.x)); a=1.-smoothstep(.82,1.,d); c*=mix(.8,1.1,smoothstep(.0,.3,abs(q.x))); }
    // Of a blade one sees the rib, and that it is paler at its foot.
    if(A.x<4.5) c*=(.72+.34*smoothstep(.0,.35,abs(q.x)))*mix(1.25,.85,smoothstep(-1.,.4,q.y));
    // The sun comes through a leaf from behind, greener than it went in.
    light=c*(glow*A.z*(max(l,0.)*.85+.1)+round_*(.7+.3*n.y))+c*vec3(1.05,1.15,.5)*glow*A.z*max(-l,0.)*(A.x>4.5&&A.x<5.5?.25:.5);
  }else if(A.x>1.5&&A.x<2.5){
    // A shaving of wax: a narrow strip that has curled up, broad where it came off and thin where it began. One sees its edge, and the light runs along it.
    float w=A.y*6.283, cs=cos(w), sn=sin(w), soft_=1.1/max(A.w,.8);
    vec2 o=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);
    float r=length(o);
    // (Right in its middle there is no direction to ask for.)
    if(r<.05) discard;
    // Round once and a half, as a shaving does: with one turn and a hole in it it was a small red letter.
    float u=atan(o.y,o.x)/6.2832+.5, turn_=u+clamp(floor((r-.08)/.35-u+.5),0.,1.), half_=mix(.13,.19,turn_*.6), d=(r-.08-.35*turn_)/half_;
    a=(1.-smoothstep(1.-soft_*2.,1.+soft_,abs(d)))*smoothstep(.1,.25,turn_)*(1.-smoothstep(1.45,1.6,turn_));
    if(a<.02) discard;
    vec3 m=normalize((X*q.x+Y*q.y)/max(r,.05)*clamp(d,-1.,1.)-way*.75);
    float l=dot(m,key);
    c*=(d<0.?.6:1.)*mix(.7,1.,smoothstep(.3,1.,turn_));
    light=c*(glow*A.z*(.15+.85*smoothstep(-.2,1.,l))+round_*(.6+.4*m.y))+glow*A.z*pow(max(dot(m,normalize(key-way+1e-5)),0.),30.)*.25;
  }else{
    // A lump: a ball pressed in here and out there.
    vec2 o=vec2(fract(A.y*5.7),fract(A.y*3.3));
    vec3 k=blots(q*.2+o);
    float d=length(q*vec2(1.,1.+.35*fract(A.y*9.1)))*(1.2+(k.r-.5)*.75+(k.b-.5)*.35), soft_=1.1/max(A.w,.8);
    a=1.-smoothstep(.9-soft_*.5,.9+soft_*.5,d);
    if(a<.02) discard;
    vec3 m=normalize(X*q.x+Y*q.y-way*sqrt(max(1.-min(dot(q,q),.98),.02))+(k-.5)*1.3);
    float l=dot(m,key);
    c*=.72+.6*k.g;
    light=A.x>2.5?c*(glow*A.z*(.45+.55*smoothstep(-.3,1.,l))+shade*(.8+.2*m.y)):c*(glow*A.z*smoothstep(-.1,1.,l)+round_*(.55+.4*m.y));
    if(A.x>.5&&A.x<1.5) light+=vec3(bright(shade))*.012*max(m.y,0.)+glow*A.z*pow(max(dot(m,normalize(key-way+1e-5)),0.),24.)*.16;
  }
  if(a<.02) discard;
  color=vec4(packed(light),a);
}`
