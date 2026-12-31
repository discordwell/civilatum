import { land } from '../../alp/height'
import type { V3 } from '../../types'

// Gnats that dance against the light, each swarm over its own spot, where it is damp and out of the wind: by the trough, over the mill pond, at the pool under the fall, in the shelter of the apple tree and at the edge of the
// wood. They are drawn with the pollen (motes.ts), and only the swarm that is nearest.

const OVER: readonly (readonly [x: number, z: number, high: number])[] = [[-26, 88, 6.5], [206, -66, 7], [180, -224, 8], [-172, 2, 7], [-150, -158, 8]]
export const GNATS = 90
const SWARMS: readonly V3[] = OVER.map(([x, z, high]) => [x, land(x, z) + high, z])
/** The swarm somebody sees best from there, and how much of it. */
export function swarmAt([x, , z]: V3): readonly [number, number, number, number] {
  const [at, far] = SWARMS.map((s) => [s, Math.hypot(s[0] - x, s[2] - z)] as const).reduce((a, b) => (b[1] < a[1] ? b : a))
  return [...at, Math.min(1, Math.max(0, (75 - far) / 25))]
}
/** Where one of them is now, `h` and `k` its own numbers; none where there is no swarm or it is night. */
export const DANCE = `
uniform vec4 swarm;
/** It hangs, darts, and hangs again; and the whole swarm goes up and down like a breath. */
vec3 dance(vec3 h, vec3 k, float t){
  float n=t*(.9+1.1*k.x)+h.x*40., i=floor(n), f=n-i;
  vec3 a=fract(sin(vec3(i*12.99+h.x*91.,i*78.23+h.y*57.,i*37.72+h.z*23.))*43758.5453)-.5, b=fract(sin(vec3((i+1.)*12.99+h.x*91.,(i+1.)*78.23+h.y*57.,(i+1.)*37.72+h.z*23.))*43758.5453)-.5;
  vec3 at=mix(a,b,smoothstep(.55,1.,f))*vec3(3.4,5.6,3.4)*(.45+.55*h);
  return at+vec3(sin(t*7.*k.y+h.y*9.)*.12,sin(t*1.3)*.5+sin(t*9.*k.z)*.16,cos(t*6.*k.x+h.z*7.)*.12);
}
`
