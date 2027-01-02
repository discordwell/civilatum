// tsx src/streamer/world/alp/folk/pile.check.ts [hat,hat|-] [who,who]: does whoever rides along sit on what is under him? Each of the five on each hat and on his bare helmet, and each on each of the others, as they are drawn, riding.
// For every two that sit on each other: how far apart they are at the nearest, how deep the one is in the other, both along the way the lower one is up, and how much of them lies on. And whose feet are on somebody's eyes.
import { game } from '../../games/alp'
import { buildNow } from '../../land/build'
import { alpHats } from '../hats/index'
import { drawn, laid, piled, WHO, type Laid } from './piled'

const [some, whom] = process.argv.slice(2), w = buildNow(game.map), on = some === '-' ? [] : ['', ...(some ? some.split(',') : alpHats.map((h) => h.id))], who = whom ? whom.split(',') : WHO
const row = (name: string, all: readonly string[]): void => console.log(name.padEnd(12), all.map((c) => c.padEnd(18)).join(''))
const say = ({ gap, on }: Laid): string => `${gap > 0.03 ? 'AIR ' : gap < -0.16 ? 'IN ' : ''}${gap.toFixed(2)}  ${(on * 1e4).toFixed(0)} cm2`
row('', who)
for (const hat of on) row(hat || 'his helmet', who.map((id) => { const d = drawn(w, piled(w, hat ? [hat] : [], [id])); return say(laid(d.him, d.each.get(id)!, { ...d.frames.lid!, y: d.frames.seat!.y })) }))
for (const under of who) row(`on ${under}`, WHO.map((id) => { if (id === under) return '-'; const d = drawn(w, piled(w, ['felt'], [under, id])); return say(laid(d.each.get(under)!, d.each.get(id)!, d.frames.lid!)) }))
