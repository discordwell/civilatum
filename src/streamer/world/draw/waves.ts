// The sea, rivers and ponds: calm shapes with a white hem that moves, a few strokes for waves, and the sun lying on it.
import { NEAR } from './eye'
import { AIR } from './light'
import { FOAM, FOAMS_WITHIN } from './foam'
import { FINER } from './paintwork'
import { COMMON } from './shade'
import { UNDERSKY } from './undersky'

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
  // Seen from below, as a river of 1985 is, it is drawn as if each point of it lay four and a half times as far off: what sticks out of the water no higher than he with his hats stays in one piece.
  // On the ground of the sea it is where it is, and hides whatever stands over it.
  if(eye.y<pos.y&&lampHue.w>=0.) gl_Position.z+=${(2 * NEAR * 0.78).toFixed(4)};
}`

/** From 0 to 1 while x goes from a to b, upwards or downwards: smoothstep promises nothing where a is the larger one. */
const FADE = 'float fade(float a, float b, float x){ float u=clamp((x-a)/(b-a),0.,1.); return u*u*(3.-2.*u); }\n'

/** Of a bay whose waves stand up (bay.ts): each point of its net goes where the shape says, and leans as its neighbours do. */
export const bayVertex = (shape: string): string => `
${AIR}
layout(location=0) in vec2 at;
uniform mat4 vp;
uniform vec4 bayNow;
uniform highp sampler2D heights;
out vec3 P;
out vec2 F;
out vec3 N;
out vec4 how;
${FADE}${shape}
float ground(vec2 p){
  vec2 g=(p+lay.x)/lay.y, i=floor(g), f=g-i;
  ivec2 a=ivec2(i), b=a+1;
  return mix(mix(texelFetch(heights,a,0).r,texelFetch(heights,ivec2(b.x,a.y),0).r,f.x),mix(texelFetch(heights,ivec2(a.x,b.y),0).r,texelFetch(heights,b,0).r,f.x),f.y);
}
vec3 on(vec2 p, out vec4 h){ vec2 r=rolled(p,ground(p),h); return vec3(p.x,r.x,p.y+r.y); }
void main(){
  vec4 h;
  F=vec2(0.);
  P=on(at,how);
  vec3 a=on(at+vec2(.9,0.),h)-P, b=on(at-vec2(0.,.3),h)-P;
  vec3 n=cross(a,b);
  N=n/max(length(n),1e-4);
  gl_Position=vp*vec4(P,1.);
}`

export const bayFragment = (shape: string): string => water(`uniform vec4 bayNow;\n${FADE}${shape}`)

/** Water, everywhere the same. `bay`: what a sea adds to it whose waves stand up. It is handed in, and does not take the place of a comment: the build takes those out of every program, and
 * on Big Cheese's own page the sea could not be drawn (2026-12-31). */
const water = (bay: string): string => `
${AIR}
in vec3 P;
in vec2 F;
#ifdef BAY
in vec3 N;
in vec4 how; // foam; light it lets through; metres behind the edge of what runs up the sand; how much of a great one
${bay}
#endif
uniform sampler2D bed, floors;
uniform float ends;
out vec4 color;
${COMMON}
${UNDERSKY}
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
/**
 * The sea from below: a ceiling that moves and shines, and of all that is over it one sees light and nothing else. Straight up it is a window; the flatter one looks the more it is a mirror, for
 * what is down here, and there only the side of a wave that leans over lets the light in. As far off as the air down here goes it is that air: so there is no edge where it meets the ground.
 */
vec3 ceiling(vec3 way, float far, vec2 lean, float px){
  vec3 down=normalize(vec3(lean.x*2.6,-1.,lean.y*2.6));
  float c_=max(-dot(way,down),0.), in_=smoothstep(-.42,.5,1.-1.777*(1.-c_*c_));
  float a=blots(P.xz/3.1+lean*.6+time*.03).b+blots(P.zx/2.3-time*.026).b, b=blots(P.xz/9.+lean-time*.012).g+blots(P.zx/7.-time*.015).g;
  float near_=1.-smoothstep(10.,60.,far), net=max(0.,1.-abs(a-1.)*4.5)*(1.-smoothstep(.03,.2,px)), wide=smoothstep(.75,1.25,b);
  float over_=smoothstep(.04,.5,way.y);
  vec3 body=airAt(vec3(way.x,.02,way.z)), light_=glow*vec3(.6,1.,.93);
  vec3 c=body*(.7+.6*wide)+light_*(net*net*(.45+.8*in_)+(.16+.34*over_)*wide*near_+.14*over_);
  c=mix(c,light_*(1.1+.9*wide),in_*(.3+.7*wide)*(.45+.55*over_));
  return hazy(c,far,way,P.y);
}
void main(){
  if(cutaway(P,true)) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float px=sizes.z*far/max(abs(way.y),.04);
  vec2 g=(P.xz+lay.x)/lay.y, uv=(g+.5)/lay.z, off=abs(uv-.5);
  float fast=length(F);
  vec2 run=fast>.02?F/fast*min(fast,2.):vec2(.25,.1);
  vec2 lean=leaning(P.xz,run,px);
  if(lampHue.w<0.&&eye.y<P.y){ color=vec4(packed(ceiling(way,far,lean,px)),SOLID); return; }
  // Where the land ends the sea is deep, and gets there without a step.
  float deep=mix(P.y-texture(bed,uv).b,30.,smoothstep(.46,.5,max(off.x,off.y)));
  // Rings round him where he floats; when he goes fast he leaves them behind, and they had run along with a speedboat like a target (2026-12-31).
  float r_=length(P.xz-foot.xz), sinks=tide.x-foot.y, wet_=smoothstep(.1,.5,sinks)*(1.-smoothstep(1.4,2.4,sinks))*step(abs(tide.x-P.y),.5);
  if(foams>0.) wet_*=1.-smoothstep(.12,.5,wake[0].w);
  float ring=wet_*sin(r_*4.2-time*7.)*exp(-r_*.33)*smoothstep(.6,1.4,r_);
  lean+=ring*.22*(P.xz-foot.xz)/max(r_,.3);
  vec3 n=normalize(vec3(lean.x,1.,lean.y));
#ifdef BAY
  float off_=offShore(P.xz), wall=1.-smoothstep(.35,.9,N.y);
  // Where it folds over two sides look away from each other, and between them there is nothing to make a length of.
  vec3 N_=N/max(length(N),.05);
  n=N_+vec3(lean.x,0.,lean.y)*mix(1.,1.5,wall);
  n/=max(length(n),.05);
  // The side that is turned away from the sun is in its own shade, and there one sees through it: the thinner, the brighter. In every style, for the last line needs it.
  float away=fade(.45,-.35,dot(N_,key)), against=max(dot(way,normalize(vec3(key.x,key.y*.35,key.z))),0.);
#endif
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
#elif AS_ALP
  // Melted snow: clear, a breath of green in it, and dark where it is deep.
  body=mix(vec3(.034,.1,.082),vec3(.011,.042,.042),smoothstep(.6,5.,d));
#endif
  body*=light_*1.25;
#ifdef BAY
  body*=1.-.6*away*mix(1.-how.y,.75,how.w);
  float veins=.72+.56*blots(vec2(P.x*.21,P.y*.5+P.z*.08-time*.05)).g;
  // Right under the crest it is thin, and as green as a bottle.
  vec3 thru=glow*sun*mix(vec3(.02,.42,.37),vec3(.2,.78,.42),smoothstep(.55,1.,how.y))*how.y*(.25+.95*against*against)*mix(.35,1.,away)*veins;
#endif
  vec3 c=mix(body,sand,exp(-path*vec3(1.25,.38,.3)));
#ifdef BAY
  c+=thru;
#endif
  // The sky lies on it, the more the flatter one looks, and the sun in pieces.
  float fresnel=.03+.97*slanted(-dot(n,way),5.);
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
#ifdef BAY
  // Here the foam comes from the waves themselves: where they break, what they leave behind, and the edge that runs up the sand.
  vec2 q_=P.xz+vec2(0.,-P.y*.8)+lean*.35;
  float big_=blots(q_/3.4).b, small_=blots(q_.yx/1.25+big_*.23).g, dots=blots(q_/.41).r;
  // Threads between bubbles, thicker where there is more of it.
  float fine=clamp(1.-abs(big_+small_-1.)*3.1+(dots-.5)*.55,0.,1.);
  float foam=how.x*1.25, ashore=fade(3.,.5,off_);
  foam=max(foam,ashore*max(1.2*(1.-smoothstep(.1,.75+.6*lace,how.z)),.62*(1.-smoothstep(.4,6.5,how.z))));
  hem*=1.-fade(4.,2.,off_);
  line=line*.55*smoothstep(2.,5.,off_);
  float froth=smoothstep(1.-foam,1.62-foam,fine)*smoothstep(0.,.12,foam);
  hem=max(hem,froth*(.8+.35*dots));
#endif
  float white=max(hem,line*smoothstep(.44,.6,lace+.12*line));
  // White horses out at sea, and streaks where a river is in a hurry.
  float crest=smoothstep(.72,.86,blots(P.xz/vec2(47.,19.)+time*vec2(.004,.012)).b)*smoothstep(.55,.7,lace)*smoothstep(2.,5.,deep)*.45*(1.-smoothstep(50.,170.,far));
  vec2 along_=fast>.02?F/fast:vec2(1.,0.);
  vec2 s=vec2(dot(P.xz,along_)-time*fast,dot(P.xz,vec2(-along_.y,along_.x)));
  float streak=fast>.02?smoothstep(.62,1.,blots(s*vec2(.04,.27)).b*.75+.25*lace)*.5*(1.-smoothstep(20.,90.,far)*.7):0.;
#if AS_ALP
  // It stands in a trough: no white horses, and hardly a streak.
  streak*=.12; crest=0.;
#endif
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
  vec3 foam_=vec3(.93,.95,.94);
#ifdef BAY
  // Where there is much of it it lies in lumps, with green water in the hollows between them.
  float lumps=clamp(.5+(big_-.5)*1.5+(small_-.5)*1.3+(dots-.5)*.7,0.,1.);
  foam_=mix(vec3(.93,.95,.94),mix(vec3(.42,.68,.68),vec3(1.,1.,.97),smoothstep(.12,.72,lumps)),smoothstep(.45,1.,foam));
#endif
  c=mix(c,foam_*(light_*1.05+shade*.1),clamp(white,0.,1.)*.92);
  // The last metres of a sea that ends are not made yet.
  float rim=ends-max(abs(P.x),abs(P.z))-lean.x*20.;
  vec3 bare=lin(mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6))*light_;
#ifdef BAY
  // In a bay only the last three: whoever slides off the giant's tail comes down in water, and not on what is not there yet.
  float later=mix(3.,20.,smoothstep(84.,111.,abs(P.x)));
#else
  float later=20.;
#endif
  if(ends>0.&&rim<later) c=mix(bare,lin(vec3(.6,.67,.8))*light_,max(gridline(P.xz/4.,.01)*.7,1.-smoothstep(.0,.45,later-rim)));
  float left=before(P);
  if(left<0.) c=bare;
  if(left<0.&&dropped(vec3(P.x,0.,P.z),left)>0.) { color=vec4(packed(SHEET/film.x),SOLID); return; }
#if AS_TRASH
  // From high above it has no straight edge and no corner: banks of the clouds that lie round it (sky.ts) come in over what is not made yet.
  float above_=smoothstep(25.,90.,eye.y-P.y), bank=99.;
  if(ends>0.&&above_>0.){
    vec3 far_=blots(P.xz/310.+time*.0003), near_=blots(P.zx/83.-time*.0007);
    bank=170.-length(max(abs(P.xz)-(ends-170.),0.))-above_*(24.+130.*smoothstep(.35,.75,far_.r*.65+near_.g*.35)+18.*(near_.b-.5));
  }
#endif
  float reach=min(far,mix(far,shadeTo.w*.8,.5));
  c=mix(c,hazy(c,reach,way,P.y),.8);
  c=mix(c,airAt(vec3(way.x,.01,way.z)),smoothstep(500.,4000.,far)*.8);
#if AS_TRASH
  if(bank<30.){
    vec3 lit, dim, air;
    clouded(way,lit,dim,air);
    // Where they begin they are thick and white.
    c=mix(undersky(airAt(way),way,sizes.z*1.2,lit,dim)+lit*.25*smoothstep(-24.,2.,bank)*smoothstep(0.,.22,-way.y),c,smoothstep(0.,30.,bank));
  }
#endif
#ifdef BAY
  // Against the light, and through the side that is in the shade, one sees who comes with a great one, and from behind it is water like all the other; up the sand it ends in threads.
  float rag=fade(3.,1.,off_), ends_=smoothstep(.0,.3,how.z+.5-.95*lace-.25*(dots-.5))*(1.-smoothstep(.42,.62,P.y+.3*(lace-.5)));
  color=vec4(packed(c),(1.-.6*how.w*max(smoothstep(.1,.6,against),away)*(1.-clamp(white,0.,1.))*smoothstep(.25,1.3,P.y))*mix(1.,ends_,rag));
#else
  color=vec4(packed(c),SOLID);
#endif
}`
export const WATER_FRAGMENT = water('')
