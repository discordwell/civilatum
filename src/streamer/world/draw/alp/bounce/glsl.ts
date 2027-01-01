// How a shader asks what comes back at a point (rust/src/points.rs): one picture in three dimensions, first its index, then the bricks. Four reads for a point.
import type { Room } from '../../../rust/jobs'
import type { RGB } from '../../../types'

/** The pasture with its cliffs, the needle and the wall, and as high as the ridge of the hut: what lies outside of it is sky. */
export const ROOM: Room = { low: [-356, 0, -372], n: [188, 31, 156] }
/** Points on a side of a brick, and the brightest that can be said (points.rs: ACROSS, MOST). */
export const ACROSS = 5, MOST = 3
/** The picture: bricks lie eight in a row (six ways of five points each), fifty rows to a layer of five; before them the index, a texel for each square of the room, line after line. */
export const WIDE = 8 * 6 * ACROSS, HIGH = 50 * ACROSS, LAYER = 400
export const SQUARES = ROOM.n[0] * ROOM.n[1] * ROOM.n[2], INDEX = Math.ceil(SQUARES / (WIDE * HIGH))
/** Forty megabytes of it, and no more. */
export const LAYERS = Math.floor((40e6 / (WIDE * HIGH * 4) - INDEX) / ACROSS), DEEP = INDEX + LAYERS * ACROSS

/** How bright a light is for all that comes back of it: so much of the sky's and so much of the sun's. What lies on the card is divided by that, and as bright as the light that is now: so while one brick after the other gets another hour nobody sees
 * which has it already. */
const SKY = 1, SUN = 0.35, RED = 0.25, GREEN = 0.65, BLUE = 0.1
export const brightness = (glow: RGB, shade: RGB): number => bright(glow) * SUN + bright(shade) * SKY || 1
const bright = ([r, g, b]: RGB): number => r * RED + g * GREEN + b * BLUE
/** What part of the light in the open there is where so much comes back and so much of the sky is seen: as the shader has it (`has`). */
export const partOf = ([back, sky]: readonly [number, number], glow: RGB, shade: RGB): number => (back * brightness(glow, shade) + sky * bright(shade)) / (OPEN.shade * bright(shade) + OPEN.glow * bright(glow) || 1)
const OPEN = { shade: 0.85, glow: 0.07 }

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : `${n}`)
/** It asks for the block Alp before it: alpBack.x is how much of it there is, 0 to 1. */
export const BOUNCED = `
uniform highp sampler3D bounced;
/**
 * What comes back at a point to whoever looks along n (rgb), and how much of the sky it has (a, as \`dome\` counts it); a is less than nothing where nobody has worked it out yet. It is asked a little before the thing, or a wall
 * would ask behind itself. Each point answers for six ways, and the three that n looks to are asked.
 */
vec4 bounced_(vec3 p, vec3 n){
  vec3 q=(p+n*.7-vec3(${ROOM.low.map(f).join()}))*.25;
  ivec3 c=ivec3(floor(q));
  if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,ivec3(${ROOM.n.join()})))) return vec4(0.,0.,0.,-1.);
  int i=(c.y*${ROOM.n[2]}+c.z)*${ROOM.n[0]}+c.x;
  ivec4 b=ivec4(texelFetch(bounced,ivec3(i%${WIDE},i/${WIDE}%${HIGH},i/${WIDE * HIGH}),0)*255.+.5);
  if(b.a==0) return vec4(0.,0.,0.,-1.);
  // So many squares it is wide; how far before the thing one asks goes by how far apart its points are.
  float wide=b.b==3?16.:float(1<<b.b);
  q+=n*(min(.3+.4*wide,2.3)-.7)*.25;
  vec3 at=clamp(q/wide-floor(vec3(c)/wide),0.,1.)*${f(ACROSS - 1)}+.5;
  int k=b.r+b.g*256;
  at+=vec3(k%8*${6 * ACROSS},k/8%50*${ACROSS},${INDEX}+k/${LAYER}*${ACROSS});
  const vec3 ONE=1./vec3(${f(WIDE)},${f(HIGH)},${f(DEEP)});
  vec3 m=n*n, s=step(n,vec3(0.))*${f(ACROSS)};
  m/=max(m.x+m.y+m.z,1e-4);
  vec4 r=textureLod(bounced,vec3(at.x+s.x,at.yz)*ONE,0.)*m.x+textureLod(bounced,vec3(at.x+${f(2 * ACROSS)}+s.y,at.yz)*ONE,0.)*m.y+textureLod(bounced,vec3(at.x+${f(4 * ACROSS)}+s.z,at.yz)*ONE,0.)*m.z;
  r=vec4(r.rgb*r.rgb*r.rgb*${f(MOST)}*(bright(shade)*${f(SKY)}+bright(glow)*sunny_(p)*${f(SUN)}),r.a*r.a);
  // (Where a cloud has the sun just now nothing comes back of it either: \`sunny_\`, alp/block.ts.)
  // As it is in nature. And then as eyes have it, that get used to the dark: measured by what there is in the open the less there is of it the more it is lifted, and nowhere is it black (index.ts, STRONG). alpBack.z is how far the lens is open.
  vec3 back_=r.rgb, sky_=shade*r.a;
  float open_=${f(OPEN.shade)}*bright(shade)+${f(OPEN.glow)}*bright(glow), has=bright(back_+sky_)/open_+alpBack.w, lift=max(pow(has,-alpBack.y),1.)*alpBack.z;
  return vec4((back_+(glow*.1+shade*.8)*vec3(1.,.87,.72)*alpBack.w)*lift,r.a*lift/(.68+.32*n.y));
}
`
