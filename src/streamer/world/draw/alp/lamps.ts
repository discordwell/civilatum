// The lamps of the alp at night, in one place: which of them shine on what is in the picture, and how. A lantern is a place: a flame in the middle of a pool of gold, everything round it is lit from there and throws its shadow
// away from it. Every program of the style `alp` has them, for they are numbers of its block (block.ts) and come with `lamplight` (../shade.ts); by day there are none, and nobody pays for more than one question.
import { liftsOf, type LiftMe } from '../../isle/lift'
import type { Lamp, RGB, State, V3, World } from '../../types'
import type { Skinned } from '../skin'
import { outOfTheWay } from '../way'

/** So many at once, the nearest to him; the others are points far off. And over how many metres one of them gives way to the next, so that no pool ever goes on or off. */
export const MOST_LAMPS = 6, MOST_BLOBS = 10
const YIELDS = 12
/** And from so far off the pool of one is a point, whoever looks: each point of the picture had asked six flames, and on half of the alp none of them was within a hundred metres. */
const SEEN = 96
/** And so many glow-worms (alp/worms.ts). */
export const MOST_WORMS = 24
/** How far its light goes, in metres, and the colour of it: that of a candle as a film shows it. */
const REACH = 17, CANDLE: RGB = [1, 0.545, 0.17]
/** How soon it grows weaker: a part for each square metre. In nature that would be five times as much, and on a film the pool would be a white spot with nothing round it. And how far round a thing it reaches, for the lit haze comes from all sides. */
const FALLS = 0.045, WRAPS = 0.22
/** How large the flame is, for the edge of a shadow: sharp right behind a thing and soft farther off. */
const FLAME = 0.28

/** How large his chest, his head with the helmet on it and an ear of his are, in the sizes of their own bones, and how far over its bone the middle of each lies. */
const HIS = [[4, 0.62, -0.1], [0, 0.66, 0.1], [2, 0.42, 0.16], [3, 0.42, 0.16]] as const
const float = (n: number): string => (Number.isInteger(n) ? `${n}.` : `${n}`)
/** The numbers of them in the block. */
export const LAMP_BLOCK = `
  vec4 alpLamps[${MOST_LAMPS * 2}]; // the flames nearest to him: where, and how bright (0: no more of them); how the wires of a lantern stand round it, as an angle (below ${float(-8)}: it has none), how far over and under it its tin lets the light go (a slope), and how far it has gone from before him. Of one behind a door: the middle of the gap in x, half of it, and its z
  vec4 alpWheel[3];  // from the world into the frame of his cheese, for its shadow: its rim is at 1
  vec4 alpBlobs[${MOST_BLOBS}]; // what throws a shadow away from the nearest flame, as balls: his chest, his head, his ears, and whoever sits there; the last number is its size, 0: no more of them
  vec4 alpNight;     // how much of a night it is, 0 until the red has gone; how much of their colour things lose by the moon, and how much he does; how damp the air is round a flame
  vec4 alpWorm;      // the glow-worm that is nearest to him: where, and how bright; 0: none shines`

/** It asks for AIR and the block before it. */
export const LAMPS = `
const vec3 CANDLE_=vec3(${CANDLE.map(float).join()});
/** What is seen by the moon has lost half of its colour (as much as nightAt in alp/hours.ts says), and what is green nearly all of it: a far slope had been a lawn at noon with the light turned down. Only a lamp shows what it is. */
// (So much of it: less where lamps are. That goes by the place and not by which way a thing looks, for it is the eye that gets used to it: half of his helmet had been yellow and half of it khaki, with a line between them.)
float colours_=0.;
#ifndef MOON_TAKES
#define MOON_TAKES (alpNight.y*(1.-.7*colours_))
#endif
vec3 moonseen(vec3 c, float much){ return much<=0.?c:mix(c,vec3(dot(c,vec3(.18,.7,.12))),min(much*(1.+.7*smoothstep(.02,.35,1.-max(c.r,c.b)/max(c.g,1e-4))),1.)); }
/** What stands between a point and the flame nearest to him: he with his cheese, and whoever sits round it. */
float thrown_(vec3 p, vec3 to){
  float lit=1., dd=dot(to,to);
  // Most of them have him nowhere near their way to it: then none of what he is made of is asked, and only the others (who come after his ${HIS.length}).
  vec3 c_=alpBlobs[0].xyz-p;
  bool his_=alpBlobs[0].w>0.&&length(c_-to*clamp(dot(c_,to)/dd,0.,1.))<3.4;
  for(int i=his_?0:${HIS.length};i<${MOST_BLOBS};i++){
    vec4 b=alpBlobs[i];
    if(b.w<=0.) break;
    vec3 o=b.xyz-p;
    float t=dot(o,to)/dd;
    // (Nobody lies in his own shadow: that his skin knows itself.)
    if(t<=.01||t>=.99||dot(o,o)<b.w*b.w*1.5) continue;
    float wide=.03+${float(FLAME)}*t;
    lit*=smoothstep(-wide,wide,length(o-to*t)-b.w);
  }
  if(his_){
    vec3 q=vec3(dot(alpWheel[0],vec4(p,1.)),dot(alpWheel[1],vec4(p,1.)),dot(alpWheel[2],vec4(p,1.))), d=vec3(dot(alpWheel[0].xyz,to),dot(alpWheel[1].xyz,to),dot(alpWheel[2].xyz,to));
    if(abs(q.z)>.56||dot(q.xy,q.xy)>1.1){
      float s=abs(d.z)<1e-4?1e-4:d.z, a=(-.5-q.z)/s, b=(.5-q.z)/s, t0=max(min(a,b),.01), t1=min(max(a,b),.99);
      if(t0<t1){
        float near_=clamp(-dot(q.xy,d.xy)/max(dot(d.xy,d.xy),1e-5),t0,t1), wide=.02+${float(FLAME / 1.3)}*near_;
        lit*=1.-smoothstep(-wide,wide,1.-length(q.xy+d.xy*near_));
      }
    }
  }
  return lit;
}
/** How much light of flame \`i\` is at a point, whichever way that looks, and which way it comes from. */
float flamed(int i, vec3 p, out vec3 to){
  vec4 a=alpLamps[i*2], b=alpLamps[i*2+1];
  to=a.xyz-p;
  float q=dot(to,to), r=sqrt(q);
  if(q>${float(REACH * REACH)}) { to=vec3(0.,1.,0.); return 0.; }
  float end_=1.-q/${float(REACH * REACH)}, e=a.w*end_*end_/(1.+q*(b.x<-8.5&&b.w>1e3?b.y:${float(FALLS)}));
  if(b.x>-8.){
    // Its cap keeps it from the sky and its foot from the ground right under it; and each of its four wires stands in it.
    vec3 d=-to;
    float flat_=max(length(d.xz),.05), up=d.y/flat_;
    // (Its own candle it does light, and the tin that carries it. And under its foot it is half as light and no darker: two strangers had seen a cold blue patch there, where it should be warmest.)
    e*=mix(1.,(1.-smoothstep(b.y,b.y*1.9,up))*mix(.45,1.,smoothstep(-b.z*1.7,-b.z*.9,up)),smoothstep(.7,1.15,r));
    if(flat_<8.&&flat_>.8){
      float turn=fract((atan(d.z,d.x+step(abs(d.x)+abs(d.z),1e-4))-b.x)*.63662+.5)-.5, wide=.055+.07*smoothstep(1.,5.,flat_);
      e*=1.-mix(.62,.26,smoothstep(1.,6.,flat_))*exp(-turn*turn/(wide*wide))*smoothstep(.85,1.1,flat_);
    }
  }else if(p.z>b.w){
    // It comes out of a door, and out there only where one sees the flame through the gap.
    float x=a.x+(p.x-a.x)*(b.w-a.z)/max(p.z-a.z,.01), wide=.1+.03*(p.z-b.w);
    e*=1.-smoothstep(b.z-wide,b.z+wide,abs(x-b.y));
  }
  if(i==0&&e>.004) e*=thrown_(p,to);
  to/=max(r,1e-3);
  return e;
}
/** What there is of each flame at this point, and which way it lies: asked for once, at the head of \`main\`, and after that by everything the point is made of. Written out in each of them it stood in some programs three times. */
float lamps_=0.; // and all of it together
vec4 flames_[${MOST_LAMPS}]=vec4[${MOST_LAMPS}](${Array.from({ length: MOST_LAMPS }, () => 'vec4(0.)').join()});
vec4 worm_=vec4(0.); // and of the glow-worm beside him
void flamesAt(vec3 p){
  lamps_=0.;
  if(alpWorm.w>0.){
    vec3 to=alpWorm.xyz-p;
    float q=dot(to,to);
    if(q<9.) worm_=vec4(to/max(sqrt(q),.1),alpWorm.w*(1.-q/9.)*(1.-q/9.)/(.35+q));
    lamps_=worm_.w*.02;
  }
  for(int i=0;i<${MOST_LAMPS};i++){
    if(alpLamps[i*2].w<=0.) break;
    vec3 to;
    float e=flamed(i,p,to);
    flames_[i]=vec4(to,e);
    lamps_+=e;
  }
  colours_=smoothstep(.1,2.5,lamps_);
}
/** What is green comes back in the light of a candle, but as olive and gold: under that alone a lawn had been as sour as a lime. */
vec3 gilt_(vec3 c){ return mix(c,dot(c,vec3(.25,.65,.1))*vec3(1.3,.86,.3),.82*smoothstep(.02,.35,1.-max(c.r,c.b)/max(c.g,1e-4))); }
/** What they throw on paint that looks that way. \`gone\`: what of it comes through from behind, as paint (a leaf, a petal, a blade). */
vec3 lanterned(vec3 c, vec3 gone, vec3 n){
  // (A glow-worm is green, and shows what is green. That is for whatever is no further off from it than a wheel.)
  vec3 sum=vec3(0.), glows_=worm_.w>0.?worm_.w*(c*(.45+.55*max(dot(n,worm_.xyz),0.))+gone*.4)*vec3(.42,.9,.12):sum;
  c=gilt_(c); gone=gilt_(gone);
  for(int i=0;i<${MOST_LAMPS};i++){
    vec4 f=flames_[i];
    if(f.w<=0.) continue;
    float l=dot(n,f.xyz);
    // A flame is small, but the haze round it and all that is lit beside it are not.
    sum+=f.w*(c*(max((l+${float(WRAPS)})/${float(1 + WRAPS)},0.)+.05)+gone*max(-l*.85+.15,0.));
  }
  return sum*CANDLE_+glows_;
}
/** And what all that lies in the pool throws back at whoever stands in it, from below most of it. */
vec3 thrownBack(vec3 n){ return lamps_*(.62-.38*n.y)*CANDLE_; }
/** And how it lies in something smooth: \`tight\` as for the sun. */
vec3 lampshine(vec3 n, vec3 way, float tight){
  float sum=0.;
  for(int i=0;i<${MOST_LAMPS};i++){
    vec4 f=flames_[i];
    if(f.w<=0.) continue;
    vec3 h=f.xyz-way;
    sum+=f.w*pow(max(dot(n,h)/max(length(h),1e-3),0.),tight)*(tight*.045+.25)*smoothstep(-.05,.15,dot(n,f.xyz));
  }
  return sum*CANDLE_;
}
`
/** In the film: what of each flame hangs in the damp air between the eye and what it sees there, \`far\` metres along \`way\`. */
export const HALOS = `
vec3 halos_(vec3 way, float far){
  vec3 sum=vec3(0.);
  for(int i=0;i<${MOST_LAMPS};i++){
    vec4 a=alpLamps[i*2];
    if(a.w<=0.) break;
    if(alpLamps[i*2+1].x<-8.) continue;
    vec3 o=a.xyz-eye;
    float b=dot(o,way), h=sqrt(max(dot(o,o)-b*b,0.)+.05);
    sum+=a.w*(1.-alpLamps[i*2+1].w)*(atan((far-b)/h)+atan(b/h))/h*exp(-h*.9)*vec3(1.,.56,.2);
  }
  return sum*alpNight.w*.01;
}
`

let last: { s: State; tick: number; all: readonly Lamp[] } | null = null
/** The flames whose light is in the picture, the nearest to him first, each as bright as it is now. */
export function lampsOf(w: World, s: State): readonly Lamp[] {
  if (last?.s === s && last.tick === s.tick) return last.all
  const [x, , z] = s.fall?.him.at ?? s.ride.at, near: [far: number, lamp: Lamp][] = []
  for (const a of w.actors) {
    const me = s.cast[a.id]
    // (Also of one that is not in the picture, for it stands between the lens and him: where he is it is as light as before. The hollow of the apple tree had gone black as the lens went by its lantern, 2027-01-02.)
    if (!a.lamps || me === undefined) continue
    a.lamps(me, s).forEach((l, i) => { const far = Math.hypot(l.at[0] - x, l.at[2] - z); if (l.much > 0.01 && far < SEEN) near.push([far, { ...l, who: `${a.id} ${i}` }]) })
  }
  near.sort((a, b) => a[0] - b[0])
  // The one that comes next has to be able to take the place of any of them without anybody seeing it.
  const next = near[MOST_LAMPS]?.[0] ?? SEEN
  const all = near.slice(0, MOST_LAMPS).map(([far, l]): Lamp => ({ ...l, much: l.much * Math.min(1, (next - far) / YIELDS) })).filter((l) => l.much > 0.001)
  last = { s, tick: s.tick, all }
  return all
}

/** What a stable lantern takes up round its flame, half of it, in metres. */
const TIN: V3 = [0.9, 1.75, 0.9]
/** The same lamps, and how far each has gone from before him. Where one was taken out of the picture because it stood between the lens and him the haze of its flame had stayed: a cloud of gold on the way, and no lamp in it (2027-01-02). */
export const hazes = (lamps: readonly Lamp[], goes: { of(who: unknown, m: V3, x: V3, y: V3, z: V3, whose: 'lure'): number }): readonly Lamp[] =>
  lamps.map((l) => (l.tin ? { ...l, tin: { ...l.tin, gone: Math.min(1, goes.of(`haze ${l.who}`, l.at, [TIN[0], 0, 0], [0, TIN[1], 0], [0, 0, TIN[2]], 'lure')) } } : l))

/** Round whom the light has to go: balls, in metres. */
type Ball = readonly [at: V3, r: number]
/** So near to the first flame somebody sits who throws a shadow; and a hen that has come to the yard (alp/gathers.ts): how high the middle of her is, and how large. */
const SITS = 13, HEN = [4, 1.9] as const
/** Whoever is beside the flame that is nearest to him, but for himself. */
export function besideThem(w: World, s: State, lamps: readonly Lamp[]): Ball[] {
  const flame = lamps[0]?.at, out: Ball[] = []
  if (!flame) return out
  const near = ([x, , z]: V3): boolean => Math.hypot(x - flame[0], z - flame[2]) < SITS
  for (const a of liftsOf(w)) {
    const me = s.cast[a.id] as LiftMe | undefined
    // (Who is not in the picture, for he sits right before the lens, leaves no shadow in it.)
    if (me && me.does !== 'rides' && near(me.at) && !outOfTheWay.has(a.id)) out.push([[me.at[0], me.at[1] + a.lift.tall * 0.42, me.at[2]], a.lift.tall * 0.4])
  }
  for (const [id, { at }] of Object.entries(s.called ?? {})) if (id.startsWith('hen.') && near(at)) out.push([[at[0], at[1] + HEN[0], at[2]], HEN[1]])
  return out
}
/** Writes all of it into the block, from float `o` on: as many as LAMP_BLOCK says. */
export const LAMP_FLOATS = (MOST_LAMPS * 2 + 3 + MOST_BLOBS + 2) * 4
export function lampsInto(d: Float32Array, o: number, lamps: readonly Lamp[], skins: readonly Skinned[], others: readonly Ball[], night: { much: number; things: number; he: number; damp: number }, worm: { at: V3; much: number } | null = null): void {
  d.fill(0, o, o + LAMP_FLOATS)
  lamps.forEach(({ at, much, tin, door, small }, i) => d.set([...at, much, ...(tin ? [tin.turn, tin.over, tin.under, tin.gone ?? 0] : door ? [-9, ...door] : [-9, small ?? 0.05, 0, 1e4])], o + i * 8))
  let at = o + MOST_LAMPS * 8
  const mouse = skins.find((f) => f.kind === 'mouse')?.frames, cheese = skins.find((f) => f.kind === 'wheel' || f.kind === 'whole'), wheel = cheese?.frames
  if (wheel) for (let k = 0; k < 3; k++) {
    const q = wheel[k * 4]! ** 2 + wheel[k * 4 + 1]! ** 2 + wheel[k * 4 + 2]! ** 2 || 1, a = [0, 1, 2].map((j) => wheel[k * 4 + j]! / q)
    d.set([...a, -(a[0]! * wheel[12]! + a[1]! * wheel[13]! + a[2]! * wheel[14]!)], at + k * 4)
  }
  at += 12
  const balls: Ball[] = mouse ? HIS.map(([b, r, up]) => { const m = (k: number): number => mouse[b * 16 + k]!, size = Math.hypot(m(0), m(1), m(2)); return [[m(12) + m(4) * up, m(13) + m(5) * up, m(14) + m(6) * up], r * size] }) : []
  balls.forEach(([c, r], i) => d.set([...c, r], at + i * 4))
  // (Behind his, also where he is not there: the shader counts on that.)
  others.slice(0, MOST_BLOBS - HIS.length).forEach(([c, r], i) => d.set([...c, r], at + (HIS.length + i) * 4))
  d.set([night.much, night.things, night.he, night.damp], at + MOST_BLOBS * 4)
  if (worm) d.set([...worm.at, worm.much * night.much], at + MOST_BLOBS * 4 + 4)
}
