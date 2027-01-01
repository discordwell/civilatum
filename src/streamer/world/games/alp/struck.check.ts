// tsx src/streamer/world/games/alp/struck.check.ts [all | a bell] [v]
// What one sees when a bell rings: to each of the twelve the autopilot rides from its place, and from three seconds before it rings until two seconds after it is asked what the eye one plays with has in its picture.
// In as many processes as the machine has room for.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { bellsOf, middleOf, TWELVE } from '../../alp/bells'
import { covers } from '../../film/covers'
import { lens } from '../../land/lens'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { shareOf } from '../../ride/frame'
import { lentOf } from '../../ride/lent'
import type { Eye, State, V3, Wheel } from '../../types'
import { game, type Rules } from '.'

/** From where he rides to it, and which others have rung already, so that he goes to no other. */
export const FROM: Readonly<Record<string, string>> = { yard: 'start', garden: 'garden.view', hens: 'hens.view', mill: 'brook.view', edge: 'edge.view', fall: 'brook.view', tree: 'tree.view', hives: 'tree.view', wood: 'wood.view', greg: 'meadow.view', cairn: 'rocks.view', hut: 'yard.view' }
export const keptFor = (id: string): { bells: string[]; home: string[]; hour: number } | undefined => (id === 'yard' ? undefined : { bells: TWELVE.filter((b) => b !== id && b !== (id === 'yard' ? 'greg' : 'yard')), home: ['snail', 'frog', 'dormouse', 'hedgehog', 'marmot'], hour: 0.35 })

const [which = 'all', v] = process.argv.slice(2), shard = process.env.SHARD
if (!shard) {
  const ids = TWELVE.filter((id) => which === 'all' || which.split(',').includes(id)), out = new Map<string, string>(), left = [...ids]
  await Promise.all(Array.from({ length: Math.max(1, Math.min(ids.length, 7, availableParallelism() - 1)) }, async () => {
    for (let id = left.pop(); id; id = left.pop()) await new Promise<void>((done) => {
      const p = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { env: { ...process.env, SHARD: id }, stdio: ['ignore', 'pipe', 'inherit'] })
      let text = ''
      p.stdout.on('data', (d) => (text += d))
      p.on('close', () => { out.set(id!, text); done() })
    })
  }))
  for (const id of ids) process.stdout.write(out.get(id)!)
} else {
  const SHAPE = Number(process.env.SHAPE ?? 16 / 9), w = buildNow(game.map), DEG = 180 / Math.PI, id = shard, WHOLE = 40, BACK = Number(process.env.BACK ?? 3.2) * 60
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], f = (x: number, n = 0): string => x.toFixed(n).padStart(n ? 5 : 4)
  const s: State = create(w, { seed: 1, ride: 'wheel', at: w.spots[FROM[id]!]! }), r = (s.game = game.begin(s, w, 0, keptFor(id))) as Rules, covered = covers(w, game), bell = bellsOf(w).find((x) => x.bell.id === id)!.bell, hut = bellsOf(w).find((a) => a.bell.id === 'hut')!.bell.at
  let held = false, rows: { tick: number; text: string }[] = [], looks: { tick: number; turns: number; goes: number }[] = [], was: Eye | null = null, rang = 0
  for (let t = 0; t < 60 * 400 && (!rang || s.tick < rang + 180); t++) {
    const k = game.input!(r, s, w, game.bot(r, s, w))
    step(w, s, k)
    game.step(r, s, w, k)
    if (!rang && r.bells.includes(id)) rang = s.tick
    held ||= !!r.struck?.held
    const o = middleOf(s, bell), ride = s.ride as Wheel
    if (s.tick % 2 || (!rang && Math.hypot(...sub(o, ride.at)) > WHOLE)) continue
    const e = eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE))
    if (was) { const p = sub(e.aim, e.at), q = sub(was.aim, was.at); looks.push({ tick: s.tick, turns: Math.acos(Math.min(1, (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / Math.hypot(...p) / Math.hypot(...q))) * DEG, goes: Math.hypot(...sub(e.at, was.at)) }) }
    was = e
    if (s.tick % 12) continue
    const shot = lens(e, 1000 * SHAPE, 1000), him: V3 = s.fall?.him.at ?? [ride.at[0], ride.at[1] + 2.6, ride.at[2]], p = shot.see(him), q = shot.see(o), h = shot.see(hut), foot = shot.see(ride.at), look = covered(s, e, SHAPE)
    let open = 0, n = 0
    const go = sub(e.aim, e.at), l = Math.hypot(...go), flat = Math.hypot(go[0], go[2]) || 1, x: V3 = [-go[2] / flat, 0, go[0] / flat], y: V3 = [(-go[0] * go[1]) / l / flat, flat / l, (-go[2] * go[1]) / l / flat], t_ = Math.tan(e.wide / 2)
    for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { n++; const u = (i / 4.5) * t_ * SHAPE, m = (j / 3.5) * t_; if (!w.solid.ray(e.at, [0, 1, 2].map((a) => e.at[a]! + (go[a]! / l + x[a]! * u + y[a]! * m) * 150) as unknown as V3)) open++ }
    const size = bell.size ?? 2.2, far = Math.hypot(...sub(o, e.at))
    rows.push({ tick: s.tick, text: `${(lentOf(s) || '-').padEnd(13)} he ${p ? `${f(p.x / 10 / SHAPE)},${f(p.y / 10)}` : 'not there'} foot ${foot ? f(foot.y / 10) : '   -'} high ${f((shareOf(e, s) ?? 0) * 100)}  bell ${q ? `${f(q.x / 10 / SHAPE)},${f(q.y / 10)} ${f((size / far / 2 / t_) * 100)}` : '        behind'}  hut ${h ? `${f(h.x / 10 / SHAPE)},${f(h.y / 10)}` : '        -'}  open ${f((open / n) * 100)}  hid ${f(look.hid * 100)} ${look.hid > 0.03 ? look.by : ''} near ${f(look.near * 100)} ${look.near > 0.06 ? look.what : ''}  v ${f(ride.v, 1)} ${ride.air ? 'air ' : ''}${s.rail ? `rail ${s.rail.id} ` : ''}${s.fall ? 'FALL ' : ''}${s.held ?? ''} ${s.act?.kind ?? ''} ${f(Math.hypot(...sub(e.at, him)), 1)} m` })
    if (!rang) { rows = rows.filter((a) => s.tick - a.tick < BACK); looks = looks.filter((a) => s.tick - a.tick < BACK) }
  }
  if (!rang) console.log(`${id.padEnd(7)} never rang; he is at ${s.ride.at.map(Math.round)}`)
  else {
    const near = looks.filter((a) => a.tick > rang - 24 && a.tick <= rang + 72), sum = (k: 'turns' | 'goes'): number => near.reduce((n, a) => n + a[k], 0), all = looks.filter((a) => a.tick > rang - BACK)
    console.log(`${id.padEnd(7)} rings at ${(rang / 60).toFixed(1)} s, tick ${rang}; ${held ? 'he stops' : 'he rolls on, or somebody else has him'}; from 0.4 s before to 1.2 s after the lens turns ${f(sum('turns'))} degrees and goes ${f(sum('goes'), 1)} m; fastest ${f(Math.max(...all.map((a) => a.turns * 30)))} degrees a second`)
    if (v) console.log(rows.filter((a) => a.tick > rang - BACK).map((a) => `  ${f((a.tick - rang) / 60, 1)}s ${a.text}`).join('\n'))
  }
}
