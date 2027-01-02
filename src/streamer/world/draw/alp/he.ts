// He, as he is in the finished game: the same mouse on the same bones (fit.ts), but alive. Hair (coat.ts), skin with blood in it, wet eyes, an enamelled helmet with a leather strap, and a wheel out of a cellar
// (wheel.ts), all of it in the light that falls on the stone beside him. The colours in here are those of the thing in white daylight, as light.
//
// A point of him is of one stuff, whatever all the others are. So each of them only says what it is like (its paint, which way it looks, what light it makes of its own; what it shows of the world, which way, how blurred and how
// much of it; where the sun flashes on it), and the light is counted once for all of them at the end of `main`. Until 2027-01-01 each did so itself: the sky stood in his program twenty times, and every visitor's machine was
// a second and a half at it, longer than at any other. Whoever gives him a new stuff does not ask for `shown`, `painted` or `sunbeam` in it.
// On the alp nobody is of these stuffs but he himself, and nobody sees him through a thing: of ghosts and of others nothing is known here.
import { AIR } from '../light'
import { MIEN } from '../mien'
import { LIGHT } from '../fit'
import { LIP } from '../portrait'
import { names } from '../sculpt'
import { COMMON } from '../shade'
import { COAT, COAT_VERTEX, PORTS, SHADED, STRANDS } from './coat'
import { EMBOSSED } from './high'
import { MOST_LAMPS } from './lamps'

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

/** What a stuff says of itself: see above. */
const SAYS = `
vec3 paint_, looks; float waxy, keeps; // its paint, which way it looks there, how far light goes into it, and how much of the light gets to it
vec3 also_=vec3(0.);                   // light that comes to that
vec3 to_, much_=vec3(0.); float blur_=.5; // which way it shows the world, how much of it and how blurred
vec3 at1_, at2_; float rough1=.5, rough2=.5, flash1=0., flash2=0.; // and where the sun flashes on it: twice, for there may be a coat on it
vec3 lamp_, gold=vec3(1.);              // what somebody holds beside him; and with what colour it flashes
void paints(vec3 c,vec3 n,float soft,float k){ paint_=c; looks=n; waxy=soft; keeps=k; }
void shows(vec3 way,float rough,float much){ to_=way; blur_=rough; much_=vec3(much); }
void flashes(vec3 n,float rough,float much){ at1_=n; rough1=rough; flash1=much; }
float flash(vec3 n,vec3 V,vec3 H,float rough){ return gloss(sat(dot(n,H)),sat(dot(n,key)),sat(dot(n,V)),rough); }
`

const HAIR = `
${SHADED}/** What all the lamps there are throw on a white thing that looks that way: it goes in beside the light of the sky, and each stuff answers it in its own colour. */
vec4 wick_; // the flame that is nearest to him: which way, and how much of it
float warm_=0.; // how much of the light on what looks that way is a flame's, and not the moon's: 0 to 1
vec3 lamps(vec3 n){
  vec3 fill=lamplight(vec3(1.),P,n);
  wick_=vec4(0.);
  if(moonlight==0.) return fill;
  wick_=vec4(flames_[0].xyz,flames_[0].w*.5);
  float flame_=bright(lanterned(vec3(1.),vec3(0.),n));
  warm_=flame_/(flame_+bright(glow)*(.25+.75*sat(dot(n,key)))*.6+.05);
  // On the side that looks at it he has more of a flame farther off than the ground there has, and not much more of a near one: a lantern four wheels behind him had left him nothing but a thin line, and he stood before its pool as if he had been pasted there (a stranger, 2027-01-02).
  // (Of all of them, and not of the nearest alone: half way from one to the next that would have jumped to his other side.)
  for(int i=0;i<${MOST_LAMPS};i++){ vec4 f=flames_[i]; if(f.w>0.) fill+=CANDLE_*.95*f.w/(.7+f.w)*smoothstep(-.25,.95,dot(n,f.xyz)); }
  // What lies in the pool throws the light of it back at him, at his face most of all.
  return fill+.035*thrownBack(n)+(K==Face||K==Lid||K==Glass||K==Nose?CANDLE_*wick_.w*(.06+.1*sat(dot(n,wick_.xyz)+.6)):vec3(0.));
}
/** A lock on his head: that is his face. */
float strand_face(){ return K==Face||K==Lid?1.:0.; }
/** How much of the seam of light it has that hair has before the sun. Round an ear it comes and goes: of one width it had been a line drawn round him with a pen (two art directors, 2027-01-01). */
float seam_=1.;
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
  lit+=glow*(.4+.6*sun)*(c*2.4+mix(vec3(.62,.36,.13),vec3(.4),moonlight))*ahead*rim*(.2+2.3*t*t)*sinV*worn_()*seam_;
  return lit;
}
/** The small hollow from which each whisker grows (rootOf in fit.ts). */
float dimples(vec3 r){
  float most=0.;
  for(int i=-1;i<2;i++){ float j=float(i), m=1.-abs(j); most=max(most,spot((vec2(r.y,abs(r.z))-vec2(.045*j-.235,.274+.03*m))*64.)); }
  return most*smoothstep(.5,.6,r.x);
}
/** How his own shape keeps the sky off him. */
float nook(vec3 r){
  if(K==Face||K==Lid){
    float z=abs(r.z);
    return 1.-.42*spot(vec2((z-.364)*5.2,r.y*5.4))*smoothstep(.31,.47,r.x)-.3*smoothstep(.13,.33,r.y)-.14*spot(vec2(z*3.,(r.y+.52)*6.))-.16*(1.-smoothstep(-.5,-.3,r.y))*(1.-smoothstep(.1,.5,r.x));
  }
  if(K==Collar) return .62;
  if(K==Coat) return 1.-.4*smoothstep(.12,.42,r.y)-.3*(1.-smoothstep(-.5,-.25,r.y));
  if(K==Wool) return .72+.28*smoothstep(.1,.8,detail.x);
  return 1.;
}
`

const FLESH = `
/** Skin: the light goes in white and comes out red. */
vec3 flesh(vec3 c,vec3 n,vec3 V,float sun,vec4 r,float rough,float shine_){
  float l=dot(n,key);
  vec3 turn=smoothstep(vec3(-.5,-.2,-.12),vec3(.86,.92,.95),vec3(l));
  flashes(n,rough,.035*shine_);
  shows(reflect(-V,n),rough,mix(.03,.35,pow(1.-sat(dot(n,V)),5.))*(1.-.7*rough)*shine_);
  return c*(glow*turn*sun+dome(n)*r.a+r.rgb+lamp_)+c*vec3(.5,.1,.06)*(glow*sun*.25*(1.-abs(l))+shade*.16*r.a);
}
/** Vessels in an ear: three come out of its root, wander, and fork twice, each somewhere else, and get thinner until they are gone. q: where on it, from the root, and a little beside that, or they lie as straight as the spokes of a wheel. */
float veins(vec2 q){
  float r=length(q), a=atan(q.x,q.y), v=0.;
  a+=.16*sin(q.y*9.+q.x*4.)+.07*sin(q.x*21.-q.y*13.);
  for(int i=0;i<6;i++){
    // Two of them to each: the vessel itself, and the twig that leaves it.
    float k=floor(float(i)*.5)-1., twig=mod(float(i),2.), from=.2+.13*fract(k*.37+.6), out_=max(r-from,0.), way=k*.46-.06+.1*sin(k*5.1+r*5.)+twig*(k==0.?-1.:k)*(.55*out_+.9*out_*out_);
    float wide=(.021-.007*twig)*(1.-.7*r)/max(r,.12), ends=.9-.14*fract(k*.61+twig*.43+.2);
    v=max(v,(1.-.35*twig)*(1.-smoothstep(wide*.2,wide,abs(a-way)))*smoothstep(from*twig,from*twig+.05,r)*(1.-smoothstep(ends-.3,ends,r)));
  }
  return v;
}
/** The one or the other of two ways round, whichever has no seam here. */
vec4 round_about(float turn,float along,vec2 many){
  float other=fract(turn+.5);
  vec2 a=vec2(turn*many.x,along*many.y), b=vec2(other*many.x,a.y), ax=dFdx(a), ay=dFdy(a), bx=dFdx(b), by=dFdy(b);
  bool one=abs(ax.x)+abs(ay.x)<=abs(bx.x)+abs(by.x);
  float finer_=again.y;
  return textureGrad(pelt,a,(one?ax:bx)*finer_,(one?ay:by)*finer_);
}
`

const EYES = `
/** An eye. d: where on the ball, as his head sees it. Behind the clear front lies the iris, as deep as it does in an eye, and round the pupil; before it the world stands in it. */
vec3 beaded(vec3 n,vec3 V,vec3 d,float sun,vec4 r){
  vec3 gaze=looks_.xyz, v=safe(V*mat3(pose[0])), key_=safe(key*mat3(pose[0]));
  vec3 x=safe(cross(vec3(0.,1.,0.),gaze)), y=cross(gaze,x);
  // Frightened it is small, with white all round; and looking aside a little smaller too, or one does not see where to.
  float small=1.02+.27*face.y+.13*smoothstep(.04,.24,1.-dot(gaze,v)), wide=mix(.55,.33,sat(face.y))*mix(1.,1.18,discNight.w);
  vec3 in_=refract(-v,d,.74);
  float to=(.66-dot(d,gaze))/min(dot(in_,gaze),-.12);
  vec3 p=d+in_*max(to,0.);
  vec2 iris=vec2(dot(p,x)*(1.+.12*mood.w),dot(p,y))*small*1.16;
  float q=length(iris), ang=atan(iris.y,iris.x+1e-5), front=dot(d,gaze), edge_=length(vec2(dot(d,x)*(1.+.12*mood.w),dot(d,y)))*small;
  if(front<0.) edge_=2.-edge_;
  vec4 fibre=texture(pelt,vec2(ang*.4775,q*.33+.1),again.w), blots_=texture(pelt,iris*.21+.3,again.w);
  // Honey round the pupil, and a ring of dark chestnut at its edge.
  vec3 brown=mix(vec3(.2,.084,.03),vec3(.1,.038,.015),smoothstep(.58,.84,q+.12*(fibre.r-.5)));
  brown*=.55+1.05*fibre.r+.5*(blots_.b-.5);
  // No ring of one brightness all round: its warm brown lies in the lower third (an art director, 2027-01-01).
  brown*=mix(1.12,.5,smoothstep(-.5,.12,p.y+.1*(blots_.r-.5)));
  brown=mix(brown,vec3(.034,.0105,.0075),smoothstep(.76,.93,q+.05*(fibre.g-.5)));
  // The sun goes in on one side and lights the other one from within.
  vec2 lit_=vec2(dot(key_,x),dot(key_,y));
  float glows=sat(.45-.85*dot(iris,lit_)/max(q,.1))*smoothstep(.2,.55,q);
  vec3 sky_=dome(n), c=brown*((glow*sun*(.35+1.5*glows)*sat(.25+dot(gaze,key_))+sky_*.8+r.rgb+lamp_*1.4)*1.5);
  c=mix(c,vec3(.0105,.0068,.0074),1.-smoothstep(wide-.05,wide+.03,q+.03*(fibre.g-.5)));
  // Stars before them: round and round it goes.
  if(mood.y>0.) c=mix(c,mix(vec3(.75,.7,.6),vec3(.02,.01,.01),smoothstep(-.15,.15,sin(ang*sign(P.x)+edge_*13.-mood.z*.21))),sat(mood.y*1.6)*(1.-smoothstep(.9,1.05,edge_))*.8);
  // The white of it, seldom seen: ivory, with a little blood towards the corners.
  float white=smoothstep(.86,.97,edge_);
  vec3 pale=mix(vec3(.55,.5,.44),vec3(.48,.24,.18),smoothstep(1.05,1.7,edge_)*.7);
  // It lies in his head: towards the corners it is darker, or it is a ball that somebody has put there.
  float in_head=smoothstep(.3,1.,dot(d,vec3(.807,0.,d.z<0.?-.59:.59)));
  c=mix(c,pale*mix(vec3(.3,.22,.19),vec3(1.),in_head)*(glow*sun*smoothstep(-.3,.9,dot(n,key))+sky_*r.a+r.rgb+lamp_),white);
  // The lids stand before the sky, and throw a shadow on the ball.
  vec3 hinge=safe(cross(lid_.xyz,sill_.xyz)), brim_=lid_.xyz;
  { float a=sill_.w*max(0.,1.-sq(dot(d,hinge))); brim_=brim_*cos(a)-cross(brim_,hinge)*sin(a); }
  float under=-dot(d,brim_), over=-dot(d,sill_.xyz), lid=smoothstep(-.04,.62,under)*mix(.5,1.,smoothstep(.0,.26,over));
  c*=.3+.7*lid;
  // What stands in it: sky, clouds, and the sun; sharp, for it is wet.
  float nv=sat(dot(n,V)), fres=.035+.965*pow(1.-nv,5.);
  // Blurred so far that no line of the horizon lies across both his eyes.
  float in_it=min(fres*.8+.02,.4)*mix(.3,1.,smoothstep(.0,.2,under)), wet=(1.-smoothstep(.012,.05,abs(over-.035)))*smoothstep(.1,.5,under);
  c*=1.-in_it;
  shows(reflect(-V,n),.95,in_it+.2*wet);
  vec3 right=safe(cross(vec3(0.,1.,0.),V)), up_=cross(V,right);
  vec2 at=vec2(dot(n,right),dot(n,up_));
  vec3 goes_=mat3(pose[0])*gaze;
  // At ten o'clock of his iris and not of the ball: when he looked up at his passenger it stood in his pupil, and he was blind (a stranger, 2027-01-01).
  vec2 sun_=vec2(${LIGHT})+vec2(looks_.w,lid_.w)+vec2(.55,.45)*vec2(dot(goes_,right),dot(goes_,up_))/max(length(pose[0][0].xyz),.001);
  sun_*=min(1.,.68/max(length(sun_),.001));
  // Two lights in each. The broad one is the sky over him: it lies above, towards the sun, soft, in the colour of the air there, peach in the evening and grey-blue in the shade. White is only the small one, the lamp itself, at ten o'clock. One round white disc had gone with him from the roof into the shade (an art director, 2027-01-01).
  vec2 off=at-sun_, high=at-vec2(.1+.16*clamp(dot(key,right)*1.6,-1.,1.),.43)-(sun_-vec2(${LIGHT}))*vec2(.8,1.);
  float point_=1.-smoothstep(.035,.085,length(off)), broad=(1.-smoothstep(.1,1.,length(high*vec2(3.6,7.6))))*smoothstep(.02,.24,under), back=spot((at-vec2(.4,-.33)-vec2(.5,.4)*(sun_-vec2(${LIGHT})))*29.);
  vec3 bright_=mix(airAt(vec3(.0,.5,.0))*1.6+glow*1.1,glow*2.6,.3+.5*sun)*mix(1.,.55,discNight.w)+min(lamp_,vec3(1.))*1.2*discNight.w;
  bright_+=vec3(.76,.88,1.)*.85*moonlight;
  vec3 air_=mix(airAt(vec3(0.,1.,0.))*1.5,airAt(safe(vec3(key.x,.2,key.z)))+glow*.25,.2+.6*sun);
  c+=(vec3(bright(bright_))*point_*1.05+air_*bright(bright_)/max(bright(air_),.02)*broad*.13)*step(0.,dot(n,V));
  c+=bright_*back*.13;
  // And along the lower lid it is wet.
  c+=bright_*.16*wet;
  return c;
}
/** A damp nose: black, with fine cells, two nostrils, and the sky on it. */
vec3 nosed(vec3 n,vec3 V,vec3 d,float sun,vec4 r,float px){
  float z=abs(d.z), fine=1.-smoothstep(.003,.009,px);
  vec2 q=vec2(d.z*.5,d.y*.42)*1.9;
  float h=texture(pelt,q,again.w).a, hx=texture(pelt,q+vec2(.004,0.),again.w).a-h, hy=texture(pelt,q+vec2(0.,.004),again.w).a-h;
  vec3 w=safe(n+(mat3(pose[0])*vec3(0.,-hy,-hx))*1.25*fine/max(length(pose[0][0].xyz),.01));
  // Commas: round inside, and drawn out to the side.
  vec2 o=vec2(z-.5,d.y+.2);
  float hole=1.-smoothstep(.0,.075,length(vec2(o.x*.8,o.y+.9*max(o.x,0.)*o.x*3.))-.13);
  hole*=smoothstep(.1,.35,d.x);
  // A notch at its lower edge, soft: as a line down all of it it had been the seam of a mould (an art director, 2027-01-02).
  float groove=.6*(1.-smoothstep(.0,.13,z))*(1.-smoothstep(-.85,-.45,d.y));
  vec3 c=mix(vec3(.013,.0085,.008),vec3(.05,.026,.022),(1.-smoothstep(-.9,-.1,d.y))*.8);
  c*=(.65+.5*h)*(1.-.85*hole)*(1.-.5*groove);
  float shut=(1.-hole)*(1.-.6*groove);
  shows(reflect(-V,w),.16,mix(.05,.6,pow(1.-sat(dot(w,V)),4.))*shut);
  flashes(w,.27,.06*shut);
  at2_=n; rough2=.13; flash2=.02*shut;
  return c*(glow*sun*smoothstep(-.3,.9,dot(n,key))+dome(n)*r.a+r.rgb+lamp_)+(shade*.6+glow*.14)*spot(vec2(d.z*3.6-.5,(d.y-.62)*5.))*.3;
}
`

const DRESS = `
float bolt(vec2 q){
  float y=q.y, x=q.x-y*.31, a=max(max(x-.12,-.29-x),max(y-.734,-.08-y)), b=max(max(x-.36,-.08-x-.16*y),max(y-.115,-.771-y));
  return min(a,max(b,x-.36-.47*y));
}
/** Enamel on tin, not new: scratched, knocked off at the rim and there a little rusty, worn dull where he takes hold of it. The disc is painted on. */
void enamelled(vec3 n,vec3 V,float px){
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
  paints(c,m,.12,mix(1.,.72,1.-ring));
  float rough=mix(mix(.17,.3,smoothstep(.35,.7,b.b)),.55,max(rust,bare_*.4))+.12*scratch+.3*upon.y*b.b;
  shows(reflect(-V,m),rough,mix(.045,.62,pow(1.-sat(dot(m,V)),5.))*(1.-.65*rough)*mix(1.,.5,rust));
  flashes(m,rough,.05);
  at2_=m; flash2=.03;
}
/** Leather: dark from use, with a grain, burnished edges and a stitch along each of them. Under the brim, what the helmet is padded with. */
void leathered(vec3 n,vec3 V,float px){
  bool strap=K==Tape;
  if(K==Hem&&D.y>-.9){
    // A rivet.
    vec3 c=vec3(.42,.27,.1);
    paints(c*.45,n,0.,1.);
    lamp_=vec3(0.);
    shows(reflect(-V,n),.3,.8);
    much_*=c;
    flashes(n,.3,.5);
    gold=c;
    return;
  }
  vec2 q=strap?vec2(detail.x*.32,detail.y*3.4):Q.xz*1.4;
  vec4 a=texture(pelt,q*1.7,again.w), b=texture(pelt,q*.6+.4,again.w);
  float fine=1.-smoothstep(.002,.008,px);
  vec3 c=mix(vec3(.072,.031,.0145),vec3(.155,.074,.034),sat(b.b*1.2-.1+.3*(a.a-.5)*fine))*(strap?.95:1.);
  float edge_=strap?abs(detail.x-.5)*2.:0., seam=0.;
  vec3 m=safe(n+(vec3(a.a,a.b,b.b)-.5)*.16*fine);
  if(strap){
    c*=1.-.45*smoothstep(.8,.98,edge_);
    float dash=abs(fract(detail.y*46.)-.5);
    seam=(1.-smoothstep(.055,.09,abs(edge_-.66)))*(1.-smoothstep(.3,.36,dash))*smoothstep(.0,.6,fine);
    c*=1.-.4*(1.-smoothstep(.08,.16,abs(edge_-.66)))*fine;
    // (Up to the helmet it is drawn out as far as that has gone, and its stitches were white squares beside his ear.)
    seam*=1.-smoothstep(.0,.12,Q.y);
    c=mix(c,vec3(.5,.4,.26),seam);
  }else{ c=mix(c*1.7,vec3(.3,.2,.12),.35*b.b); lamp_+=(glow*.12+shade*.2)*smoothstep(.2,.9,length(Q.xz)); }
  paints(c,m,.15,1.);
  // (Hardly any of it: at night the moon stood in it from ear to chin, a white bar beside his cheek. Two art directors, 2027-01-02.)
  flashes(m,.46,.012*(1.-seam)*(1.-.8*moonlight));
  shows(reflect(-V,m),.5,.025*(1.-seam));
}
`

export const COAT_FRAGMENT = `
${AIR}
// How much of his colours the moon takes here: half, for he is what one looks at, and nothing where a lamp is on him.
float takes_=0.;
#define MOON_TAKES takes_
${COMMON}
${names}
#define PORT in
${PORTS}
uniform sampler2D pelt;
uniform float his;
uniform float fewer;      // how many of his locks lie on him (coat.ts): where there are none his skin is painted as hair
uniform highp mat4 pose[40];
${MIEN.replace('uniform vec4', 'uniform highp vec4').replace(/colour|extra/g, 'vec4(0.)')}
uniform float laid_; // he himself is laid over the picture like his hair, whole, and not put into it (skin.ts)
out vec4 color;
const float LIP=${LIP.y}, MOUTH=${LIP.wide};
${TOOLS}
${SAYS}
${COAT}
${HAIR}
${FLESH}
${EYES}
${DRESS}
${EMBOSSED}
${WHEEL}
/** Snow that has packed on the wax, \`high\` of it there: 0 at its edge, where it is blue and bends down to the red, 1 on top. */
vec3 packedSnow(float high,float sun,vec4 r){
  float rough_=tiny_.b-.5+.8*(mid_.r-.5);
  vec3 up_=embossed(safe(N),P,.034*high+.05*(mid_.b-.5)+.02*rough_), white=mix(vec3(.3,.37,.5),vec3(.72,.7,.66),sat(.05+.8*high+1.1*rough_+.9*(mid_.b-.5)));
  return painted(white,up_,sun,r,.55)+white*lamp_*.8;
}

void main(){
  vec3 V=safe(eye-P), n=safe(N), d=safe(D), lit=vec3(0.), c=vec3(.3);
  float px=length(fwidth(Q)), nv=sat(dot(n,V)), alpha=1.;
  bool lock_=fluff.x>1.2, dew=lock_&&detail.w>.5, wheel_=K==Wax||K==Cheese||K==Crumb, looks_=K==Face||K==Lid||K==Glass||K==Nose;
  // A lock has been lit where it stands (coat.ts): \`D\` is the light of the sky there, and how much sun it has is with its colour.
  float sun=strand.a, still_=1.-smoothstep(.03,.17,max(face.z,.17*GRIT)); // how much his mouth is shut (\`stills\` in mien.ts)
  vec4 r=vec4(D*.4,1.);
  if(!lock_){ sun=sunbeam(P,n); r=about(P,n); }
  // Somebody holds a sheet of white paper beside him: hardly any light, and one always sees his face.
  flamesAt(P);
  // By night the light that is meant for him is his moon (own.ts). Of the one in the sky he has a third, so that one sees him ride through shadows, and less in the pool of a lantern; with all of it he was a white mouse wherever no tree stood before it. As an edge he has all of it.
  float edges_=sun;
  if(!wheel_) sun*=mix(1.,.35,moonlight);
  sun*=1.-.45*colours_;
  vec3 all_=lamps(n);
  // What looks down on him looks at red wax and at the lit ground: by that his jaw is warm and not grey. By night as well, or it was a plate of tin.
  if(K==Face||K==Lid||K==Collar) all_+=mix(vec3(1.,.7,.47),vec3(1.,.55,.38),discNight.w)*(glow*.11+shade*.26)*(1.-smoothstep(-.9,.05,n.y))*(1.-.35*discNight.w);
  takes_=alpNight.z*(1.-.9*colours_);
  // His cheese gets no more of it than there is light to be seen by: in the cellar it had been as bright as at noon.
  if(wheel_) lent_=lent(r);
  lamp_=his*shaded(n,sun)*(lock_?mix(.62,1.,strand_face()):looks_?1.:wheel_?.62*lent_:.62)+all_;
  // What lies on him: how much snow and how much sawdust, and a little light of their own.
  float snow_=0., chips_=0., soft_=.4;
  vec3 white_=vec3(.8,.82,.86), snows=vec3(0.), crumbs=D*.2;

  // ---- hair: a lock, or what is painted under the locks along the way it lies
  // (What comes from all of the sky has no side: of that half, as soon as there is a light that has one.)
  float open_=1.-.6*alpOwn[0].w;
  bool hairy=lock_&&!dew;
  vec3 hang=n, run=vec3(1.,0.,0.), sky_=D*open_+lamp_;
  float far_=fluff.z, own=.5, keep=1.;
  if(dew){
    // Dew: a lens as large as a pin's head, bright above from the ground's side and with the sun in it.
    vec2 o=vec2(fluff.y*.0095,(fluff.z-.8)*detail.z)/.0062;
    float q=dot(o,o);
    if(q>1.) discard;
    vec3 right=safe(cross(vec3(0.,1.,0.),V)), up_=cross(V,right);
    n=safe(right*o.x+up_*o.y+V*sqrt(max(0.,1.-q)));
    r.rgb=D*.3;
    float k=.1+.7*q*q;
    shows(refract(-V,n,.75),.1,.8*(1.-k));
    at2_=reflect(-V,n); flash2=k;
    lit=glow*(.3+.7*strand.a)*(3.*spot((o-vec2(.3,.35))*4.)+.6*spot((o+vec2(.3,.4))*2.2));
  }else if(lock_){
    // A few hairs that come together at its tip, no two of them as long, dark at the root and lighter the farther they are out.
    float t=fluff.z, x=(fluff.y*.5+.5)*${STRANDS}., i=min(floor(x),${STRANDS - 1}.);
    own=fract(sin((i+detail.y*57.)*12.9898)*43758.5453);
    float soft=detail.x*(1.+t), ends=.66+.34*own, thick=mix(.5,.2,t)*(1.-smoothstep(ends-.5,ends,t));
    float one=1.-smoothstep(thick-soft*.6,thick+soft*.6,abs(fract(x)-.5)), many=min(thick*1.9,1.);
    alpha=mix(one,many,smoothstep(.45,1.1,soft))*(1.-.35*t)*clamp((fluff.x-1.6)*2.5,.12,1.);
    // From farther off the down on the edge of an ear is no row of dots: it is not seen at all.
    if(K==Ear) alpha*=1.-smoothstep(2.2,5.5,detail.x);
    if(alpha<(K==Ear||K==Cord?.07:.24)) discard;
    run=safe(comb+cross(n,comb)*(own-.5)*.3);
    c=strand.rgb*(.72+.56*own);
    float root=mix(.6,1.,smoothstep(.0,.6,t));
    c*=mix(vec3(root,root*.92,root*.86),vec3(1.08),smoothstep(.3,1.,t))*mix(1.,.5,upon.x);
    c=mix(c,vec3(.36,.265,.175),upon.y*.55*smoothstep(.2,.8,own)*(1.-smoothstep(-.5,.3,n.y+.4)));
    snow_=upon.w*step(.5,own)*smoothstep(.0,.6,n.y+.35)*smoothstep(.3,.8,t);
    // Sawdust hangs in it in crumbs.
    chips_=upon.z*step(.8,own)*smoothstep(.45,.6,t);
  }
  float inner=0., bald=0., lash_=0.;
  if(!lock_){
    vec3 rest_=K==Face?detail.xyz:Q;
    // (Its rolled rim has down on it, and skin begins where that goes down into the hollow.)
    if(K==Ear) inner=(1.-smoothstep(.84,.93,detail.x+.05*(texture(pelt,Q.yz*2.3,again.w).r-.4)))*smoothstep(.47,.52,detail.y);
    if(K==Cord) bald=smoothstep(3.1,5.6,detail.x+1.6*(texture(pelt,vec2(detail.y*3.,Q.x*.9),again.w).r-.45));
    if(K==Paw||K==Finger) bald=1.;
    hairy=K==Face||K==Coat||K==Collar||K==Wool||K==Brow||K==Lid||K==Ear||K==Cord;
    if(hairy){
      float along_=0., turn_=0.;
      vec2 many=vec2(14.,1.7);
      if(K==Face||K==Lid){ vec3 v=(K==Lid?Q:rest_)-vec3(.93,-.12,0.); turn_=atan(v.z,v.y)*.15915; along_=length(v); }
      else if(K==Wool||K==Cord){ turn_=detail.y; along_=Q.x; many=vec2(K==Cord?3.:5.,1.7); }
      else if(K==Ear){ vec3 v=Q-vec3(0.,-.36,0.); turn_=atan(v.z,v.y)*.15915; along_=length(v); many=vec2(12.,2.4); }
      else { turn_=atan(Q.z,Q.x)*.15915; along_=-Q.y; }
      if(K!=Face) turn_+=(texture(pelt,rest_.zy*.55+rest_.x*.3,again.w).b-.5)*.015;
      vec4 hair=round_about(turn_,along_,many), locks_=round_about(turn_,along_*.4,K==Face?vec2(4.,.8):vec2(floor(many.x*.36+.5),many.y));
      float j=(hair.g-.4)*.8, h=hair.r*.8+locks_.g*(K==Face?mix(.12,.45,(1.-smoothstep(-.14,.08,rest_.y))*(1.-smoothstep(.42,.72,rest_.x))):.3)+.08, under_=smoothstep(.05,.55,fewer);
      // Smaller, the strokes beside each other are one grey, and what was left of them was how each changes along its way: rings round his nose, and from below his jaw a ribbed plate (two art directors, 2027-01-02). There it has broad strokes, a tuft each, that run as far as the hair does.
      float jaw_=K==Face?1.-smoothstep(-.14,.08,rest_.y):0., even_=jaw_*smoothstep(.005,.0105,px);
      h=mix(h,.5+2.1*(locks_.r-.45),even_); j*=1.-.7*even_; hair=mix(hair,locks_,even_);
      Fur f=furAt(rest_,n,detail.x,detail.xy,K==Ear?2:K==Coat||K==Collar?4:0,j);
      c=tawny(rest_,K==Face?0:1,sat(h*.9),smoothstep(.3,.7,f.cream),detail.x);
      // And in tufts, as the locks over it, where he is so small that one sees no single hair: small, or at night, he had been of smooth clay (a stranger, 2027-01-02). From near they would be a marbling, and smaller still a tuft is but a few points, and he would be blotched.
      float small_=smoothstep(.009,.016,px)*(1.-smoothstep(.02,.042,px))*(1.-jaw_);
      if(small_>0.&&(K==Face||K==Coat||K==Collar)){
        vec4 tuft_=tuft(rest_);
        float far_off=smoothstep(.015,.065,length(tuft_.xyz-d*dot(d,tuft_.xyz))), clear_=K==Face?smoothstep(.17,.4,length(rest_-vec3(.5,.004,rest_.z<0.?-.367:.367))):1.;
        c*=pow(vec3(1.+(.1-.42*far_off+.16*(tuft_.w-.5))*small_*clear_),vec3(.85,1.1,1.4));
      }
      // Deep in the coat it is grey and dark; where no lock lies over it, it is the coat itself.
      c*=mix(mix(.68,1.14,h),mix(.55,.92,h),under_)*mix(1.,.55,upon.x);
      run=safe(comb+cross(n,comb)*(hair.g-.45)*.7+n*(h-.4)*.5);
      hang=safe(n+cross(n,run)*(hair.r-.45)*.5);
      if(K==Ear) seam_=.1+2.2*sq(sat(1.5*texture(pelt,vec2(turn_*9.,.37),again.w).b-.35))*(.4+hair.r);
      float ao=nook(rest_);
      if(K==Lid){
        float shut_=smoothstep(.8,.97,face.x), off_=abs(detail.y-.159);
        c*=mix(mix(abs(detail.x)>1.5?.55:.16,1.,smoothstep(.1,.32,detail.y)),mix(.8,1.,smoothstep(.0,.2,off_)),shut_)*(1.-.45*smoothstep(.5,1.,detail.y));
        // Open, the rim of the lower one is wet skin, a fine line between fur and eye all the way round (an art director, 2027-01-02).
        if(abs(detail.x)>1.5) c=mix(c,vec3(.19,.085,.05),.8*(1.-shut_)*(1.-smoothstep(.12,.155+1.5*px,detail.y))*(1.-smoothstep(.07,.14,abs(Q.z)-.365)));
        // Shut, there is one dark line of lashes where the two lids meet, along the bow they meet in, a little broader towards the outer corner and gone at both ends (an art director, 2027-01-02). (There they lie over each other: from the middle of that on both are the same.)
        if(shut_>0.){
          float side_=(abs(Q.z)-.365)/.18, line_=max(.009+.017*smoothstep(-.7,.7,side_),px*2.6)*sqrt(max(0.,1.-side_*side_)), soft_l=px*2.5+.004;
          lash_=shut_*(1.-smoothstep(line_-soft_l*.5,line_+soft_l,off_))*smoothstep(0.,.006,line_);
          c=mix(c,vec3(.03,.0125,.0065),lash_);
        }
      }
      if(K==Face){
        c=mix(c,vec3(.6,.08,.04),.6*mood.x)*(1.-.4*dimples(rest_))*folds_(rest_,still_);
        // Where it lies against the ball of his eye it is the rim of a lid, warm and wet, and round that a little in the shade: cut off bare, his cheek had sliced through the iris (two art directors, 2027-01-02).
        float ball_=length(strand.xyz), rim_=1.-smoothstep(.035,.075+1.5*px/.18,ball_-1.);
        c=mix(c*mix(.7,1.,smoothstep(1.02,1.3,ball_)),vec3(.25,.085,.045),.85*rim_);
      }
      c=mix(c,vec3(.33,.24,.16),upon.y*.5*smoothstep(.35,.7,hair.b)*(1.-smoothstep(-.6,.4,n.y)));
      sky_=(dome(hang)*r.a+r.rgb)*ao*open_+lamp_;
      far_=mix(h,.45,.6*under_); own=hair.g; keep=mix(1.,ao,.45);
    }
  }
  if(hairy) lit=threads(moonseen(c,takes_),hang,run,V,sun,sky_,far_,own)*keep;

  float behind_=0.;
  if(!lock_&&K==Ear&&inner>0.) behind_=sunbeam(P+key*.16*length(pose[0][0].xyz),key);

  // ---- skin, and what is as wet: how it lies over what is there already (\`over_\`), and what light comes to it
  vec3 m=n, skin_=vec3(0.), under=lit, plus_=vec3(0.);
  float rough=.46, shine_=1., fsun=sun, fills=1., over_=0.;
  if(!lock_&&(K==Ear&&inner>0.||bald>0.)){
    vec4 cells=texture(pelt,K==Cord?vec2(detail.y*3.,Q.x*1.3):Q.xz*1.9+Q.y*.7,again.w), blot=texture(pelt,Q.xz*.7+Q.yy*.4,again.w);
    float fine=1.-smoothstep(.002,.009,px);
    vec3 bump=(cells.rgb-.5)*.1*fine;
    if(K==Finger||K==Paw){
      // Pink, redder at the joints and the tips, wrinkled where it bends; and at the end of each finger a small claw.
      skin_=mix(vec3(.6,.275,.21),vec3(.52,.17,.125),smoothstep(.35,.7,blot.b));
      float claw;
      if(K==Finger){
        float v=detail.y, bends=spot(vec2((v-.38)*13.,0.))+spot(vec2((v-.68)*15.,0.));
        skin_=mix(skin_,vec3(.5,.13,.095),.4*bends+.4*smoothstep(.72,.9,v));
        float fold=v*74.+cells.b*3.5+1.4*sin(D.z*2.+D.y*3.);
        bump.x+=.2*sin(fold)*bends*fine;
        skin_*=1.-.17*(.5+.5*cos(fold))*bends*fine;
        claw=smoothstep(.87,.93,v)*smoothstep(-.35,.25,D.y+.5*smoothstep(.94,1.,v));
      }else{
        // A sole and a palm have pads and fine lines; and each toe its claw.
        bump.x+=.13*sin(Q.x*71.+cells.b*9.+blot.b*14.)*fine;
        skin_=mix(skin_,vec3(.44,.15,.115),.55*(1.-smoothstep(.0,.3,cells.a))*fine);
        claw=smoothstep(.27,.295,Q.x);
      }
      skin_=mix(skin_,vec3(.5,.31,.235),claw*.8);
      rough=mix(rough,.24,claw);
      if(K==Finger) skin_*=.8+.2*smoothstep(.04,.4,detail.y);
    }else if(K==Cord){
      // Small folds, shallow, none as far from the next as that from the one after it, and here and there one runs out before it is round; darker above.
      vec4 far_=texture(pelt,vec2(detail.y,Q.x*.83+.21),again.w);
      float ringed=fract(Q.x*14.+1.5*texture(pelt,vec2(.37,Q.x*.29),again.w).b+.45*(far_.b-.5)+.2*sin(detail.y*6.2832+Q.x*2.)), scale_=(1.-smoothstep(.0,.26,ringed)*(1.-smoothstep(.72,1.,ringed)))*smoothstep(.16,.5,far_.b+.3*(blot.b-.5)), many_=1.-smoothstep(.18,.5,px*17.);
      // A dusty rose where it comes out of him, and paler to its tip.
      skin_=mix(vec3(.6,.25,.195),vec3(.74,.4,.32),smoothstep(4.,17.,detail.x))*(1.-.2*smoothstep(-.4,.7,n.y));
      skin_*=1.-.24*scale_*many_;
      bump.x+=(ringed-.5)*.2*scale_*many_;
      skin_*=.9+.25*cells.a*fine;
      rough=.4;
    }else{
      // An ear: thin, warm, and one sees the blood in it when the sun is behind.
      float in_=strand.z;
      vec2 hub=vec2(Q.z+in_*.07,Q.y+.06), q=vec2(Q.z*in_*1.12+.16,Q.y+.47);
      // How deep in its hollow: at the rim as pale as a peach, down there a dusky rose.
      float deep=1.-smoothstep(.04,.4,length(hub)+.07*(blot.b-.5)), v=veins(q)*fine*mix(.3,1.,sat(-dot(n,key)*1.6)), folds=.75*deep;
      skin_=mix(vec3(.79,.43,.315),vec3(.5,.165,.125),sat(deep+.3*(blot.b-.45)+.12*(cells.b-.5)));
      skin_*=.92+.15*cells.a*fine;
      skin_=mix(skin_,vec3(.42,.085,.065),v*.34);
      // The rim stands round it, and throws its shadow down into it on the side of the sun.
      vec3 to_sun=safe(key*mat3(pose[strand.z<0.?2:3]));
      vec2 p_=vec2(Q.z/.37,Q.y/.395), l_=to_sun.zy; float flat_=max(length(l_),.05), along_=dot(p_,l_)/flat_, goes_=-along_+sqrt(max(0.,along_*along_+1.-dot(p_,p_)));
      fsun*=mix(1.,smoothstep(-.03,.05,to_sun.x/flat_*goes_*.38-(.125-Q.x)),step(0.,to_sun.x)*(1.-smoothstep(.85,1.,dot(p_,p_))));
      // From behind: the sun that falls on its other side.
      vec3 blood=mix(vec3(.72,.18,.1),vec3(1.16,.47,.25),1.-deep);
      blood=mix(blood,vec3(.42,.04,.03),v*.9)*(.8+.4*blot.b)*mix(.55,1.,smoothstep(.1,.5,length(q)));
      plus_=skin_*(glow*.16*sun+shade*.2)*pow(1.-nv,2.)+glow*blood*sat(-dot(n,key))*behind_*.75*(1.-.8*moonlight);
      // And from a candle behind it, as warm as through a hand.
      if(lamps_>0.) plus_+=lanterned(vec3(0.),skin_*vec3(.36,.21,.15)*(1.-.3*deep)*(1.-.5*v),n);
      rough=.5; shine_=.7; fills=1.-.45*folds; over_=inner;
    }
    if(K!=Ear){
      m=safe(n+(vec3(bump.x)*safe(comb)+bump*.7));
      skin_=mix(skin_,vec3(.33,.24,.16),upon.y*.55*smoothstep(.3,.7,blot.b));
      fills=K==Paw||K==Finger?.62+.38*smoothstep(-.8,.5,D.y):1.;
      rough*=1.-.4*upon.x;
      // Against the sun small things are red at their edge.
      plus_=glow*vec3(.55,.12,.05)*sat(-dot(V,key))*pow(1.-nv,2.2)*(.3+.7*sun)*.8*(1.-.7*moonlight);
      // And a flame comes through them, as through a hand that is held before it: the one that went by it had stayed mauve (two art directors, 2027-01-02).
      if(lamps_>0.) plus_+=lanterned(vec3(0.),skin_*vec3(.6,.4,.2),n);
      over_=bald;
    }
  }else if(K==Thread){ skin_=mix(mix(vec3(.12,.062,.052),vec3(.085,.041,.035),mood.w),vec3(.042,.018,.0095),still_); rough=.42; shine_=.8; over_=1.; }
  else if(K==Tooth){
    // A gnawing tooth: yellow where it comes out of the gum, clear at its edge, and with fine lines down it.
    skin_=mix(vec3(.72,.55,.29),vec3(.8,.74,.6),smoothstep(-.8,.5,-d.y))*(1.-.09*(.5+.5*sin(d.z*21.+3.*texture(pelt,Q.zy*2.,again.w).b)));
    // Shut, it comes out of the dark under his lip.
    skin_*=mix(vec3(1.),vec3(.92,1.03,1.06)*(1.-.8*smoothstep(.42,.66,detail.y)),still_);
    rough=.2; shine_=1.4; fills=1.-.62*smoothstep(.1,.95,d.y)*(1.-still_); over_=1.;
  }else if(K==Tongue){
    skin_=vec3(.56,.13,.115)*(1.-.35*exp(-sq(d.z*7.))*smoothstep(.2,.7,d.y))*(.85+.3*texture(pelt,Q.xz*3.,again.w).a);
    rough=.3; shine_=1.5; fills=.55+.45*smoothstep(-.3,.6,d.x); over_=1.;
  }else if(K==Mouth){
    float deep=pow(max(0.,sin(3.14159*detail.y)),.6)*pow(max(0.,1.-detail.x*detail.x),.3);
    skin_=mix(vec3(.22,.05,.045),vec3(.014,.003,.0035),smoothstep(.12,.72,deep));
    skin_=mix(skin_,mix(vec3(.72,.64,.48),vec3(.05,.015,.015),.75*smoothstep(.86,.98,cos(17.*detail.x))+.5*smoothstep(.43,.5,abs(detail.y-.5))),smoothstep(.35,.7,GRIT));
    rough=.4; shine_=.5; fsun=sun*.8;
    lit=under=vec3(.03,.008,.006)*(shade+glow*.3*sun); // shut, one sees nothing but this
    over_=smoothstep(0.,.15,max(face.z,GRIT));
  }
  if(over_>0.){
    lit=mix(under,flesh(moonseen(skin_,takes_),m,V,fsun,r,rough,shine_)*fills+plus_,over_);
    much_*=fills*over_; flash1*=fills*over_*(K==Mouth?.8:1.);
  }

  // ---- what has a light of its own
  if(K==Glass) lit=beaded(n,V,d,sun,r);
  else if(K==Nose) lit=nosed(n,V,d,sun,r,px);
  else if(!lock_&&K==Whisker){
    // Horn: chestnut at the root and clear towards the tip, lit as the hair it stands in; against the sun it is a line of light. As dark as ink three of them had been strokes of a pen on his cheek (two art directors, 2027-01-01).
    vec3 T=safe(comb), to=safe(cross(T,cross(V,T)));
    float t=fluff.z, ahead=pow(sat(dot(-V,key)*.6+.4),3.);
    c=mix(vec3(.15,.085,.055),vec3(.66,.57,.45),smoothstep(.05,.9,t));
    lit=c*(glow*.55*sun+(dome(n)*r.a+r.rgb)*.9+lamp_*.8)+glow*(.1*pow(sat(dot(to,safe(V+key))),20.)+.6*ahead)*mix(.25,1.,t);
  }

  // ---- what is painted, or as good as that
  bool metal_=K==Hat||K==Badge, leather_=K==Tape||K==Hem, painted_=metal_||leather_||wheel_;
  if(metal_) enamelled(n,V,px);
  else if(leather_) leathered(n,V,px);
  else if(wheel_) wheeled(n,d,V,sun,px);
  if(painted_){
    lit=(painted(paint_,looks,sun,r,waxy)+paint_*lamp_)*keeps;
    if(metal_&&moonlight>0.){
      // (Blue light on yellow paint is green, and a green helmet is somebody else's: by the moon it is the same yellow with less light on it.)
      vec3 warm=paint_*bright(shade*.64+glow*.58*sun*smoothstep(-.2,.65,dot(looks,key)))*vec3(1.06,.98,.95);
      lit=mix(lit,warm+paint_*mix(lamp_,bright(lamp_)*vec3(1.06,.98,.95),.8*(1.-warm_)),.85*moonlight);
      float lip=pow(1.-nv,2.)*smoothstep(-.5,.65,dot(n,wick_.xyz));
      lit+=CANDLE_*wick_.w*lip*.5;
    }
    if(wheel_) lit=waxen(lit,looks,r.a);
    lit+=also_;
  }

  // ---- and what of the world and of the sun lies on it
  // (A drop shows two things, what is behind it and what is before it. In a loop, or the sky stood here twice. Hair shows nothing, and there is most of him.)
  int asks=dew?2:wheel_||much_.r+much_.g+much_.b>0.?1:0;
  for(int i=0;i<asks;i++){
    vec3 world_=shown(i==0?to_:at2_,r,i==0?blur_:.05);
    if(wheel_) world_=dulled(world_);
    lit+=world_*(i==0?much_:vec3(flash2));
  }
  if(!dew&&flash1>0.){
    vec3 H=halfway(-V);
    float much=flash(at1_,V,H,rough1)*flash1;
    if(flash2>0.) much+=flash(at2_,V,H,rough2)*flash2;
    lit+=glow*sun*gold*much;
    if(wick_.w>0.){
      float glint=pow(sat(dot(at1_,safe(V+wick_.xyz))),metal_?96.:44.);
      lit+=CANDLE_*wick_.w*glint*(metal_?.78:.13);
    }
  }
  if(wheel_){
    if(rimed.x+rimed.y>0.){
      vec2 rime_=rimeAt(length(Q.xy),abs(Q.z),blot_);
      bool flat_=bend_<.01&&abs(d.z)>.7;
      vec3 key_=safe(key*mat3(pose[0]));
      float turn_=atan(Q.x,-Q.y);
      lit=dropped(lit*mix(vec3(1.),vec3(.62,.66,.86),rime_.y),flat_?Q.xy:vec2(turn_,Q.z),flat_?key_.xy:vec2(dot(key_.xy,vec2(cos(turn_),sin(turn_))),key_.z),sun,px);
      // (As white as paper and as flat it was red paint that had chipped: a stranger, 2027-01-02.)
      lit=mix(lit,packedSnow(smoothstep(.1,.9,rime_.x),sun,r),.95*smoothstep(.04,.26,rime_.x));
    }
    if(rimed.z>0.){
      // The crust: none of it where he stands, nor where the wheel does.
      float clear_=smoothstep(.15,.33,min(distance(P,soleA),distance(P,soleB))+.12*(mid_.b-.5))*(1.-smoothstep(.86,.95,dot(safe(P-pose[0][3].xyz),vec3(0.,-1.,0.))+.1*(mid_.b-.5)));
      float much=roundAt(0,atan(Q.x,-Q.y))*clear_, soft=all3(Q*.9+.4,d,3.).b, high=crustAt(abs(Q.z),much,soft)*wax_, w=max(.0016,.6*px);
      if(high>-.03&&wax_>.5){
        // A plate with a round edge: that is in the light on the one side and throws its shade on the wax on the other.
        vec3 m=safe(N);
        float away=sun*smoothstep(-.05,.35,dot(m-embossed(m,P,clamp(high,-.03,.03)),key));
        lit*=1.-(.38+.45*away)*smoothstep(-.022,0.,high);
        lit=mix(lit,packedSnow(sqrt(1.-sq(1.-sat(high/.03))),sun,r),smoothstep(-w,w,high));
      }
    }
    if(upon.z>0.) chips_=upon.z*took*(smoothstep(.6,.72,all3(Q*24.,d).b+.4*(mid_.b-.5))*(1.-smoothstep(.01,.03,px))+.25*smoothstep(.01,.03,px))*.7;
    white_=vec3(.78,.8,.83); snows=lamp_*.8; crumbs=vec3(0.); soft_=.3;
  }
  // Snow and sawdust stick to what is damp and has been on the ground.
  if(snow_>0.) lit=mix(lit,painted(white_,n,sun,r,.7)+snows,snow_);
  if(chips_>0.) lit=mix(lit,painted(vec3(.72,.5,.27),n,sun,r,soft_)+crumbs,chips_);
  // The foot that carries has the same dark line on its own lower edge: from as low as the lens stands one does not see the rind it stands on.
  if(K==Paw) lit*=mix(vec3(1.),vec3(.3,.19,.2),detail.z);
  if(wheel_) lit=lined_(lit*shaded_under(),safe(N),1.5*length(fwidth(P)));
  // And then the moon draws a line round him, on the side it stands on: over his helmet, round his ears, along the rind.
  // (The back of an ear is seen so flat that all of it was that line: between it and his helmet there hung a white triangle. It is the edge that shines, and from there inwards it goes dark and rosy; an art director, 2027-01-02.)
  float edge_=1.;
  if(moonlight>0.&&!lock_&&K==Ear&&inner<1.){
    edge_=mix(mix(.06,1.,smoothstep(.8,.985,detail.x)),1.,inner);
    lit=mix(lit,lit*mix(vec3(.3,.23,.27),vec3(1.),edge_),(1.-inner)*min(moonlight*1.5,1.));
  }
  if(moonlight>0.&&!lock_&&!wheel_&&K!=Glass&&K!=Mouth) lit+=edge_*glow*moonlight*(1.-.5*colours_)*(.25+.75*edges_)*pow(1.-nv,4.5)*smoothstep(-.25,.5,dot(n,key))*sat(.35-dot(V,key))*3.4*(leather_?0.:K==Badge?.1:1.);
  if(moonlight>0.&&!wheel_){
    float side=dot(n,key);
    // (An edge, and no veil: broad as it was it lay over his brow and his helmet as chalk.)
    float rim=1.6*edge_*pow(1.-nv,7.)*smoothstep(-.52,.56,side+n.y*.6)*(.75+.41*edges_);
    // (Not on his strap and his badge: they had been two strokes of chalk.)
    lit+=glow*rim*moonlight*(1.-.5*colours_)*(hairy?1.25:leather_?0.:K==Badge?.06:.6);
    if(K==Ear) lit+=glow*vec3(.38,.26,.21)*rim*moonlight;
    if(metal_) lit+=glow*moonlight*.48*pow(sat(dot(looks,safe(V+key))),50.);
    // And on the side of a flame gold lies along it: the two of them side by side on him, where he rides out of the one into the other.
    if(K==Ear||hairy) lit+=CANDLE_*wick_.w*sq(1.-nv)*sat(.48+dot(n,wick_.xyz))*(K==Ear?.82:.56);
  }

  // At dusk the bright sky does, where it stands behind him: on ears, helmet and fur a rim of its own colour.
  if(alpOwn[0].w>0.&&moonlight<1.&&!wheel_&&!leather_&&K!=Glass&&K!=Mouth&&K!=Badge){
    vec3 there_=safe(vec3(discNight.x,.2,discNight.z));
    lit+=vec3(1.,.47,.3)/film.x*alpOwn[0].w*(1.-moonlight)*(hairy?1.5:1.)*pow(1.-nv,2.4)*smoothstep(-.1,.6,dot(n,there_))*sat(.3-dot(V,there_));
  }
  // (Dark by moonlight as well.)
  lit*=1.-.7*lash_;
  if(!lock_){
    // Under water he is still there, and a little green.
    float deep=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1), dived=smoothstep(0.,.12,deep);
    if(dived>0.) lit=mix(lit,(lit*vec3(.45,.8,.75)+shade*vec3(.02,.09,.08)),dived*.75);
    lit=mix(lit,glow*.5+shade,(1.-smoothstep(.012,.03,abs(deep-.012)))*.45);
    if(K==Whisker){ alpha=fluff.x; if(alpha<.1) discard; }
  }
  // The picture knows by its fourth number where he is: nothing here. What lies on him softly covers a part of what is there.
  color=lock_||K==Whisker?vec4(packed(lit)*alpha,alpha):vec4(packed(lit),his>.5?laid_:1.);
}`
