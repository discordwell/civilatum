// The numbers of the alp's own air, for every shader of the style `alp`: its sky as a table of fifteen colours, the light on its peaks and on the sea of clouds, and where that has drifted to.
import type { RGB, V3 } from '../../types'
import { airAt, sunsAt, type AlpAir } from '../../alp/hours'
import type { GL } from '../gpu'
import { skyAt } from './scatter'

/** Where the block is bound: `Air` is 0, `Cuts` 1 (gpu.ts). */
export const SLOT = 2
/** The clouds: their middle, how far they go up and down from it, metres after which they begin again, and how fast they drift. */
export const SEA = { level: -17, swing: 21, tile: 2400, wind: [1.5, 0.55] } as const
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
  vec4 alpDrift;     // how far the clouds have gone, x and z; how much comes up over the edge; 1 if there is a picture of the sea for this eye
};
const vec4 ALP_SEA=vec4(${SEA.level}.,${SEA.swing}.,1./${SEA.tile}.,0.);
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
  float wide=.0115/(.04+near_)+.0019/(.0065+near_)+.00072/(.0009+near_);
  return sky+alpFlare.rgb*alpFlare.w*wide*(.3+.7*exp(-up*3.2));
}
`
const FLOATS = (HEIGHTS * 3 + 8) * 4

/** The table for one hour. */
export function table({ airy, bright, tint, full }: Pick<AlpAir, 'airy' | 'bright' | 'tint' | 'full'>): RGB[] {
  const h = (airy * Math.PI) / 180, sun: V3 = [Math.cos(h), Math.sin(h), 0], out: RGB[] = []
  for (const c of [-1, 0, 1]) for (let i = 0; i < HEIGHTS; i++) {
    const y = Math.max((i / (HEIGHTS - 1)) ** 2, 0.004), flat = Math.sqrt(Math.max(1 - y * y, 0)), s = skyAt([flat * c, y, flat * Math.sqrt(1 - c * c)], sun)
    // The colours of it are fuller on a film than they are.
    const c3 = [0, 1, 2].map((k) => s[k as 0] * bright * tint[k as 0]), grey = c3[0]! * 0.25 + c3[1]! * 0.65 + c3[2]! * 0.1
    out.push(c3.map((v) => Math.max(0, grey + (v - grey) * full)) as unknown as RGB)
  }
  return out
}

export function alpAir(gl: GL) {
  const buffer = gl.createBuffer(), d = new Float32Array(FLOATS)
  gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
  gl.bufferData(gl.UNIFORM_BUFFER, d.byteLength, gl.DYNAMIC_DRAW)
  let was = NaN
  return {
    /** `at`: the hour. `seconds`: how long the clouds have drifted. `seen`: 1 if the sea has been drawn for the eye that looks now. */
    set(at: number, seconds: number, seen: number): void {
      const put = (i: number, v: RGB | readonly number[], last: number): void => { d.set(v, i * 4); d[i * 4 + 3] = last }
      const o = HEIGHTS * 3
      if (at !== was) {
        const a = airAt(at)
        table(a).forEach((c, i) => put(i, c, 0))
        put(o, a.flare, a.glare)
        put(o + 1, a.peak, a.dusk)
        put(o + 2, a.peakSky, a.haze)
        put(o + 3, a.crest, a.cirrus)
        put(o + 4, a.hollow, a.stars)
        put(o + 5, a.deep, a.mist)
        d.set(sunsAt(at), (o + 6) * 4)
        d[(o + 7) * 4 + 2] = a.wisps
        was = at
      }
      d[(o + 7) * 4] = (seconds * SEA.wind[0]) % (SEA.tile * 8)
      d[(o + 7) * 4 + 1] = (seconds * SEA.wind[1]) % (SEA.tile * 8)
      d[(o + 7) * 4 + 3] = seen
      gl.bindBufferBase(gl.UNIFORM_BUFFER, SLOT, buffer)
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d)
    },
    dispose: () => gl.deleteBuffer(buffer),
  }
}
