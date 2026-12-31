// What the arrow does to the world (isle/cursor/), for every shader that draws something solid: boxes of it that turn blue, are cut out of it, and are somewhere else;
// and rings that run through the ground from where it has clicked. The numbers are a block of their own beside `Air`, and nobody needs more than these to join in.
// And what hangs over all of the picture (Look.over, the window of isle/story): whatever is nearer makes room for it.
// All of it is there only in programs made with CUT (kit.ts `style(id, true)`), and those only draw while the arrow has something done to the world or something hangs there.
//
//   vertex      p.y += swell(p.xz);      after it is where it stands (a copy: of its foot)
//               P = p = whither(p);      what is carried is drawn where it is now; norm the same with turnedBy
//   fragment    if (cutaway(P)) discard;         the ground, its grass and the water: cutaway(P, true)
//               if (hides(P)) discard;           before the sheet that hangs there; dodges(P): 0 to 1, how thin it is before the arrow
//               lit = marked(rung(lit, P), P);      light, before the haze
//   the picture c = glassy(c, eye, way, metres);     once, where the depth is known and before the film gets its light: the boxes are of blue glass
import type { V3 } from '../../deadwatch/ending/mesh'
import { RING, ringAt } from '../isle/cursor/rings'
import { MOST_CUTS, type Cut, type State } from '../types'
import type { Planes, View } from './eye'
import type { GL, Pass } from './gpu'

const MOST_RINGS = 4

export const CUTS = `
#ifndef CUT
// The world is whole, and nobody pays for what could be done to it: a \`discard\` that never happens costs as much as one that does (the chip then draws what is hidden
// too), up to half of a picture's time when every program had it.
#define cutMany vec4(0.)
#define piece 0
#define BLANK (vec3(1.5)/film.x)
vec3 whither(vec3 p){ return p; }
vec3 whence(vec3 p){ return p; }
vec3 turnedBy(vec3 n){ return n; }
float swell(vec2 p){ return 0.; }
vec3 heaved(vec3 n, vec2 p){ return n; }
bool cutaway(vec3 p, bool ground){ return false; }
bool cutaway(vec3 p){ return false; }
#ifdef FRAGMENT
vec3 marked(vec3 c, vec3 p){ return c; }
vec3 rung(vec3 c, vec3 p){ return c; }
bool sliced(vec3 from, vec3 p, inout vec3 n, out vec3 at){ at=p; return false; }
bool hollow(vec3 p){ return false; }
vec3 glassy(vec3 c, vec3 from, vec3 way, float far){ return c; }
bool hides(vec3 p){ return false; }
float dodges(vec3 p){ return 0.; }
#endif
#else
layout(std140) uniform Cuts {
  vec4 cuts[${MOST_CUTS * 4}];   // for each box: its middle, how blue; half its sides, 1 if what was in it is gone; the way it lies, how far it has been turned (cos, sin each); how far it has been moved, how far under its middle the ground is
  vec4 rings[${MOST_RINGS}];  // from where, how far it has got, how high it is
  vec4 cutMany;   // how many boxes and rings, how many pixels wide a square of nothing is, seconds
};
uniform int piece; // 0: the world as it is, and what is gone is left out; n: only what was in box n, where it is now
const vec3 CHOSEN=vec3(.006,.1,1.); // as light: what a film makes of it is the blue of a selection
/** White on the film, whatever light it gets. */
#define BLANK (vec3(1.5)/film.x)
vec2 spin(vec2 v, vec2 t){ return vec2(v.x*t.x+v.y*t.y,v.y*t.x-v.x*t.y); }
/** Where in box i that is, from its middle, along its sides. */
vec3 inBox(vec3 p, int i){ vec3 d=p-cuts[i*4].xyz; return vec3(spin(d.xz,vec2(1.,-1.)*cuts[i*4+2].xy),d.y).xzy; }
vec3 whither(vec3 p){
  if(piece<1) return p;
  int i=piece*4-4;
  vec3 d=p-cuts[i].xyz;
  return cuts[i].xyz+cuts[i+3].xyz+vec3(spin(d.xz,cuts[i+2].zw),d.y).xzy;
}
vec3 turnedBy(vec3 n){ return piece<1?n:vec3(spin(n.xz,cuts[piece*4-2].zw),n.y).xzy; }
vec3 whence(vec3 p){
  if(piece<1) return p;
  int i=piece*4-4;
  vec3 d=p-cuts[i].xyz-cuts[i+3].xyz;
  return cuts[i].xyz+vec3(spin(d.xz,vec2(1.,-1.)*cuts[i+2].zw),d.y).xzy;
}
/** The ground heaves where a ring runs through it. */
float swell(vec2 p){
  float up=0.;
  for(int i=0;i<int(cutMany.y);i++){
    float d=(length(p-rings[i].xy)-rings[i].z)/${RING.wide.toFixed(1)};
    up+=rings[i].w*max(1.-d*d*4.,0.)*max(1.-d*d*4.,0.);
  }
  return up;
}
vec3 heaved(vec3 n, vec2 p){
  for(int i=0;i<int(cutMany.y);i++){
    vec2 to=p-rings[i].xy;
    float l=max(length(to),.01), d=(l-rings[i].z)/${RING.wide.toFixed(1)}, k=max(1.-d*d*4.,0.);
    n.xz+=to/l*rings[i].w*k*d*16./${RING.wide.toFixed(1)}*n.y;
  }
  return n/max(length(n),.01);
}
/** \`ground\`: the ground itself, which stays where only what stands on it has been taken. */
bool cutaway(vec3 p, bool ground){
  if(cutMany.x<.5) return false;
  if(piece>0) return any(greaterThan(abs(inBox(whence(p),piece-1)),cuts[piece*4-3].xyz));
  for(int i=0;i<int(cutMany.x);i++) if(cuts[i*4+1].w>.5&&!(ground&&cuts[i*4+1].w>1.5)&&all(lessThan(abs(inBox(p,i)),cuts[i*4+1].xyz))) return true;
  return false;
}
bool cutaway(vec3 p){ return cutaway(p,false); }
#ifdef FRAGMENT
/** Selected: as blue as nothing else, and where the box cuts it runs the dashed line. */
vec3 marked(vec3 c, vec3 p){
  for(int i=0;i<int(cutMany.x);i++){
    float k=cuts[i*4].w;
    if(k<=0.||(piece>0?piece-1!=i:cuts[i*4+1].w>.5)) continue;
    vec3 q=inBox(whence(p),i), h=cuts[i*4+1].xyz, d=h-abs(q);
    if(min(d.x,min(d.y,d.z))<-.12) continue;
    float in_=smoothstep(-.02,.02,min(d.x,min(d.y,d.z)));
    float much=min(dot(c,vec3(.25,.65,.1))*film.x,2.);
    c=mix(c,CHOSEN*(.42+1.1*much)/film.x+c*vec3(.05,.12,.3),.9*k*in_);
    float side=min(d.x,d.z), px=max(fwidth(side),.001), wide=max(.1,px*1.4);
    float line=1.-smoothstep(wide,wide+px,abs(side-.02));
    float along=d.x<d.z?q.z*sign(q.x):-q.x*sign(q.z);
    float dash=smoothstep(-.12,.12,sin((along-cutMany.w*2.6)*4.2));
    c=mix(c,mix(CHOSEN*.16/film.x,BLANK,dash),line*k);
  }
  return c;
}
/** A thin bright ring runs ahead on the ground. */
vec3 rung(vec3 c, vec3 p){
  for(int i=0;i<int(cutMany.y);i++){
    float d=length(p.xz-rings[i].xy)-rings[i].z, k=clamp(rings[i].w/${RING.high.toFixed(2)},0.,1.);
    c=mix(c,BLANK,(1.-smoothstep(.1,.5,abs(d-.7)))*.85*min(k*2.,1.));
    c*=1.+.3*k*(1.-smoothstep(0.,2.2,abs(d)))-.22*k*(1.-smoothstep(0.,2.4,abs(d+2.6)));
  }
  return c;
}
/** The checks of nothing: they lie on the picture and not in the world, so there is no telling how deep it is. */
vec3 nothing(){
  vec2 q=floor(gl_FragCoord.xy/cutMany.z);
  return (mod(q.x+q.y,2.)<.5?vec3(1.5):vec3(.5,.51,.54))/film.x;
}
/**
 * Something solid that has been cut through shows us its back. Then one looks at where it was cut: that point, and which way the cut faces, in \`n\`.
 */
bool sliced(vec3 from, vec3 p, inout vec3 n, out vec3 at){
  at=p;
  if(cutMany.x<.5) return false;
  vec3 way=p-from;
  if(dot(n,way)<=.12*length(way)) return false;
  float best=-1.;
  for(int i=0;i<int(cutMany.x);i++){
    if(piece>0?piece-1!=i:cuts[i*4+1].w<.5) continue;
    vec3 a=inBox(whence(from),i), b=inBox(whence(p),i)-a, h=cuts[i*4+1].xyz;
    b=mix(b,vec3(1e-5),lessThan(abs(b),vec3(1e-5)));
    vec3 u=(-h-a)/b, v=(h-a)/b, lo=min(u,v), hi=max(u,v);
    float t0=max(lo.x,max(lo.y,lo.z)), t1=min(hi.x,min(hi.y,hi.z));
    if(t1<=max(t0,0.)) continue;
    float t=piece>0?t0:t1;
    if(t<=0.||t>=1.||t<best) continue;
    best=t;
    vec3 side=piece>0?-sign(b)*step(vec3(t0-1e-6),lo):-sign(b)*step(hi,vec3(t1+1e-6));
    vec2 back=cuts[i*4+2].xy;
    n=vec3(spin(side.xz,back),side.y).xzy;
    if(piece>0) n=turnedBy(n);
  }
  if(best<0.) return false;
  at=from+way*best;
  return true;
}
/** Deep in a hole, where nothing is: it has no corners either. */
bool hollow(vec3 p){
  for(int i=0;i<int(cutMany.x);i++){
    float w=cuts[i*4+1].w;
    if(w>.5&&w<1.5&&p.y<cuts[i*4].y-cuts[i*4+3].w-5.&&all(lessThan(abs(inBox(p,i)).xz,cuts[i*4+1].xz+.3))) return true;
  }
  return false;
}
/** Each box is a piece of blue glass, clear, a little brighter where one looks along its sides. */
vec3 glassy(vec3 c, vec3 from, vec3 way, float far){
  for(int i=0;i<int(cutMany.x);i++){
    float k=cuts[i*4].w;
    if(k<=0.) continue;
    vec3 a=inBox(from-cuts[i*4+3].xyz,i), d=inBox(cuts[i*4].xyz+way,i), h=cuts[i*4+1].xyz, g=h;
    g.y=cuts[i*4+3].w;
    d=mix(d,vec3(1e-5),lessThan(abs(d),vec3(1e-5)));
    vec3 u=(-g-a)/d, v=(h-a)/d, lo=min(u,v), hi=max(u,v);
    float t0=max(max(lo.x,lo.z),max(lo.y,0.)), t1=min(min(hi.x,hi.z),min(hi.y,far));
    if(t1<=t0) continue;
    float deep=1.-exp(-(t1-t0)*.05);
    c=mix(c,CHOSEN*.95/film.x,k*(.05+.2*deep));
  }
  return c;
}
// What hangs over the picture (Look.over): the sheet's middle, how much of it there is, 0 to 1; to its right, up, and half its sides; the ball's middle, and how large.
uniform vec4 hung[4];
/** That is nearer than the sheet, and lies before it. */
bool hides(vec3 p){
  if(hung[0].w<=0.) return false;
  vec3 a=hung[0].xyz-eye, q=p-eye, n=cross(hung[1].xyz,hung[2].xyz);
  float b=dot(q,n), t=dot(a,n)/min(b,-1e-4);
  if(b>-1e-4||t<1.) return false;
  a=q*t-a;
  return abs(dot(a,hung[1].xyz))<hung[1].w&&abs(dot(a,hung[2].xyz))<hung[2].w;
}
/** How much of it is left out before the ball. */
float dodges(vec3 p){
  if(hung[3].w<=0.) return 0.;
  vec3 a=hung[3].xyz-eye, q=p-eye;
  float l=max(length(a),.01), t=dot(q,a)/l;
  return t<.2||t>l-.4?0.:1.-smoothstep(.72,1.,length(q-a*(t/l))*l/(t*hung[3].w));
}
#endif
#endif
`

/** After AIR: leaves out what is cut away, and paints nothing. For a shadow of the world as it is now. */
const shadowed = (ground: boolean): string => `
in vec3 P;
void main(){ if(cutaway(P,${ground})) discard; }`
export const CUT_SHADOW = shadowed(false), CUT_GROUND = shadowed(true)

const FLOATS = MOST_CUTS * 16 + MOST_RINGS * 4 + 4

/** The planes round box `c`, for whoever asks what is in it. */
function boxed({ at, half, yaw }: Cut): Planes {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
  const axes: readonly V3[] = [[c, 0, -s], [0, 1, 0], [s, 0, c]]
  return Float64Array.from(axes.flatMap((a, i) => [1, -1].flatMap((k) => [a[0] * k, a[1] * k, a[2] * k, half[i]! - k * (a[0] * at[0] + a[1] * at[1] + a[2] * at[2])])))
}
export interface Piece { n: number; see: Planes; eye: V3 }

export function cutter(gl: GL) {
  const buffer = gl.createBuffer()
  const d = new Float32Array(FLOATS)
  gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
  gl.bufferData(gl.UNIFORM_BUFFER, d.byteLength, gl.DYNAMIC_DRAW)
  let gone = '', busy = false
  let all: readonly Cut[] = [], heaves: NonNullable<State['rings']> = []
  return {
    /** Once a picture, before anything is drawn. `high`: how many pixels high it is. */
    set(s: State, high: number) {
      all = (s.cuts ?? []).slice(0, MOST_CUTS)
      all.forEach((c, i) => {
        const [by, turn] = [c.moved?.by ?? [0, 0, 0], c.moved?.turn ?? 0]
        d.set([...c.at, c.blue, ...c.half, c.gone ? (c.thing ? 2 : 1) : 0, Math.cos(c.yaw), Math.sin(c.yaw), Math.cos(turn), Math.sin(turn), ...by, c.at[1] - c.floor + 0.4], i * 16)
      })
      const rings = heaves = (s.rings ?? []).slice(-MOST_RINGS)
      rings.forEach(({ at, tick }, i) => {
        const { r, high } = ringAt((s.tick - tick) / 60)
        d.set([at[0], at[2], r, high], MOST_CUTS * 16 + i * 4)
      })
      // And whoever has fallen through is still in the nothing below it.
      busy = all.length + rings.length > 0 || s.held === 'cursor' || !!(s.cast.cursor as { sunk?: unknown } | undefined)?.sunk
      d.set([all.length, rings.length, Math.max(4, Math.round(high / 34)), s.tick / 60], FLOATS - 4)
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, buffer)
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d)
      gone = all.filter((c) => c.gone).map((c) => c.id + c.at.map(Math.round)).join()
    },
    /** Something is marked, cut out or heaving: this picture takes the programs that can do that. */
    busy: () => busy,
    /** And whether any of it is there, in that part of the map: a water of its own (bay.ts, pools.ts) at the other end of the island needs no program for it. The first click by the plate had
     * waited for both of those (2026-12-30). */
    at: ([x0, , z0]: V3, [x1, , z1]: V3): boolean => {
      const near = (x: number, z: number, by: number): boolean => x > x0 - by && x < x1 + by && z > z0 - by && z < z1 + by
      return all.some(({ at, half, moved }) => near(at[0], at[2], half[0] + half[2]) || (!!moved && near(at[0] + moved.by[0], at[2] + moved.by[2], half[0] + half[2]))) || heaves.some(({ at }) => near(at[0], at[2], RING.far))
    },
    /** What is gone now, in a word: a shadow that was drawn when it was another one is an old one. */
    gone: () => gone,
    /** Every piece that is somewhere else, and where the eye would be if it had been carried along. */
    pieces(eye: V3): Piece[] {
      return all.flatMap((c, i): Piece[] => {
        if (!c.moved || !c.gone) return []
        const { by, turn } = c.moved, [k, n] = [Math.cos(turn), Math.sin(turn)]
        const q = [0, 1, 2].map((a) => eye[a]! - by[a]! - c.at[a]!)
        return [{ n: i + 1, see: boxed(c), eye: [c.at[0] + q[0]! * k - q[2]! * n, c.at[1] + q[1]!, c.at[2] + q[0]! * n + q[2]! * k] }]
      })
    },
    /** The same view, carried along with a piece. */
    carried(view: View, { n, eye }: Piece): View {
      const turn = all[n - 1]?.moved?.turn ?? 0, [k, s] = [Math.cos(turn), Math.sin(turn)], to = ([x, y, z]: V3): V3 => [x * k - z * s, y, x * s + z * k]
      return { ...view, at: eye, right: to(view.right), up: to(view.up), ahead: to(view.ahead) }
    },
    /** Which of them the pass in use draws; 0 the world. */
    only: (p: Pass, n: number) => gl.uniform1i(p.at('piece'), n),
    dispose: () => gl.deleteBuffer(buffer),
  }
}
export type Cutter = ReturnType<typeof cutter>
