// The gallery's own light: the first toy's, as the props were drawn under it. The climb has its own (../shaders.ts).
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

export const surface = `
in vec3 P,N,C,light;
flat in float S;
uniform vec3 eye,key,aim;
uniform float hero,time;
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
  vec3 n=N/max(length(N),.00001);
  float l=dot(n,key);
  float sh=sunbeam(n);
  float h=max(dot(n,(key+eye)/max(length(key+eye),.00001)),0.);
  float e=abs(dot(n,eye));
  vec3 c=S==2.?cheddar(C.xy):C;
  if(S==4.) {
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
  if(S==1.) {
    lit+=vec3(1.,.86,.63)*(.14*pow(max(h,0.),15.)+.77*smoothstep(.958,.982,h))*sh;
    lit+=vec3(.8,.78,1.)*.26*smoothstep(.95,.99,n.y);
  }
  if(S==3.) lit=c;
  float mist=smoothstep(4.,20.,dot(aim-P,eye));
  if(hero<.5) lit=mix(lit,vec3(.76,.912,.987),mist*.92);
  color=vec4(lit,hero);
}`

export const fullscreen = `
out vec2 uv;
void main(){
  vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=q;
  gl_Position=vec4(q*2.-1.,0.,1.);
}`

export const ink = `
in vec2 uv;
uniform sampler2D layer;
uniform highp sampler2D depth;
uniform vec2 size;
uniform float scroll,time;
out vec4 color;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float cloud(vec2 p) {
  p.x=mod(p.x,2.)-1.;
  float a=length((p-vec2(-.18,.025))*vec2(.66,1.))-.14;
  float b=length(p-vec2(.11,.053))-.214;
  float c=length(p-vec2(.32,.017))-.123;
  return max(-p.y-.07,min(a,min(b,c)));
}
vec3 sky(vec2 v){
  vec2 p=vec2(v.x*size.x/size.y,v.y);
  float h=smoothstep(.025,1.22,v.y);
  vec3 c=mix(vec3(1.,.949,.783),vec3(.243,.765,1.),h);
  p.x+=scroll*.014+time*.007;
  for(int i=0;i<2;i++){
    float f=float(i);
    vec2 q=p*vec2(1.09,1.23+f*.67)-vec2(.51,.69+f*.84);
    q.x+=f*(1.07+time*.015);
    float k=cloud(q);
    c=mix(c,mix(vec3(.81,.944,1.),vec3(1.,.998,.945),smoothstep(-.05,.055,q.y)),
      (1.-smoothstep(-.003,.002,k))*(.76+f*.24));
  }
  for(int i=0;i<2;i++){
    float f=float(i);
    float u=p.x*(6.+f*4.)+scroll*(.061+f*.064)-f*6.;
    float hill=.39-.19*f+sin(u)*.053+sin(u*1.51+.6)*.045+sin(u*.37)*.12;
    c=mix(c,mix(vec3(.45,.76,.86),vec3(.213,.658,.739),f),.58*(1.-smoothstep(hill-.005,hill,p.y)));
  }
  return c;
}
void main(){
  vec4 base=texture(layer,uv);
  float d=texture(depth,uv).r;
  vec3 c=d>=1.?sky(uv):base.rgb;
  float edge=0.,outline=0.,paper=0.;
  vec2 px=vec2(max(1.15,size.y*.0023))/size;
  for(int i=0;i<8;i++){
    float a=float(i)*.785398;
    vec2 r=vec2(cos(a),sin(a))*px;
    float z=texture(depth,uv+r).r;
    float hero=texture(layer,uv+r*1.65).a;
    float mark=smoothstep(.0025,.0065,d-z);
    edge=max(edge,mark);
    outline=max(outline,hero);
    paper=max(paper,texture(layer,uv+r*3.2).a);
  }
  if(base.a<.5) {
    c=mix(c,vec3(.21,.142,.21),edge*.35);
    c=mix(c,vec3(1.,.978,.845),smoothstep(.0,.6,paper));
    c=mix(c,vec3(.16,.08,.13),smoothstep(.0,.65,outline));
  }else c=mix(c,vec3(.205,.08,.10),edge*.74);
  float grain=(hash(gl_FragCoord.xy)-.5)*.022;
  color=vec4(c+grain,1.);
}`
