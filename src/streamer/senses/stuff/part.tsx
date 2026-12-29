// What he can buy, on everybody who can wear it: `?game=streamer&only=senses-stuff`.
//   on=parrot,hat     what is worn (all of it without this)      who=miso,you    on whom (everybody)
//   act=parrot:squawk one of them does this, over and over, every `every` seconds (3); at=0.6 holds it at that second of it
//   power=0..1        how much there is to it      interest=0..1   words=CL__SS   talk=1   mood=happy|frustrated|bored
//   size=277          how tall a face is, in pixels (the stream's at 1440x900)      room=1   not cut out
import { STUFF_IDS, type StuffId } from '../../content/stuff'
import { XqcFace } from '../avatar/XqcFace'
import type { FaceMood } from '../avatar/types'
import { CAST } from '../vtuber/cast'
import { Vtuber } from '../vtuber/Vtuber'
import { THINGS } from './things' // TEMP
import { parrot as second } from './parrot2' // TEMP
import { AT_REST, type Worn } from './Wearing'

export default function StuffPart() {
  const q = new URLSearchParams(location.search)
  if (q.has('second')) THINGS.parrot = second // TEMP
  const list = (name: string, all: readonly string[]): readonly string[] => q.get(name)?.split(',') ?? all
  const num = (name: string, or: number): number => (q.has(name) ? Number(q.get(name)) : or)
  const wears = list('on', STUFF_IDS).filter((x): x is StuffId => STUFF_IDS.includes(x as StuffId))
  const who = list('who', [...CAST.map((c) => c.id), 'you'])
  const [does, kind] = (q.get('act') ?? ':').split(':') as [StuffId, string]
  const [size, every, at] = [num('size', 277), num('every', 3), q.has('at') ? num('at', 0) : undefined]
  const mood = (q.get('mood') ?? 'neutral') as FaceMood
  const worn = (): Worn => ({
    ...AT_REST,
    interest: num('interest', 0.6),
    talking: num('talk', 0),
    words: q.get('words') ?? 'CLAUDEUS MAXIMUS LIVE',
    acts: kind ? { [does]: { kind, age: at ?? (performance.now() / 1000) % every, power: num('power', 0.5) } } : {},
  })
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '60px 30px', padding: '70px 20px 0', background: '#33405a', minHeight: '100vh', boxSizing: 'border-box', alignContent: 'start' }}>
      {who.map((w) => {
        const face = { cut: !q.has('room'), mood, at, wears, worn, voice: { talk: num('talk', 0) }, className: 'worn' }
        return (
          <figure key={w} style={{ position: 'relative', margin: 0, height: size, width: (size * 340) / 370 }}>
            <style>{'svg.worn { overflow: visible }'}</style>
            {w === 'you' ? <XqcFace {...face} /> : <Vtuber who={w} {...face} />}
          </figure>
        )
      })}
    </div>
  )
}
