// The sky, for the direction one looks in: clouds of cotton wool low over the horizon, nothing above them, a sun one feels, and in each style another heaven.
import { BANK, FOOT, REACH } from './clouds'
import { AIR } from './light'
import { BLOTS, HATCH, TILES } from './marks'
import { HEAVEN, LIGHT } from './shade'
import { STUFF } from '../types'

/** Behind everything that has been drawn. */
export const SKY_VERTEX = `
layout(location=0) in float nth;
out vec2 uv;
void main(){
  int i=int(nth+.5);
  uv=vec2((i<<1)&2,i&2);
  gl_Position=vec4(uv*2.-1.,1.,1.);
}`

export const SKY = `
${AIR}
in vec2 uv;
uniform mat3 rays;    // to the right edge, to the upper edge, ahead
uniform sampler2DArray marks;
uniform sampler2DArray wool; // the clouds (clouds.ts)
out vec4 color;
/** Which of them hang in each of the three rings, one after the other: the nine large ones, fourteen, and thirty small ones. Two that are alike are never
 * nearer than a fifth of the way round, and the three that look like something (13 to 15) hang far from each other. */
const int HANGS[53]=int[53](1,13,2,6,3,8,11,5,9, 12,7,10,4,0,5,9,12,14,10,4,0,15,3, 8,11,6,5,9,3,8,1,12,11,7,10,8,1,4,2,0,6,7,1,9,3,2,12,8,1,7,10,2,4);
const float TAU=6.2831853;
#if AS_OLD
#define SOLID 0.
#else
#define SOLID 1.
#endif
${LIGHT}
${HEAVEN}
float hash(float n){ return fract(sin(mod(n,1013.)*12.9898)*43758.5453); }
vec3 blots(vec2 p){ return textureLod(marks,vec3(p,${BLOTS}.),0.).rgb; }
/** What the dice say for a cloud: whole numbers, for every card has its own idea of the sine of a large one, and with that each of them had other clouds. This roll was chosen out of thousands: the three that
 * look like something are there, the large ones hang all round, and none hides what a place
 * wants to show (the sun over the coast; the gull on the fence of the runner is as white as they are). */
float rolled(int own, int what){
  uint v=uint(own*16+what+160905*4096)*747796405u+2891336453u;
  v=((v>>((v>>28u)+4u))^v)*277803737u;
  return float(((v>>22u)^v)>>8u)/16777215.;
}
/** Where one looks on a ring that hangs so far from the middle of the world: how far round, how high (of its own distance), and how much nearer it is there than from the middle. */
vec3 ringed(vec2 p, vec2 to, float far){
  vec2 e=eye.xz;
  e*=min(1.,.42*far/max(length(e),1.));
  float side=(to.x*e.y-to.y*e.x)/far, near_=sqrt(1.-side*side)-dot(e,to)/far;
  return vec3(p.x+side*(1.+side*side*.17),p.y*near_+clamp(eye.y,-20.,190.)/far,near_);
}
/**
 * One of the rings of clouds round the whole sky, and what hangs there: how it looks in light from the right, from the left and from above, and how deep in the wool one is (clouds.ts). Each
 * cloud has a part of the ring to itself, so one look is enough. They hang not at the end of the world but a little beyond that of the island, 760 m from its middle, 950 and 1600: in each place one
 * sees others, and they move as he does. p is where one looks, how far round and how steep, and to is the same way on the map. at: how large it is there (0: there is none), and how far to the side of its middle and over its foot one looks.
 * blur: from how much smaller a picture it is taken: from 3 on they have no fibres.
 */
vec4 tuft(vec2 p, vec2 to, vec2 by, int ring, float base, float rise, float size, float part, float px, float blur, out vec3 at){
  float far=ring==0?760.:ring==1?950.:1600.;
  vec3 there=ringed(p,to,far);
  p=there.xy+by;
  px*=there.z;
  float many=ring==0?9.:ring==1?14.:30., wide=TAU/many, id=mod(floor(p.x/wide),many);
  int own=int(id+.5)+ring*37;
  at=vec3(0.);
  // Where there are none there is not one.
  if(.02+.98*rolled(own,0)>part) return vec4(0.);
  float s=min(size*(ring==2?.55+.95*rolled(own,1):.74+.52*rolled(own,1)),wide*.5), mid=(floor(p.x/wide)+.5)*wide+(rolled(own,2)-.5)*1.9*(wide*.5-s);
  vec2 q=(p-vec2(mid,base+rise*rolled(own,3)))/s;
  float turn=rolled(own,4)<.5?-1.:1.;
  vec2 on=vec2(q.x*.5*turn+.5,q.y+${FOOT});
  if(abs(q.x)>=1.) return vec4(0.);
#if AS_CARD
  // Its string goes on over it.
  at=vec3(1.,q)*s/there.z;
#endif
  if(on.y<=0.||on.y>=1.) return vec4(0.);
  at=vec3(1.,q)*s/there.z;
  vec4 w=textureLod(wool,vec3(on,float(HANGS[int(id+.5)+(ring==0?0:ring==1?9:23)])),max(log2(px/s*256.),blur));
  return turn<0.?w.grba:w;
}
/** Wool in the light. l is towards the sun as somebody sees it who looks at the cloud: right, up, and to himself. How much of it is here (w): its edge is a few points wide, px of its own size each. */
vec4 wooly(vec4 w, float px, vec3 l, vec3 lit, vec3 dim){
  vec3 s=l*l;
  float day=s.x*(l.x>0.?w.r:w.g)+s.y*w.b+(l.z>0.?s.z*1.2*sqrt(w.r*w.g):0.), all_=(w.r+w.g+w.b)/3.;
  // Against the sun it is in its own shade, and burns where it is thin.
  float side=(s.x*(l.x>0.?w.r:w.g)+s.y*w.b)/max(s.x+s.y,.05), thin=(1.-smoothstep(.5,.97,w.a))*max(-l.z,0.)*(.12+1.3*side);
  float e=min(px*2.3*.5/${REACH},.42);
  return vec4(mix(dim*(.62+.6*all_),lit,smoothstep(.12,.9,day))+lit*thin*.55,smoothstep(.5-e,.5+e,w.a));
}
vec3 heaven(vec3 d, float px){
  float round_=atan(d.z,d.x+step(abs(d.x)+abs(d.z),1e-4))+TAU, flat_=max(length(d.xz),.05);
  vec2 p=vec2(round_,d.y/flat_), to=d.xz/flat_;
  float up=max(d.y,0.);
  vec3 disc_=discNight.xyz;
  float sunRound=atan(disc_.z,disc_.x+step(abs(disc_.x)+abs(disc_.z),1e-4))+TAU, night=discNight.w;
  float turn=mod(sunRound-round_+TAU*.5,TAU)-TAU*.5;
  float near_=length(d-disc_), facing=max(dot(d,disc_),0.);
#if AS_SUNSET || AS_TRASH
  near_=length((d-disc_)*vec3(1.-.32*tide.y,1.+1.1*tide.y,1.-.32*tide.y));
#endif
  float drift=time*.0016;
  px*=1.2;
#if AS_GREY
  vec3 c=mix(low,top,smoothstep(0.,.8,up));
  // On the plan there are clouds too: somebody has marked where they go.
  vec3 at;
  vec4 w=tuft(p,to,vec2(0.),1,.13,.09,.17,.62,px,2.6,at);
  if(at.x>0.){ float k=(w.a-.5)*2.*${REACH}*at.x; c*=1.-.035*step(0.,k)-.16*(1.-smoothstep(px*.6,px*1.6,abs(k-px))); }
  return mix(c,top*.86,(1.-smoothstep(px*.6,px*1.4,abs(d.y)))*.7);
#elif AS_CARD
  // A wall in somebody's room, and clouds of cardboard on strings.
  vec3 c=mix(low,top,smoothstep(-.1,.7,up))*(.97+.06*texture(marks,vec3(p*1.3,${BLOTS}.)).g);
  vec3 at, at2;
  float hang_=min(topClouds.w*1.25,1.), sway=sin(time*.5)*.002;
  // k: how far from the cut, less than nothing in the card.
  vec4 w=tuft(p,to,vec2(sway,0.),1,.14,.12,.19,hang_,px,1.5,at), fall=tuft(p,to,vec2(-.02,.024),1,.14,.12,.19,hang_,px,4.,at2);
  float k=at.x>0.?(.5-w.a)*2.*${REACH}*at.x:9.;
  c*=1.-.3*smoothstep(.35,.75,fall.a);
  float string_=(1.-smoothstep(px*.5,px*1.5,abs(at.y)))*step(1e-4,at.x)*step(at.x*.2,at.z);
  c=mix(c,vec3(.15,.11,.11),string_*.7);
  vec3 kraft=vec3(.86,.68,.47)*(1.-.12*texture(marks,vec3(p*9.,${TILES[STUFF.card]![0]}.)).r);
  float pen=smoothstep(.25,.6,texture(marks,vec3((p.xy+p.yx*.3)*3.2,${HATCH}.)).r);
  kraft=mix(kraft,vec3(.98,.97,.94),pen*step(k,-.0095)*.92);
  c=mix(c,lin(kraft)*1.25,1.-smoothstep(-px,px,k));
  float disc=length(vec2(turn,p.y-disc_.y/max(length(disc_.xz),.05)*.55));
  c=mix(c,lin(vec3(1.,.77,.2)*(.9+.1*pen))*1.4,1.-smoothstep(.07-px,.07+px,disc));
  return c;
#elif AS_STORM
  vec3 lowD=dis(low), topD=dis(top);
  vec3 fire=mix(lowD,vec3(1.,.72,.42),facing*facing*.7);
  vec3 c=mix(fire,mix(lowD,topD,.7),smoothstep(-.02,.24,d.y));
  // A ceiling of wool, one bank before the other, and it comes nearer. What light there is comes from under it.
  for(int i=0;i<5;i++){
    float f=float(i), s=.17+.085*f;
    vec2 q=vec2(round_*(i==1||i==4?-1.:1.)/TAU*floor(TAU/s*.36+.5)+f*.37+time*(.0012+.0014*f),${1 - FOOT - 0.02}-(p.y-(.03+.06*f+.026*f*f))/s*.8);
    vec4 w=q.y<0.?vec4(.2,.2,.1,1.):textureLod(wool,vec3(q.x,min(q.y,.999),${BANK}.),max(log2(px/s*256.),0.));
    float deep=smoothstep(.1,.75,q.y), under=w.b*w.b*deep, e=min(px/s*2.3*.5/${REACH},.42);
    vec3 body=mix(lowD,topD,.6+.12*f)*(1.-.1*f), lit=mix(lowD,vec3(1.,.72,.5),.3-.05*f+.4*facing*facing)*(1.-.1*f);
    c=mix(c,mix(body*(.74+.22*deep+.3*(w.r+w.g-.9)),lit,under*(.86-.11*f)),smoothstep(.5-e,.5+e,w.a));
  }
  float bolt=step(.965,hash(floor(time*3.)))*step(.3,fract(time*9.))*keyWind.w;
  return lin(c+vec3(.35,.3,.45)*bolt*step(1.,keyWind.w))*1.1;
#else
  vec3 c=airAt(d);
#if AS_SUNSET
  // From gold over rose to violet, in soft bands as a brush leaves them.
  float h=clamp(d.y*1.9+.04+(blots(vec2(round_*.4,d.y*2.)).r-.5)*.05,0.,1.);
  c=mix(mix(low*1.25,vec3(.95,.13,.16),smoothstep(0.,.45,h)),top,smoothstep(.3,.95,h));
  c+=vec3(1.3,.55,.12)*facing*facing*facing*facing*.8*(1.-h)*(1.-h);
  float disc=.15;
#elif AS_OLD
  float disc=.085;
#else
  float disc=.034;
#endif
  float soft=px*1.5;
#if AS_SUNSET || AS_OLD
  float ball=1.-smoothstep(disc-soft,disc+soft,near_);
#else
  float ball=1.-smoothstep(disc*mix(.55,.95,night)-soft,disc*mix(1.2,1.,night)+soft,near_);
#endif
#if !AS_OLD
  // The air round it glows, and not in rings.
  float aired=min(bright(low)*5.,1.);
  ball*=aired;
  c+=aired*glow*mix(vec3(.6,.42,.22),vec3(.12,.16,.26),night)*(disc*disc*.5)/(near_*near_+disc*disc*.6);
#endif
#if AS_SUNSET
  // The nearer to the sea, the more stripes are missing.
  float s=(disc_.y-d.y)/disc*(1.+1.1*tide.y);
  float gap=smoothstep(.0,.06,abs(fract(s*3.2)-.5)-(.5-.17*clamp(s+.25,0.,1.)*1.6));
  ball*=1.-gap*step(-.15,s);
  c=mix(c,mix(vec3(2.6,.42,.2),vec3(5.,3.2,.9),clamp(.5-s*.5,0.,1.)),ball);
#else
#if AS_OLD
  c=mix(c,vec3(1.,.96,.7),ball);
#else
  c=mix(c,mix(vec3(16.,12.,7.),vec3(1.7,1.9,2.3),night),ball);
#endif
  // At night it is the moon, and has its dents.
  vec2 on=(vec2(turn,p.y-disc_.y/max(length(disc_.xz),.05)))/disc;
  float dent=max(1.-smoothstep(.2,.3,length(on-vec2(.3,.25))),max(1.-smoothstep(.13,.22,length(on+vec2(.35,.1))),1.-smoothstep(.1,.18,length(on-vec2(-.05,-.45)))));
  c=mix(c,c*.6,dent*ball*night);
#endif
  if(night>0.){
    // Stars: many small, a few that one would steer by.
    for(int i=0;i<2;i++){
      float f0=float(i);
      vec2 q=vec2(round_,p.y)*(i==0?38.:15.)+f0*7., cell=floor(q), f=fract(q)-.5;
      float h=hash(cell.x*7.3+cell.y*131.7+f0*17.);
      f-=vec2(fract(h*31.),fract(h*57.))*.7-.35;
      float r=length(f)/(i==0?.045:.034);
      float star=exp(-r*r*1.2)+.03/(r*r+.7);
      c+=mix(vec3(.75,.85,1.1),vec3(1.2,1.,.7),fract(h*91.))*star*step(i==0?.5:.72,h)*night*(.45+.55*fract(h*13.))*(.75+.25*sin(time*2.+h*40.))*(i==0?.55:1.7);
    }
    // The band of the Milky Way.
    float way=abs(d.x*.52+d.y*.45-d.z*.72+(blots(p*.7).r-.5)*.3);
    c+=vec3(.05,.06,.12)*night*(1.-smoothstep(0.,.42,way))*blots(p*1.7).g*.85;
  }
  float part=.2+topClouds.w*.8;
#if AS_OLD
  // Two colours a cloud, and no fibre: it is 1985.
  vec3 bright_=vec3(1.,.98,.9), dim=mix(mix(low,top,.3),shade,.35);
  for(int i=2;i>=0;i--){
    vec3 at;
    vec4 w=tuft(p,to,vec2(drift,0.),i,i==2?.012:i==1?.08:.15,.06,i==2?.075:i==1?.14:.24,part,px,3.,at);
    if(w.a>.5) c=i==2||max(w.b,turn>0.?w.r:w.g)>.46?bright_:dim;
  }
#else
  float el=disc_.y;
  vec3 l=normalize(vec3(sin(turn)*(1.-el*.5),max(el,.12)+.25,-cos(turn)*(1.-el*.4)));
  vec3 air=airAt(vec3(d.x,.05,d.z));
  // The lower the sun, the more gold is in their light and the more violet in their shade.
  float late=1.-smoothstep(.1,.32,el);
  vec3 lit=mix(glow,vec3(bright(glow)),.45-.3*late)*(.92+.12*late)+shade*(.4-.2*late), dim=mix(shade*1.15+low*.18,air,.2);
  // Pale before the stars.
  lit=mix(lit,mix(vec3(bright(shade)),shade,.4)*4.8,night); dim=mix(dim,mix(top,shade,.7)*1.9,night);
#if AS_SUNSET
  lit=vec3(2.1,.95,.42); dim=vec3(.42,.12,.26);
#endif
  // All of them drift as one, or two that are alike would meet.
  vec2 by=vec2(drift,0.);
  vec3 at;
  float heavy=max(smoothstep(.5,1.,topClouds.w),min(abs(lowRain.w)*1.4,1.)), more=1.+.35*heavy;
  dim=mix(dim*(1.-.1*late),lit*vec3(.48,.49,.57),.6*(1.-heavy)*(1.-night)*(1.-.75*late));
  dim*=1.+.35*max(-l.z,0.)*(1.-late)*(1.-night)*(1.-heavy);
  lit=mix(lit,dim*1.15,(.8-.35*late)*heavy); dim*=1.-.45*heavy;
  if(d.y<.02&&part>.05){
    // Where the world ends one looks down over its edge, and there it goes on: a sea of wool, one row of lumps behind the other.
    for(int i=3;i>=0;i--){
      float f=float(i), far=430.+f*f*70.+f*140., s=TAU*.5/(15.+f*7.);
      vec3 there=ringed(p,to,far);
      vec2 on=vec2((there.x+drift)/(2.*s)*(i==1?-1.:1.)+f*.37,(there.y+(45.-4.*f)/far)/s+.5);
      // Far down between them one sees no more of it.
      float deep=smoothstep(-.6,.55,on.y), under=max(.2-on.y,0.);
      if(under>0.) on.y=.2+.4*abs(fract(under*2.5+.5)-.5);
      vec4 w=textureLod(wool,vec3(on,${BANK}.),clamp(max(log2(px*there.z/s*256.),under*40.),0.,9.));
      if(under>0.) w.a=1.;
      if(on.y>=.999) w.a=0.;
      w=wooly(w,px*there.z/s,l,lit,dim);
      c=mix(c,mix(w.rgb*(.6+.4*deep),air,.12+.19*f),w.a);
    }
  }
  // Before the sun wool is a lampshade.
  vec3 shines=glow*vec3(.95,.72,.42)*(exp(-near_*near_*150.)*1.5+exp(-near_*near_*14.)*.22)*(1.-night)*(1.-.7*heavy);
  // Of plastic where everything is a toy.
#if AS_TOY
  const float SMOOTH=3.;
#else
  const float SMOOTH=0.;
#endif
  vec4 w=tuft(p,to,by,2,.0,.065,.085*more,part*.55,px,SMOOTH,at);
  if(at.x>0.){ w=wooly(w,px/at.x,l,lit,dim); c=mix(c,mix(w.rgb,air,.42)+shines,w.a); }
  w=tuft(p,to,by,1,.07,.08,.15*more,part*.7,px,SMOOTH,at);
  if(at.x>0.){ w=wooly(w,px/at.x,l,lit,dim); c=mix(c,mix(w.rgb,air,.18)+shines,w.a); }
  w=tuft(p,to,by,0,.12,.07,.262*more,part,px,SMOOTH,at);
  if(at.x>0.){ w=wooly(w,px/at.x,l,lit,dim); c=mix(c,mix(w.rgb,air,.05)+shines,w.a); }
#endif
  return c;
#endif
}
void main(){ color=vec4(packed(heaven(normalize(rays*vec3(uv*2.-1.,1.)),sizes.z)),SOLID); }`
