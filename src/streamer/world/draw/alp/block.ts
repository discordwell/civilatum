// The numbers of the alp's own air, for every shader of the style `alp`: its sky as a table of fifteen colours, the light on its peaks and on the sea of clouds, and where that has drifted to.
import { standsOn, widthOf } from '../../hero/rolls'
import type { Lamp, RGB, State, V3 } from '../../types'
import { edge } from '../../alp/height'
import { airAt, nightAt, SUNS, sunsAt, type AlpAir } from '../../alp/hours'
import { EDGE, fair, gone, nearSun, passing, planeOf } from '../../alp/passes'
import { eagleAt } from '../../alp/places/rocks/eagle'
import { floats, type GL } from '../gpu'
import { clamp } from '../../land/noise'
import type { Skinned } from '../skin'
import { LAMP_BLOCK, LAMP_FLOATS, LAMPS, lampsInto } from './lamps'
import { OWN, OWN_BLOCK, OWN_FLOATS, ownInto, ownLight } from './own'
import { skyAt } from './scatter'

/** Where the block is bound: `Air` is 0, `Cuts` 1 (gpu.ts). */
export const SLOT = 2
/** The clouds: their middle, how far they go up and down from it, metres after which they begin again, and how fast they drift. */
export const SEA = { level: -17, swing: 21, tile: 2400, wind: [1.5, 0.55] } as const
/** Kilometres a second that the shades of the clouds go over the far slopes, x and z. */
const WANDER = [0.064, -0.09] as const
/** Points of the table: in each of three directions (away from the sun, across, towards it) five heights, the sine of which grows with the square. */
const HEIGHTS = 5

export const ALP = `
layout(std140) uniform Alp {
  vec4 alpSkies[${HEIGHTS * 3}]; // away from the sun, across, towards it; from the horizon up
  vec4 alpFlare;     // the light round the sun; how strong
  vec4 alpPeak;   // the sun on the peaks; tangent of the height below which they lie in the shadow of the earth
  vec4 alpPeakSky;   // the sky on them; how much of the far is lost in the air
  vec4 alpCrest;     // the sun on the clouds; how much cirrus there is
  vec4 alpHollow;    // the sky on them; how many stars
  vec4 alpDeep;      // what is left of it down in them; how much mist lies in the hollows of the pasture
  vec4 alpSuns;      // how much there is of each of the four baked suns
  vec4 alpTo;        // towards what lights the peaks: a little more from the side than the sun one sees
  vec4 alpRim[12];   // how far out the edge of the pasture is, every seven degrees and a half from the east over the south
  vec4 alpSize;      // one over the width and the height of the picture that is drawn; half as wide as his cheese stands there
  vec4 alpDrift;     // how far the clouds have gone, x and z; how much comes up over the edge; 1 if there is a picture of the sea for this eye
  vec4 alpFront;     // the edge of the shade that runs over the land, as a plane: so many metres it is past a point (alp/passes.ts)
  vec4 alpCool;      // what goes before the sun: how much of it that takes, 0: nothing does; metres from its front to its end; where its edge bulges; how much of the sun is gone where the eye is
  vec4 alpHeap;      // the sun on the clouds that stand over the peaks; how much of the glow round the sun turns to rose
  vec4 alpWander;    // the shades of all the other clouds, far off: how far they have gone, in kilometres, x and z; how much of them there is; how near the cloud is to the sun, 1: before it
  vec4 alpBack;      // how much there is of the light that comes back from everything (bounce/), 0 to 1: until then it is guessed; and how strong it is (bounce/index.ts, STRONG)
  vec4 alpStands;    // the spot on which his cheese stands: where, x and z; how long it is along his way; 1: it stands there (hero/rolls.ts)
  vec4 alpEagle;     // where the shadow of the eagle is, x and z; which way it flies, as long as its wings are open; 0: nowhere (alp/places/rocks/eagle.ts)
  ${LAMP_BLOCK}${OWN_BLOCK}
};
/** How much of a night it is by the moon: 0 until the red has gone (nightAt in alp/hours.ts). Whatever a program does for the night hangs on it. */
#define moonlight alpNight.x
/** And how much of the dusk, from the last five degrees of the sun until the moon is up: then a green thing has no light of its own any more. */
#define afterglow (smoothstep(.02,.12,discNight.w)*(1.-moonlight))
${LAMPS}${OWN}const vec4 ALP_SEA=vec4(${SEA.level}.,${SEA.swing}.,1./${SEA.tile}.,0.);
/** How far inland a point is, and below nothing how far out over the clouds: near enough for a mist. */
float alpEdge(vec2 p, out float along){
  float a=atan(p.y,p.x)*${(48 / (2 * Math.PI)).toFixed(5)}+48.;
  int i=int(a); float f=a-float(i); i=i%48; int j=(i+1)%48;
  along=a*5.5;
  return mix(alpRim[i>>2][i&3],alpRim[j>>2][j&3],f*f*(3.-2.*f))-length(p);
}
/** Now and then a tongue of cloud comes up over the edge, here and there, licks at the turf and goes again: 0 to 1. */
float alpTongue(float along){
  float t=alpDrift.x*.02, a=sin(along*.071+t*1.7+2.1*sin(along*.029-t*.8)), b=sin(along*.19-t*2.6+1.7*sin(along*.043+t));
  return smoothstep(.42,1.3,a+.45*b)*alpDrift.z;
}
/** And how much of it there is so far from the edge. */
float alpWisp(float e, float along){ return alpTongue(along)*exp(-(e+6.)*(e+6.)/(e<-6.?380.:420.)); }
/** How much of the sun the eagle leaves: nobody ever sees more of it than this. Two wings that bend back to their tips, and a body; soft at the edge by a metre, so high it flies. (Only sunbeam asks, once: written out wherever
 * \`sunny_\` is asked it would have made one program a fifth longer.) */
float eagled_(vec2 p){
  vec2 d=p-alpEagle.xy;
  float w=dot(alpEagle.zw,alpEagle.zw);
  if(w*400.<=dot(d,d)) return 1.;
  float a=dot(d,alpEagle.zw)/w, s=abs(d.x*alpEagle.w-d.y*alpEagle.z)/w;
  return 1.-.88*smoothstep(-.7,.9,max(min(3.6+s*(.34-.029*s)-a,a+3.4-.17*s),1.4-1.4*length(vec2(.15*a+.1,.6*s))));
}
/** How much of the sun is left at a point while a cloud goes by: 1, all of it. Before its edge runs a thin veil, and the edge bulges as the cloud does (alp/passes.ts). */
float sunny_(vec3 p){
  if(alpCool.x<=0.) return 1.;
  float q=dot(p,alpFront.xyz)+alpFront.w;
  // Most of the time it is far away, and nobody pays for more than this.
  if(min(q,alpCool.y-q)<-${EDGE.veil + 24}.) return 1.;
  float c=p.x*alpFront.z-p.z*alpFront.x;
  q+=15.*sin(c*.019+alpCool.z)+8.*sin(c*.047+alpCool.z*2.3);
  float r=alpCool.y-q;
  return 1.-alpCool.x*mix(smoothstep(-${EDGE.soft}.,${EDGE.soft}.,q)*smoothstep(-${EDGE.soft}.,${EDGE.soft}.,r),smoothstep(-${EDGE.veil}.,${EDGE.soft}.,q)*smoothstep(-${EDGE.veil}.,${EDGE.soft}.,r),${EDGE.thin});
}
/** The sky of the alp without anything in it. */
vec3 alpSky(vec3 d){
  float up=clamp(d.y,0.,1.), u=sqrt(up)*${HEIGHTS - 1}., i=min(floor(u),${HEIGHTS - 2}.), f=u-i;
  vec2 ahead=discNight.xz/max(length(discNight.xz),1e-4);
  float c=dot(d.xz,ahead)/max(length(d.xz),1e-3)*(1.-up*up);
  int k=int(i);
  // Through its points without a corner (Catmull and Rom).
  vec4 w=vec4(f*(-.5+f*(1.-.5*f)),1.+f*f*(-2.5+1.5*f),f*(.5+f*(2.-1.5*f)),f*f*(-.5+.5*f));
  ivec4 at=clamp(ivec4(k-1,k,k+1,k+2),0,${HEIGHTS - 1});
  mat3 p;
  for(int j=0;j<3;j++){ int o=j*${HEIGHTS}; p[j]=alpSkies[o+at.x].rgb*w.x+alpSkies[o+at.y].rgb*w.y+alpSkies[o+at.z].rgb*w.z+alpSkies[o+at.w].rgb*w.w; }
  vec3 sky=max(p[1]+c*.5*(p[2]-p[0])+c*c*(.5*(p[2]+p[0])-p[1]),0.);
  // The dust throws the light forward: a wide glow, a narrow one, and least of both high up.
  float s=max(dot(d,discNight.xyz),-1.), near_=1.-s;
  float wide=.0085/(.034+near_*(1.+6.*near_))+.0016/(.0065+near_)+.0006/(.0009+near_);
  // Farther round it the gold turns to rose before the blue has it.
  float rose=exp(-near_*3.4)*(1.-exp(-near_*16.));
  // Behind a cloud only the widest of it is left.
  return sky+alpFlare.rgb*alpFlare.w*(1.-.66*alpCool.w)*(wide+rose*mix(vec3(.05,.08,.1),vec3(.15,.082,.15),alpHeap.w))*(.3+.7*exp(-up*2.6));
}
/** What lies at the foot of the peaks and at the end of the clouds, where nobody can tell the one from the other. */
vec3 alpFoot(vec3 d){
  float s=max(dot(d,discNight.xyz),0.);
  return mix(alpHollow.rgb*.95+alpCrest.rgb*.27,alpSky(normalize(vec3(d.x,.02,d.z))),.1+.6*s*s*s);
}
`
const RIMS = 48, NOWHERE = [0, 0, 1, 0] as const
/** Where the lamps begin: behind everything else. */
const LIT = (HEIGHTS * 3 + 17 + RIMS / 4) * 4
export const FLOATS = LIT + LAMP_FLOATS + OWN_FLOATS

/** So much brighter than one scattering makes it, from the horizon up: between the gold and the blue it has to be pale, or the two of them make a brown. */
const LIFT = [1, 1.25, 1.8, 2.4, 2.6] as const
/** When it has just gone the earth throws its own shadow on the air opposite, a blue band under the rose. */
const EARTH: RGB = [0.42, 0.58, 1.02]
/** The table for one hour. */
export function table({ airy, bright, tint, full, belt }: Pick<AlpAir, 'airy' | 'bright' | 'tint' | 'full' | 'belt'>): RGB[] {
  const h = (airy * Math.PI) / 180, sun: V3 = [Math.cos(h), Math.sin(h), 0], out: RGB[] = []
  for (const c of [-1, 0, 1]) for (let i = 0; i < HEIGHTS; i++) {
    const y = Math.max((i / (HEIGHTS - 1)) ** 2, 0.004), flat = Math.sqrt(Math.max(1 - y * y, 0)), s = skyAt([flat * c, y, flat * Math.sqrt(1 - c * c)], sun)
    // The colours of it are fuller on a film than they are.
    // What somebody has put into it is at the horizon; opposite the sun, a hand higher, it is rose, as long as that is low: by day all of the north had been violet.
    // And then it is pale for a hand over the clouds, as air is that one looks through for a hundred miles.
    const low = 1 - i / (HEIGHTS - 1), day = clamp((airy - 12) / 18), much = c < 0 ? 1 - day : 0, rose = [1 + 0.16 * much, 1 - 0.07 * much, 1 + 0.08 * much]
    const c3 = [0, 1, 2].map((k) => s[k as 0] * bright * LIFT[i]! * tint[k as 0] ** low * (i === 1 || i === 2 ? rose[k]! : 1) * (i || c > 0 ? 1 : 1 + (EARTH[k]! - 1) * belt)), grey = c3[0]! * 0.25 + c3[1]! * 0.65 + c3[2]! * 0.1, pale = 1 + day * low * (i ? 0.45 : 0)
    out.push(c3.map((v) => Math.max(0, (grey + (v - grey) * full * (1 - 0.34 * day * low)) * pale)) as unknown as RGB)
  }
  return out
}

/** Where the card cannot draw the clouds (heaps.ts) none goes before the sun either. */
const NONE = { ...passing(0, 0), there: 0, deep: 0 }
export function alpAir(gl: GL) {
  const can = floats(gl), buffer = gl.createBuffer(), d = new Float32Array(FLOATS)
  gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
  gl.bufferData(gl.UNIFORM_BUFFER, d.byteLength, gl.DYNAMIC_DRAW)
  // Seen from the middle: the point where the ground has gone, along each of so many ways.
  for (let i = 0; i < RIMS; i++) {
    const a = (i / RIMS) * 2 * Math.PI
    d[(HEIGHTS * 3 + 8) * 4 + i] = edge(Math.cos(a) * 200, Math.sin(a) * 200) + 200
  }
  const o = HEIGHTS * 3
  let was = NaN
  return {
    /** The light that comes back: how much of it there is, and how strong it is (bounce/index.ts). */
    back(much: number, strong: V3): void { d.set([much, ...strong], (o + 14 + RIMS / 4) * 4) },
    /** Where his cheese stands, and how wide; and where the shadow of the eagle is. */
    stands(s: State): void {
      const first = (o + 15 + RIMS / 4) * 4, r = s.ride, on = r.kind === 'wheel' && !r.air && !s.fall
      const spot = on ? standsOn(s, r) : null
      d.set(spot ? [spot.at[0], spot.at[2], spot.long, 1] : NOWHERE, first)
      d[(o + 8 + RIMS / 4) * 4 + 2] = on ? widthOf(r) : 1
      d.set(eagleAt(s) ?? [0, 0, 0, 0], first + 4)
    },
    /** The flames that are near him, and who stands before them; and the glow-worm that shines on something (lamps.ts). */
    lamps(at: number, lamps: readonly Lamp[], skins: readonly Skinned[], others: readonly (readonly [V3, number])[], worm: { at: V3; much: number } | null = null): void { lampsInto(d, LIT, lamps, skins, others, nightAt(at), worm); },
    /** The light that is meant for him, from the last of the sun on (own.ts). */
    own(at: number, eye: V3, him: V3, lamps: readonly Lamp[]): void { ownInto(d, LIT + LAMP_FLOATS, ownLight(at, eye, him, lamps)) },
    /** `at`: the hour. `seconds`: how long the clouds have drifted. `eye`: where from. `seen`: 1 if the sea has been drawn for the eye that looks now; `size`: one over the width and the height of its picture. */
    set(at: number, seconds: number, eye: V3, seen: number, size: readonly [number, number] = [0, 0]): void {
      const put = (i: number, v: RGB | readonly number[], last: number): void => { d.set(v, i * 4); d[i * 4 + 3] = last }
      if (at !== was) {
        const a = airAt(at)
        table(a).forEach((c, i) => put(i, c, 0))
        put(o, a.flare, a.glare)
        put(o + 1, a.peak, a.dusk)
        put(o + 2, a.peakSky, a.haze)
        put(o + 3, a.crest, a.cirrus)
        put(o + 4, a.hollow, a.stars)
        put(o + 5, a.deep, a.mist)
        const much = sunsAt(at), to = SUNS.reduce((sum, s, i) => sum.map((v, k) => v + s[k as 0] * much[i as 0]) as unknown as V3, [0, 0, 0] as V3), l = Math.hypot(...to) || 1
        d.set(much, (o + 6) * 4)
        put(o + 7, [to[0] / l, to[1] / l, to[2] / l], 0)
        d[(o + 9 + RIMS / 4) * 4 + 2] = a.wisps
        was = at
      }
      d.set(size, (o + 8 + RIMS / 4) * 4)
      d[(o + 9 + RIMS / 4) * 4] = (seconds * SEA.wind[0]) % (SEA.tile * 8)
      d[(o + 9 + RIMS / 4) * 4 + 1] = (seconds * SEA.wind[1]) % (SEA.tile * 8)
      d[(o + 9 + RIMS / 4) * 4 + 3] = seen
      const pass = can ? passing(at, seconds) : NONE, last = o + 10 + RIMS / 4
      d.set(planeOf(pass), last * 4)
      put(last + 1, [pass.deep, pass.long, pass.seed], gone(pass, eye))
      const { heap, rose } = airAt(at)
      put(last + 2, heap, rose)
      put(last + 3, [seconds * WANDER[0], seconds * WANDER[1], can ? fair(at) : 0], nearSun(pass, eye))
      gl.bindBufferBase(gl.UNIFORM_BUFFER, SLOT, buffer)
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d)
    },
    dispose: () => gl.deleteBuffer(buffer),
  }
}
