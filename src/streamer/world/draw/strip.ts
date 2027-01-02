import { add, cross, dot, FLOATS, len, mul, sub, unit, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { cheeseOf, framesOf } from '../hero/bones'
import { heart } from '../ride/fall'
import { along, topOfAll } from '../ride/frame'
import type { Eye, State } from '../types'
import { NEAR, type View } from './eye'
import type { GL, Pass } from './gpu'

// On the alp nobody sees him through a thing: it is the thing that goes (the lead, 2027-01-01). Whatever is built and nearer than he is not there in the part of the picture in which he is with his cheese and whoever sits on him; and in
// all of the picture what is right before the lens, and would only be a blur, is not there. Each such part is drawn by itself and begins farther off (paint.ts, `scene`): so nothing has to be thrown away point by point, which is dear
// (alp/families.ts). Of a boulder or a wall one had seen that cut, square and sharp like the edge of a cardboard box. So round the free place, as round a place somebody has wiped on a fogged window, what was left out comes back
// over a hand's breadth: it is laid over the finished picture as glass (rims.ts). No points are left out for it, which had looked like a sieve. And a wall that runs past him is not cut off where it is as far away as that, but comes up to there.
// What is no higher than his soles cannot cover him for whoever looks down at him, and stays whole: the floor he rolls on. The ground is no thing and stays too.

/** The place in such a part that is free: its middle, half its size and how round its corners are; what was left out is all there again so far beside it. `shown`: so much of it is there even in its middle. In halves of the picture's
 * height, from its middle. Over so many metres before things begin they come up, also in the middle. And `floor`: what is no higher than that is whole. */
export interface Free { x: number; y: number; w: number; h: number; round: number; wide: number; shown: number; comes: number; floor: number }
/** A part of the picture, from -1 to 1 across it and up it, in which what is built begins so many metres before the lens; the whole picture has no `free`. */
export interface Strip { left: number; right: number; low: number; top: number; near: number; free?: Free }
/** Who has to be seen: balls round the parts of him, his cheese, and how high the floor is on which they are. */
export interface Seen { balls: readonly (readonly [middle: V3, r: number])[]; cheese: Frame; floor: number }

/** What is built begins so many metres before the middle of him and of his cheese, whichever is farther. It had been 1.35 before him, however thin he is from there, and the rail of a bridge lay across his face beside the gap that was there
 * for him, and moss across his cheese (a stranger, 2027-01-01). */
const ROOM = 0.15
/** What is not cut off where things begin comes up over so many metres, at the most over that part of what there is before it; and right before the lens, where all is soft, over fewer: of two walls of ice behind one another in there one
 * would see the nearer one alone (rims.ts). */
const COMES = { his: 0.3, sky: 0.5, lens: 0.2, part: 0.4 } as const
/** So wide the rim is, in halves of the picture's height: seven hundredths of all of it. And how round the free place is. What is whole though it stands before him is so high over his floor, and from so high on nothing is. (A quarter of
 * his wheel: with a tenth the rim of the gutter on the roof was half wood and half glass, with a stair between the two and a black hole in it. Whoever rolls behind a rim is hidden by it as far as it goes, and stands the better for it: 2027-01-01.) */
const RIM = { wide: 0.14, round: 1, comes: COMES.his } as const, WHOLE = { to: 0.5, none: 0.9 } as const
/** So large the parts of him are, in metres: his head, his helmet, his ears, his chest and his soles; the tip of whatever sits on him; and how far he is all round where nobody has drawn him. And half of how broad his cheese is. */
const HIS = { head: 0.62, helmet: 0.64, ear: 0.44, chest: 0.5, sole: 0.2, tip: 0.1, all: 1.2 } as const, BROAD = 0.45
/** His helmet may leave him: farther than that from his head it is somebody else. */
const LOST = 0.9
/** His cheese rolls off without him: nearer than the first it is seen whole as he is, and from the second on nobody looks at it any more. */
const ALONE = { from: 2.6, to: 5.5 } as const
/** Right before the lens, as a part of the way to him; and under a roof, where the walls round the lens have to stay, nearer than so much only so far round him, with a broader rim. As the roof goes the whole picture takes over. */
const LENS = { near: 0.24, roofed: 0.28, half: 5, over: 8, wide: 0.4, round: 0.6, comes: COMES.lens, open: [0.2, 0.5] } as const

/** For a picture that is there only so that the card has drawn like that as well (paint.ts, `ahead`): as if all there is up to so many metres stood before him. */
export const ANYWHERE: readonly Strip[] = [{ left: -1, right: 1, low: -1, top: 1, near: NEAR }, { left: -1, right: 1, low: -1, top: 1, near: 30, free: { x: 0, y: 0, w: 0.2, h: 0.2, round: 0.2, wide: 0.2, shown: 0, comes: 1, floor: -Infinity } }]

/** He as he is in this picture: what is drawn of him in that sink, `hero`: at which of its corners he begins (land/stage.ts). As he tips over, or throws his head back in a jump, his ears are far from where his cheese would have them. */
export function seenOf(s: State, drawn: Sink, hero = 0): Seen {
  const from = hero * FLOATS, bones = framesOf(drawn, from), f = s.fall, him = heart(s), own = cheeseOf(drawn, from)
  const balls: [V3, number][] = bones ? [HIS.head, HIS.helmet, HIS.ear, HIS.ear, HIS.chest].map((r, i) => [bones[i]!.o, r]) : [[f ? him : along(s, 2.85), HIS.all]]
  if (bones) balls.push([bones[7]!.o, HIS.sole], [bones[8]!.o, HIS.sole])
  if (bones && len(sub(bones[1]!.o, bones[0]!.o)) > LOST) balls.splice(1, 1)
  if (!f) balls.push([topOfAll(s), HIS.tip])
  const cheese = own ?? { o: along(s, 1), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, away = f ? smooth((ALONE.to - len(sub(cheese.o, him))) / (ALONE.to - ALONE.from)) : 1
  // Head first over a rail he hangs lower than his soles are: then that is no floor which lies before his face.
  const floor = Math.min(f ? him[1] - 0.6 : s.ride.at[1], ...(f && away === 1 ? [cheese.o[1] - 1] : []), ...balls.map(([m, r]) => m[1] - r))
  if (away === 1) return { balls, cheese, floor }
  // As it rolls off the free place lets go of it.
  return { balls, cheese: { o: add(him, mul(sub(cheese.o, him), away)), x: mul(cheese.x, away), y: mul(cheese.y, away), z: mul(cheese.z, away) }, floor }
}
/** Points all round his cheese, on both sides. */
const rim = ({ o, x, y, z }: Frame): [V3, number][] => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [add(add(add(o, x, Math.cos(a)), y, Math.sin(a)), z, i % 2 ? BROAD : -BROAD), 0.08] })
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const smooth = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

/** The parts of this picture, the later ones over the earlier. `shape`: how much wider than high it is. `below`: how high whatever lies under the lens itself is. Null: nobody has to be seen in it. */
export function strips(e: Eye, { balls, cheese, floor }: Seen, shape: number, below = -Infinity): Strip[] | null {
  if (!e.on) return null
  const ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead), high = Math.tan(e.wide / 2), far = dot(sub(e.on, e.at), ahead)
  if (far < 1.5) return null
  const open = e.still ? 1 : e.open ?? 0
  // Of the floor under the lens nothing is missing at the foot of the picture. (Of the one under the lens, which is not always the one he is on: where the snow rises towards it a corner of it had gone, and one saw black earth through that, 2027-01-01.)
  const falls = -ahead[1] + high * up[1], under = falls > 0.05 ? (0.8 * (e.at[1] - Math.max(floor, below))) / falls : Infinity
  // In halves of the picture's height: where each is, and how large.
  const seen = [...balls, ...rim(cheese)].map(([m, r]) => {
    const d = sub(m, e.at), w = Math.max(dot(d, ahead), 0.8) * high
    return [dot(d, right) / w, dot(d, up) / w, r / w] as const
  })
  const near = Math.max(...[balls[0]![0], cheese.o].map((m) => dot(sub(m, e.at), ahead))) - ROOM
  const part = (from: number, near: number, { wide, round, comes }: { wide: number; round: number; comes: number }, side = 0, over = 0, shown = 0): Strip => {
    const x0 = Math.min(...seen.map(([x, , r]) => x - r), seen[0]![0] - side), x1 = Math.max(...seen.map(([x, , r]) => x + r), seen[0]![0] + side), y0 = Math.min(...seen.map(([, y, r]) => y - r)), y1 = Math.max(...seen.map(([, y, r]) => y + r)) + over
    const box: Free = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, round: 0, wide, shown, comes: Math.min(comes, COMES.part * (near - from)), floor: e.at[1] > floor + 1 ? floor : -Infinity }
    box.round = round * Math.min(box.w, box.h)
    // So round that the tips of his ears would stick out at its corners: it is larger by that.
    const more = Math.max(0, ...seen.map(([x, y, r]) => beside(box, x, y) + r)), w = box.w + more, h = box.h + more
    return { left: Math.max(-1, (box.x - w - wide) / shape), right: Math.min(1, (box.x + w + wide) / shape), low: Math.max(-1, box.y - h - wide), top: Math.min(1, box.y + h + wide), near, free: { ...box, w, h, round: box.round + more } }
  }
  const lens = Math.max(NEAR, Math.min(NEAR + (LENS.near * far - NEAR) * Math.min(1, open), under)), roofed = Math.max(lens, LENS.roofed * far), [shut, free] = LENS.open
  // Under the open sky all of the picture is free of what is right before the lens, and that comes up too: the far side of a post the lens went through had stood there for some pictures like a sawn-off stump (a stranger, 2027-01-01).
  const comes = Math.min(COMES.sky * smooth((open - free) / (1 - free)), under - lens), whole = { left: -1, right: 1, low: -1, top: 1 } as const, first = open < free ? roofed : lens + Math.max(0, comes)
  return [
    { ...whole, near: lens },
    ...(open < free ? [part(lens, roofed, LENS, LENS.half / far / high, LENS.over / far / high, smooth((open - shut) / (free - shut)))] : []),
    ...(comes > 0.05 && open >= free ? [{ ...whole, near: first, free: { x: 0, y: 0, w: 99, h: 99, round: 0, wide: 1, shown: 0, comes, floor: -Infinity } }] : []),
    part(first, Math.max(first, near), RIM),
  ].filter((s, i) => !i || (s.right > s.left && s.top > s.low))
}

/** How far beside the free place a point is, from the middle of the picture in halves of its height; less than nothing in it. */
function beside(f: Free, x: number, y: number): number {
  const a = Math.abs(x - f.x) - f.w + f.round, b = Math.abs(y - f.y) - f.h + f.round
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - f.round
}
/** How much of what was left out is there at it, `high` up in the world: nothing in the free place, 1 outside of its rim and on his floor. The same is in `THINS`. */
export const thins = (f: Free, x: number, y: number, high = Infinity): number => Math.max(mix(smooth(beside(f, x, y) / f.wide), 1, f.shown), smooth((WHOLE.none - high + f.floor) / (WHOLE.none - WHOLE.to)))
/** Tells a program of the free places of a layer and of those over it, two at the most, in a picture of w by h points. */
export function tells(gl: GL, p: Pass, layer: readonly Strip[], { at, right, up, ahead, high }: View, w: number, h: number): void {
  gl.uniform4fv(p.at('frees'), layer.flatMap(({ free: f, near }) => [f!.x, f!.y, f!.w, f!.h, f!.round, f!.wide, f!.shown, 0, near, f!.comes, 0, 0]))
  gl.uniform3f(p.at('across'), 2 / h, w / h, layer.length)
  gl.uniform4f(p.at('over'), right[1] * high, up[1] * high, ahead[1], Math.max(layer[0]!.free!.floor - at[1], -1e6))
}
/** What is lower than that is no glass, but the floor: it is drawn with the scene (paint.ts), under him, the water and the dust he throws up. */
export const FLOOR = WHOLE.to
/** The same for a program. `far`: how far off that is along the way one looks; `his`: 1 where one sees him, and there nothing comes up before him. */
export const THINS = `
uniform vec4 frees[6]; // three for each (strip.ts, tells): its middle and half its size; how round, how wide its rim is, how much is there in its middle; where things begin in it, and over how much before that they come up
uniform vec3 across;   // from a point to halves of the picture's height, how much wider than high it is, and how many of them there are
uniform vec4 over;     // from there to how far over the eye a line of sight is after a metre; and how far over it his floor is
/** How high a point lies over his floor. */
float over_(float far){ return far*dot(vec3(gl_FragCoord.xy*across.x-vec2(across.y,1.),1.),over.xyz)-over.w; }
float thins(float far, float his){
  float all=1.;
  vec2 p=gl_FragCoord.xy*across.x-vec2(across.y,1.);
  for(int i=0;i<2;i++) if(float(i)<across.z){
    vec4 f=frees[i*3], g=frees[i*3+1], n=frees[i*3+2];
    vec2 q=abs(p-f.xy)-f.zw+g.x;
    float u=smoothstep(0.,1.,(length(max(q,0.))+min(max(q.x,q.y),0.)-g.x)/g.y);
    all=min(all,max(mix(u,1.,g.z),(1.-his)*smoothstep(0.,1.,(far-n.x)/max(n.y,.001)+1.)));
  }
  return max(all,1.-smoothstep(float(${WHOLE.to}),float(${WHOLE.none}),over_(far)));
}`

/** The same for the checks: whether of a point of what is built less than half is there. */
export function madeWay(e: Eye, who: Seen, shape: number): (p: V3) => boolean {
  const all = strips(e, who, shape), ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead), high = Math.tan(e.wide / 2)
  return (p) => {
    const d = sub(p, e.at), far = dot(d, ahead), x = dot(d, right) / far / high, y = dot(d, up) / far / high
    return !!all?.some((s) => far < s.near - (s.free?.comes ?? 0) / 2 && (!s.free || thins(s.free, x, y, p[1]) < 0.5))
  }
}

/** The same picture, in which things begin `near` metres before the lens, and end `until`; drawn with depths between those two each is as far away as ever (eye.ts, NEAR). */
export function begins({ vp }: View, near: number, until = Infinity): { vp: Float32Array; from: number; to: number } {
  const out = new Float32Array(vp), from = 1 - NEAR / near, to = 1 - NEAR / until, k = (2 * (1 - from)) / (to - from) - 1
  for (let c = 2; c < 16; c += 4) out[c] = k * vp[c + 1]!
  out[14] = k * vp[15]! - (2 * NEAR) / (to - from)
  return { vp: out, from, to }
}
