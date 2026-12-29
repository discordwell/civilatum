// The clip on everybody's phone: his face, what he said, and what the internet has done with it since yesterday.
import type { CSSProperties } from 'react'
import type { Scene } from '../../../sim/systems/happening/types'
import type { PoseInput } from '../../../senses/avatar/types'
import type { GameState } from '../../../sim/types'
import { YouFace } from '../../senses/YouFace'
import { fillHeard } from '../chat/heard'
import { Tile } from './Tile'

const VERSIONS: Record<string, { name: string; views: number; beat: number }> = {
  clip: { name: 'original', views: 4.1, beat: 0.42 },
  song: { name: 'the song', views: 6.8, beat: 0.25 },
  sad: { name: 'sad version (with rain)', views: 2.3, beat: 0.8 },
  hours: { name: '10 HOURS', views: 9.9, beat: 0.42 },
}

const clock = (sec: number): string => [sec / 3600, (sec / 60) % 60, sec % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':')

export function ClipPhone({ s, scene }: { s: GameState; scene: Scene }) {
  const v = VERSIONS[scene.look]
  if (!v) return null
  const words = fillHeard('{clip}').split(' ')
  const t = scene.t - scene.lookAt
  const beat = Math.floor(t / v.beat)
  // The words come one on each beat, stand for two, and it starts over, as such a thing does.
  const at = beat % (words.length + 2)
  const says = at < words.length
  const up = beat % 2 === 0
  const pose: PoseInput = {
    mouth: { open: says && t % v.beat < v.beat * 0.6 ? 0.9 : 0.05, smile: scene.look === 'sad' ? 0 : 0.5, frown: scene.look === 'sad' ? 0.7 : 0 },
    head: { yaw: scene.look === 'song' ? (up ? 14 : -14) : 0, pitch: scene.look === 'sad' ? 8 : -4, roll: scene.look === 'song' ? (up ? 8 : -8) : 0 },
    eyes: { lookX: 0, lookY: scene.look === 'sad' ? -0.7 : 0 },
    brows: { raiseScreenLeft: 0.8, raiseScreenRight: 0.8 },
  }
  return (
    <Tile s={s} className="clip">
      <div className="phone" data-look={scene.look}>
        <div className="face">
          <YouFace cut pose={pose} mood="neutral" label="A clip of you" />
        </div>
        {scene.look === 'sad' && <i className="rain" />}
        <b style={{ '--n': words.length } as CSSProperties}>
          {words.map((w, i) => (
            <span key={i} className={i === at ? 'now' : i < at ? 'said' : ''}>{w} </span>
          ))}
        </b>
        {scene.look === 'hours' && <u>{clock(7321 + t)} / 10:00:00</u>}
        <small>
          {v.name} <em>♥ {(v.views + t * 0.07).toFixed(1)}M</em>
        </small>
      </div>
    </Tile>
  )
}
