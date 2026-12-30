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
uniform float ends;
out vec4 color;
${COMMON}
float hash(vec2 p){ return fract(sin(dot(mod(p,289.),vec2(12.9898,78.233)))*43758.5453); }
/** Little bows that come up, travel a bit along the way and go. Each stays in its own square of the map. */
float bows(vec2 p, float size, float px, vec2 way, float fast){
  // No rows: each lies a little further along than the one before.
  p.x+=hash(vec2(floor(p.y/size),size))*size*7.;
  vec2 cell=floor(p/size), f=fract(p/size)-.5;
  float h=hash(cell);
  if(h<.38+size*.0045) return 0.;
  float t=fract(time*(.11+.05*fast)+h*7.), life=smoothstep(0.,.25,t)*(1.-smoothstep(.6,1.,t));
  f=vec2(dot(f,way),dot(f,vec2(-way.y,way.x)));
  f-=vec2((hash(cell+7.)-.5)*.2+(t-.5)*.22*(1.+fast),(hash(cell+3.)-.5)*.5);
  float half_=.1+.13*hash(cell+11.);
  if(abs(f.x)>half_) return 0.;
  float bow=abs(f.y-f.x*f.x*.9+.02)*size, wide=size*.014*(1.-smoothstep(half_*.3,half_,abs(f.x)));
  return life*(1.-smoothstep(wide,wide+px,bow))*(1.-smoothstep(size*.01,size*.04,px));
}
void main(){
  if(cutaway(P,true)) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float px=sizes.z*far/max(-way.y,.02);
  vec2 uv=((P.xz+lay.x)/lay.y+.5)/lay.z;
  vec2 off=abs(uv-.5);
  float floor_=texture(bed,uv).b;
  // Where the land ends the sea is deep, and gets there without a step.
  float deep=mix(P.y-floor_,30.,smoothstep(.46,.5,max(off.x,off.y)));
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
  float fast=length(F);
  vec2 along_=fast>.02?F/fast:vec2(.94,.34);
  float strokes=max(bows(P.xz,5.,px,along_,fast),max(bows(P.xz+31.,19.,px,along_,0.)*.8*smoothstep(40.,90.,far),bows(P.xz+77.,80.,px,along_,0.)*.5*smoothstep(200.,380.,far)));
  white=max(white,strokes*.8*smoothstep(.3,1.2,deep));
#if AS_OLD
  // From below a river is a pane with a few bright lines in it, and whoever walks on it is seen through it.
  if(eye.y<P.y&&fast>.02){
    if(max(white,smoothstep(.62,.72,ripple))<.5) discard;
    color=vec4(mix(low,vec3(1.),.75),0.);
    return;
  }
#endif
  c=mix(c,mix(vec3(1.,.99,.95),low,.12)*mix(shade,glow,sun*.8+.2),white);
  // The sun lies on it in a broken band.
  vec3 up=normalize(vec3((blots(P.xz/9.+time*.02).rg-.5)*.13+(blots(P.zx/33.-time*.01).gb-.5)*.1,1.).xzy);
  float glint=smoothstep(.972,.992,dot(reflect(way,up),key));
  c=mix(c,glow*vec3(1.05,1.,.86),glint*.75*sun);
  // The last twenty metres of a sea that ends are not made yet.
  float rim=ends-max(abs(P.x),abs(P.z))-ripple*2.5;
  if(ends>0.&&rim<20.) c=mix(vec3(.8,.84,.9),vec3(.66,.72,.82),max(gridline(P.xz/4.,.01)*.7,1.-smoothstep(.0,.45,20.-rim)));
  float left=before(P);
  if(left<0.) c=mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6);
  if(left<0.&&dropped(vec3(P.x,0.,P.z),left)>0.) { color=vec4(SHEET,0.); return; }
  c=marked(rung(c,P),P);
  float reach=min(far,mix(far,shadeTo.w*.8,.5));
  c=mix(c,hazy(c,reach,way,P.y),.75);
  c=mix(c,low,smoothstep(700.,5000.,far)*.55);
  color=vec4(c,.5*.7);
}`
