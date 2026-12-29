// The shaders of the plain painter. Guard every pow, sqrt and log with max(x,0.), and never normalize what can be zero.

const head = `
uniform mat4 vp,sun;
out vec3 P,N,C,L;
flat out float S;
void place(vec3 p){ P=p; gl_Position=vp*vec4(p,1.); L=(sun*vec4(p,1.)).xyz*.5+.5; }`

export const still = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float stuff;
${head}
void main(){ N=norm; C=tint; S=stuff; place(pos); }`

export const copied = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float stuff;
layout(location=4) in vec3 o;
layout(location=5) in vec3 x;
layout(location=6) in vec3 y;
layout(location=7) in vec3 z;
layout(location=8) in vec3 dye;
${head}
void main(){ N=x*norm.x+y*norm.y+z*norm.z; C=tint*dye; S=stuff; place(o+x*pos.x+y*pos.y+z*pos.z); }`

/** A square of the land, 32 by 32, out of its number: `chunk` is its first point and how many points one step is. */
export const ground = `
layout(location=0) in vec3 chunk;
uniform highp sampler2D high;
${head}
float at(ivec2 p){ return texelFetch(high,clamp(p,ivec2(0),textureSize(high,0)-1),0).r; }
uniform vec2 grid;
const ivec2 cut[6]=ivec2[6](ivec2(0),ivec2(1,1),ivec2(1,0),ivec2(0),ivec2(0,1),ivec2(1,1));
void main(){
  int step=int(chunk.z), n=32/step+2, q=gl_VertexID/6;
  ivec2 c=ivec2(q%n,q/n)+cut[gl_VertexID%6];
  // One more square all round hangs down as a skirt: it hides the gaps between squares of another fineness.
  ivec2 in_=clamp(c-1,ivec2(0),ivec2(32/step));
  ivec2 p=ivec2(chunk.xy)+in_*step;
  float y=at(p);
  N=vec3(at(p-ivec2(1,0))-at(p+ivec2(1,0)),2.*grid.y,at(p-ivec2(0,1))-at(p+ivec2(0,1)));
  C=vec3(1.); S=-1.;
  if(in_!=c-1) y-=float(step)*1.5;
  place(vec3(float(p.x)*grid.y-grid.x,y,float(p.y)*grid.y-grid.x));
}`

export const surface = `
in vec3 P,N,C,L;
flat in float S;
uniform vec3 eye,key,glow,dark,low,top;
uniform vec2 haze,grid;
uniform float hero,time;
uniform highp sampler2D high,road,tints;
uniform highp usampler2D floors;
uniform highp sampler2DShadow shade;
out vec4 color;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float sunbeam(float l){
  if(any(greaterThan(abs(L-.5),vec3(.495)))) return 1.;
  float o=.6/2048.;
  vec3 p=vec3(L.xy,L.z-.0008-.0012*(1.-l));
  float s=.25*(texture(shade,p+vec3(o,o,0))+texture(shade,p+vec3(-o,o,0))+texture(shade,p+vec3(o,-o,0))+texture(shade,p-vec3(o,o,0)));
  return mix(s,1.,smoothstep(.44,.49,max(abs(L.x-.5),abs(L.y-.5))));
}
// Of the four points round it the floor that has most of it, with a hand-cut edge.
vec4 paint(vec2 p){
  vec2 g=(p+grid.x)/grid.y;
  g+=(vec2(noise(p*.7),noise(p*.7+40.))-.5)*.7;
  ivec2 i=ivec2(floor(g)); vec2 f=fract(g);
  float r=texture(road,((p+grid.x)/grid.y+.5)/vec2(textureSize(road,0))).r;
  bool on=r<0.;
  float w[4]; uint k[4]; vec3 c[4];
  for(int n=0;n<4;n++){
    ivec2 q=i+ivec2(n&1,n>>1);
    q=clamp(q,ivec2(0),textureSize(road,0)-1);
    w[n]=((n&1)==1?f.x:1.-f.x)*((n>>1)==1?f.y:1.-f.y)+.0001;
    if((texelFetch(road,q,0).r<0.)!=on) w[n]*=.001;
    k[n]=texelFetch(floors,q,0).r; c[n]=texelFetch(tints,q,0).rgb;
  }
  float best=0.; uint what=0u;
  for(int n=0;n<4;n++){ float s=0.; for(int m=0;m<4;m++) if(k[m]==k[n]) s+=w[m]; if(s>best){ best=s; what=k[n]; } }
  vec3 sum=vec3(0.); float all=0.;
  for(int n=0;n<4;n++) if(k[n]==what){ sum+=c[n]*w[n]; all+=w[n]; }
  vec3 t=sum/max(all,.00001);
  float near=1.-smoothstep(40.,130.,length(P-eye));
  float spot=noise(p*(what==1u?1.7:.9))*noise(p*.31+9.);
  t*=1.-.13*near*step(.42,spot);
  if(what==0u&&t.b>.7){ vec2 s=abs(fract(p*.5)-.5); float d=length(s); t*=1.+near*(.09*step(d,.3)-.16*step(abs(d-.31),.03)); }
  // Rock lies in layers.
  if(what==6u) t*=1.-.15*step(.5,fract(P.y*.36+noise(p*.13)*1.4))-.1*step(.8,fract(P.y*1.1+noise(p*.2)*2.));
  // The edge of a road: a pale line on it, a dark one outside.
  t=mix(t,vec3(1.,.97,.88),.5*near*smoothstep(-.5,-.42,r)*(1.-smoothstep(-.28,-.2,r)));
  t*=1.-.22*smoothstep(-.12,0.,r)*(1.-smoothstep(.1,.5,r));
  return vec4(t,1.);
}
void main(){
  vec3 n=N/max(length(N),.00001);
  vec3 c=S<0.?paint(P.xz).rgb:C;
  if(S==31.&&n.y>.5){ float d=length(abs(fract(P.xz*.5)-.5)); c*=1.+(1.-smoothstep(40.,130.,length(P-eye)))*(.07*step(d,.3)-.15*step(abs(d-.31),.03)); }
  if(S==2.) c=mix(vec3(1.,.82,.19),vec3(1.,.6,.06),smoothstep(.24,.93,length(C.xy))*.7);
  float l=dot(n,key);
  float s=min(sunbeam(max(l,0.)),smoothstep(-.02,.2,l));
  vec3 lit=c*mix(dark*(.86+.2*n.y),glow*(.8+.24*max(l,0.)),s);
  if(S==3.||S==33.) lit=c;
  if(S==1.) lit+=.5*smoothstep(.95,.98,dot(n,(key+(eye-P)/max(length(eye-P),.001))*.5))*s;
  float d=length(P-eye);
  lit=mix(lit,mix(low,top,.22),(1.-hero)*.86*smoothstep(haze.x,haze.y,d));
  color=vec4(lit,1.);
}`

export const water = `
layout(location=0) in vec3 pos;
uniform mat4 vp;
out vec3 P;
void main(){ P=pos; gl_Position=vp*vec4(pos,1.); }`

export const wet = `
in vec3 P;
uniform vec3 eye,low,top;
uniform vec2 haze,grid;
uniform float time;
uniform highp sampler2D high;
out vec4 color;
float at(vec2 p){ vec2 g=(p+grid.x)/grid.y; ivec2 i=ivec2(floor(g)); vec2 f=fract(g); ivec2 e=textureSize(high,0)-1;
  if(any(lessThan(i,ivec2(0)))||any(greaterThanEqual(i,e))) return -7.;
  return mix(mix(texelFetch(high,i,0).r,texelFetch(high,i+ivec2(1,0),0).r,f.x),mix(texelFetch(high,i+ivec2(0,1),0).r,texelFetch(high,i+1,0).r,f.x),f.y); }
void main(){
  float deep=P.y-at(P.xz);
  float wave=sin(P.x*.21+time)*.5+sin(P.z*.27-time*.8+P.x*.08)*.5;
  vec3 c=mix(vec3(.36,.88,.86),vec3(.1,.62,.86),smoothstep(.2,3.2,deep));
  c=mix(c,vec3(.07,.5,.8),smoothstep(3.,7.,deep+wave*.3));
  float foam=smoothstep(.62,.5,deep+wave*.16)+.7*smoothstep(.06,.03,abs(deep-1.15-wave*.3-.2*sin(time*.6)));
  c=mix(c,vec3(.95,1.,.98),clamp(foam,0.,1.));
  float d=length(P-eye);
  c=mix(c,mix(low,top,.12),.9*smoothstep(haze.x*1.5,haze.y*2.,d));
  color=vec4(c,1.);
}`

export const air = `
out vec2 uv;
void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,1.,1.); }`

export const sky = `
in vec2 uv;
uniform mat4 back;
uniform vec3 low,top,key,eye;
uniform float time;
out vec4 color;
void main(){
  vec4 a=back*vec4(uv*2.-1.,1.,1.), b=back*vec4(uv*2.-1.,-1.,1.);
  vec3 d=a.xyz/a.w-b.xyz/b.w; d/=max(length(d),.0001);
  vec3 c=mix(low,top,smoothstep(-.02,.55,d.y));
  float az=atan(d.z,d.x);
  for(int i=0;i<3;i++){
    // Whole numbers of waves go round, or there is a seam in the west.
    float f=float(i), u=az*(1.+f)+f*2.1+time*.003, y=(d.y-.13-f*.11)*(7.+f*2.);
    float puff=.42*sin(u*(4.-f))+.3*sin(u*(9.-2.*f)+1.)+.16*abs(sin(u*(21.-6.*f)));
    float k=smoothstep(.0,.02,puff-abs(y)-.18+.35*min(y,0.)*2.);
    c=mix(c,mix(vec3(.86,.94,1.),vec3(1.),smoothstep(-.1,.25,y)),k*.85);
  }
  c+=vec3(.5,.4,.2)*smoothstep(.985,1.,dot(d,key));
  color=vec4(c,1.);
}`
