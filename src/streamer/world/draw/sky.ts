// The sky, for the direction one looks in: big drawn clouds, a sun one feels, and in each style another heaven.
import { AIR } from './light'
import { BLOTS, HATCH, TILES } from './marks'
import { STUFF } from '../types'

/** Behind everything that has been drawn. */
export const SKY_VERTEX = `
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,1.,1.);
}`

export const SKY = `
${AIR}
in vec2 uv;
uniform mat3 rays;    // to the right edge, to the upper edge, ahead
uniform sampler2DArray marks;
out vec4 color;
const float TAU=6.2831853;
float hash(float n){ return fract(sin(mod(n,1013.)*12.9898)*43758.5453); }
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
vec3 heaven(vec3 d, float px){
  float round_=atan(d.z,d.x+step(abs(d.x)+abs(d.z),1e-4))+TAU, flat_=max(length(d.xz),.05);
  vec2 p=vec2(round_,d.y/flat_);
  float up=max(d.y,0.);
  vec3 disc_=discNight.xyz;
  float sunRound=atan(disc_.z,disc_.x+step(abs(disc_.x)+abs(disc_.z),1e-4))+TAU, night=discNight.w;
  float turn=mod(sunRound-round_+TAU*.5,TAU)-TAU*.5;
  vec2 sunward=vec2(clamp(turn*1.6,-1.,1.)*.8,.75);
  float near_=length(d-disc_), facing=max(dot(d,disc_),0.);
#if AS_SUNSET
  near_=length((d-disc_)*vec3(1.-.32*tide.y,1.+1.1*tide.y,1.-.32*tide.y));
#endif
  float drift=time*.0016;
  px*=1.2;
#if AS_GREY
  vec3 c=mix(low,top,smoothstep(0.,.8,up));
  return mix(c,top*.93,(1.-smoothstep(px*.6,px*1.4,abs(d.y)))*.7);
#elif AS_CARD
  // A wall in somebody's room, and clouds of cardboard on strings.
  vec3 c=mix(low,top,smoothstep(-.1,.7,up))*(.985+.03*texture(marks,vec3(p*1.3,${BLOTS}.)).g);
  vec4 k=ring(p+vec2(sin(time*.5)*.002,0.),11.,3.,.13,.13,.1,min(topClouds.w*1.25,1.),vec2(0.,.75));
  vec4 fall=ring(p+vec2(-.012,.016),11.,3.,.13,.13,.1,min(topClouds.w*1.25,1.),vec2(0.,.75));
  c*=1.-.16*(1.-smoothstep(-.008,.008,fall.x));
  float string_=(1.-smoothstep(px*.5,px*1.5,abs(p.x-k.w)))*step(.13,p.y)*step(k.x,8.);
  c=mix(c,vec3(.42,.36,.36),string_*.7);
  vec3 kraft=vec3(.86,.68,.47)*(1.-.12*texture(marks,vec3(p*9.,${TILES[STUFF.card]![0]}.)).r);
  float pen=smoothstep(.25,.6,texture(marks,vec3((p.xy+p.yx*.3)*3.2,${HATCH}.)).r);
  kraft=mix(kraft,vec3(.98,.97,.94),pen*step(k.x,-.012)*.92);
  c=mix(c,kraft,1.-smoothstep(-px,px,k.x));
  c=mix(c,vec3(.2,.16,.2),(1.-smoothstep(px,px*2.,abs(k.x)))*.85);
  float disc=length(vec2(turn,p.y-disc_.y/max(length(disc_.xz),.05)*.55));
  c=mix(c,vec3(1.,.77,.2)*(.9+.1*pen),1.-smoothstep(.07-px,.07+px,disc));
  c=mix(c,vec3(.2,.16,.2),(1.-smoothstep(px,px*2.,abs(disc-.07)))*.85);
  return c;
#elif AS_STORM
  vec3 fire=mix(low,vec3(1.,.72,.42),facing*facing*.7);
  vec3 c=mix(fire,mix(low,top,.7),smoothstep(-.02,.24,d.y));
  // A wall of cloud, one bank over the other, and it comes nearer.
  for(int i=0;i<5;i++){
    float f=float(i), many=34.-f*5.;
    float x=round_*many/TAU+f*3.7+time*(.006+.007*f);
    float a=fract(x)-.5, b=fract(x*1.62+.3)-.5;
    float hang=max(sqrt(max(.25-a*a,0.)),sqrt(max(.25-b*b,0.))*.8)*(.05+.028*f);
    float edge=p.y-(.055+.085*f+.022*f*f-hang+.02*sin(round_*3.+f*2.));
    vec3 body=mix(low,top,.55+.13*f)*(1.-.1*f), lit=mix(low,vec3(1.,.72,.5),.25-.05*f)*(1.-.12*f);
    vec3 bank=mix(mix(body,lit,.62),body,smoothstep(0.,.03+.02*f,edge));
    c=mix(c,bank,smoothstep(-px,px,edge));
    c=mix(c,top*.35,(1.-smoothstep(px*.6,px*1.8,abs(edge)))*.45);
  }
  float bolt=step(.965,hash(floor(time*3.)))*step(.3,fract(time*9.))*keyWind.w;
  return c+vec3(.35,.3,.45)*bolt*step(1.,keyWind.w);
#else
#if AS_SUNSET
  // In flat bands, as on a poster.
  float h=clamp(d.y*1.9+.04,0.,1.);
  float bands=h*9.+(texture(marks,vec3(round_*.4,d.y*2.,${BLOTS}.)).r-.5)*.9;
  h=(floor(bands)+smoothstep(.42-px*9.,.58+px*9.,fract(bands)))/9.;
  vec3 rose=vec3(.98,.36,.46);
  vec3 c=mix(mix(low,rose,smoothstep(0.,.42,h)),top,smoothstep(.34,.95,h));
  c=mix(c,vec3(1.,.86,.5),facing*facing*facing*facing*.55*(1.-h));
  float disc=.15;
#else
  vec3 c=mix(low,top,smoothstep(-.03,.62,d.y));
  c=mix(c,low*1.03,.5*exp(-max(d.y,0.)*16.));
  c=mix(c,mix(low,glow,.55),facing*facing*facing*.32);
  float disc=.052;
#endif
#if AS_OLD
  disc=.085;
#endif
  // The sun, and the air round it in two rings.
  float soft=px*1.5;
#if !AS_OLD
  c=mix(c,glow,(1.-smoothstep(disc*3.4-soft,disc*3.4+soft,near_))*.12+(1.-smoothstep(disc*1.9-soft,disc*1.9+soft,near_))*.2);
#endif
  float ball=1.-smoothstep(disc-soft,disc+soft,near_);
#if AS_SUNSET
  // The nearer to the sea, the more stripes are missing.
  float s=(disc_.y-d.y)/disc*(1.+1.1*tide.y);
  float gap=smoothstep(.0,.06,abs(fract(s*3.2)-.5)-(.5-.17*clamp(s+.25,0.,1.)*1.6));
  ball*=1.-gap*step(-.15,s);
  c=mix(c,mix(vec3(1.,.42,.36),vec3(1.,.93,.55),clamp(.5-s*.5,0.,1.)),ball);
#else
  c=mix(c,mix(vec3(1.,.985,.86),vec3(.93,.95,1.),night),ball);
  // At night it is the moon, and has its dents.
  vec2 on=(vec2(turn,p.y-disc_.y/max(length(disc_.xz),.05)))/disc;
  float dent=max(1.-smoothstep(.2,.24,length(on-vec2(.3,.25))),max(1.-smoothstep(.13,.17,length(on+vec2(.35,.1))),1.-smoothstep(.1,.14,length(on-vec2(-.05,-.45)))));
  c=mix(c,vec3(.72,.78,.95),dent*ball*night);
#endif
  if(night>0.){
    // Stars, each in its own square of the sky.
    vec2 q=vec2(round_,p.y)*11., cell=floor(q), f=fract(q)-.5;
    float h=hash(cell.x*7.3+cell.y*131.7), r=.035+.06*fract(h*17.);
    f-=vec2(fract(h*31.),fract(h*57.))*.7-.35;
    float star=1.-smoothstep(r,r+px*14.,abs(f.x)+abs(f.y));
    c=mix(c,vec3(1.,.97,.85),star*step(.45,h)*night*(.6+.4*sin(time*2.+h*40.)));
  }
  float part=.2+topClouds.w*.8;
  vec3 bright=mix(vec3(1.,.995,.96),glow*vec3(.98,.9,.86),.3), dim=mix(mix(low,top,.3),shade,.35);
  // At night they are a shade lighter than the sky, and no lamps.
  bright=mix(bright,mix(top,low,.6)*1.5+.03,night*.86); dim=mix(dim,mix(top,low,.4),night*.86);
#if AS_SUNSET
  bright=mix(vec3(1.,.72,.45),low,.3); dim=mix(vec3(.74,.3,.52),top,.42);
#endif
  vec4 a=ring(p+vec2(drift*.5,0.),23.,1.,.012,.05,.075,part,sunward);
  vec4 b=ring(p+vec2(drift,0.),7.,2.,.1,.12,.25,part*.85,sunward);
#if AS_OLD
  c=mix(c,bright,step(a.x,0.));
  c=mix(c,mix(dim,bright,step(b.y,0.)),step(b.x,0.));
#else
  vec3 back=mix(c,mix(dim,bright,smoothstep(px,-px,a.y)),.62);
  c=mix(c,back,1.-smoothstep(-px,px,a.x));
  vec3 big=mix(dim,bright,smoothstep(px*2.,-px*2.,b.y));
  c=mix(c,big,(1.-smoothstep(-px,px,b.x))*.97);
#if AS_TOY
  c=mix(c,top*.55,(1.-smoothstep(px*.6,px*1.6,abs(b.x)))*.35);
#else
  c=mix(c,mix(top,shade,.4),(1.-smoothstep(px*.5,px*1.5,abs(b.x)))*.3);
#endif
#endif
  return c;
#endif
}
void main(){ color=vec4(heaven(normalize(rays*vec3(uv*2.-1.,1.)),sizes.z),.5); }`
