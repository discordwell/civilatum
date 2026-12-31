// A path that ends does not stop like a tongue: over its last metres its pieces drift apart, and at last there are only some of them. Where that is the shader of the land has to be told (soil.ts, verge.ts): there are a
// few such ends on the whole island. Only its look goes; what one stands on stays as it is (land/roads.ts).
import { groundAt } from '../land/where'
import { heightAt } from '../solid'
import { floorNo } from '../solid/floors'
import type { Floor, World } from '../types'

/** So many ends at most, and how many numbers each has. */
export const MOST_ENDS = 8
const EACH = 12
/** Metres over which it comes apart, back from its tip. */
const OVER = 3.4
/** The same sand, whether the sea has been there or not. */
const LOOSE: readonly Floor[] = ['sand', 'wet']
const same = (a: Floor, b: Floor): boolean => a === b || (LOOSE.includes(a) && LOOSE.includes(b))

export const FRAYS = `
// Of each end: the last point of its middle line, and the way on from there; how far its tip is from that (0: no more of them), which floor it is and which lies below; the colour of that one.
uniform vec4 ends[${MOST_ENDS * 3}];
/** How far a path has come apart here, 0 to 1, and which end that is. */
float frayed(vec2 p, float id, float other, out int which){
  which=0;
  for(int i=0;i<${MOST_ENDS};i++){
    vec4 at=ends[i*3], how=ends[i*3+1];
    if(how.x<=0.) break;
    vec2 d=p-at.xy;
    float k=clamp((dot(d,at.zw)-how.x)/${OVER.toFixed(1)}+1.,0.,1.);
    if(k<=0.||dot(d,d)>(how.x+4.4)*(how.x+4.4)||(id!=how.y&&other!=how.y)) continue;
    which=i;
    return smoothstep(0.,.8,k);
  }
  return 0.;
}`

/** The ends that lie open: not those that run into another road, up to something built or over a cliff, or to where the ground is what they are made of. */
export function openEnds(w: World): Float32Array {
  const { land, map } = w, road = land.road && { ...land, y: land.road }, out = new Float32Array(MOST_ENDS * EACH)
  let n = 0
  if (road) for (const r of [...(map.roads ?? []), ...map.places.flatMap((p) => p.roads ?? [])]) {
    const line = w.ways[r.id]?.points
    if (r.loop || !line || line.length < 2) continue
    for (const [e, before, wide] of [[line[0]!, line[1]!, r.wides?.[0] ?? r.wide], [line.at(-1)!, line.at(-2)!, r.wides?.at(-1) ?? r.wide]] as const) {
      const l = Math.hypot(e[0] - before[0], e[2] - before[2]) || 1, way = [(e[0] - before[0]) / l, (e[2] - before[2]) / l] as const
      const tip = wide / 2, [x, z] = [e[0] + way[0] * (tip + 1.5), e[2] + way[1] * (tip + 1.5)], y = heightAt(land, x, z)
      if (n === MOST_ENDS || !(heightAt(road, x, z) > 1) || !(heightAt(road, e[0], e[2]) < 0)) continue
      const { paint = { floor: 'road' } as const } = r, own = (typeof paint === 'function' ? paint(e[0], e[2]) : paint).floor, on = w.solid.under(x, y + 1.5, z)
      const { floor: beyond, tint = [0.9, 0.8, 0.6] } = groundAt(map, x, z, y, 0)
      if (same(own, beyond) || !on || Math.abs(on.y - y) > 0.05 || !same(on.floor, beyond)) continue
      out.set([e[0], e[2], ...way, tip, floorNo(own), floorNo(beyond), 0, ...tint, 0], n++ * EACH)
    }
  }
  return out
}
