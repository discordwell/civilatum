// He, as he is in the finished game: the same mouse on the same bones (fit.ts), but alive. Hair (coat.ts), skin with blood in it, wet eyes, an enamelled helmet with a leather strap, and a wheel out of a cellar
// (wheel.ts), all of it in the light that falls on the stone beside him. The colours in here are those of the thing in white daylight, as light.
import { AIR } from '../light'
import { MIEN } from '../mien'
import { LIP } from '../portrait'
import { names } from '../sculpt'
import { COMMON } from '../shade'
import { COAT, COAT_VERTEX, PORTS, SHADED, STRANDS } from './coat'
import { WHEEL } from './wheel'

export { COAT_VERTEX }

const TOOLS = `
vec3 safe(vec3 n){return n/max(.000001,length(n));}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float spot(vec2 q){return exp(-dot(q,q));}
/** A shine: how much of a light one sees in something so rough. */
float gloss(float nh,float nl,float nv,float rough){
  float a=max(rough*rough,.002), a2=a*a, d=nh*nh*(a2-1.)+1.;
  return min(a2/(3.14159*d*d)*nl/max(4.*mix(nl*nv,.5*(nl+nv),a),.05),40.)*3.14159;
}
/** The world in something smooth: the sky, white peaks and the sea of clouds under it, and lower down the land he is on. */
vec3 shown(vec3 d,vec4 r,float rough){
  float soft=.02+rough*.5, az=atan(d.z,d.x);
  vec3 up_=airAt(safe(vec3(d.x,max(d.y,.02+.3*rough),d.z)));
  float ridge=.07+.035*sin(az*4.+1.2)+.022*sin(az*11.)+.012*sin(az*27.+2.), snow=.5+.5*sin(az*31.+d.y*70.);
  vec3 far_=mix(alpPeakSky.rgb*.8,alpPeak.rgb*.3,.55*snow), cloud=mix(alpHollow.rgb,alpCrest.rgb,.34+.2*sin(az*9.+1.)), land_=r.rgb*1.5+shade*vec3(.05,.075,.035)+glow*vec3(.02,.028,.009);
  vec3 c=mix(far_,up_,smoothstep(ridge-soft*.6,ridge+soft*.6,d.y));
  c=mix(cloud,c,smoothstep(-soft*.5,soft*.5+.006,d.y-.004));
  return mix(land_,c*mix(1.,r.a,.7),smoothstep(-.16-soft,-.07+soft*.4,d.y));
}
`

const HAIR = `
${SHADED}/** What all the lamps there are throw on a white thing that looks that way: it goes in beside the light of the sky, and each stuff answers it in its own colour. */
vec3 lamps(vec3 n){ return lamped(vec3(1.),P,n)+lamplight(vec3(1.),P,n); }
/** A lock on his head: that is his face. */
float strand_face(){ return K==Face?1.:0.; }
/** A hair, or many side by side: light comes off it as from a thread, once white and once in its own colour, and where it stands before the sun it goes through. T: along it, t: from the root to the tip. */
vec3 threads(vec3 c,vec3 n,vec3 T,vec3 V,float sun,vec3 sky,float t,float own){
  float TL=dot(T,key), TV=dot(T,V), nl=dot(n,key), nv=dot(n,V), sinL=sqrt(max(0.,1.-TL*TL)), sinV=sqrt(max(0.,1.-TV*TV));
  float turn=smoothstep(-.32,.95,nl), wet=upon.x;
  vec3 lit=c*(glow*sun*turn*(.42+.58*sinL)+sky*(.74+.26*t));
  // From hair to hair, and out again: what is pale shines from inside.
  lit+=c*c*(glow*sun*turn*.42+sky*.3)*t;
  vec3 H=halfway(-V);
  float TH=dot(T,H), a=TH+.09+(own-.5)*.09, b=TH-.13+(own-.5)*.14, on=sun*smoothstep(-.15,.3,nl);
  lit+=glow*on*(.05+.1*wet)*pow(sqrt(max(0.,1.-a*a)),mix(90.,190.,wet))*(.25+.75*t);
  lit+=glow*on*c*.62*pow(sqrt(max(0.,1.-b*b)),17.)*t;
  // Before the sun: a seam of gold.
  float ahead=pow(sat(dot(-V,key)*.62+.38),3.), rim=pow(1.-sat(abs(nv)),1.35);
  lit+=glow*(.4+.6*sun)*(c*2.4+vec3(.62,.36,.13))*ahead*rim*(.2+2.3*t*t)*sinV*worn_();
  return lit;
}
/** How his own shape keeps the sky off him. */
float nook(vec3 r){
  if(K==Face||K==Lid){
    float z=abs(r.z);
    return 1.-.42*spot(vec2((z-.364)*5.2,r.y*5.4))*smoothstep(.31,.47,r.x)-.3*smoothstep(.13,.33,r.y)-.3*spot(vec2(z*3.,(r.y+.52)*6.))-.3*(1.-smoothstep(-.5,-.3,r.y))*(1.-smoothstep(.1,.5,r.x));
  }
  if(K==Collar) return .62;
  if(K==Coat) return 1.-.4*smoothstep(.12,.42,r.y)-.3*(1.-smoothstep(-.5,-.25,r.y));
  if(K==Wool) return .72+.28*smoothstep(.1,.8,detail.x);
  return 1.;
}
`

const FLESH = `
/** Skin: the light goes in white and comes out red. \`thin\`: how much of the sun behind it gets through. */
vec3 flesh(vec3 c,vec3 n,vec3 V,float sun,vec4 r,vec3 lamp_,float rough,float shine_){
  float l=dot(n,key);
  vec3 turn=smoothstep(vec3(-.5,-.2,-.12),vec3(.86,.92,.95),vec3(l));
  vec3 lit=c*(glow*turn*sun+dome(n)*r.a+r.rgb+lamp_);
  lit+=c*vec3(.5,.1,.06)*(glow*sun*.25*(1.-abs(l))+shade*.16*r.a);
  vec3 H=halfway(-V);
  lit+=glow*sun*gloss(sat(dot(n,H)),sat(l),sat(dot(n,V)),rough)*.035*shine_;
  return lit+shown(reflect(-V,n),r,rough)*mix(.03,.35,pow(1.-sat(dot(n,V)),5.))*(1.-.7*rough)*shine_;
}
/** Veins in an ear: they come out of its root, fork, and get thinner. q: where on it, from the root. */
float veins(vec2 q){
  float r=length(q), a=atan(q.x,q.y), v=0.;
  for(int i=0;i<5;i++){
    float k=float(i)-2., way=k*.36+.13*sin(k*5.1+r*6.3)+.05*sin(r*17.+k*3.), wide=.02*(1.-.62*r)/max(r,.12);
    v=max(v,(1.-smoothstep(wide*.25,wide,abs(a-way)))*(1.-smoothstep(.78,.92,r)));
    float from=.26+.09*fract(k*.37+.5), fork=way+(mod(float(i),2.)<.5?1.:-1.)*max(r-from,0.)*.62;
    v=max(v,.7*(1.-smoothstep(wide*.2,wide*.72,abs(a-fork)))*smoothstep(from,from+.04,r)*(1.-smoothstep(.66,.84,r)));
  }
  return v;
}
/** The one or the other of two ways round, whichever has no seam here. */
vec4 round_about(float turn,float along,vec2 many){
  float other=fract(turn+.5);
  vec2 a=vec2(turn*many.x,along*many.y), b=vec2(other*many.x,a.y), ax=dFdx(a), ay=dFdy(a), bx=dFdx(b), by=dFdy(b);
  bool one=abs(ax.x)+abs(ay.x)<=abs(bx.x)+abs(by.x);
  float finer_=exp2(again.w);
  return textureGrad(pelt,a,(one?ax:bx)*finer_,(one?ay:by)*finer_);
}
`

const EYES = `
/** An eye. d: where on the ball, as his head sees it. Behind the clear front lies the iris, as deep as it does in an eye, and round the pupil; before it the world stands in it. */
vec3 beaded(vec3 n,vec3 V,vec3 d,float sun,vec4 r,vec3 lamp_){
  vec3 gaze=looks_.xyz, v=safe(V*mat3(pose[0])), key_=safe(key*mat3(pose[0]));
  vec3 x=safe(cross(vec3(0.,1.,0.),gaze)), y=cross(gaze,x);
  // Frightened it is small, with white all round.
  float small=1.+.4*face.y, wide=mix(.55,.33,sat(face.y))*mix(1.,1.18,discNight.w);
  vec3 in_=refract(-v,d,.74);
  float to=(.66-dot(d,gaze))/min(dot(in_,gaze),-.12);
  vec3 p=d+in_*max(to,0.);
  vec2 iris=vec2(dot(p,x)*(1.+.12*mood.w),dot(p,y))*small*1.16;
  float q=length(iris), ang=atan(iris.y,iris.x+1e-5), front=dot(d,gaze), edge_=length(vec2(dot(d,x)*(1.+.12*mood.w),dot(d,y)))*small;
  if(front<0.) edge_=2.-edge_;
  vec4 fibre=texture(pelt,vec2(ang*.4775,q*.33+.1),again.w), blots_=texture(pelt,iris*.21+.3,again.w);
  // Amber near the pupil, then deep brown, and a dark ring at its edge.
  vec3 brown=mix(vec3(.175,.068,.021),vec3(.06,.022,.009),smoothstep(.5,.84,q+.12*(fibre.r-.5)));
  brown*=.55+1.05*fibre.r+.5*(blots_.b-.5);
  brown=mix(brown,vec3(.012,.005,.003),smoothstep(.62,.9,q));
  // The sun goes in on one side and lights the other one from within.
  vec2 lit_=vec2(dot(key_,x),dot(key_,y));
  float glows=sat(.45-.85*dot(iris,lit_)/max(q,.1))*smoothstep(.2,.55,q);
  vec3 c=brown*((glow*sun*(.35+1.5*glows)*sat(.25+dot(gaze,key_))+dome(n)*.8+r.rgb+lamp_*1.4)*1.5);
  c=mix(c,vec3(.0016,.001,.001),1.-smoothstep(wide-.035,wide+.02,q+.03*(fibre.g-.5)));
  // Stars before them: round and round it goes.
  if(mood.y>0.) c=mix(c,mix(vec3(.75,.7,.6),vec3(.02,.01,.01),smoothstep(-.15,.15,sin(ang*sign(P.x)+edge_*13.-mood.z*.21))),sat(mood.y*1.6)*(1.-smoothstep(.9,1.05,edge_))*.8);
  // The white of it, seldom seen: ivory, with a little blood towards the corners.
  float white=smoothstep(.86,.97,edge_);
  vec3 pale=mix(vec3(.66,.6,.52),vec3(.55,.27,.2),smoothstep(1.05,1.7,edge_)*.7);
  c=mix(c,pale*(glow*sun*smoothstep(-.3,.9,dot(n,key))+dome(n)*r.a+r.rgb+lamp_),white);
  // The lids stand before the sky, and throw a shadow on the ball.
  float under=-dot(d,lid_.xyz), over=-dot(d,sill_.xyz), lid=smoothstep(.0,.42,under)*mix(.55,1.,smoothstep(.0,.22,over));
  c*=.3+.7*lid;
  // What stands in it: sky, clouds, and the sun; sharp, for it is wet.
  float nv=sat(dot(n,V)), fres=.035+.965*pow(1.-nv,5.);
  vec3 R=reflect(-V,n), world_=shown(R,r,.13);
  c=mix(c,world_,min(fres+.045,.55)*mix(.3,1.,smoothstep(.0,.2,under)));
  vec3 right=safe(cross(vec3(0.,1.,0.),V)), up_=cross(V,right), H=safe(V+key);
  vec2 at=vec2(dot(n,right),dot(n,up_)), sun_=vec2(clamp(dot(H,right),-.36,.36),clamp(dot(H,up_),.26,.42))+vec2(looks_.w,lid_.w);
  // Two lights in each, always: the brighter one towards the sun, round, soft at its edge, the other one opposite, where that comes back from the ground.
  vec2 off=(at-sun_)*vec2(1.,.92);
  float light_=1.-smoothstep(.09-.035*discNight.w,.155-.05*discNight.w,length(off)), back=spot((at+sun_*vec2(1.05,1.))*vec2(5.5,8.));
  vec3 bright_=mix(airAt(vec3(.0,.5,.0))*1.6+glow*1.1,glow*2.6,.3+.5*sun)*mix(1.,.55,discNight.w)+min(lamp_,vec3(1.))*1.2*discNight.w;
  c+=bright_*(light_*.95+.12*spot(off*6.))*step(0.,dot(n,V));
  c+=(r.rgb*.9+alpHollow.rgb*.24+glow*.05)*back*.55;
  c+=glow*sun*gloss(sat(dot(n,H)),sat(dot(n,key)),nv,.1)*.02;
  // And along the lower lid it is wet.
  c+=(bright_*.3+world_*.3)*(1.-smoothstep(.012,.05,abs(over-.035)))*smoothstep(.1,.5,under);
  return c;
}
/** A damp nose: black, with fine cells, two nostrils, and the sky on it. */
vec3 nosed(vec3 n,vec3 V,vec3 d,float sun,vec4 r,vec3 lamp_,float px){
  float z=abs(d.z), fine=1.-smoothstep(.003,.009,px);
  vec2 q=vec2(d.z*.5,d.y*.42)*1.9;
  float h=texture(pelt,q,again.w).a, hx=texture(pelt,q+vec2(.004,0.),again.w).a-h, hy=texture(pelt,q+vec2(0.,.004),again.w).a-h;
  vec3 w=safe(n+(mat3(pose[0])*vec3(0.,-hy,-hx))*1.25*fine/max(length(pose[0][0].xyz),.01));
  // Commas: round inside, and drawn out to the side.
  vec2 o=vec2(z-.5,d.y+.2);
  float hole=1.-smoothstep(.0,.075,length(vec2(o.x*.8,o.y+.9*max(o.x,0.)*o.x*3.))-.13);
  hole*=smoothstep(.1,.35,d.x);
  float groove=(1.-smoothstep(.0,.06,z))*(1.-smoothstep(-.5,-.05,d.y));
  vec3 c=mix(vec3(.013,.0085,.008),vec3(.05,.026,.022),(1.-smoothstep(-.9,-.1,d.y))*.8);
  c*=(.65+.5*h)*(1.-.85*hole)*(1.-.5*groove);
  vec3 H=safe(V+key);
  vec3 lit=c*(glow*sun*smoothstep(-.3,.9,dot(n,key))+dome(n)*r.a+r.rgb+lamp_);
  float shut=(1.-hole)*(1.-.6*groove);
  lit+=shown(reflect(-V,w),r,.16)*mix(.05,.6,pow(1.-sat(dot(w,V)),4.))*shut;
  return lit+glow*sun*(gloss(sat(dot(w,H)),sat(dot(w,key)),sat(dot(w,V)),.27)*.06+gloss(sat(dot(n,H)),sat(dot(n,key)),sat(dot(n,V)),.13)*.02)*shut+(shade*.6+glow*.14)*spot(vec2(d.z*3.6-.5,(d.y-.62)*5.))*.3;
}
`

const DRESS = `
float bolt(vec2 q){
  float y=q.y, x=q.x-y*.31, a=max(max(x-.12,-.29-x),max(y-.734,-.08-y)), b=max(max(x-.36,-.08-x-.16*y),max(y-.115,-.771-y));
  return min(a,max(b,x-.36-.47*y));
}
/** Enamel on tin, not new: scratched, knocked off at the rim and there a little rusty, worn dull where he takes hold of it. The disc is painted on. */
vec3 enamelled(vec3 n,vec3 V,float sun,vec4 r,vec3 lamp_,float px){
  float fine=1.-smoothstep(.003,.012,px), up=Q.y, round_=atan(Q.z,Q.x);
  vec4 a=texture(pelt,vec2(round_*.62,up*1.1),again.w), b=texture(pelt,Q.xz*.83+.2,again.w), c_=texture(pelt,Q.zy*1.7+Q.x*.3,again.w);
  float rust=0., bare_=0.;
  vec3 c=vec3(.8,.5,.028);
  float ring=1.;
  vec3 dent_=vec3(0.);
  if(K==Badge){
    float l=length(detail.xy), e=clamp(px*7.,.008,.2), white=max(1.-smoothstep(-e,e,bolt(detail.xy)),smoothstep(.885-e,.885+e,l));
    c=mix(vec3(.46,.028,.017),vec3(.7,.66,.58),white);
    // Rubbed off at its edge and where a branch went over it.
    float gone=smoothstep(.62,.72,c_.b*.7+a.b*.3+.24*smoothstep(.7,1.,l)-.05)+.8*smoothstep(.78,.9,a.r)*smoothstep(.5,.7,b.b);
    c=mix(c,mix(vec3(.8,.5,.028),vec3(.62,.5,.36),white*.5),sat(gone)*.85);
  }else{
    // Knocked off along the rim, and on the ridge over the top.
    float edge_=max(1.-smoothstep(-.03,.075,up),.72*(1.-smoothstep(.0,.035,abs(Q.z)))*smoothstep(.4,.55,up));
    float chip=c_.b*.55+b.b*.3+a.g*.15+.34*edge_;
    bare_=smoothstep(.862,.872,chip); rust=max(smoothstep(.835,.868,chip)*(1.-smoothstep(.885,.93,chip)),smoothstep(.45,.7,a.b)*.75*bare_);
    // The enamel is as thick as a nail: at the edge of each chip there is a small shadow, and light on the other side.
    dent_=vec3(dFdx(chip),dFdy(chip),0.)*smoothstep(.845,.862,chip)*(1.-smoothstep(.872,.89,chip));
    ring=1.-.35*(1.-smoothstep(.0,.05,abs(up-.045)));
  }
  c*=.93+.18*(b.b-.5)+.1*(a.b-.5);
  c=mix(c,vec3(.12,.042,.018),rust*.85);
  c=mix(c,vec3(.24,.225,.21),bare_*.8);
  // Fine scratches, all ways, that one sees only where it shines.
  float scratch=(smoothstep(.72,.95,texture(pelt,vec2(round_*.9+up*1.3,up*.5-round_*.2),again.w).r)+smoothstep(.76,.95,texture(pelt,vec2(up*2.2-round_*.4,round_*.55),again.w).r))*fine;
  c=mix(c,c*.8+vec3(.07,.06,.045),scratch*.35);
  c=mix(c,vec3(.36,.27,.18),(.1+.5*upon.y)*smoothstep(.38,.75,b.b+.15*c_.b)*(.35+.65*(1.-smoothstep(-.05,.5,up))));
  vec3 m=safe(n+(mat3(pose[1])*(vec3(b.b,c_.b,a.b)-.5))*.055/max(length(pose[1][0].xyz),.01)+(mat3(pose[1])*vec3(scratch*.05,0.,-scratch*.05))/max(length(pose[1][0].xyz),.01));
  m=safe(m-(dFdx(P)*dent_.x+dFdy(P)*dent_.y)/max(px*px,1e-8)*.0009/max(length(pose[1][0].xyz),.01)*fine);
  vec3 lit=painted(c,m,sun,r,.12)+c*lamp_;
  lit*=mix(1.,.72,1.-ring);
  float rough=mix(mix(.17,.3,smoothstep(.35,.7,b.b)),.55,max(rust,bare_*.4))+.12*scratch+.3*upon.y*b.b, nv=sat(dot(m,V));
  vec3 H=halfway(-V);
  lit+=shown(reflect(-V,m),r,rough)*mix(.045,.62,pow(1.-nv,5.))*(1.-.65*rough)*mix(1.,.5,rust);
  lit+=glow*sun*(gloss(sat(dot(m,H)),sat(dot(m,key)),nv,rough)*.05+gloss(sat(dot(m,H)),sat(dot(m,key)),nv,.5)*.03);
  return lit;
}
/** Leather: dark from use, with a grain, burnished edges and a stitch along each of them. Under the brim, what the helmet is padded with. */
vec3 leathered(vec3 n,vec3 V,float sun,vec4 r,vec3 lamp_,float px){
  bool strap=K==Tape;
  if(K==Hem&&D.y>-.9){
    // A rivet.
    vec3 c=vec3(.42,.27,.1), H=halfway(-V);
    return painted(c*.45,n,sun,r,.0)+shown(reflect(-V,n),r,.3)*c*.8+glow*sun*c*gloss(sat(dot(n,H)),sat(dot(n,key)),sat(dot(n,V)),.3)*.5;
  }
  vec2 q=strap?vec2(detail.x*.32,detail.y*3.4):Q.xz*1.4;
  vec4 a=texture(pelt,q*1.7,again.w), b=texture(pelt,q*.6+.4,again.w);
  float fine=1.-smoothstep(.002,.008,px);
  vec3 c=mix(vec3(.072,.031,.0145),vec3(.155,.074,.034),sat(b.b*1.2-.1+.3*(a.a-.5)*fine));
  float edge_=strap?abs(detail.x-.5)*2.:0., seam=0.;
  vec3 m=safe(n+(vec3(a.a,a.b,b.b)-.5)*.16*fine);
  if(strap){
    c*=1.-.45*smoothstep(.8,.98,edge_);
    float dash=abs(fract(detail.y*46.)-.5);
    seam=(1.-smoothstep(.055,.09,abs(edge_-.66)))*(1.-smoothstep(.3,.36,dash))*smoothstep(.0,.6,fine);
    c*=1.-.4*(1.-smoothstep(.08,.16,abs(edge_-.66)))*fine;
    c=mix(c,vec3(.5,.4,.26),seam);
  }else{ c=mix(c*1.7,vec3(.3,.2,.12),.35*b.b); lamp_+=(glow*.12+shade*.2)*smoothstep(.2,.9,length(Q.xz)); }
  vec3 H=halfway(-V);
  return painted(c,m,sun,r,.15)+c*lamp_+(glow*sun*gloss(sat(dot(m,H)),sat(dot(m,key)),sat(dot(m,V)),.46)*.035+shown(reflect(-V,m),r,.5)*.025)*(1.-seam);
}
`

export const COAT_FRAGMENT = `
${AIR}
${COMMON}
${names}
#define PORT in
${PORTS}
uniform sampler2D pelt;
uniform float pale;
uniform float ghost, his; // how much of him one sees through what hides him; 0: he himself
uniform float fewer;      // how many of his locks lie on him (coat.ts): where there are none his skin is painted as hair
uniform highp mat4 pose[40];
${MIEN.replace('uniform vec4', 'uniform highp vec4').replace(/colour|extra/g, 'vec4(0.)')}
out vec4 color;
const float LIP=${LIP.y}, MOUTH=${LIP.wide};
${TOOLS}
${COAT}
${HAIR}
${FLESH}
${EYES}
${DRESS}
${WHEEL}

void main(){
  vec3 V=safe(eye-P);
  if(fluff.x>1.2){
    // A lock: a few hairs that come together at its tip, no two of them as long, dark at the root and lighter the farther they are out.
    if(detail.w>.5){
      // Dew: a lens as large as a pin's head, bright above from the ground's side and with the sun in it.
      vec2 o=vec2(fluff.y*.0095,(fluff.z-.8)*detail.z)/.0062;
      float q=dot(o,o);
      if(q>1.) discard;
      vec3 right=safe(cross(vec3(0.,1.,0.),V)), up_=cross(V,right), n=safe(right*o.x+up_*o.y+V*sqrt(max(0.,1.-q)));
      vec3 lit=mix(shown(refract(-V,n,.75),vec4(D*.3,1.),.1)*.8,shown(reflect(-V,n),vec4(D*.3,1.),.05),.1+.7*q*q);
      lit+=glow*(.3+.7*strand.a)*(3.*spot((o-vec2(.3,.35))*4.)+.6*spot((o+vec2(.3,.4))*2.2));
      color=vec4(packed(lit),1.);
      return;
    }
    float t=fluff.z, x=(fluff.y*.5+.5)*${STRANDS}., i=min(floor(x),${STRANDS - 1}.), own=fract(sin((i+detail.y*57.)*12.9898)*43758.5453);
    float soft=detail.x*(1.+t), ends=.66+.34*own, thick=mix(.5,.2,t)*(1.-smoothstep(ends-.5,ends,t));
    float one=1.-smoothstep(thick-soft*.6,thick+soft*.6,abs(fract(x)-.5)), many=min(thick*1.9,1.);
    float alpha=mix(one,many,smoothstep(.45,1.1,soft))*(1.-.35*t)*clamp((fluff.x-1.6)*2.5,.12,1.);
    // From farther off the down on the edge of an ear is no row of dots: it is not seen at all.
    if(K==Ear) alpha*=1.-smoothstep(1.3,2.8,detail.x);
    if(alpha<(K==Ear?.1:.24)) discard;
    vec3 n=safe(N), T=safe(comb+cross(n,comb)*(own-.5)*.3);
    vec3 c=strand.rgb*(.72+.56*own);
    float root=mix(.6,1.,smoothstep(.0,.6,t));
    c*=mix(vec3(root,root*.92,root*.86),vec3(1.08),smoothstep(.3,1.,t))*mix(1.,.5,upon.x);
    c=mix(c,vec3(.36,.265,.175),upon.y*.55*smoothstep(.2,.8,own)*(1.-smoothstep(-.5,.3,n.y+.4)));
    vec3 lit=threads(c,n,T,V,strand.a,D+his*shaded(n,strand.a)*mix(.62,1.,strand_face())+lamps(n),t,own);
    lit=mix(lit,painted(vec3(.8,.82,.86),n,strand.a,vec4(D*.4,1.),.7),upon.w*step(.5,own)*smoothstep(.0,.6,n.y+.35)*smoothstep(.3,.8,t));
    // Sawdust hangs in it in crumbs.
    lit=mix(lit,painted(vec3(.72,.5,.27),n,strand.a,vec4(D*.4,1.),.4)+D*.2,upon.z*step(.8,own)*smoothstep(.45,.6,t));
    if(his<.5) lit=hazy(lit,length(P-eye),-V,P.y);
    color=vec4(packed(lit)*alpha,alpha);
    return;
  }
  vec3 n=safe(N), d=safe(D);
  float px=length(fwidth(Q)), nv=sat(dot(n,V));
  bool wheel_=K==Wax||K==Cheese||K==Crumb, thin_=K==Ear||K==Whisker;
  if(ghost>0.&&K==Wax&&d.z*sign(Q.z)<-.15) discard;
  if(ghost>0.&&foot.w<=0.&&wheel_) discard;
  float sun=sunbeam(P,n);
  vec4 r=about(P,n);
  // Somebody holds a sheet of white paper beside him: hardly any light, and one always sees his face.
  bool looks=K==Face||K==Lid||K==Glass||K==Nose;
  vec3 lamp_=his*shaded(n,sun)*(looks?1.:.62)+lamps(n), lit=vec3(0.), c=vec3(.3);
  vec3 rest_=K==Face?detail.xyz:Q;
  bool woolly=K==Face||K==Coat||K==Collar||K==Wool||K==Brow||K==Lid;
  float inner=0., bald=0., along_=0., turn_=0.;
  vec2 many=vec2(14.,1.7);
  if(K==Ear) inner=(1.-smoothstep(.9,.985,detail.x))*smoothstep(.47,.52,detail.y);
  if(K==Cord) bald=smoothstep(1.6,4.,detail.x);
  if(K==Paw||K==Finger) bald=1.;
  if(woolly||K==Ear||K==Cord){
    // The hair under the locks: painted along the way it lies.
    if(K==Face||K==Lid){ vec3 v=(K==Lid?Q:rest_)-vec3(.93,-.12,0.); turn_=atan(v.z,v.y)*.15915; along_=length(v); }
    else if(K==Wool||K==Cord){ turn_=detail.y; along_=Q.x; many=vec2(K==Cord?3.:5.,1.7); }
    else if(K==Ear){ vec3 v=Q-vec3(0.,-.36,0.); turn_=atan(v.z,v.y)*.15915; along_=length(v); many=vec2(12.,2.4); }
    else { turn_=atan(Q.z,Q.x)*.15915; along_=-Q.y; }
    if(K!=Face) turn_+=(texture(pelt,rest_.zy*.55+rest_.x*.3,again.w).b-.5)*.015;
    vec4 hair=round_about(turn_,along_,many), locks_=round_about(turn_,along_*.4,vec2(floor(many.x*.36+.5),many.y));
    float j=(hair.g-.4)*.8, h=hair.r*.8+locks_.g*(K==Face?.12:.3)+.08, under_=smoothstep(.05,.55,fewer);
    Fur f=furAt(rest_,n,detail.x,detail.xy,K==Ear?2:K==Coat||K==Collar?4:0,j);
    c=tawny(rest_,K==Face?0:1,sat(h*.9),smoothstep(.3,.7,f.cream));
    // Deep in the coat it is grey and dark; where no lock lies over it, it is the coat itself.
    c*=mix(mix(.68,1.14,h),mix(.55,.92,h),under_)*mix(1.,.55,upon.x);
    vec3 T=safe(comb+cross(n,comb)*(hair.g-.45)*.7+n*(h-.4)*.5), w=safe(n+cross(n,T)*(hair.r-.45)*.5);
    float ao=nook(rest_);
    if(K==Lid) c*=mix(.16,1.,smoothstep(.1,.32,detail.y))*(1.-.45*smoothstep(.5,1.,detail.y));
    if(K==Face) c=mix(c,vec3(.6,.08,.04),.6*mood.x);
    c=mix(c,vec3(.33,.24,.16),upon.y*.5*smoothstep(.35,.7,hair.b)*(1.-smoothstep(-.6,.4,n.y)));
    lit=threads(c,w,T,V,sun,(dome(w)*r.a+r.rgb)*ao+lamp_,mix(h,.45,.6*under_),hair.g)*mix(1.,ao,.45);
  }
  if(K==Ear&&inner>0.||bald>0.){
    vec4 cells=texture(pelt,K==Cord?vec2(detail.y*3.,Q.x*1.3):Q.xz*1.9+Q.y*.7,again.w), blot=texture(pelt,Q.xz*.7+Q.yy*.4,again.w);
    float fine=1.-smoothstep(.002,.009,px);
    vec3 skin_=vec3(.55,.245,.185), m=n, bump=(cells.rgb-.5)*.1*fine;
    float rough=.46, more=0.;
    if(K==Finger||K==Paw){
      // Pink, redder at the joints and the tips, wrinkled where it bends; and at the end of each finger a small claw.
      skin_=mix(vec3(.6,.275,.21),vec3(.52,.17,.125),smoothstep(.35,.7,blot.b));
      if(K==Finger){
        float v=detail.y, bends=spot(vec2((v-.38)*13.,0.))+spot(vec2((v-.68)*15.,0.));
        skin_=mix(skin_,vec3(.5,.13,.095),.4*bends+.4*smoothstep(.72,.9,v));
        float fold=v*74.+cells.b*3.5+1.4*sin(D.z*2.+D.y*3.);
        bump.x+=.2*sin(fold)*bends*fine;
        skin_*=1.-.17*(.5+.5*cos(fold))*bends*fine;
        float claw=smoothstep(.87,.93,v)*smoothstep(-.35,.25,D.y+.5*smoothstep(.94,1.,v));
        skin_=mix(skin_,vec3(.5,.31,.235),claw*.8);
        rough=mix(rough,.24,claw);
        skin_*=.8+.2*smoothstep(.04,.4,v);
      }else{
        // A sole and a palm have pads and fine lines; and each toe its claw.
        bump.x+=.13*sin(Q.x*71.+cells.b*9.+blot.b*14.)*fine;
        skin_=mix(skin_,vec3(.44,.15,.115),.55*(1.-smoothstep(.0,.3,cells.a))*fine);
        float claw=smoothstep(.27,.295,Q.x);
        skin_=mix(skin_,vec3(.5,.31,.235),claw*.8);
        rough=mix(rough,.24,claw);
      }
    }else if(K==Cord){
      // Rings of small scales, darker above, and hardly any hair.
      float ringed=fract(Q.x*17.+.16*sin(detail.y*12.566)), scale_=1.-smoothstep(.0,.2,ringed)*(1.-smoothstep(.85,1.,ringed)), many_=1.-smoothstep(.18,.5,px*17.);
      skin_=mix(vec3(.6,.29,.215),vec3(.42,.2,.15),.6*smoothstep(-.4,.7,dot(n,vec3(0.,1.,0.))));
      skin_*=1.-.34*scale_*many_;
      bump.x+=(ringed-.5)*.5*many_;
      skin_*=.9+.25*cells.a*fine;
      rough=.4;
    }else{
      // An ear: thin, warm, and one sees the blood in it when the sun is behind.
      vec2 q=vec2(Q.z*1.12,Q.y+.42);
      float v=veins(q)*fine*mix(.32,1.,sat(-dot(n,key)*1.6)), folds=(1.-smoothstep(.2,.55,length(q)))*.5;
      skin_=mix(vec3(.6,.34,.255),vec3(.5,.19,.14),sat(folds+.75*(blot.b-.35)+.2*(cells.b-.5)));
      // At its edge it is so thin that one sees through to the hair behind; and all of it has a down like a peach.
      skin_=mix(skin_,vec3(.62,.41,.29),smoothstep(.6,.95,detail.x)*.6)*(.93+.14*cells.a*fine);
      skin_=mix(skin_,vec3(.36,.075,.065),v*.42);
      // From behind: the sun that falls on its other side.
      float back=sat(-dot(n,key)), opened=sunbeam(P+key*.16*length(pose[0][0].xyz),key);
      more=back*opened;
      vec3 blood=mix(vec3(1.05,.2,.075),vec3(1.2,.42,.2),smoothstep(.25,.85,length(q)));
      blood=mix(blood,vec3(.62,.045,.03),v*.8)*(.8+.4*blot.b)*mix(.55,1.,smoothstep(.1,.5,length(q)));
      lit=mix(lit,flesh(skin_,n,V,sun,r,lamp_,.5,.7)*(1.-.45*folds)+skin_*(glow*.16*sun+shade*.2)*pow(1.-nv,2.)+glow*blood*more*.75,inner);
    }
    if(K!=Ear){
      m=safe(n+(vec3(bump.x)*safe(comb)+bump*.7));
      skin_=mix(skin_,vec3(.33,.24,.16),upon.y*.55*smoothstep(.3,.7,blot.b));
      float under_=K==Paw||K==Finger?.62+.38*smoothstep(-.8,.5,D.y):1.;
      vec3 bare=flesh(skin_,m,V,sun,r,lamp_,rough*(1.-.4*upon.x),1.)*under_;
      // Against the sun small things are red at their edge.
      bare+=glow*vec3(.55,.12,.05)*sat(-dot(V,key))*pow(1.-nv,2.2)*(.3+.7*sun)*.8;
      if(detail.w>.5&&(K==Paw||K==Finger)){ vec3 gold=vec3(.8,.42,.06); bare=painted(gold*.5,n,sun,r,0.)+shown(reflect(-V,n),r,.2)*gold; }
      lit=mix(lit,bare,bald);
    }
  }
  if(K==Glass) lit=beaded(n,V,d,sun,r,lamp_);
  else if(K==Nose) lit=nosed(n,V,d,sun,r,lamp_,px);
  else if(K==Hat||K==Badge) lit=enamelled(n,V,sun,r,lamp_,px);
  else if(K==Tape||K==Hem) lit=leathered(n,V,sun,r,lamp_,px);
  else if(wheel_) lit=wheeled(n,d,V,sun,r,lamp_,px);
  else if(K==Thread) lit=flesh(mix(vec3(.2,.066,.05),vec3(.13,.04,.034),mood.w),n,V,sun,r,lamp_,.42,.8);
  else if(K==Tooth){
    // A gnawing tooth: yellow where it comes out of the gum, clear at its edge, and with fine lines down it.
    c=mix(vec3(.72,.55,.29),vec3(.8,.74,.6),smoothstep(-.8,.5,-d.y))*(1.-.09*(.5+.5*sin(d.z*21.+3.*texture(pelt,Q.zy*2.,again.w).b)));
    lit=flesh(c,n,V,sun,r,lamp_,.2,1.4)*(1.-.35*smoothstep(.3,.95,d.y));
  }else if(K==Tongue){
    c=vec3(.56,.13,.115)*(1.-.35*exp(-sq(d.z*7.))*smoothstep(.2,.7,d.y))*(.85+.3*texture(pelt,Q.xz*3.,again.w).a);
    lit=flesh(c,n,V,sun,r,lamp_,.3,1.5)*(.55+.45*smoothstep(-.3,.6,d.x));
  }else if(K==Mouth){
    float deep=pow(max(0.,sin(3.14159*detail.y)),.6)*pow(max(0.,1.-detail.x*detail.x),.3);
    c=mix(vec3(.3,.055,.05),vec3(.022,.004,.005),smoothstep(.2,.9,deep));
    c=mix(c,mix(vec3(.72,.64,.48),vec3(.05,.015,.015),.75*smoothstep(.86,.98,cos(17.*detail.x))+.5*smoothstep(.43,.5,abs(detail.y-.5))),smoothstep(.35,.7,GRIT));
    lit=flesh(c,n,V,sun*.8,r,lamp_,.4,.5);
    lit=mix(vec3(.03,.008,.006)*(shade+glow*.3*sun),lit,smoothstep(0.,.15,max(face.z,GRIT)));
  }else if(K==Whisker){
    // Horn, dark at the root and clear towards the tip: against the sun it is a line of light.
    vec3 T=safe(comb), to=safe(cross(T,cross(V,T)));
    float t=fluff.z, ahead=pow(sat(dot(-V,key)*.6+.4),3.);
    c=mix(vec3(.035,.02,.014),vec3(.5,.42,.33),smoothstep(.1,.8,t));
    lit=c*(glow*.6*sun+shade)+glow*(.12*pow(sat(dot(to,safe(V+key))),20.)+.95*ahead)*mix(.4,1.,t);
  }
  if(K==Glass||K==Nose) lit+=lampHue.xyz*(lampAt.w>0.?1.:0.)*gloss(sat(dot(n,safe(V+safe(lampAt.xyz-P)))),1.,1.,.09)*.02;
  if(ghost>0.&&!wheel_){
    c=K==Glass?vec3(.02,.01,.006):K==Nose?vec3(.012,.008,.008):K==Hat?vec3(.8,.5,.028):c;
    color=vec4(packed(c*(glow*.45+shade)*(.9+.16*n.y)),K==Glass||K==Nose?max(ghost,.92):ghost);
    return;
  }
  // Under water he is still there, and a little green.
  float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1), dived=smoothstep(0.,.12,under);
  if(dived>0.) lit=mix(lit,(lit*vec3(.45,.8,.75)+shade*vec3(.02,.09,.08)),dived*.75);
  lit=mix(lit,glow*.5+shade,(1.-smoothstep(.012,.03,abs(under-.012)))*.45);
  float here=ghost>0.?mix(ghost,.86,dived):0.;
  if(ghost>0.&&foot.w>0.&&heart.w>.5){ vec3 up_=heart.xyz-foot.xyz; here*=smoothstep(1.2,1.8,dot(P-foot.xyz,up_)/max(length(up_),.01)); }
  if(his<.5){ lit=hazy(lit,length(P-eye),-V,P.y); here=pale>0.?pale:1.; }
  float alpha=1.;
  if(K==Whisker){ alpha=fluff.x; if(alpha<.1) discard; }
  color=K==Whisker?vec4(packed(lit)*alpha,alpha):vec4(packed(lit),here);
}`
