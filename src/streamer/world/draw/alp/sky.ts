// The heaven of the alp, behind everything that has been drawn: air, stars, the sun or the moon, thin cloud high up, the peaks, and before them the sea of clouds.
import { WOODMIST } from './grove/light'
import { AIR } from '../light'
import { BLOTS } from '../marks'
import { HEAVEN, LIGHT } from '../shade'
import { HEAPED } from './heaps'
import { PEAKED } from './peaks'

export const ALP_HEAVEN = `
${AIR}
in vec2 uv;
uniform mat3 rays;    // to the right edge, to the upper edge, ahead
uniform sampler2DArray marks;
uniform sampler2D clouded_, veil;
out vec4 color;
${LIGHT}
${HEAVEN}
${WOODMIST}
${PEAKED}
${HEAPED}
vec3 blots(vec2 p, float lod){ return textureLod(marks,vec3(p,${BLOTS}.),lod).rgb; }
float roll_(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float smoothed(vec3 p){
  vec3 i=floor(p), f=p-i, u=f*f*(3.-2.*f);
  return mix(mix(mix(roll_(i),roll_(i+vec3(1.,0.,0.)),u.x),mix(roll_(i+vec3(0.,1.,0.)),roll_(i+vec3(1.,1.,0.)),u.x),u.y),
    mix(mix(roll_(i+vec3(0.,0.,1.)),roll_(i+vec3(1.,0.,1.)),u.x),mix(roll_(i+vec3(0.,1.,1.)),roll_(i+vec3(1.,1.,1.)),u.x),u.y),u.z);
}
float fleecy(vec3 p){ return smoothed(p)*.5+smoothed(p*2.03+7.)*.27+smoothed(p*4.1+3.)*.15+smoothed(p*8.3+1.)*.08; }
/** Stars, each a point that flickers a little; the finer, the more of them. */
vec3 stars(vec3 d, float px){
  vec3 a=abs(d), sum=vec3(0.);
  // On the six sides of a box, so that they are not drawn together anywhere.
  vec3 q=a.y>=a.x&&a.y>=a.z?vec3(d.xz/a.y,1.+step(0.,d.y)):a.x>=a.z?vec3(d.yz/a.x,3.+step(0.,d.x)):vec3(d.xy/a.z,5.+step(0.,d.z));
  float band=abs(dot(d,normalize(vec3(.62,.38,-.69))));
  // The Milky Way: brighter in its middle, and dust before it.
  float f1=fleecy(d*3.1), f2=fleecy(d*7.3+4.), side=band+.16*(f1-.5);
  float way=exp(-side*side*34.)*(.3+1.25*smoothstep(.25,.8,f1*.5+f2*.5)), dust=smoothstep(.5,.66,f2*.6+fleecy(d*13.+9.)*.4)*exp(-side*side*150.);
  for(int i=0;i<4;i++){
    float many=i==0?26.:i==1?62.:i==2?140.:290.;
    vec2 g=q.xy*many, c=floor(g);
    vec3 h=vec3(roll_(vec3(c,q.z+float(i)*9.)),roll_(vec3(c.yx,q.z+3.+float(i)*9.)),roll_(vec3(c+7.,q.z+5.+float(i)*9.)));
    vec2 o=(g-c-.2-.6*h.xy)/many;
    float size=max(px*.75,.0004), much=i==0?step(.62,h.z):i==1?step(.55,h.z):i==2?step(.72-.4*way,h.z):step(1.02-.75*way*(1.-dust),h.z);
    float mag=i==0?mix(.5,3.2,pow(fract(h.z*17.),4.)):i==1?mix(.12,.55,fract(h.z*13.)):i==2?mix(.03,.13,fract(h.z*11.)):mix(.03,.11,fract(h.z*7.));
    float twinkle=1.-.3*(1.-smoothstep(0.,.5,d.y))*(.5+.5*sin(time*(3.+5.*h.x)+h.y*40.));
    vec3 hue=mix(vec3(1.25,.92,.7),vec3(.74,.88,1.3),smoothstep(.15,.7,fract(h.z*29.)));
    sum+=hue*mag*much*twinkle*exp(-dot(o,o)/(size*size))*min(1.,.00000042/(px*px)+.35);
  }
  return sum*(1.-.6*dust)+mix(vec3(.022,.028,.05),vec3(.052,.05,.062),exp(-side*side*120.))*way*(1.-.85*dust);
}
/** What lies over all of it, eight kilometres up: ice, drawn out by the wind (veil.ts). Two winds blow there, one over the other, and each has brushed its own way: here one sees the one and there the other, and over half of the heaven neither. The low sun gets at it from below. */
vec3 cirrus(vec3 c, vec3 d, float px){
  if(d.y<.012||alpCrest.w<=0.) return c;
  float k=.62/(d.y+.24), lod=clamp(log2(px*k*k*.55*512.*.05),0.,7.);
  vec2 q=d.xz*k;
  // Bent a little, by itself: bent much it had turned in rings.
  q+=(textureLod(veil,q*.21+.6,4.).rg-.5)*.2;
  float where_=textureLod(veil,q*.021+vec2(.62,.1),2.).g, much=0.;
  for(int i=0;i<2;i++){
    vec2 w=i==0?mat2(.95,.31,-.31,.95)*q:mat2(.42,-.91,.91,.42)*q*.8;
    vec2 a=textureLod(veil,w*vec2(.085,.13)+vec2(.13+time*.00003,.41+float(i)*.37),lod).rg, f=textureLod(veil,w*vec2(.21,.37)+vec2(.57,.2+time*.00007),lod+.8).rg;
    // Here a feather, there a feather, and between them nothing.
    float there=smoothstep(.43,.78,a.g*.6+(i==0?where_:1.-where_)*.55-.1+.14*(f.g-.5));
    much=max(much,there*(.12+.88*smoothstep(.34,.84,a.r*.8+f.r*.3)));
  }
  much*=smoothstep(.012,.1,d.y)*(1.-.5*smoothstep(.5,1.,d.y));
  float s=max(dot(d,discNight.xyz),0.);
  vec3 lit=alpFlare.rgb*(.15+.24*s*s+.5*pow(s,24.))+alpHollow.rgb*.5;
  return c+(lit-c*.35)*clamp(much*alpCrest.w,0.,1.)*.4;
}
/** Low over the horizon lie long strands, one behind the other. Before the sun they are dark in the middle and burn at the edge that looks towards it. */
vec3 strands(vec3 c, vec3 d, float px){
  if(alpCrest.w<=0.||d.y<.008||d.y>.36) return c;
  float flat_=max(length(d.xz),.05), t=d.y/flat_, a=atan(d.z,d.x);
  vec2 disc=discNight.xz/max(length(discNight.xz),1e-4);
  // How far aside of the sun, without a place where that begins again.
  float side=(d.z*disc.x-d.x*disc.y)/flat_, high=t-discNight.y/max(length(discNight.xz),.05);
  // Once round they have gone over the tile once, and three times over the finer one, so they meet themselves. Narrower the lower they lie: so far away are those.
  vec2 p=vec2(a/6.283185,sqrt(t+.02)*1.55), to=-vec2(side*.42,high*1.9);
  to/=max(length(to),.25);
  float lod=max(log2(px*512.*1.4),0.);
  vec2 bend=(textureLod(veil,p*vec2(1.,.5)+.2,2.).rg-.5)*vec2(.036,.055);
  p+=bend;
  #define LAY_(o) (textureLod(veil,(p+(o))*vec2(1.,1.05)+vec2(.11+time*.000004,.53),lod+1.).g*.7+textureLod(veil,(p+(o))*vec2(3.,2.9)+vec2(.7,.1),lod+.6).g*.3)
  float h=LAY_(vec2(0.)), k=LAY_(to*vec2(.0045,.017)), body=smoothstep(.5,.66,h);
  body*=smoothstep(.012,.05,d.y)*(1.-smoothstep(.17,.33,d.y));
  if(body<=0.) return c;
  float s=max(dot(d,discNight.xyz),0.), rim=clamp((h-k)*9.+.18,0.,1.)*(1.-.75*smoothstep(.55,.8,h));
  // So high up they still see the sun when nobody down here does.
  vec3 burns=mix(alpFlare.rgb,alpPeak.rgb,.5), dark=mix(c*.72,alpHollow.rgb*.8,.35)+burns*.02, gold=c*.62+burns*(.13+.3*s*s*s+1.1*pow(s,40.));
  return mix(c,mix(dark,gold,rim),clamp(body*alpCrest.w,0.,1.)*.8);
}
void main(){
  vec2 at=uv*2.-1.;
  vec3 d=rays*vec3(at,1.);
  d/=length(d);
  float px=sizes.z;
  vec3 c=alpSky(d);
  if(alpHollow.w>0.) c+=stars(d,px)*alpHollow.w*smoothstep(-.01,.12,d.y);
  // The sun has no edge: white where it is, then gold, and somewhere the sky again. Drawn as a disc it had been a marble lying on the sky (an art director, 2027-01-01). That it eats the edge of whatever stands before it is the glow of the film
  // (film.ts, DOWN and UP): what is so bright runs over, and where a cloud, a post or an ear covers it there is nothing to run over.
  vec3 disc=discNight.xyz;
  // (Measured in the picture and not as an angle: at its edge both would be eggs.)
  vec2 half_=vec2(length(rays[0]),length(rays[1]));
  vec3 stands=disc*rays;
  vec2 from_=stands.z>.01?(at-stands.xy/(half_*half_*stands.z))*half_:vec2(9.);
  float off=length(from_), night=discNight.w;
  if(night<.5){
    // (A bell curve has an edge, where it ends: this falls off ever more slowly, as light does in a lens.) Low as it stands in the morning its air takes the blue out of the sky round it. A high one, which one knows by
    // its light being white, burns hotter and glows less far: with as much round it, it had eaten half of the blue.
    float low_=1.-smoothstep(.1,.45,alpFlare.b/max(alpFlare.r,.01));
    c*=mix(vec3(1.),pow(alpFlare.rgb/max(alpFlare.r,.01),vec3(.5)),.9*low_*exp(-off*9.));
    // (The film makes gold of what is very bright: by day that had been a cream ring round the white.)
    c+=alpFlare.rgb*vec3(1.,.97,mix(1.9,.86,low_))*(1.-min(alpCool.w*1.15,1.))*(mix(170.,42.,low_)*pow(1.+off*off*40000.,-mix(1.5,.74,low_))+mix(.2,.8,low_)*exp(-off*9.));
  }else{
    c+=alpFlare.rgb*.12/(1.+off*off*900.);
    float r=.0155, in_=1.-smoothstep(r-px,r+px,off);
    if(in_>0.){
      vec2 o=from_/r;
      float z=sqrt(max(1.-dot(o,o),0.));
      vec3 sea_=blots(o*.11+.31,2.);
      float dark=smoothstep(.46,.66,sea_.r*.7+blots(o*.23+.6,2.).g*.3);
      // It is not quite full.
      float lit=smoothstep(-.12,.35,dot(vec3(o,z),normalize(vec3(-.55,.35,.62))));
      // Its dark side is no darker than the sky before it.
      c+=vec3(1.5,1.6,1.75)*(1.-.42*dark)*(.75+.25*z)*lit*in_;
    }
  }
  c=cirrus(c,d,px);
  c=strands(c,d,px);
  c=heaped(c,d);
  c=shafts_sun(peaked(c,d,px),d);
  if(alpDrift.w>0.){
    // At half the size, and each point of it a little off the next: looked at in four places it is smooth.
    vec2 e=1.05/vec2(textureSize(clouded_,0));
    vec4 m=(textureLod(clouded_,uv+e*vec2(-1.,-.35),0.)+textureLod(clouded_,uv+e*vec2(.35,-1.),0.)+textureLod(clouded_,uv+e*vec2(1.,.35),0.)+textureLod(clouded_,uv+e*vec2(-.35,1.),0.))*.25;
    c=c*m.a+m.rgb;
  }else if(d.y<.004) c=mix(c,mix(alpHollow.rgb,alpCrest.rgb*.4,.4+.3*blots(d.xz/max(-d.y,.02)*.02,2.).r),1.-smoothstep(-.01,.004,d.y));
  // Ten bits a colour are few for so much blue: a grain of half a step, and nobody finds where one ends and the next begins.
  color=vec4(packed(c)+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+again.x)-.5)/1023.,1.);
}`
