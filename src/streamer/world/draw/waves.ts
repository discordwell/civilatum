// The sea, rivers and ponds: calm shapes with a white hem that moves, a few strokes for waves, and the sun lying on it.
import { AIR } from './light'
import { COMMON } from './surface'

export const WATER_VERTEX = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec2 flow;
uniform mat4 vp;
out vec3 P;
out vec2 F;
void main(){
  P=pos; F=flow;
  gl_Position=vp*vec4(pos,1.);
}`

export const WATER_FRAGMENT = `
${AIR}
in vec3 P;
in vec2 F;
uniform sampler2D bed;
out vec4 color;
${COMMON}
float hash(vec2 p){ return fract(sin(dot(mod(p,289.),vec2(12.9898,78.233)))*43758.5453); }
/** Little bows that come up, travel a bit and go. */
float bows(vec2 p, float size, float px){
  vec2 q=p/vec2(size,size*.42);
  vec2 cell=floor(q), f=fract(q)-.5;
  float h=hash(cell), t=fract(time*.11+h*7.);
  f.x+=(hash(cell+7.)-.5)*.3;
  f.y+=(hash(cell+3.)-.5)*.4;
  float life=smoothstep(0.,.25,t)*(1.-smoothstep(.6,1.,t))*step(.42,h);
  float half_=.13+.17*hash(cell+11.);
  float bow=abs(f.y-(f.x*f.x)*1.7+.05)*size*.42;
  float wide=size*.017*(1.-smoothstep(half_*.3,half_,abs(f.x)));
  return life*(1.-smoothstep(wide,wide+px,bow))*(1.-step(half_,abs(f.x)))*(1.-smoothstep(size*.01,size*.04,px));
}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float px=sizes.z*far/max(-way.y,.02);
  vec2 uv=((P.xz+lay.x)/lay.y+.5)/lay.z;
  vec2 off=abs(uv-.5);
  float floor_=texture(bed,uv).b;
  float deep=max(off.x,off.y)>.5?30.:P.y-floor_;
  float ripple=blots(P.xz/11.+time*.012).g+blots(P.zx/7.-time*.017).b-1.;
  vec3 c;
#if AS_GREY
  c=mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6);
#elif AS_CARD
  c=mix(vec3(.5,.7,.86),vec3(.4,.62,.82),smoothstep(-.02,.02,sin(P.z*1.7+ripple)));
#else
  vec3 blue=mix(top*vec3(.72,.86,.92),vec3(.02,.44,.62),.42), pale=mix(vec3(.36,.87,.82),low,.18);
#if AS_STORM
  blue=top*.8+low*.08; pale=mix(top,low,.35);
#elif AS_SUNSET
  blue=mix(top,vec3(.3,.12,.42),.4); pale=mix(low,vec3(.93,.42,.5),.6);
#endif
  float wet=max(deep,0.);
  c=mix(pale,blue,smoothstep(.2,1.4,wet+ripple*.5)*.45+smoothstep(2.2,3.4,wet+ripple*1.2)*.55);
  c*=.97+.06*smoothstep(-.06,.06,ripple);
#endif
  float sun=sunbeam(P,vec3(0.,1.,0.));
  c*=mix(shade*.96,vec3(1.),sun);
  // It holds the sky the flatter one looks at it.
  float slip=pow(max(1.-max(-way.y,0.),0.),4.);
  c=mix(c,mix(low,top,.45),slip*.55);
  // The hem: always one line at the land, and others that come in to it.
  float w=max(fwidth(deep),.004);
  float beat=sin(time*.9+blots(P.xz/37.).r*9.);
  float hem=1.-smoothstep(0.,w,deep-.1-.05*beat-.1*(ripple+.2));
  float come=fract(deep*.62+time*.14+ripple*.35);
  float line=smoothstep(.0,.04,come)*(1.-smoothstep(.1,.16+w*.4,come))*(1.-smoothstep(.5,1.75,deep))*(1.-smoothstep(.25,.8,w));
  line*=smoothstep(.36,.5,blots(P.xz/6.+time*.01).b);
  float white=max(hem,line*.85);
  vec2 along_=length(F)>.02?mat2(F.x,-F.y,F.y,F.x)*P.xz/max(length(F),.02)-vec2(time*length(F),0.):vec2(P.x*.94+P.z*.34,P.z*.94-P.x*.34);
  float strokes=max(bows(along_,5.,px),max(bows(along_+31.,19.,px)*.8,bows(along_+77.,80.,px)*.5));
  white=max(white,strokes*.8*smoothstep(.3,1.2,deep));
  c=mix(c,mix(vec3(1.,.99,.95),low,.12)*mix(shade,glow,sun*.8+.2),white);
  // The sun lies on it in a broken band.
  vec3 up=normalize(vec3((blots(P.xz/9.+time*.02).rg-.5)*.13+(blots(P.zx/33.-time*.01).gb-.5)*.1,1.).xzy);
  float glint=smoothstep(.972,.992,dot(reflect(way,up),key));
  c=mix(c,glow*vec3(1.05,1.,.86),glint*.75*sun);
  float reach=min(far,mix(far,shadeTo.w*.8,.5));
  c=mix(c,hazy(c,reach,way,P.y),.75);
  c=mix(c,low,smoothstep(700.,5000.,far)*.55);
  color=vec4(c,.5*.7);
}`
