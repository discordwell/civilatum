// Light that falls from above in a cone. What can be picked up hangs in a small warm one, and the masts of the stunt lot lay three wide white ones on the floor. It is light and no paint: it lies on
// the ground, on the grass, on the thing itself and on him when he goes through it. What one sees of it in the air is laid over the picture with the other soft things (puffs.ts).
import { smooth } from '../../deadwatch/ending/mesh'
import type { Cone, State, World } from '../types'
import { outOfTheWay } from './way'

/** So many at once, the nearest to him; and metres from him at which they begin to pale, and at which they are gone. */
export const MOST_CONES = 6
const PALES = 70, GONE = 95

const none: readonly Cone[] = []
export type Wick = NonNullable<Cone['wick']>
const dark: readonly Wick[] = []
let last: { s: State; tick: number; all: readonly Cone[]; wicks: readonly Wick[] } | null = null

/** Those round him now, the nearest first. */
export function conesOf(w: World, s: State): readonly Cone[] {
  if (last?.s === s && last.tick === s.tick) return last.all
  const [x, , z] = s.fall?.him.at ?? s.ride.at, near: [number, Cone][] = []
  const night = candlelight(s.night ?? 0)
  let wicks: [number, Wick][] | undefined
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (!a.lights || me === undefined || outOfTheWay.has(a.id)) continue
    for (const c of a.lights(me, s)) {
      const far = Math.max(0, Math.hypot(c.at[0] - x, c.at[2] - z) - c.r)
      if (far >= GONE) continue
      if (night && c.wick) {
        const [wx, wy, wz, strength] = c.wick
        const distance = Math.hypot(wx - x, wz - z)
        wicks ??= []
        wicks.push([distance, [wx, wy, wz, strength * night * (1 - smooth((distance - PALES) / (GONE - PALES)))]])
        if (night === 1) continue
        const k = 1 - night
        near.push([far, { ...c, hue: [c.hue[0] * k, c.hue[1] * k, c.hue[2] * k], air: c.air * k }])
      } else near.push([far, c])
    }
  }
  const all = near.length ? near.sort((a, b) => a[0] - b[0]).slice(0, MOST_CONES).map(([far, c]): Cone => {
    const k = Math.min(1, (GONE - far) / (GONE - PALES))
    return k === 1 ? c : { ...c, hue: [c.hue[0] * k, c.hue[1] * k, c.hue[2] * k], air: c.air * k }
  }) : none
  const closest = wicks?.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, c]) => c)
  last = { s, tick: s.tick, all, wicks: closest ?? dark }
  return all
}

export const candlelight = (night: number): number => smooth((night - 0.12) / 0.28)
export function candlesOf(w: World, s: State): readonly Wick[] {
  conesOf(w, s)
  return last?.wicks ?? dark
}

/** What they throw on a point that looks that way. `cones`: the pool's middle, how wide it is (0: no more of them); the light, how high the lamp hangs. */
export const CONED = `
vec3 coned(vec3 c, vec3 p, vec3 n){
  vec3 sum=vec3(0.);
  float ray=0.;
  for(int i=0;i<${MOST_CONES};i++){
    vec4 a=cones[i*2], b=cones[i*2+1];
    if(a.w<=0.) break;
    vec3 d=p-a.xyz;
    float up=d.y/b.w;
    if(up>1.||d.y<-1.5||abs(d.x)>a.w*1.3||abs(d.z)>a.w*1.3) continue;
    float r=length(d.xz)/(a.w*(1.-.8*clamp(up,0.,1.)));
    vec3 to=vec3(-d.x,b.w-d.y,-d.z);
    // Its rim is soft, and there is a little more of it in the middle.
    sum+=b.rgb*(1.-smoothstep(.62,1.12,r))*(1.-.3*r)*(.3+.7*max(dot(n,to)/max(length(to),.01),0.));
    // Once, as he comes near, it catches the sun: a slanting ray goes across it from one side to the other, on the thing itself brighter than on the ground.
    if(int(sunray.x+.5)==i&&sunray.y>0.){
      float off=dot(d.xz,sunray.zw)/a.w+.4*d.y/a.w-mix(-1.2,1.7,sunray.y), band=exp(-off*off*26.)*smoothstep(.1,.5,d.y);
      sum+=vec3(5.,4.,2.5)*band;
      // And what flashes is the sun, whatever colour the thing is: on a brown hat nobody had seen its brown grow lighter.
      ray+=band*(.35+.65*max(dot(n,key),0.));
    }
  }
  return c*sum+vec3(2.7,2.1,1.2)*ray;
}`
