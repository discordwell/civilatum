// The sea, rivers and ponds: calm shapes with a white hem that moves, a few strokes for waves, and the sun lying on it.
import { NEAR } from './eye'
import { AIR } from './light'
import { FOAM, FOAMS_WITHIN } from './foam'
import { FINER } from './paintwork'
import { COMMON } from './shade'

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
  // Seen from below it is drawn as if each point of it lay four and a half times as far off: what sticks out of the water no higher than he with his hats stays in one piece.
  if(eye.y<pos.y) gl_Position.z+=${(2 * NEAR * 0.78).toFixed(4)};
}`

export const WATER_FRAGMENT = `
${AIR}
in vec3 P;
in vec2 F;
uniform sampler2D bed, floors;
uniform float ends;
out vec4 color;
${COMMON}
${FOAM}
float hash(vec2 p){ return fract(sin(dot(mod(p,289.),vec2(12.9898,78.233)))*43758.5453); }
/** How the surface leans, from two swells that cross and a chop that runs with the wind or the river. */
vec2 leaning(vec2 p, vec2 run, float px){
  float t=time*keyWind.w;
  vec2 a=blots(p/23.+vec2(t*.011,-t*.007)).rg+blots(p.yx/17.-vec2(t*.009,t*.012)).gr-1.;
  vec2 b=blots(p/6.1-run*t*.16+vec2(.0,t*.02)).gb+blots(p.yx/4.3+vec2(t*.031,-t*.02)).bg-1.;
  vec2 c=blots(p/1.7-run*t*.55+vec2(t*.05,.3)).br+blots(p.yx/1.3-vec2(t*.06,.1)).rb-1.;
  return a*.09+b*.16*(1.-smoothstep(.2,1.2,px))+c*.17*(1.-smoothstep(.03,.2,px));
}
void main(){
  if(cutaway(P,true)) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float px=sizes.z*far/max(-way.y,.04);
  vec2 g=(P.xz+lay.x)/lay.y, uv=(g+.5)/lay.z, off=abs(uv-.5);
  float fast=length(F);
  vec2 run=fast>.02?F/fast*min(fast,2.):vec2(.25,.1);
  vec2 lean=leaning(P.xz,run,px);
  // Where the land ends the sea is deep, and gets there without a step.
  float deep=mix(P.y-texture(bed,uv).b,30.,smoothstep(.46,.5,max(off.x,off.y)));
  // Rings round him where he floats.
  float r_=length(P.xz-foot.xz), sinks=tide.x-foot.y, wet_=smoothstep(.1,.5,sinks)*(1.-smoothstep(1.4,2.4,sinks))*step(abs(tide.x-P.y),.5);
  float ring=wet_*sin(r_*4.2-time*7.)*exp(-r_*.33)*smoothstep(.6,1.4,r_);
  lean+=ring*.22*(P.xz-foot.xz)/max(r_,.3);
  vec3 n=normalize(vec3(lean.x,1.,lean.y));
  float sun=sunbeam(P,vec3(0.,1.,0.));
  vec4 r=about(P,vec3(0.,1.,0.));
  vec3 light_=glow*sun*.62+shade*r.a;
#if AS_GREY
  vec3 c=lin(mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6))*light_;
#elif AS_CARD
  vec3 c=lin(mix(vec3(.5,.7,.86),vec3(.4,.62,.82),smoothstep(-.06,.06,sin(P.z*1.7+lean.x*6.))))*light_;
#else
  // One sees the ground through it, bent by the waves, and each metre of water takes the red away first.
  float d=max(deep,0.), path=d/max(-way.y,.42);
  vec2 bent=g+(lean*min(d,1.6)*1.4+way.xz*d*.3)/lay.y;
  vec4 f=texelFetch(floors,clamp(ivec2(floor(bent*${FINER}.+.5)),ivec2(0),textureSize(floors,0)-1),0);
  float k=floor(f.a*255.+.5);
  vec3 sand=k==1.||k>15.5?vec3(.62,.5,.3):lin(f.rgb);
  float net=max(0.,1.-abs(blots(P.xz/2.6+lean*.5+time*.02).b+blots(P.zx/2.1-time*.017).b-1.)*7.);
  sand*=light_*(.8+.9*net*net*sun*smoothstep(.05,.5,d)*(1.-smoothstep(10.,45.,far)));
  vec3 body=mix(vec3(.015,.44,.47),vec3(.008,.16,.4),smoothstep(1.,6.,d));
#if AS_STORM
  body=mix(top,vec3(.05,.03,.1),.4); 
#elif AS_SUNSET
  body=mix(vec3(.32,.07,.16),vec3(.05,.03,.16),smoothstep(1.,7.,d));
#endif
  body*=light_*1.25;
  vec3 c=mix(body,sand,exp(-path*vec3(1.25,.38,.3)));
  // The sky lies on it, the more the flatter one looks, and the sun in pieces.
  float fresnel=.03+.97*pow(1.-max(dot(n,-way),0.),5.);
  vec3 back=reflect(way,n);
  back.y=abs(back.y)+.02;
  c=mix(c,airAt(normalize(back))*(.45+.55*r.a),min(fresnel,.55)*mix(1.,.5,smoothstep(40.,260.,far)));
  // Near by each wave has its own spark; far out they run together to a sheen.
  float out_=smoothstep(50.,240.,far);
  vec3 up=normalize(vec3(lean.x*mix(1.5,.3,out_),1.,lean.y*mix(1.5,.3,out_)));
  c+=glow*pow(max(dot(reflect(way,up),key),0.),mix(260.,46.,out_))*sun*mix(7.,.75,out_)*(1.-discNight.w*.5);
  c+=glow*pow(max(dot(back,key),0.),9.)*.1*sun;
#endif
  // Foam at the edge: it comes in, breaks up into lace, and runs back.
  float w=max(fwidth(deep),.004), lace=blots(P.xz/3.3+lean*.4).b*.6+blots(P.zx/1.1-lean*.3).g*.4;
  float swing=sin(time*.8+blots(P.xz/41.).r*11.), hem=1.-smoothstep(.02,.1+w,deep-.06-.07*swing-.16*(lace-.5));
  float come=fract(deep*.55+time*.11+(blots(P.xz/13.).g-.5)*.9), line=smoothstep(.0,.1,come)*(1.-smoothstep(.1,.42,come))*(1.-smoothstep(.35,1.7,deep))*(1.-smoothstep(.25,.8,w));
  float white=max(hem,line*smoothstep(.44,.6,lace+.12*line));
  // White horses out at sea, and streaks where a river is in a hurry.
  float crest=smoothstep(.72,.86,blots(P.xz/vec2(47.,19.)+time*vec2(.004,.012)).b)*smoothstep(.55,.7,lace)*smoothstep(2.,5.,deep)*.45*(1.-smoothstep(50.,170.,far));
  vec2 along_=fast>.02?F/fast:vec2(1.,0.);
  vec2 s=vec2(dot(P.xz,along_)-time*fast,dot(P.xz,vec2(-along_.y,along_.x)));
  float streak=fast>.02?smoothstep(.62,1.,blots(s*vec2(.04,.27)).b*.75+.25*lace)*.5*(1.-smoothstep(20.,90.,far)*.7):0.;
  white=max(white,max(crest,streak));
  white=max(white,wet_*smoothstep(.35,.9,ring*1.6+.6*(lace-.5))*.8);
  if(foams>0.&&r_<${FOAMS_WITHIN}.) white=max(white,foamed(P.xz+lean*.5,lace));
#if AS_OLD
  // From below a river is a pane with a few bright lines in it, and whoever walks on it is seen through it.
  if(eye.y<P.y&&fast>.02){
    if(max(white,smoothstep(.62,.72,lace))<.5) discard;
    color=vec4(packed(mix(low,vec3(1.),.75)),0.);
    return;
  }
#endif
  c=mix(c,vec3(.93,.95,.94)*(light_*1.05+shade*.1),clamp(white,0.,1.)*.92);
  // The last twenty metres of a sea that ends are not made yet.
  float rim=ends-max(abs(P.x),abs(P.z))-lean.x*20.;
  vec3 bare=lin(mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6))*light_;
  if(ends>0.&&rim<20.) c=mix(bare,lin(vec3(.6,.67,.8))*light_,max(gridline(P.xz/4.,.01)*.7,1.-smoothstep(.0,.45,20.-rim)));
  float left=before(P);
  if(left<0.) c=bare;
  if(left<0.&&dropped(vec3(P.x,0.,P.z),left)>0.) { color=vec4(packed(SHEET/film.x),SOLID); return; }
  float reach=min(far,mix(far,shadeTo.w*.8,.5));
  c=mix(c,hazy(c,reach,way,P.y),.8);
  c=mix(c,airAt(vec3(way.x,.01,way.z)),smoothstep(500.,4000.,far)*.8);
  color=vec4(packed(c),SOLID);
}`
