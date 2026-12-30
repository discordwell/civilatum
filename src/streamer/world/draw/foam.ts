// What he leaves on the water: the ring that runs away from where he went in, and behind him, as long as he swims, two arms of foam that open and between them the water he has
// churned. It is foam like the sea's own (waves.ts), torn by the same lace, and lies in the water: nothing is laid on it.
import { fxOf } from '../fx/memory'
import { clamp } from '../../roll/math'
import type { State } from '../types'
import type { GL, Pass } from './gpu'

/** Points of his way it knows, the newest first; rings at once; and seconds either is there. */
const POINTS = 14, RINGS = 3, LASTS = 2.6, RUNS = 1.15
/** So many metres round him there is any of it. */
const FAR = 34

export const FOAM = `
uniform vec4 wake[${POINTS}];  // where he was: x and z, seconds ago, how hard he went there (0: he has not come from there)
uniform vec4 rings[${RINGS}];  // where he went in: x and z, how far it has run, how much is left of it
uniform float foams;           // 1 if there is any of it
/** How white the water is at a point because of him; lace: 0 to 1, how torn it is there. */
float foamed(vec2 p, float lace){
  float most=0.;
  for(int i=0;i<${RINGS};i++){
    vec4 r=rings[i];
    if(r.w<=0.) continue;
    float d=length(p-r.xy), wide=.3+.13*r.z;
    // A broad one that runs, a thinner one after it, and in the middle what is still boiling.
    float k=max(1.-smoothstep(.1,1.,abs(d-r.z)/wide),.7*(1.-smoothstep(.1,1.,abs(d-r.z*.6)/(wide*.7))));
    most=max(most,max(k,.9*(1.-smoothstep(.2,1.,d/(.5*r.z+.5)))*r.w)*r.w);
  }
  for(int i=0;i<${POINTS - 1};i++){
    vec4 a=wake[i], b=wake[i+1];
    if(b.z>${LASTS}||a.w<=0.||b.w<=0.) continue;
    vec2 along=b.xy-a.xy, to=p-a.xy;
    float t=clamp(dot(to,along)/max(dot(along,along),1e-4),0.,1.), d=length(to-along*t), old=mix(a.z,b.z,t), much=mix(a.w,b.w,t);
    float open=.55+(1.1+1.1*much)*old, left=1.-old/${LASTS};
    float arm=1.-smoothstep(.15,1.,abs(d-open)/(.2+.24*old));
    float churned=(1.-smoothstep(.35,1.,d/open))*exp(-old*1.7);
    most=max(most,max(arm*(.82*left+.1),churned*.95)*min(much,1.));
  }
  return smoothstep(.34,.6,most*.85+(lace-.5)*1.1)*smoothstep(.04,.3,most);
}`

/** Tells the water of it. */
export function foams(gl: GL, p: Pass, s: State): void {
  const fx = fxOf(s), now = s.tick
  const wake = new Float32Array(POINTS * 4), rings = new Float32Array(RINGS * 4)
  let any = 0
  const way = fx?.wake ?? []
  for (let i = 0; i < POINTS; i++) {
    const q = way[way.length - 1 - i]
    if (!q) break
    wake.set([q.at[0], q.at[2], (now - q.tick) / 60, q.much], i * 4)
    if (q.much > 0 && now - q.tick < LASTS * 60) any = 1
  }
  let n = 0
  for (let i = s.moments.length - 1; i >= 0 && n < RINGS; i--) {
    const m = s.moments[i]!, u = (now - m.tick) / 60 / RUNS
    if (m.kind !== 'splash' || m.what || u > 1 || u < 0) continue
    const big = 0.45 + 0.75 * clamp(m.power)
    rings.set([m.at[0], m.at[2], 0.7 + 4.9 * big * Math.sqrt(u), (1 - u) * Math.min(1, 0.5 + big * 0.6)], n++ * 4)
    any = 1
  }
  gl.uniform1f(p.at('foams'), any)
  if (!any) return
  gl.uniform4fv(p.at('wake[0]'), wake)
  gl.uniform4fv(p.at('rings[0]'), rings)
}
export const FOAMS_WITHIN = FAR
