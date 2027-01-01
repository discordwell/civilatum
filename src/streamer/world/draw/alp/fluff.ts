// The parachutes of the dandelion clocks: a ball of them on each stalk, and when somebody has rolled through it, a hundred that go up into the light and drift with the wind. Each is worked out from when its clock burst and from nothing else.
import { AIR } from '../light'
import { COMMON } from '../shade'
import { PLACED } from './blades'
import { STEMMED } from './bloom'

/** Parachutes on a clock seen from close by, from across the path, and from afar, where they are a haze round its dark heart (as a ball with spikes it had been a propeller: an art director, 2027-01-01); and of one that bursts on a weaker machine. How much of the ball they cover goes down evenly from the first to the third, or one sees them change. And how many seconds they fly. */
export const FLUFFS = [118, 88, 62, 54] as const
export const FLIES = 13
/** So many of one clock are seen for as long as that. */
const STAY = 5

export const FLUFF_VERTEX = `
layout(location=0) in vec4 pos;    // of one parachute, its seed at the origin and its crown up: and what it is, 0 the seed, 1 its thread, 2 a hair
layout(location=4) in vec4 plant;  // the clock (alp/flora/stands.ts)
layout(location=5) in vec4 burst;  // which way he went, metres a second; seconds since then, less than nothing: it stands there; 1: it is one of many (places/meadow/storm.ts)
uniform vec4 stands;  // how high, from and to; how limp; how many parachutes there are
${PLACED}
${STEMMED}
out vec4 P_m;
out float S_g; // the sun on it
void none(){ gl_Position=vec4(2.,2.,2.,1.); P_m=vec4(0.); S_g=0.; }
void main(){
  vec2 at=plant.xy;
  vec4 r=roll(plant.zw*811.), k=roll(plant.wz*577.+3.), g=sown(at);
  float d=length(at-eye.xz), y=ground(at), age=burst.z, size=age<0.?handed(d,r.z):1.;
  if(size<.02) { none(); return; }
  float tall=mix(stands.x,stands.y,k.w);
  if(g.x>2.) tall=max(tall,min(g.x*mix(.9,1.12,k.w),tall*2.));
  // Where its stalk may not stand there is no ball either (bloom.ts): one had hung in the air.
  vec2 b2=textureLod(bed,((at+lay.x)/lay.y+.5)/lay.z,0.).xy;
  if(age<0.&&(dot(b2,b2)>.5||room(at,y)<1.2)) { none(); return; }
  vec3 seen=age<0.?sight(at):vec3(0.);
  // None of them right before the lens, as with their stalks (bloom.ts).
  if(age<0.) size*=mix(.12,1.,smoothstep(2.2,4.2+.3*tall,d));
  tall*=age<0.?size*mix(1.,.24,seen.z):1.;
  vec2 way;
  vec3 T, foot_=vec3(at.x,y-.02,at.y), head=stemmed(at,r,k,tall,stands.z,1.,age<0.?stirred(at):vec4(0.),seen,way,T);
  if(age<0.) head*=bows(at,y,head);
  head+=foot_;
  // Where on the ball it sits.
  float i=float(gl_InstanceID%int(stands.w)), n=stands.w, h=1.-2.*(i+.5)/n*.93, a=i*2.39996+r.x*6.28;
  vec3 out_=vec3(cos(a)*sqrt(max(1.-h*h,0.)),h,sin(a)*sqrt(max(1.-h*h,0.)));
  vec4 q=roll(vec2(i*3.7+plant.z*97.,plant.w*131.+i));
  float grows=mix(.82,1.18,k.z), gone=1.;
  // (From afar it is as much larger as its stalk: meadow.ts, stood.)
  if(age<0.) grows*=smoothstep(.1,.8,size)*mix(1.,1.7,smoothstep(20.,70.,d));
  vec3 P0=head+vec3(0.,.03,0.)+out_*.07*grows, axis=out_, P=P0;
  if(age>=0.){
    // A few hold on for a second or two; those on the side from which he came go first.
    float late=q.x*.28+max(dot(out_.xz,normalize(burst.xy+1e-3)),0.)*.16+(q.w>.86?q.y*.7:0.), t=max(age-late,0.);
    // Blown off, and caught by the air at once; then up with the warm air, and away with the wind, each at its own pace and turning about its own way.
    // Whoever bursts it draws them along behind him and before him for a while: he rides through them.
    vec3 off=out_*(1.3+2.2*q.y)+vec3(0.,.9*q.x-.35,0.);
    vec2 along=burst.xy*(.85+1.05*q.z)*2.6*(1.-exp(-t/2.6));
    float soon=1.-exp(-t*1.9), up_=(.02+.34*q.x)*(t-.9*(1.-exp(-t/.9)))+.055*t*t*(.3+q.x);
    vec2 wind=vec2(.84,.54)*(.75+1.1*q.w)*(t-1.6*(1.-exp(-t/1.6)));
    float s=smoothstep(.2,2.5,t), w1=t*(.7+.9*q.x)+q.y*6.28, w2=t*(.33+.4*q.w)+q.z*6.28;
    P+=off*soon*.62+vec3(along.x+wind.x,up_,along.y+wind.y)+s*vec3(sin(w1)*.34+sin(w2)*.8,sin(w1*1.7)*.12+sin(w2*.8)*.3,cos(w1*.9)*.34+cos(w2*1.1)*.8);
    axis=mix(out_,vec3(sin(w1)*.34,1.,cos(w1*.9)*.34),smoothstep(0.,.9,t));
    gone=1.-smoothstep(${FLIES - 3}.,${FLIES}.,age+q.y*2.);
    grows*=mix(1.,1.45,smoothstep(0.,1.2,t));
    // A hundred at once for the moment in which he rolls through; then ${STAY} of them go up into the light, and the others are gone.
    if(burst.w<.5&&i>${STAY}.-.5) gone*=1.-smoothstep(.7,1.9,age+q.y*.5);
    // And none hangs nearer to the lens than he is; in the storm, none right before it.
    float off_=length(P-eye);
    gone*=burst.w<.5&&heart.w>.5?smoothstep(.8,1.05,off_/max(length(heart.xyz-eye),.1)):smoothstep(2.5,5.,off_);
    if(gone<=0.) { none(); return; }
  }
  axis/=max(length(axis),.05);
  vec3 A=abs(axis.y)>.95?vec3(1.,0.,0.):normalize(vec3(-axis.z,0.,axis.x)), B=cross(axis,A);
  float spin=q.z*6.28+(age>0.?age*(q.x-.5)*2.:0.);
  vec3 o=pos.xyz*grows*gone;
  o.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*o.xz;
  P+=A*o.x+axis*o.y+B*o.z;
  P_m=vec4(P,pos.w);
  float through=age<0.||age<1.5?through_(P.xz,P.y-y,vec2(0.)):1.;
  // White silk is never dark against the sky, not even in the shade.
  S_g=max(through*sunbeam(P,vec3(0.,1.,0.)),.3);
  gl_Position=vp*vec4(P,1.);
}`

export const FLUFF_FRAGMENT = `
${AIR}
in vec4 P_m;
in float S_g;
out vec4 color;
${COMMON}
void main(){
  vec3 P=P_m.xyz, way=P-eye;
  float far=length(way), m=P_m.w;
  way/=max(far,.001);
  float into=max(dot(way,key),0.), i2=into*into;
  vec3 c=m<.5?lin(vec3(.42,.33,.2)):m<1.2?lin(vec3(.72,.68,.55)):lin(vec3(.86,.86,.84));
  // Silk: the light goes along it and through it, and against the sun it burns.
  vec3 lit=c*(glow*S_g*(m<.5?.4:.34+2.1*i2*i2)+shade*.85);
  color=vec4(packed(hazy(lit,far,way,P.y)),SWAYS);
}`

/** One parachute: a seed, a thread, a crown of hairs. `plain`: from afar, a crown and its thread, a triangle to each hair. */
export function parachute(hairs: number, wide: number, plain = false): Float32Array {
  const out: number[] = [], long = 0.2, r = 0.115
  const seed = (a: number): number[] => [Math.cos(a) * 0.012, 0.03, Math.sin(a) * 0.012, 0]
  if (!plain) for (let i = 0; i < 3; i++) out.push(0, -0.03, 0, 0, ...seed(i * 2.094), ...seed((i + 1) * 2.094), 0, 0.075, 0, 0, ...seed((i + 1) * 2.094), ...seed(i * 2.094))
  const thick = plain ? 0.012 : 0.004
  for (const [x, z] of plain ? [[1, 0]] as const : [[1, 0], [0, 1]] as const) out.push(-x * thick, 0.06, -z * thick, 1, x * thick, 0.06, z * thick, 1, 0, long, 0, 1)
  for (let i = 0; i < hairs; i++) {
    const a = (i / hairs) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)], up = long + 0.045 + 0.02 * ((i * 0.618) % 1), w = wide * 0.5
    out.push(-s * w * 0.6, long, c * w * 0.6, 2, s * w * 0.6, long, -c * w * 0.6, 2, c * r - s * w, up, s * r + c * w, 2)
    if (!plain) out.push(s * w * 0.6, long, -c * w * 0.6, 2, c * r + s * w, up, s * r - c * w, 2, c * r - s * w, up, s * r + c * w, 2)
  }
  return new Float32Array(out)
}
