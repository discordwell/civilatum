// The light of the Heap: one warm sun with a soft shadow, a blue sky from above and the ground's warmth from below. Then
// the finished picture: corners go dark, what is far goes soft, as it does when a small thing is photographed close by.

/** What a surface is made of. */
export const STUFF = {
  plastic: 0,
  fur: 1,
  cheese: 2,
  wax: 3,
  wood: 4,
  cloth: 5,
  flat: 6,
  water: 7,
  earth: 8,
  enamel: 9,
  paper: 10,
  rubber: 11,
  fall: 12,
  face: 13,
} as const

export const SOLID_VERT = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float stuff;
uniform mat4 vp,model;
out vec3 P,Q,N,C;
flat out float S;
void main(){
  vec4 w=model*vec4(pos,1.);
  P=w.xyz; Q=pos; N=mat3(model)*norm; C=tint; S=stuff;
  gl_Position=vp*w;
}`

export const SHADE_VERT = `
layout(location=0) in vec3 pos;
uniform mat4 vp,model;
void main(){ gl_Position=vp*model*vec4(pos,1.); }`
export const SHADE_FRAG = `void main(){}`

export const SOLID_FRAG = `
precision highp sampler2DShadow;
in vec3 P,Q,N,C;
flat in float S;
uniform vec3 eye,sun,sunC,sky,floorC,fog;
uniform float time,plain;
uniform sampler2DShadow shade;
uniform mat4 shadeM;
uniform vec4 blob[3];
uniform mat4 model;
uniform vec3 pits[12];
out vec4 color;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float grain(vec3 q,vec3 n,float k){
  vec3 a=abs(n); vec2 p=a.y>a.x&&a.y>a.z?q.xz:a.x>a.z?q.zy:q.xy;
  return noise(p*k);
}
float lit(vec3 n){
  vec3 q=(shadeM*vec4(P+n*.05,1.)).xyz*.5+.5;
  if(any(lessThan(q,vec3(.002)))||any(greaterThan(q,vec3(.998)))) return 1.;
  float a=hash(gl_FragCoord.xy)*6.283,s=0.;
  mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  const vec2 T[8]=vec2[8](vec2(-.33,.89),vec2(.61,.52),vec2(-.82,.13),vec2(.12,.19),vec2(.93,-.21),vec2(-.41,-.55),vec2(.36,-.86),vec2(-.95,-.31));
  for(int i=0;i<8;i++) s+=texture(shade,vec3(q.xy+r*T[i]*.0011,q.z-.0007));
  return s/8.;
}
void main(){
  int id=int(S+.5);
  vec3 V=normalize(eye-P),n=normalize(N);
  if(dot(n,V)<0.&&(id==5||id==12)) n=-n;
  vec3 c=pow(max(C,0.),vec3(2.2)); // a tint a hair below zero is no number at all, and the blur makes a black block of it
  float wrap=.0,gloss=.12,power=24.,fuzz=0.,mirror=0.;
  if(id==0){ gloss=.3; power=42.; mirror=.04; }
  if(id==1){ wrap=.35; gloss=0.; fuzz=.55; }
  float pit=1.;
  if(id==13){
    // The holes are real enough to look into: the eye's ray goes on to the far side of a hollow ball.
    mat3 back=transpose(mat3(model));
    float side=sign(Q.z);
    vec3 ray=-normalize(back*V),toSun=normalize(back*sun);
    for(int i=0;i<12;i++){
      vec3 h=pits[i]; float r=length(Q.xy-h.xy);
      if(r<h.z){
        vec3 o=vec3(Q.xy-h.xy,-h.z*.25);
        vec3 d=vec3(ray.xy,ray.z*side),l=vec3(toSun.xy,toSun.z*side);
        float R=h.z*1.031,b=dot(o,d),q=b*b-dot(o,o)+R*R;
        vec3 p=o+d*(-b+sqrt(max(q,0.)));
        vec3 m=-p/R;
        // Does the sun get in over the edge?
        float up=(-h.z*.25-p.z)/max(l.z,.05);
        vec2 e=p.xy+l.xy*up;
        pit=l.z<.05?0.:smoothstep(h.z*1.02,h.z*.86,length(e));
        n=normalize(mat3(model)*vec3(m.xy,m.z*side));
        float deep=clamp((-h.z*.25-p.z)/h.z,0.,1.);
        c=mix(c,vec3(.72,.27,.03),.35+.5*deep);
      } else if(r<h.z+.022){ n=normalize(n+mat3(model)*vec3((Q.xy-h.xy)/r*-.5,0.)); c*=1.12; }
    }
  }
  if(id==2||id==13){
    // Light goes a little way into cheese.
    float g=grain(Q,n,9.)*.5+grain(Q,n,31.)*.5;
    c*=.93+.13*g; wrap=.42; gloss=.2; power=16.;
  }
  if(id==3){ gloss=.6; power=60.; mirror=.05; wrap=.1; }
  if(id==4){
    vec3 a=abs(n); vec2 p=a.y>a.z?P.xz:P.xy;
    float g=noise(p*vec2(1.3,17.))*.6+noise(p*vec2(5.,60.))*.4;
    c*=.8+.32*g; gloss=.08;
  }
  if(id==5){ wrap=.45; gloss=0.; fuzz=.12; c*=.96+.06*grain(Q,n,40.); }
  if(id==8){
    float g=grain(P,n,1.1)*.45+grain(P,n,4.5)*.35+grain(P,n,19.)*.2;
    c*=.72+.52*g; gloss=0.; wrap=.12;
  }
  if(id==9){ gloss=.9; power=90.; mirror=.2; }
  if(id==10){ gloss=.03; wrap=.2; c*=.94+.1*grain(Q,n,3.); }
  if(id==11){ gloss=.16; power=12.; }
  if(id==7){
    // The river, going over the edge towards the viewer.
    vec2 p=vec2(P.x*1.7,P.z*.8-time*1.5);
    float a=noise(p)+.5*noise(p*2.3+7.);
    c=mix(c,vec3(.75,.93,1.),smoothstep(.98,1.12,a)*.8);
    n=normalize(vec3((noise(p*1.4)-.5)*.35,1.,(noise(p*1.4+9.)-.5)*.35)); gloss=.9; power=110.; mirror=.3;
  }
  if(id==12){
    vec2 p=vec2(P.x*3.1+.4*noise(vec2(P.x,P.y*.5)),P.y*.55+time*2.6);
    float a=noise(p)*.65+.35*noise(p*vec2(2.7,1.5));
    c=mix(c,vec3(.86,.96,1.),smoothstep(.42,.72,a)); gloss=.3; mirror=.12; wrap=.4;
  }
  float d=dot(n,sun);
  float s=(d>-wrap?lit(n):1.)*pit;
  float k=clamp((d+wrap)/(1.+wrap),0.,1.);
  // A shadow straight down, so that whatever is in the air can be read.
  float under=1.;
  for(int i=0;i<3;i++) if(blob[i].w>0.){
    float h=blob[i].y-P.y;
    if(h>.0){
      float r=length((P.xz-blob[i].xz)/vec2(1.,.75))/(blob[i].w*(1.+h*.05));
      under*=1.-.62*smoothstep(1.,.15,r)*smoothstep(9.,.4,h)*clamp(n.y,0.,1.);
    }
  }
  vec3 amb=mix(floorC,sky,n.y*.5+.5)*under;
  vec3 light=sunC*k*mix(1.,s,step(-wrap,d))*mix(1.,under,.55)+amb;
  if(wrap>.3) light+=sunC*vec3(.32,.12,.04)*(1.-k)*.35*under;
  vec3 H=normalize(sun+V);
  float nv=clamp(dot(n,V),0.,1.),edge=pow(1.-nv,3.);
  vec3 o=c*light;
  o+=sunC*pow(clamp(dot(n,H),0.,1.),power)*gloss*s*step(0.,d);
  if(mirror>0.){
    vec3 R=reflect(-V,n);
    vec3 e=mix(floorC*1.1,sky*1.9,smoothstep(-.25,.35,R.y))+sunC*.25*smoothstep(.55,.75,R.y);
    o+=e*(mirror+(1.-mirror)*edge*.55)*mix(1.,s,.3)*under;
  }
  o+=(c*.6+.12)*fuzz*edge*(sky*1.6+sunC*.7*s);
  if(id==6) o=c*1.25;
  // Behind the last shelf the rest of the Heap is a backdrop: paler, so that whatever is in front of it can be read.
  float back=smoothstep(-11.6,-15.5,P.z);
  o=mix(o,mix(vec3(dot(o,vec3(.3,.59,.11))),o,.72)*.8+fog*.24,back);
  float far=length(eye-P);
  o=mix(o,fog,(1.-exp(-max(far-30.,0.)*.011))*.92);
  color=vec4(o,1.);
}`

export const SCREEN_VERT = `
layout(location=0) in vec2 at;
out vec2 uv;
void main(){ uv=at*.5+.5; gl_Position=vec4(at,.99999,1.); }`

export const SKY_FRAG = `
in vec2 uv;
uniform vec3 top,low,sunC;
uniform vec2 size;
uniform float tilt;
out vec4 color;
void main(){
  float h=uv.y+tilt;
  vec3 c=mix(low,top,smoothstep(-.15,1.25,h));
  c+=sunC*.10*exp(-length((uv-vec2(.12,1.05))*vec2(size.x/size.y,1.))*1.6);
  color=vec4(c,1.);
}`

/** How dark the corners are: by depth alone, at half size. */
export const NOOK_FRAG = `
in vec2 uv;
uniform highp sampler2D depth;
uniform vec2 size;
uniform vec2 clip;
uniform float focal;
out vec4 color;
float far(vec2 p){ float z=texture(depth,p).r*2.-1.; return 2.*clip.x*clip.y/(clip.y+clip.x-z*(clip.y-clip.x)); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  float d=far(uv);
  if(d>clip.y*.9){ color=vec4(1.); return; }
  float r=.62*focal/d,a=hash(gl_FragCoord.xy)*6.283,o=0.;
  for(int i=0;i<14;i++){
    float t=(float(i)+.5)/14.,b=a+float(i)*2.4;
    vec2 q=vec2(cos(b),sin(b))*r*t*vec2(1.,1.);
    // Both sides of the point together: a flat ground darkens nothing, however steeply it is seen.
    float e=d-far(uv+q/size),f=d-far(uv-q/size);
    float reach=smoothstep(1.7,.5,max(e,f));
    o+=clamp((e+f)*2.2-.02,0.,1.)*reach;
  }
  color=vec4(1.-clamp(o/14.*1.7,0.,.8));
}`

/** A quarter of the size, only what is out of focus, weighed by how much it is. */
export const SOFT_FRAG = `
in vec2 uv;
uniform sampler2D from;
uniform highp sampler2D depth;
uniform vec2 dir,clip,size;
uniform float first,focus,deep;
out vec4 color;
float far(vec2 p){ float z=texture(depth,p).r*2.-1.; return 2.*clip.x*clip.y/(clip.y+clip.x-z*(clip.y-clip.x)); }
float blur(float d){ return clamp((d-focus-deep)/deep*.55,0.,1.)+clamp((focus-9.-d)/8.,0.,1.); }
void main(){
  vec4 s=vec4(0.);
  for(int i=-4;i<=4;i++){
    vec2 p=uv+dir*float(i)*1.35; float w=exp(-float(i*i)*.11);
    // The first pass comes from the full picture: four points at a time, or every edge leaves a stripe.
    if(first>.5){
      float b=blur(far(p))+.02; vec3 c=vec3(0.);
      for(int k=0;k<4;k++) c+=texture(from,p+(vec2(k&1,k>>1)*2.-1.)/size).rgb;
      s+=vec4(c*.25*b,b)*w;
    }
    else s+=texture(from,p)*w;
  }
  color=s/5.;
}`

export const PRINT_FRAG = `
in vec2 uv;
uniform sampler2D sharp,soft,nook;
uniform highp sampler2D depth;
uniform vec2 size,clip;
uniform float focus,deep,flash;
out vec4 color;
float far(vec2 p){ float z=texture(depth,p).r*2.-1.; return 2.*clip.x*clip.y/(clip.y+clip.x-z*(clip.y-clip.x)); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vec3 c=texture(sharp,uv).rgb;
  vec2 e=1.5/size; float o=0.;
  for(int i=0;i<4;i++) o+=texture(nook,uv+e*(vec2(i&1,i>>1)*2.-1.)).r;
  c*=mix(vec3(.42,.33,.4),vec3(1.),o*.25);
  float d=far(uv);
  float b=clamp((d-focus-deep)/deep*.55,0.,1.)+clamp((focus-9.-d)/8.,0.,1.);
  vec4 s=texture(soft,uv);
  c=mix(c,s.rgb/max(s.a,1e-4),smoothstep(.05,.6,b));
  c*=1.+flash;
  // Film: soft shoulder, a little more colour, corners a touch darker.
  c=c*(1.+c*.16)/(1.+c*.52);
  c=pow(max(c,0.),vec3(1./2.2));
  float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.14);
  vec2 v=uv-.5; c*=1.-dot(v,v)*.28;
  color=vec4(c+(hash(gl_FragCoord.xy)-.5)*.008,1.);
}`
