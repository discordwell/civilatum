// The heaven of the alp, behind everything that has been drawn: air, stars, the sun or the moon, thin cloud high up, the peaks, and before them the sea of clouds.
import { AIR } from '../light'
import { BLOTS } from '../marks'
import { HEAVEN, LIGHT } from '../shade'
import { PEAKED } from './peaks'

export const ALP_HEAVEN = `
${AIR}
in vec2 uv;
uniform mat3 rays;    // to the right edge, to the upper edge, ahead
uniform sampler2DArray marks;
uniform sampler2D clouded_;
out vec4 color;
${LIGHT}
${HEAVEN}
${PEAKED}
vec3 blots(vec2 p, float lod){ return textureLod(marks,vec3(p,${BLOTS}.),lod).rgb; }
float roll_(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
/** Stars, each a point that flickers a little; the finer, the more of them. */
vec3 stars(vec3 d, float px){
  vec3 a=abs(d), sum=vec3(0.);
  // On the six sides of a box, so that they are not drawn together anywhere.
  vec3 q=a.y>=a.x&&a.y>=a.z?vec3(d.xz/a.y,1.+step(0.,d.y)):a.x>=a.z?vec3(d.yz/a.x,3.+step(0.,d.x)):vec3(d.xy/a.z,5.+step(0.,d.z));
  float band=abs(dot(d,normalize(vec3(.62,.38,-.69))));
  vec3 cloud=blots(q.xy*.9+q.z*.37,0.), fine_=blots(q.xy*3.1+q.z*.11,0.);
  float way=exp(-band*band*22.)*(.35+1.1*smoothstep(.3,.8,cloud.r*.6+fine_.g*.4));
  for(int i=0;i<3;i++){
    float many=i==0?26.:i==1?62.:140.;
    vec2 g=q.xy*many, c=floor(g);
    vec3 h=vec3(roll_(vec3(c,q.z+float(i)*9.)),roll_(vec3(c.yx,q.z+3.+float(i)*9.)),roll_(vec3(c+7.,q.z+5.+float(i)*9.)));
    vec2 o=(g-c-.2-.6*h.xy)/many;
    float size=max(px*.75,.0004), much=i==0?step(.62,h.z):i==1?step(.55,h.z):step(.72-.4*way,h.z);
    float mag=i==0?mix(.5,3.2,pow(fract(h.z*17.),4.)):i==1?mix(.12,.55,fract(h.z*13.)):mix(.03,.13,fract(h.z*11.));
    float twinkle=1.-.3*smoothstep(.5,0.,d.y)*(.5+.5*sin(time*(3.+5.*h.x)+h.y*40.));
    vec3 hue=mix(vec3(1.25,.92,.7),vec3(.74,.88,1.3),smoothstep(.15,.7,fract(h.z*29.)));
    sum+=hue*mag*much*twinkle*exp(-dot(o,o)/(size*size))*min(1.,.00000042/(px*px)+.35);
  }
  return sum+vec3(.052,.058,.085)*way*(1.-.75*smoothstep(.45,.7,fine_.r*.5+cloud.g*.5)*exp(-band*band*160.));
}
/** What lies over all of it, eight kilometres up: ice, drawn out by the wind. The low sun gets at it from below. */
vec3 cirrus(vec3 c, vec3 d, float px){
  if(d.y<.015||alpCrest.w<=0.) return c;
  vec2 w=d.xz/(d.y+.09);
  w=mat2(.86,.51,-.51,.86)*w;
  float lod=clamp(log2(px*1024.*.16/(d.y+.09)/(d.y+.09)*.35),0.,6.);
  vec2 bend=(blots(w*.09+time*.00006,lod).rg-.5)*.55, s=w*vec2(.075,.3)+bend*vec2(.35,.9)+time*vec2(.0001,.00004);
  float h=blots(s,lod).r*.5+blots(s*vec2(2.3,3.1)+.4,lod+.6).g*.3+blots(s*vec2(5.1,9.7)+.7,lod+1.2).b*.2, where_=blots(w*.021+.17,0.).r;
  float veil=smoothstep(.44,.86,h+.34*(where_-.5))*smoothstep(.015,.1,d.y)*(1.-.45*smoothstep(.55,1.,d.y));
  float s_=max(dot(d,discNight.xyz),0.);
  vec3 lit=alpFlare.rgb*(.16+.5*pow(s_,6.)+.9*pow(s_,60.))+alpHollow.rgb*.55;
  return mix(c,max(lit,c),clamp(veil*alpCrest.w*.62,0.,.8));
}
void main(){
  vec2 at=uv*2.-1.;
  vec3 d=rays*vec3(at,1.);
  d/=length(d);
  float px=sizes.z;
  vec3 c=alpSky(d);
  if(alpHollow.w>0.) c+=stars(d,px)*alpHollow.w*smoothstep(-.01,.12,d.y);
  // The sun is round wherever it stands in the picture, and never a white hole: gold to its rim, and what is round it glows (block.ts).
  vec3 disc=discNight.xyz;
  float off=acos(clamp(dot(d,disc),-1.,1.)), night=discNight.w;
  if(night<.5) c+=alpFlare.rgb*vec3(9.,7.6,5.6)*(1.-smoothstep(.0072-px,.0088+px,off));
  else{
    float r=.0155, in_=1.-smoothstep(r-px,r+px,off);
    if(in_>0.){
      vec3 right=normalize(cross(vec3(0.,1.,0.),disc)), up=cross(disc,right);
      vec2 o=vec2(dot(d,right),dot(d,up))/r;
      float z=sqrt(max(1.-dot(o,o),0.));
      vec3 sea_=blots(o*.11+.31,2.);
      float dark=smoothstep(.46,.66,sea_.r*.7+blots(o*.23+.6,2.).g*.3);
      // It is not quite full.
      float lit=smoothstep(-.12,.35,dot(vec3(o,z),normalize(vec3(-.55,.35,.62))));
      c=mix(c,vec3(1.5,1.6,1.75)*(1.-.42*dark)*(.75+.25*z)*(.03+.97*lit)+c*.6,in_);
    }
  }
  c=cirrus(c,d,px);
  c=peaked(c,d,px);
  if(alpDrift.w>0.){
    // At half the size, and each point of it a little off the next: looked at in four places it is smooth.
    vec2 e=.75/vec2(textureSize(clouded_,0));
    vec4 m=(textureLod(clouded_,uv+e*vec2(-1.,-.35),0.)+textureLod(clouded_,uv+e*vec2(.35,-1.),0.)+textureLod(clouded_,uv+e*vec2(1.,.35),0.)+textureLod(clouded_,uv+e*vec2(-.35,1.),0.))*.25;
    c=c*m.a+m.rgb;
  }else if(d.y<.004) c=mix(c,mix(alpHollow.rgb,alpCrest.rgb*.4,.4+.3*blots(d.xz/max(-d.y,.02)*.02,2.).r),smoothstep(.004,-.01,d.y));
  color=vec4(packed(c),1.);
}`
