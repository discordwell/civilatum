// What he leaves lying on the ground of the alp and on its water (spray.ts): the wet his wheel rolls out, the spot where a drop has come down, the ring it makes, and cheese that has run. Each is laid on whatever the picture shows there, point by point, by how far off that is.
import { AIR } from '../light'
import { BLOTS } from '../marks'
import { HEAVEN, LIGHT } from '../shade'
import { MELTED } from './melt'
import { FLIES, SUNNY } from './splash'
import { NEAR } from '../eye'

export const MARK_VERTEX = `
${AIR}
layout(location=0) in vec4 atA;    // from here, and since when
layout(location=1) in vec4 atB;    // to there, and how much
layout(location=2) in vec4 how;    // out of the ground; half as wide as it is
layout(location=3) in vec4 what;   // what it is (fx/alp/thrown.ts MARK), its own number, seconds it lasts; 1: it hangs in grass
layout(location=4) in float nth;
${FLIES}
flat out vec4 A;
flat out vec4 Z;
flat out vec4 N;
flat out vec4 W;       // seconds, what, own, how much of its time is over
flat out float hangs;
void main(){
  float t=(tick-atA.w)/60.;
  if(how.w<=0.||t<0.||t>what.z){ gl_Position=vec4(2.,2.,2.,1.); return; }
  A=atA; Z=atB; N=how; W=vec4(t,what.x,what.y,t/what.z); hangs=what.w;
  vec3 along=atB.xyz-atA.xyz;
  float l=length(along);
  vec3 x=l>1e-3?along/l:normalize(cross(how.xyz,vec3(.31,.1,.9))), z=cross(x,how.xyz);
  float more=what.x>.5&&what.x<1.5?how.w*(.3+2.2*sqrt(W.w)):how.w*1.35;
  vec2 q=vec2(mod(nth,2.),floor(nth*.5))*2.-1.;
  vec3 p=mix(atA.xyz,atB.xyz,q.x*.5+.5)+x*q.x*more+z*q.y*more+how.xyz*.03;
  gl_Position=vp*vec4(p,1.);
}`
export const MARK = `
${AIR}
flat in vec4 A;
flat in vec4 Z;
flat in vec4 N;
flat in vec4 W;
flat in float hangs;
out vec4 color;      // what is added to what is there, and how much of that is left
${LIGHT}
${HEAVEN}
${SUNNY}
uniform sampler2DArray marks;
uniform highp sampler2D depth;
uniform mat3 rays;
uniform vec2 size;
vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
${MELTED}
void main(){
  vec2 here=gl_FragCoord.xy/size;
  vec3 ray=rays*vec3(here*2.-1.,1.), p=eye+ray*(${NEAR}/max(1.-textureLod(depth,here,0.).r,1e-6)), d=p-A.xyz, along=Z.xyz-A.xyz;
  float up_=dot(d,N.xyz);
  if(abs(up_)>.3) discard;
  // Cheese in the grass lies over the blades as it would on the ground that one sees through them: each blade by itself had cut it into dashes.
  if(W.y>1.5) d-=ray*(hangs*up_/min(dot(ray,N.xyz),-.3*length(ray)));
  float l=dot(along,along), u=l>1e-5?dot(d,along)/l:0.;
  // A band is laid piece by piece, and each has only its own stretch: where one lay over the next they had added up, and it glowed.
  // (Cheese covers what is under it: its pieces may overlap, and must where they meet at an angle, or there is a nick.)
  if(u<(W.y>1.5?-.15:0.)||u>=(W.y>1.5?1.15:1.)) discard;
  vec3 from=d-along*u;
  from-=N.xyz*dot(from,N.xyz);
  float r=length(from);
  vec3 way=normalize(ray);
  if(W.y>1.5){
    // On grass it is caught a hand higher than on a path.
    if(up_>.07+.2*hangs||up_<-.2) discard;
    vec3 x=along/max(sqrt(l),1e-4), z=cross(x,N.xyz);
    vec4 c=molten(p,N.xyz,x,z,vec2(W.z+u*sqrt(l),dot(d,z)/N.w),N.w,Z.w,hangs,W.w,sqrt(clamp((W.x+(1.-u)*.018)*30.+.06,0.,1.)),way);
    if(c.a<.01) discard;
    color=vec4(packed(c.rgb)*c.a,1.-c.a);
    return;
  }
  if(W.y>.5){
    // A ring runs out from where it fell: its slope shows now more of the sky, now less.
    float at_=N.w*(.15+2.*sqrt(W.w)), wave=(r-at_)/(.035+.05*W.w), k=exp(-wave*wave*.5)*wave*1.4*(1.-W.w)*(1.-W.w)*Z.w*(1.-smoothstep(.05,.14,abs(up_)));
    if(abs(k)<.01) discard;
    vec3 m=normalize(N.xyz-from/max(r,1e-3)*k*.5);
    vec3 b=reflect(way,m);
    float a=min(abs(k)*.55,.7);
    color=vec4(packed(airAt(normalize(vec3(b.x,abs(b.y)+.02,b.z)))+glow*pow(max(dot(m,normalize(key-way+1e-5)),0.),180.)*6.)*a,1.-a);
    return;
  }
  // Its edge is ragged, and it dries from there inwards, and first where the ground stands up.
  vec3 a=blots(p.xz*.63+.1), b=blots(p.xz*2.9+W.z);
  float rag=(a.r-.5)*.5+(b.g-.5)*.55, dry=W.w*W.w;
  float wet=(1.-smoothstep(.62,1.,r/N.w+rag+dry*1.15))*Z.w*(1.-smoothstep(.75,1.,W.w));
  if(wet<.01) discard;
  // A wet ground is a dark one, and where it is fresh the sky lies on it.
  float film_=wet*exp(-W.x*.9), slip=pow(clamp(1.+dot(way,N.xyz),0.,1.),4.);
  vec3 m=normalize(N.xyz+vec3(b.r-.5,0.,b.b-.5)*.35), bk=reflect(way,m);
  vec3 shine=airAt(normalize(vec3(bk.x,abs(bk.y)+.03,bk.z)))*(.03+.3*slip)*film_+glow*sunny(p+N.xyz*.06)*pow(max(dot(m,normalize(key-way+1e-5)),0.),160.)*film_*.5;
  // (What is added to packed light is light over twice its root: near enough as it is.)
  color=vec4(shine,1.-.34*wet);
}`
