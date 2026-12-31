// The sky, for the direction one looks in: big drawn clouds, a sun one feels, and in each style another heaven.
import { LONG, PATTERN } from './clouds'
import { MOST_SKIES } from './heavens'
import { AIR } from './light'
import { BLOTS, HATCH, TILES } from './marks'
import { HEAVEN, LIGHT } from './shade'
import { STUFF } from '../types'
import { UNDERSKY } from './undersky'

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
uniform sampler2DArray marks, wool;
out vec4 color;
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
${UNDERSKY}
#if !AS_TRASH
// The old games keep two rows of clouds. The nearer one: from left to right within its share of the sky, breadth, height above the sea,
// and how cloudy it has to be before this one comes out. The units are degrees.
const vec4 NEARBY[12]=vec4[12](
  vec4(11,21,10,16),vec4(18,17,10,54),vec4(13,24,14,53),vec4(11,18,10,24),
  vec4(15,30,13,20),vec4(19,20, 9,36),vec4(13,25,12,49),vec4(11,18,8.6,17),
  vec4(18,23,14,31),vec4(13,17, 9,19),vec4(15,18, 9,29),vec4(12,20,14,51)
);
// One tile across each interval, well clear of both ends. The wind moves the whole row, never its identity.
struct Tuft { vec2 q; float width, turn, show; int layer; };
Tuft cloudAt(vec2 p, bool distant){
  float count=distant?18.:12.;
  float x=p.x*count/TAU;
  int id=int(mod(floor(x),count));
  vec4 place=NEARBY[id%12];
  float i=float(id);
  vec3 luck=fract((i+1.)*vec3(.618,.382,.731));
  if(distant) place=vec4(6.+8.*luck.z,5.+8.*luck.x*luck.x,4.8+4.6*luck.y,18.+50.*fract(.43*i+.42));
  // It is there or not: one that is half there looks like a mistake.
  float show=smoothstep(place.w*.01-.06,place.w*.01-.02,topClouds.w);
#if !AS_CARD && !AS_OLD && !AS_GREY
  // Two of them look like something, each only over the place it belongs to: a hand over the rally road, a bitten cheese where he begins. Whoever rides on finds a cloud like any other there.
  if(!distant&&(id==10||id==7)&&show>0.){
    bool hand=id==10;
    float off_=distance(eye.xz,hand?vec2(215.,110.):vec2(0.,235.))/(hand?110.:58.);
    if(off_<1.25){
      float broad=(hand?15.5:20.)*TAU/360.;
      vec2 at=vec2(fract(x)*TAU/count-(hand?15.:17.)*TAU/360.,p.y-(hand?7.4:6.2)*TAU/360.)/broad;
      return Tuft(at*vec2(1.,2.),broad,1.,1.-smoothstep(1.15,1.25,off_),hand?12:13);
    }
    show*=smoothstep(1.25,1.35,off_);
  }
#endif
  float width=place.y*TAU/360.;
  vec2 q=vec2(fract(x)*TAU/count-place.x*TAU/360.,p.y-place.z*TAU/360.)/width;
  float flip_=(id/6)%2==0?1.:-1.;
  q.x*=flip_;
  q.y+=q.x*(luck.x-.5)*.14;
  q.y*=2.*(distant?1.33:.96+luck.z*.21);
  return Tuft(q,width,flip_,show,id%6+(distant?6:0));
}
#if AS_CARD || AS_OLD
const vec4 PATTERN[84]=vec4[84](${PATTERN});
// Cut twice, a little out of register, for the light side or for the shadow on the wall.
vec2 cutOut(Tuft t, vec2 offset){
  if(t.show<.5||max(abs(t.q.x),abs(t.q.y))>.6) return vec2(1.);
  vec2 edge=vec2(1000.);
  for(int i=0;i<7;i++){
    vec4 ball=PATTERN[t.layer*7+i];
    vec2 p=(t.q+.5)*vec2(512.,256.)-ball.xy;
    vec2 d=vec2(length(p/ball.zw),length((p-offset*vec2(t.turn,1.))/ball.zw));
    edge=min(edge,(d-1.)*ball.w);
  }
  return edge*(t.width/512.);
}
#else
vec3 rowOfClouds(vec3 c, vec2 p, bool distant, vec3 light_, vec3 lit, vec3 dim, vec3 air, float px, float glare){
  Tuft t=cloudAt(p,distant);
  vec2 q=t.q;
  if(t.show<=0.||max(abs(q.x),abs(q.y))>.5) return c;
  vec4 w=textureLod(wool,vec3(q+.5,float(t.layer)),log2(max(1.,px*512./t.width)));
  if(w.a<=0.) return c;
  vec2 n=(w.rg*2.-1.)*vec2(t.turn,1.);
  float front=sqrt(max(0.,1.-dot(n,n)));
  float fold=w.b-.64;
  float sun=dot(n,light_.xy)+light_.z*front+.24*q.y+fold;
  float turn=smoothstep(-.56,.91,sun);
  // The last fibres let the light through, especially when the sun is behind them.
  float rim=(1.-smoothstep(.08,.78,front))*max(-light_.z,0.)*(.8+.36*n.y);
  vec3 tuft=mix(dim,lit,turn)+lit*rim*1.35;
  tuft*=max(.34,1.+fold*1.12+.17*q.y);
  // The far ones are pale with all the air before them, and no less there for that.
  if(distant) tuft=mix(mix(tuft,dim,.25),air,.45);
  return mix(c,tuft,w.a*t.show*.98*(1.-glare));
}
#endif
#else
/** The clouds somebody has composed for this place (heavens.ts), from the farthest to the nearest. \`to\`: from the point to the sun, as angles; \`ahead\`: 1 where one looks towards it, -1 where it is behind one's back. */
vec3 composed(vec3 c, vec2 p, vec2 to, float ahead, vec3 lit, vec3 dim, vec3 air, float px){
  float off=length(to);
  // It comes from where one sees it. From behind one's back it falls on all of them, and a little from above.
  vec2 way=to/max(off,.12)*(ahead>0.?1.:sqrt(max(1.-ahead*ahead,0.)));
  vec3 l=normalize(vec3(way+vec2(0.,.3),-.6*ahead));
  for(int i=0;i<${MOST_SKIES};i++){
    vec4 h=hung[i];
    if(h.z==0.) break;
    float wide=abs(h.z), tile=floor(h.w), long_=tile>${LONG - 1}.5?2.:1.;
    vec2 q=vec2(mod(p.x-h.x+TAU*.5,TAU)-TAU*.5,(p.y-h.y)*2.*long_)/wide;
    if(max(abs(q.x),abs(q.y))>=.5) continue;
    float hand_=h.z<0.?-1.:1.;
    vec2 uv=vec2((q.x*hand_+.5)*long_,q.y+.5);
    float half_=min(floor(uv.x),long_-1.);
    vec4 w=textureLod(wool,vec3(uv.x-half_,uv.y,tile+half_),log2(max(1.,px*512.*long_/wide)));
    vec2 n=(w.rg*2.-1.)*vec2(hand_,1.);
    float front=sqrt(max(0.,1.-dot(n,n))), fold=w.b-.64, gone=1.-min(fract(h.w)*1.0102,1.);
    // Where another place begins it wears away from its edges and out of its folds, until only the middles of its lumps are left, as clouds do. Never thin all over: that is a ghost of one.
    float there=w.a*(gone<=0.?1.:smoothstep(0.,.16,w.a*(.3+.45*smoothstep(.3,1.,front)+.4*smoothstep(-.3,.1,fold))-1.2*gone));
    if(there<=0.) continue;
    float turned=smoothstep(-.42,.62,dot(n,l.xy)+l.z*front+.3*q.y+fold);
    vec3 tuft=mix(dim,lit,turned)*max(.4,1.+fold*.9);
    // Before the sun its edge burns, and the thin wool there lets the light through.
    float edge_=1.-smoothstep(.05,.7,front);
    // Gold, also where the evening has made all of them pink.
    tuft+=max(lit,bright(lit)*vec3(1.6,1.05,.55))*max(ahead,0.)*(edge_*max(dot(n,way),0.)*(.75+2.4*exp(-off*6.))+exp(-off*off*220.)*(.35+1.2*edge_));
    // What lies on the horizon is far away, and its foot is in the haze.
    if(long_>1.) tuft=mix(tuft,air,.2+.6*(1.-smoothstep(.005,.075,p.y)));
    c=mix(c,tuft,there*(long_>1.?smoothstep(-.01,.03,p.y):1.));
  }
  return c;
}
#endif
vec2 fromSun; // from the sun to this point, in the picture: so it is round wherever it stands in it
vec3 heaven(vec3 d, float px){
  float round_=atan(d.z,d.x+step(abs(d.x)+abs(d.z),1e-4))+TAU, flat_=max(length(d.xz),.05);
  vec2 p=vec2(round_,d.y/flat_);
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
  // On the plan somebody has only marked where the clouds go.
  Tuft t=cloudAt(p,false);
  if(max(abs(t.q.x),abs(t.q.y))<.5){
    float line=1.-abs(2.*textureLod(wool,vec3(t.q+.5,float(t.layer)),2.6).a-1.);
    c*=1.-.17*smoothstep(.3,.75,line);
  }
  return mix(c,top*.86,(1.-smoothstep(px*.6,px*1.4,abs(d.y)))*.7);
#elif AS_CARD
  // A wall in somebody's room, and clouds of cardboard on strings.
  vec3 c=mix(low,top,smoothstep(-.1,.7,up))*(.97+.06*texture(marks,vec3(p*1.3,${BLOTS}.)).g);
  Tuft t=cloudAt(p+vec2(sin(time*.5)*.004,0.),false);
  vec2 k=cutOut(t,vec2(23.,-29.));
  c*=1.-.33*(1.-smoothstep(-.018,.016,k.y));
  float line=abs(t.q.x)*t.width;
  float string_=(1.-smoothstep(px*.3,px*1.4,line))*step(-.1,t.q.y)*step(.5,t.show);
  c=mix(c,vec3(.15,.11,.11),string_*.7);
  vec3 kraft=vec3(.86,.68,.47)*(1.-.12*texture(marks,vec3(p*9.,${TILES[STUFF.card]![0]}.)).r);
  float pen=smoothstep(.25,.6,texture(marks,vec3((p.xy+p.yx*.3)*3.2,${HATCH}.)).r);
  kraft=mix(kraft,vec3(.98,.97,.94),pen*step(k.x,-.008)*.92);
  c=mix(c,lin(kraft)*1.25,1.-smoothstep(-px,px,k.x));
  float disc=length(vec2(turn,p.y-disc_.y/max(length(disc_.xz),.05)*.55));
  c=mix(c,lin(vec3(1.,.77,.2)*(.9+.1*pen))*1.4,1.-smoothstep(.07-px,.07+px,disc));
  return c;
#elif AS_STORM
  vec3 lowD=dis(low), topD=dis(top);
  vec3 fire=mix(lowD,vec3(1.,.72,.42),facing*facing*.7);
  vec3 c=mix(fire,mix(lowD,topD,.7),smoothstep(-.02,.24,d.y));
  // A wall of cloud, one bank over the other, and it comes nearer.
  for(int i=0;i<5;i++){
    float f=float(i), many=29.-f*5.;
    float x=round_*many/TAU+f*3.7+time*(.006+.007*f);
    float swell=.024*sin(round_*4.+f*2.);
    float deep=.094+.052*f, edge=p.y-(.115+.045*f+.023*f*f+swell);
    vec3 body=mix(lowD,topD,.59+.105*f)*(1.-.115*f);
    vec3 lit=mix(lowD,vec3(1.,.72,.5),.28-.05*f)*(1.-.12*f);
    float sheet=smoothstep(-px-.006,px+.006,edge);
    vec3 bank=mix(mix(body,lit,.58),body,smoothstep(0.,deep*.48,edge));
    if(abs(edge)<deep*.61){
      vec2 q=vec2(fract(x),.41-edge/deep);
      vec4 w=textureLod(wool,vec3(q,mod(mod(floor(x),many)+f*3.,12.)),log2(max(1.,px*256./deep)));
      float light_=.15+.72*smoothstep(.4,.98,w.g)+.16*(w.r-.5)*sin(turn);
      vec3 tuft=mix(body,lit,light_)*(.34+w.b);
      float cover=w.a*(1.-smoothstep(.04,.3,edge/deep));
      bank=mix(bank,tuft,cover);
      sheet=max(sheet,cover);
    }
    c=mix(c,bank,sheet);
  }
  float bolt=step(.965,hash(floor(time*3.)))*step(.3,fract(time*9.))*keyWind.w;
  return lin(c+vec3(.35,.3,.45)*bolt*step(1.,keyWind.w))*1.1;
#else
  vec3 c=airAt(d);
#if AS_SUNSET
  // From gold over rose to violet, in soft bands as a brush leaves them.
  float h=clamp(d.y*1.9+.04+(blots(vec2(round_*3./TAU,d.y*2.)).r-.5)*.05,0.,1.);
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
  // Its core is small, and soft over half of what it measures from the middle to the edge. The moon has an edge.
  near_=length(fromSun);
  float ball=1.-smoothstep(disc*mix(.3,.95,night)-soft*night,disc*mix(.9,1.,night)+soft,near_);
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
#if AS_OLD
  vec2 on=(vec2(turn,p.y-disc_.y/max(length(disc_.xz),.05)))/disc;
#else
  vec2 on=fromSun/disc;
#endif
  float dent=max(1.-smoothstep(.2,.3,length(on-vec2(.3,.25))),
    max(1.-smoothstep(.13,.22,length(on+vec2(.35,.1))),1.-smoothstep(.1,.18,length(on-vec2(-.05,-.45)))));
  c=mix(c,c*.6,dent*ball*night);
#endif
  if(night>0.){
    // Stars: many small, a few that one would steer by. Due west the way round begins again: so many of them, and of the Milky Way's blots, fit into it exactly. It had ended there in a straight line from
    // top to bottom (a stranger, 2026-12-31).
    for(int i=0;i<2;i++){
      float f0=float(i);
      float many=i==0?239.:94.;
      vec2 q=vec2(round_,p.y)*many/TAU+f0*7., cell=floor(q), f=fract(q)-.5;
      float h=hash(mod(cell.x,many)*7.3+cell.y*131.7+f0*17.);
      f-=vec2(fract(h*31.),fract(h*57.))*.7-.35;
      float r=length(f)/(i==0?.045:.034);
      float star=exp(-r*r*1.2)+.03/(r*r+.7);
      c+=mix(vec3(.75,.85,1.1),vec3(1.2,1.,.7),fract(h*91.))*star*step(i==0?.5:.72,h)*night*
        (.45+.55*fract(h*13.))*(.75+.25*sin(time*2.+h*40.))*(i==0?.55:1.7);
    }
    // The band of the Milky Way.
    float way=abs(d.x*.52+d.y*.45-d.z*.72+(blots(p*4./TAU).r-.5)*.3);
    c+=vec3(.05,.06,.12)*night*(1.-smoothstep(0.,.42,way))*blots(p*11./TAU).g*1.2;
  }
#if AS_OLD
  vec2 sunward=vec2(24.*sin(turn),19.);
  vec2 a=cutOut(cloudAt(p+vec2(drift*.5,0.),true),sunward);
  vec2 b=cutOut(cloudAt(p+vec2(drift-.22,0.),false),sunward);
  vec3 bright_=vec3(1.,.98,.9), dim=mix(mix(low,top,.3),shade,.35);
  c=mix(c,bright_,step(a.x,0.));
  c=mix(c,mix(dim,bright_,step(b.y,0.)),step(b.x,0.));
#else
  if(d.y<0.&&.2+topClouds.w*.8>.05){
    vec3 lit, dim, air;
    clouded(d,lit,dim,air);
#if AS_SUNSET
    lit=vec3(2.1,.95,.42); dim=vec3(.42,.12,.26);
#endif
    c=undersky(c,d,px,lit,dim);
  }
  // Late in the day thin strands lie before the sun, low over the horizon, and burn. Above them it stays empty.
  float late=(1.-smoothstep(.08,.3,disc_.y))*(1.-night)*min(topClouds.w*2.,1.);
  if(late>0.&&d.y>.02&&d.y<.34){
    vec2 ahead=disc_.xz/max(length(disc_.xz),1e-4), w=d.xz/(d.y+.05);
    float before_=smoothstep(.2,.9,dot(d.xz,ahead)/flat_);
    if(before_>0.){
      vec2 row=vec2(dot(w,vec2(-ahead.y,ahead.x))*.035,dot(w,ahead)*.105-drift*2.);
      row+=(blots(row*.7).rg-.5)*.16;
      float h=blots(row).r*.55+blots(row*2.7+.4).g*.3+blots(row*6.1+.1).b*.15;
      float strand=smoothstep(.48,.62,h)*smoothstep(.02,.08,d.y)*(1.-smoothstep(.2,.34,d.y));
      c=mix(c,glow*vec3(1.15,.86,.6)+c*.35,strand*before_*late*.62);
    }
  }
  if(p.y>-.03&&p.y<.45&&topClouds.w>0.){
    vec3 l=normalize(vec3(sin(turn),.65+max(disc_.y,0.),-.28*cos(turn)));
    // At dusk the wool goes from cream to rose. In the rain its underside turns to slate.
    float red=(1.-smoothstep(.19,1.25,low.g))*smoothstep(.45,1.1,low.r);
    vec3 lit=mix(vec3(3.8,3.04,2.3),vec3(4.7,1.35,.48),red);
    vec3 dim=mix(vec3(.86,.83,1.02),vec3(.93,.21,.41),red);
    // Whoever looks against the sun by day sees pale wool and not a grey one.
#if AS_TRASH
    lit*=mix(.78,1.,red);
    dim=mix(vec3(.68,.58,.84),dim,red);
#else
    dim*=1.+.5*max(cos(turn),0.)*(1.-red);
#endif
    // Each place has its own sun, and the wool its colour.
    lit*=mix(vec3(1.),glow/max(bright(glow),.05),.45*(1.-red)*(1.-night));
#if AS_TRASH
    lit=mix(lit,vec3(.12,.17,.38),night);
#else
    lit=mix(lit,vec3(.48,.62,1.12),night);
#endif
    dim=mix(dim,vec3(.055,.072,.22),night);
#if AS_SUNSET
    lit=vec3(4.3,1.64,.45);
    dim=vec3(.84,.16,.33);
#endif
    float rain=smoothstep(.05,.88,abs(lowRain.w));
    lit=mix(lit,low*.68+shade*.72,rain);
    dim=mix(dim,top*.43+shade*.21,rain);
    vec3 air=airAt(vec3(d.x,.05,d.z));
#if AS_TRASH
    // Between the sun and the moon nothing shines on them.
    float shines=smoothstep(.02,.22,bright(glow));
    lit=mix(mix(air,top,.4)*.7,lit,shines); dim=mix(mix(air,top,.6)*.45,dim,shines);
    c=composed(c,p,vec2(turn,disc_.y/max(length(disc_.xz),.05)-p.y),cos(turn),lit,dim,air,px);
#else
    float glare=(1.-smoothstep(.025,.11,near_))*.71;
    // The far row drifts more slowly, and moves less as he rides. Only the view changes, never the seed.
    float shift=dot(eye.xz,vec2(-d.z,d.x))*.00064+drift;
    c=rowOfClouds(c,p+vec2(shift*.46,0.),true,l,lit,dim,air,px,glare);
    c=rowOfClouds(c,p+vec2(shift-.07+eye.z*.001,0.),false,l,lit,dim,air,px,glare);
#endif
  }
#endif
  return c;
#endif
}
void main(){
  vec2 at=uv*2.-1., half_=vec2(length(rays[0]),length(rays[1]));
  vec3 sun_=discNight.xyz*rays;
  fromSun=sun_.z>.01?(at-sun_.xy/(half_*half_*sun_.z))*half_:vec2(9.);
  color=vec4(packed(heaven(normalize(rays*vec3(at,1.)),sizes.z)),SOLID);
}`
