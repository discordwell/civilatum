// The holes in the cheese of the alp. The large ones lie where they lie on the island (curd.ts HOLES); here each has a depth of its own, some have a small one that runs into them, and some the knife has opened from two sides.
import type { V3 } from '../../../deadwatch/ending/mesh'
import { T } from '../../../roll/tuning'
import { HOLES } from '../curd'
import { half } from '../dairy'

/** Where it lies on its face, how wide it is there, and how high over the face its middle lies, in parts of that: 0 is half a ball, half as deep as it is wide; above that a dish, below it a cave. On a flat side x and y; on the
 * tread round it from the cut, and across; on a face of the cut from the middle outwards, and across. */
export type Pocket = readonly [u: number, v: number, wide: number, over: number]
export type Face = 'SIDE' | 'BACK' | 'TREAD' | 'CUT_A' | 'CUT_B'

const island = (face: string): V3[] => [...HOLES.slice(HOLES.indexOf(`HOLE_${face}[`)).split(');')[0]!.matchAll(/vec3\((-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])])
/** No two as deep; and a large one is never a mere dent. */
const deep = ([u, v, wide]: V3): Pocket => [u, v, wide, (wide > 0.12 ? 0.18 : 0.4) * Math.sin(u * 37 + v * 61) - 0.06]

/** Balls of air that lay where the knife went: open on the flat side and on the cut. Which end of the gap, how far from the middle, how far into the cheese, across, how large. */
const OPENED: readonly (readonly [end: 1 | -1, out: number, into: number, z: number, r: number])[] = [[1, 0.731, 0.035, half - 0.027, 0.0797], [1, 0.36, 0.022, half - 0.03, 0.088], [-1, 0.708, 0.03, -half + 0.03, 0.0925], [-1, 0.47, 0.02, half - 0.035, 0.076],
  // And small ones, that go on round the edge.
  [1, 0.62, 0.012, -half + 0.012, 0.048], [1, 0.3, 0.014, -half + 0.014, 0.036], [-1, 0.78, 0.012, half - 0.012, 0.044], [-1, 0.33, 0.012, -half + 0.012, 0.04]]
const opened = (z: number, end?: 1 | -1): Pocket[] => OPENED.flatMap(([e, out, into, at, r]): Pocket[] => {
  if (end) { const wide = Math.sqrt(r * r - into * into); return e === end ? [[out, at, wide, -into / wide]] : [] }
  const under = half - Math.abs(at), wide = Math.sqrt(r * r - under * under), [s, c] = [Math.sin(T.wedge), Math.cos(T.wedge)]
  return Math.sign(at) === z ? [[e * (s * out + c * into), -c * out + s * into, wide, -under / wide]] : []
})
/** The island's two that the knife has cut stand among those above. */
const whole = (face: string): Pocket[] => island(face).filter(([x, y]) => Math.hypot(Math.abs(x) - 0.39, y + 0.61) > 0.03).map(deep)
const cut = island('CUT').map(deep)

export const POCKETS: Readonly<Record<Face, readonly Pocket[]>> = {
  SIDE: [...whole('SIDE'), [-0.305, 0.487, 0.064, 0.1], [0.624, -0.262, 0.05, 0.2], ...opened(1)],
  BACK: [...whole('BACK'), [0.285, 0.512, 0.06, 0.1], [-0.636, -0.246, 0.055, 0.2], [-0.07, 0.49, 0.045, 0.3], ...opened(-1)],
  TREAD: [...island('TREAD').map(deep), [2.166, 0.031, 0.06, 0.1], [4.018, 0.086, 0.052, 0.2], [5.33, -0.026, 0.05, 0.2]],
  CUT_A: [...cut, [0.522, -0.062, 0.052, 0.1], ...opened(0, 1)],
  // The other end is another slice: its holes lie a little elsewhere.
  CUT_B: [...cut.filter(([u]) => u !== 0.45).map(([u, v, w, o]): Pocket => [u + 0.03, -v * 0.92, w * (w > 0.1 ? 0.92 : 1.15), -o]), [0.2, 0.3, 0.06, 0.1], ...opened(0, -1)],
}

const FACES = Object.keys(POCKETS) as Face[], n = (v: number): string => (Number.isInteger(+v.toFixed(4)) ? v.toFixed(1) : String(+v.toFixed(4)))
let from = 0
const runs = FACES.map((f) => { const at = from; from += POCKETS[f].length; return `const ivec2 ${f}=ivec2(${at},${from});` })
export const POCKETED = `const vec2 wedge=vec2(${Math.sin(T.wedge)},${Math.cos(T.wedge)});
${runs.join(' ')}
const vec4 POCKET[${from}]=vec4[${from}](${FACES.flatMap((f) => POCKETS[f]).map((p) => `vec4(${p.map(n).join(',')})`).join(',')});
/** A ball of air: where its middle is in the wheel, and how large. \`face\`: 0 a flat side, 1 the tread, 2 the cut. */
vec4 ballOf(vec4 h,vec3 p,int face){
  float s=p.x<0.?-1.:1., over=h.w*h.z, large=h.z*sqrt(1.+h.w*h.w);
  if(face==0) return vec4(h.xy,sign(p.z)*(${half}+over),large);
  if(face==1) return vec4((.996+over)*vec2(sin(h.x),-cos(h.x)),h.y,large);
  return vec4(vec2(s*wedge.x,-wedge.y)*h.x-vec2(s*wedge.y,wedge.x)*over,h.y,large);
}
/** The nearest hole and the next, and how far outside of the edge of the nearer one that is. */
float pocketsAt(vec3 p,int face,out vec4 one,out vec4 two){
  float a=atan(p.x,-p.y), d1=9., d2=9.;
  vec2 q=face==0?p.xy:face==1?vec2(a<0.?a+6.2831853:a,p.z):vec2(length(p.xy),p.z);
  ivec2 run=face==0?(p.z>0.?SIDE:BACK):face==1?TREAD:p.x<0.?CUT_B:CUT_A;
  one=two=vec4(9.,9.,.01,0.);
  for(int i=run.x;i<run.y;i++){
    vec4 h=POCKET[i];
    float d=length(q-h.xy)-h.z;
    if(d<d1){ d2=d1; two=one; d1=d; one=h; }else if(d<d2){ d2=d; two=h; }
  }
  one=ballOf(one,p,face); two=ballOf(two,p,face);
  return d1;
}`
