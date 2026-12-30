// The sky, for the direction one looks in: big drawn clouds, a sun one feels, and in each style another heaven.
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
/** One ring of clouds round the whole sky: how far to the edge of the nearest (less than nothing: in it), and to that of its bright side. z: which one, w: its middle. */
vec4 ring(vec2 p, float many, float seed, float base, float rise, float size, float part, vec2 sunward){
  float wide=TAU/many;
  float at=floor(p.x/wide);
  vec4 best=vec4(9.,9.,0.,0.);
  for(int j=-1;j<=1;j++){
    float id=mod(at+float(j),many)+seed*31.;
    if(hash(id*3.1)>part) continue;
    float s=size*(.62+.7*hash(id*5.3));
    float mid=(at+float(j)+.5+(hash(id*7.7)-.5)*.4)*wide;
    vec2 q=(p-vec2(mid,base+rise*hash(id*2.3)))/s;
    if(abs(q.x)>1.9||q.y>1.6||q.y<-.3) continue;
    float d=9.,b=9.;
    for(int i=0;i<6;i++){
      float u=float(i)/5.-.5, r=(.24+.3*hash(id*11.+float(i)*1.7))*(1.12-1.15*abs(u));
      vec2 o=vec2(u*2.15+(hash(id+float(i)*3.3)-.5)*.16,r*.62);
      d=min(d,length(q-o)-r);
      b=min(b,length(q-o-sunward*r*.3)-r*.8);
    }
    // They stand on their own air.
    float under=-q.y-.012*sin(q.x*13.+id);
    d=max(d,under);
    if(d*s<best.x) best=vec4(d*s,b*s,id,mid);
  }
  return best;
}
/**
 * Clouds with a body: heaps of balls whose edges the wind has frayed, lit from where the sun is. How much of one is here (w), and what it looks like.
 * l is towards the sun as somebody sees it who looks at the cloud: right, up, and to himself.
 */
vec4 heaps(vec2 p, float many, float seed, float base, float rise, float size, float part, vec3 l, vec3 lit, vec3 dim, vec3 air){
  float wide=TAU/many, at=floor(p.x/wide);
  vec4 all_=vec4(0.);
  for(int j=-1;j<=1;j++){
    float id=mod(at+float(j),many)+seed*31.;
    if(hash(id*3.1)>part) continue;
    float s=size*(.6+.8*hash(id*5.3)), mid=(at+float(j)+.5+(hash(id*7.7)-.5)*.5)*wide;
    vec2 q=(p-vec2(mid,base+rise*hash(id*2.3)))/s;
    if(abs(q.x)>2.3||q.y>1.9||q.y<-.5) continue;
    vec3 w1=blots(q*vec2(.13,.17)+id*.37), w2=blots(q*.31+id*.11);
    q+=(w1.rg-.5)*vec2(.34,.2)+(w2.gb-.5)*.09;
    float d=9., sum=1e-4;
    vec3 n=vec3(0.);
    for(int i=0;i<9;i++){
      float f=float(i), k=hash(id*11.+f*1.7), u=i<6?f/5.-.5:(f-6.)*.3-.3, r=(.25+.27*k)*(1.15-1.25*abs(u));
      vec2 o=vec2(u*2.15+(hash(id+f*3.3)-.5)*.2,i<6?r*.55:.34+.3*k);
      vec2 v=(q-o)/r;
      float a=dot(v,v);
      d=min(d,(sqrt(a+1e-6)-1.)*r);
      if(a<1.35){ float h=sqrt(max(1.-a,0.)), e=exp((h*r+o.y*.25)*11.); n+=vec3(v,h)*e; sum+=e; }
    }
    n/=sum;
    d=max(d,-(q.y+.02+.12*(w2.r-.5))*.7);
    float fray=.025+.09*smoothstep(.4,.8,w1.g)+.07*(1.-smoothstep(0.,.45,q.y));
    float here=1.-smoothstep(-fray,fray*.6,d);
    if(here<=0.) continue;
    float up=clamp(q.y*.9,0.,1.);
    float light_=smoothstep(-.55,.85,dot(n,l)+(w2.b-.5)*.3)*(.62+.38*up);
    // Against the sun their edges burn and their middle is in the shade.
    float rim=exp(min(d,0.)*7.)*max(-l.z,0.);
    vec3 c=mix(dim*(1.-.5*max(-l.z,0.)),lit,light_)+lit*rim*(.35+.5*w2.g);
    c=mix(c,mix(air,dim,.5),(1.-up)*.3);
    // Where they are thin the light is in them.
    c=mix(lit*.92,c,smoothstep(.1,.95,here));
    all_=vec4(all_.a>0.?mix(all_.rgb,c,here):c,max(all_.a,here));
  }
  return all_;
}
vec3 heaven(vec3 d, float px){
  float round_=atan(d.z,d.x+step(abs(d.x)+abs(d.z),1e-4))+TAU, flat_=max(length(d.xz),.05);
  vec2 p=vec2(round_,d.y/flat_);
  float up=max(d.y,0.);
  vec3 disc_=discNight.xyz;
  float sunRound=atan(disc_.z,disc_.x+step(abs(disc_.x)+abs(disc_.z),1e-4))+TAU, night=discNight.w;
  float turn=mod(sunRound-round_+TAU*.5,TAU)-TAU*.5;
  float near_=length(d-disc_), facing=max(dot(d,disc_),0.);
#if AS_SUNSET
  near_=length((d-disc_)*vec3(1.-.32*tide.y,1.+1.1*tide.y,1.-.32*tide.y));
#endif
  float drift=time*.0016;
  px*=1.2;
#if AS_GREY
  vec3 c=mix(low,top,smoothstep(0.,.8,up));
  return mix(c,top*.86,(1.-smoothstep(px*.6,px*1.4,abs(d.y)))*.7);
#elif AS_CARD
  // A wall in somebody's room, and clouds of cardboard on strings.
  vec3 c=mix(low,top,smoothstep(-.1,.7,up))*(.97+.06*texture(marks,vec3(p*1.3,${BLOTS}.)).g);
  vec4 k=ring(p+vec2(sin(time*.5)*.002,0.),11.,3.,.13,.13,.1,min(topClouds.w*1.25,1.),vec2(0.,.75));
  vec4 fall=ring(p+vec2(-.02,.024),11.,3.,.13,.13,.1,min(topClouds.w*1.25,1.),vec2(0.,.75));
  c*=1.-.3*(1.-smoothstep(-.02,.014,fall.x));
  float string_=(1.-smoothstep(px*.5,px*1.5,abs(p.x-k.w)))*step(.13,p.y)*step(k.x,8.);
  c=mix(c,vec3(.15,.11,.11),string_*.7);
  vec3 kraft=vec3(.86,.68,.47)*(1.-.12*texture(marks,vec3(p*9.,${TILES[STUFF.card]![0]}.)).r);
  float pen=smoothstep(.25,.6,texture(marks,vec3((p.xy+p.yx*.3)*3.2,${HATCH}.)).r);
  kraft=mix(kraft,vec3(.98,.97,.94),pen*step(k.x,-.012)*.92);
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
    float f=float(i), many=34.-f*5.;
    float x=round_*many/TAU+f*3.7+time*(.006+.007*f);
    float a=fract(x)-.5, b=fract(x*1.62+.3)-.5;
    float hang=max(sqrt(max(.25-a*a,0.)),sqrt(max(.25-b*b,0.))*.8)*(.05+.028*f);
    float edge=p.y-(.055+.085*f+.022*f*f-hang+.02*sin(round_*3.+f*2.))+(blots(p*2.3+f).b-.5)*.03;
    vec3 body=mix(lowD,topD,.55+.13*f)*(1.-.1*f), lit=mix(lowD,vec3(1.,.72,.5),.25-.05*f)*(1.-.12*f);
    vec3 bank=mix(mix(body,lit,.75),body,smoothstep(0.,.05+.03*f,edge));
    c=mix(c,bank,smoothstep(-px-.006,px+.006,edge));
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
    c+=vec3(.05,.06,.12)*night*(1.-smoothstep(0.,.42,way))*blots(p*1.7).g*1.2;
  }
  float part=.2+topClouds.w*.8;
#if AS_OLD
  vec2 sunward=vec2(clamp(turn*1.6,-1.,1.)*.8,.75);
  vec4 a=ring(p+vec2(drift*.5,0.),23.,1.,.012,.05,.075,part,sunward);
  vec4 b=ring(p+vec2(drift,0.),7.,2.,.1,.12,.25,part*.85,sunward);
  vec3 bright_=vec3(1.,.98,.9), dim=mix(mix(low,top,.3),shade,.35);
  c=mix(c,bright_,step(a.x,0.));
  c=mix(c,mix(dim,bright_,step(b.y,0.)),step(b.x,0.));
#else
  float el=disc_.y;
  vec3 l=normalize(vec3(sin(turn)*(1.-el*.5),max(el,.12)+.25,-cos(turn)*(1.-el*.4)));
  vec3 air=airAt(vec3(d.x,.05,d.z));
  vec3 lit=mix(glow,vec3(bright(glow)),.45)*.92+shade*.4, dim=mix(shade*1.15+low*.18,air,.2);
  lit=mix(lit,shade*.75,night); dim=mix(dim,mix(top,shade,.3),night);
#if AS_SUNSET
  lit=vec3(2.1,.95,.42); dim=vec3(.42,.12,.26);
#endif
  if(d.y<0.&&part>.05){
    // Where the world ends one looks down over its edge, and there it goes on: a sea of clouds far below, each with a lit side.
    float down=-d.y, t=(eye.y+90.)/max(down,.004), lod=clamp(log2(max(t*px/down*.5,1.)),0.,7.);
    vec2 on=(eye.xz+d.xz*t)/560.+drift*.5, to=normalize(disc_.xz+1e-4)*.05;
    vec2 bent=on+(textureLod(marks,vec3(on*.41,${BLOTS}.),lod).rg-.5)*.35;
    vec3 u=textureLod(marks,vec3(bent,${BLOTS}.),lod).rgb, v=textureLod(marks,vec3(bent*3.1+.3,${BLOTS}.),min(lod+1.6,8.)).rgb, w=textureLod(marks,vec3(bent+to,${BLOTS}.),lod).rgb;
    float high=u.r*.6+u.g*.25+v.b*.15, slope=high-(w.r*.6+w.g*.25+v.b*.15);
    vec3 sheet=mix(mix(dim*.75,low,.2),lit*vec3(1.,.93,.82),smoothstep(-.12,.2,slope+(high-.5)*.45));
    // Between them it is deep.
    sheet=mix(mix(top,low,.45)*.8,sheet,smoothstep(.24,.5,high));
    return mix(airAt(vec3(d.x,.01,d.z)),sheet,smoothstep(.0,.22,down)*.9);
  }
  // High up, thin and torn.
  vec2 v=d.xz/(d.y+.22);
  vec3 torn=blots(v*.13+drift);
  float thin=smoothstep(.5,.92,blots(v*vec2(.13,.24)+torn.gb*.22+drift).r*.55+blots(v*vec2(.45,.8)+torn.bg*.3+drift*2.).g*.3+torn.r*.2)*smoothstep(.1,.4,d.y)*clamp(part*3.,0.,1.);
  c=mix(c,mix(c,lit,.6),thin*.5*(1.-night));
  // Before the sun a field of small ones in rows, that comes together at the horizon: dark bellies, and their edges towards it burn.
  float before_=smoothstep(.3,.95,dot(normalize(vec2(d.x,d.z)+1e-4),normalize(disc_.xz+1e-4)))*(1.-night)*clamp(part*1.6,0.,1.);
  if(before_>0.){
    vec2 to=normalize(disc_.xz+1e-4), w=d.xz/(max(d.y,0.)+.05);
    vec2 row=vec2(dot(w,vec2(-to.y,to.x))*.035,dot(w,to)*.105-drift*2.);
    row+=(blots(row*.7).rg-.5)*.16;
    float h=blots(row).r*.55+blots(row*2.7+.4).g*.3+blots(row*6.1+.1).b*.15, sunward=blots(row+vec2(0.,.05)).r*.55+blots((row+vec2(0.,.05))*2.7+.4).g*.3+.075;
    float body=smoothstep(.47,.6,h)*smoothstep(.03,.12,d.y)*(1.-smoothstep(.34,.62,d.y));
    c=mix(c,mix(mix(dim,air,.35),lit*vec3(1.2,1.,.74)+glow*.22*facing,smoothstep(-.04,.12,h-sunward)),body*before_*.8);
  }
  vec4 a=heaps(p+vec2(drift*.5,0.),19.,1.,.0,.05,.1,part,l,lit,dim,air);
  c=mix(c,mix(a.rgb,air,.5),a.a*.9);
  vec4 b=heaps(p+vec2(drift,0.),7.,2.,.1,.14,.25,part*.9,l,lit,dim,air);
  c=mix(c,mix(b.rgb,air,.12),b.a*.995);
#endif
  return c;
#endif
}
void main(){ color=vec4(packed(heaven(normalize(rays*vec3(uv*2.-1.,1.)),sizes.z)),SOLID); }`
