import { buildNow } from '../land/build'
import { MAPS } from '../maps'
const w = buildNow(MAPS.island!)
const r = (v: readonly number[]) => v.map((x) => Math.round(x)).join(',')
console.log('SPOTS', Object.entries(w.spots).map(([k, s]) => `${k} ${r(s.at)} ${Math.round((s.yaw * 180) / Math.PI)}`).join(' | '))
console.log('WAYS', Object.entries(w.ways).map(([k, s]) => `${k} ${s.points.length} ${r(s.points[0]!)}>${r(s.points.at(-1)!)}`).join(' | '))
console.log('RAILS', w.rails.map((k) => `${k.id} ${k.kind} ${r(k.points[0]!)}>${r(k.points.at(-1)!)} reach ${k.reach} speed ${k.speed ?? ''}`).join(' | '))
console.log('HATS', w.hats.map((h) => `${h.hat} ${r(h.at)} ${h.on ?? ''} ${h.climb ? 'climb' : ''} ${h.given ? 'given' : ''}`).join(' | '))
console.log('ACTORS', w.actors.map((a) => `${a.id} ${r(a.at)}`).join(' | '))
