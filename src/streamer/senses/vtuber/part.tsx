// Every VTuber in every face, still or moving: `?game=streamer&only=senses-vtuber`. `&who=gary` shows one alone,
// `&at=3` freezes them, `&small=1` draws them at the facecam's corner size.
import { Vtuber } from './Vtuber'
import { CAST } from './cast'
import type { FaceMood, FaceVoice, PoseInput } from '../avatar/types'

const FACES: { name: string; mood: FaceMood; pose?: PoseInput; voice?: FaceVoice }[] = [
  { name: 'Looking at you', mood: 'neutral', pose: { eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: 0, lookY: 0 }, head: { yaw: 0, pitch: 0, roll: 0 }, mouth: { open: 0, smile: 0.35 } } },
  { name: 'Happy', mood: 'happy', pose: { eyes: { openScreenLeft: 0, openScreenRight: 0 }, mouth: { open: 1, smile: 1 }, head: { roll: 6, pitch: -8, yaw: 0 } } },
  { name: 'Angry', mood: 'frustrated', pose: { eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: 0 }, brows: { furrow: 1 }, mouth: { open: 0.95, frown: 0 }, head: { yaw: 0 } } },
  { name: 'Annoyed', mood: 'frustrated', pose: { eyes: { openScreenLeft: 0.8, openScreenRight: 0.8 }, brows: { furrow: 0.85 }, mouth: { open: 0.05, frown: 0.5 }, head: { yaw: 0 } } },
  { name: 'Bored', mood: 'bored', pose: { eyes: { openScreenLeft: 0.5, openScreenRight: 0.5 }, mouth: { open: 0.04, frown: 0.4, shiftX: 0.3 } } },
  { name: 'Talking', mood: 'neutral', pose: { eyes: { openScreenLeft: 1, openScreenRight: 1 }, mouth: { open: 0.55, smile: 0.4 }, head: { yaw: 24, roll: -5 } } },
  { name: 'Smile', mood: 'happy', pose: { eyes: { openScreenLeft: 0.8, openScreenRight: 0.8 }, mouth: { open: 0.2, smile: 0.9 }, head: { yaw: -22 } } },
  { name: 'What', mood: 'neutral', pose: { eyes: { openScreenLeft: 1, openScreenRight: 1 }, brows: { raiseScreenLeft: 1, raiseScreenRight: 1 }, mouth: { open: 0.9, pucker: 0.8 } } },
]

export default function VtuberPart() {
  const q = new URLSearchParams(location.search)
  const who = q.get('who')
  const at = q.has('at') ? Number(q.get('at')) : undefined
  const free = q.has('idle')
  const [w, h] = q.has('small') ? [168, 126] : [340, 290]
  return (
    <div style={{ display: 'grid', gap: 8, padding: 8, background: '#0b1418', gridTemplateColumns: `repeat(${who ? 4 : 8}, ${w}px)` }}>
      {CAST.filter((c) => who === null || c.id === who).flatMap((c) =>
        FACES.map((f) => (
          <figure key={c.id + f.name} style={{ margin: 0, width: w, height: h, overflow: 'hidden', borderRadius: 10 }} title={`${c.name}: ${f.name}`}>
            <Vtuber who={c.id} mood={f.mood} pose={free ? undefined : f.pose} voice={f.voice} at={at} />
          </figure>
        )),
      )}
    </div>
  )
}
