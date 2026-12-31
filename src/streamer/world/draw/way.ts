import { cross, dot, mul, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import type { Shot } from '../types'

// Nothing stands between the eye and him, and nothing that is nearer than he is fills more than a twelfth of the picture: it goes, and always as a whole. Never a hole in it and never dots. Said twice, for
// the two ways in which things are drawn: in GLSL for copies and figures, each by its own box, and in TypeScript for whoever is drawn by hand (land/stage.ts).

/** Of the picture, from where to where something that is nearer than he is goes, and it is no wide step, or he stands there with half of something beside him; and if its edge cuts most of the thing off, for then one sees no more of it than that it is in the way. */
const SHARE = [0.079, 0.083] as const, CUT = [0.023, 0.026] as const
/** What he can steer to counts as beside him from so far on, as a part of the way from the eye to him. */
const LENS = 0.6
/** Metres of half its size from which on it is a house: those stay, and the eye goes round them (ride/sight.ts). */
const HOUSE = 4.5
/** So many times as large it may be in the pause: there nobody rolls on, and a crown is no house. */
const STILL = 3

/** `m` is the middle of the thing, the others half of its sides: how much of it is gone, 0 to 1. `fills`: also when it only fills the picture. Whoever lives does not go for that: the cow at the edge that
 * cannot believe what she sees is why one looks at that picture at all. Needs AIR and `vp`. */
export const WHOLE = `
float whole(vec3 m, vec3 x, vec3 y, vec3 z, bool fills){
  if(heart.w<.5) return 0.;
  vec3 a=heart.xyz-eye, q=m-eye;
  float l=max(length(a),.01), t=dot(q,a)/l;
  vec3 half_=vec3(length(x),length(y),length(z));
  if(t<.3||t-.35*(abs(dot(x,a))+abs(dot(y,a))+abs(dot(z,a)))/l>l-.6||max(half_.x,max(half_.y,half_.z))>${HOUSE.toFixed(1)}*(heart.w>2.5?${STILL.toFixed(1)}:1.)) return 0.;
  // What lies there flat and is no higher than his foot is a floor: somebody may be about to roll over it.
  vec3 tall_=vec3(abs(x.y)+abs(y.y)+abs(z.y),length(x.xz)+length(y.xz)+length(z.xz),0.);
  if(tall_.x<.2*tall_.y&&m.y-tall_.x<foot.y+.4) return 0.;
  vec3 right=normalize(vec3(-a.z,1e-5,a.x)), up=cross(right,a/l), off=q-a*(t/l);
  float wide=abs(dot(x,right))+abs(dot(y,right))+abs(dot(z,right)), high=abs(dot(x,up))+abs(dot(y,up))+abs(dot(z,up)), near_=t/l;
  // He and his wheel are there: half a metre to each side of his middle, and two up and down. What is no larger than a crumb hides nothing.
  float hides_=smoothstep(.2,.32,max(wide,high))*(1.-smoothstep(0.,.12,abs(dot(off,right))-.8*wide-.62*near_))*(1.-smoothstep(0.,.12,abs(dot(off,up))-.8*high-2.*near_));
  if(!fills) return hides_;
  vec4 c=vp*vec4(m,1.);
  vec2 big=vec2(wide*length(vec3(vp[0][0],vp[1][0],vp[2][0])),high*length(vec3(vp[0][1],vp[1][1],vp[2][1])))/max(c.w,.3), at=c.xy/max(c.w,.3);
  vec2 there=max(min(at+big,1.)-max(at-big,-1.),0.)*.5;
  float share=there.x*there.y, cut_=smoothstep(.1,.22,1.-share/max(big.x*big.y,1e-4))*(1.-smoothstep(.75,.9,near_));
  return max(hides_,smoothstep(mix(${SHARE[0].toFixed(3)},${CUT[0].toFixed(3)},cut_),mix(${SHARE[1].toFixed(3)},${CUT[1].toFixed(3)},cut_),share));
}`

/** Whoever is out of his way in this picture and was drawn by hand: his light is not there either (cones.ts). Written by land/stage.ts. */
export const outOfTheWay = new Set<string>()

/** The same for a box that lies along the axes of the map. `him`: the middle of him, two metres over his foot. */
export function whole(low: V3, high: V3, him: V3, shot: Shot, fills = true): number {
  const m: V3 = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], half: V3 = [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, (high[2] - low[2]) / 2]
  if (Math.max(...half) > HOUSE * (shot.still ? STILL : 1) || (half[1] < 0.2 * (half[0] + half[2]) && low[1] < him[1] - 1.5)) return 0
  const a = sub(him, shot.at), l = Math.hypot(...a) || 0.01, way = mul(a, 1 / l), q = sub(m, shot.at), t = dot(q, way)
  if (t < 0.3 || t - 0.35 * (Math.abs(way[0]) * half[0] + Math.abs(way[1]) * half[1] + Math.abs(way[2]) * half[2]) > l - 0.6) return 0
  const right = unit([-a[2], 1e-5, a[0]]), up = cross(right, way), off = sub(q, mul(way, t)), near = t / l
  const along = (d: V3): number => Math.abs(d[0]) * half[0] + Math.abs(d[1]) * half[1] + Math.abs(d[2]) * half[2], [w, h] = [along(right), along(up)]
  if (Math.max(w, h) > 0.25 && Math.abs(dot(off, right)) < 0.8 * w + 0.68 * near && Math.abs(dot(off, up)) < 0.8 * h + 2.06 * near) return 1
  // Beside him it stays, however large; but not right before the lens: there a balloon had taken an eighth of the picture.
  const p = fills || near < LENS ? shot.see(m) : null
  if (!p) return 0
  const px = shot.h / (2 * Math.tan(shot.wide / 2) * Math.max(p.far, 0.3)), there = (at: number, by: number, all: number): number => Math.max(0, Math.min(at + by, all) - Math.max(at - by, 0)) / all
  const share = there(p.x, w * px, shot.w) * there(p.y, h * px, shot.h), all = (4 * w * px * h * px) / (shot.w * shot.h)
  return share > (share < 0.84 * all && near < 0.82 ? CUT : SHARE)[1] ? 1 : 0
}
