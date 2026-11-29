// `?only=world-art-rooms`: the lobby, the roof and the laundry room at morning, dusk and night, each in the
// 1440 x 840 view under a 60 px strip where the HUD goes, with a plain 230 px figure at every spot to judge the scale.
// `&scene=lobby|roof|laundry` and `&time=morning|dusk|night` show one panel; `&cam=<paces>` moves the camera;
// `&bare=1` leaves the figures out, to look at what they stand in front of.
import type { ReactNode } from 'react'
import { GROUND_Y, PERSON_H, PX_PER_PACE } from './building'
import { LOBBY_SPOTS, LobbyScene, lobbyCamera } from './LobbyScene'
import { LAUNDRY_SPOTS, LaundryScene, laundryCamera } from './LaundryScene'
import { ROOF_SPOTS, RoofScene, roofCamera } from './RoofScene'
import './RoomsGallery.css'

const TIMES = { morning: 9 * 60 + 30, dusk: 18 * 60 + 10, night: 23 * 60 } as const
type Time = keyof typeof TIMES

interface SceneEntry {
  name: string
  spots: Record<string, number>
  camera: (x: number) => number
  draw: (minute: number, cameraX: number, figures: ReactNode) => ReactNode
}

const SCENES: Record<string, SceneEntry> = {
  lobby: {
    name: 'Lobby',
    spots: LOBBY_SPOTS,
    camera: lobbyCamera,
    draw: (minute, cameraX, figures) => (
      <LobbyScene minute={minute} cameraX={cameraX}>
        {figures}
      </LobbyScene>
    ),
  },
  roof: {
    name: 'Roof',
    spots: ROOF_SPOTS,
    camera: roofCamera,
    draw: (minute, cameraX, figures) => (
      <RoofScene minute={minute} cameraX={cameraX}>
        {figures}
      </RoofScene>
    ),
  },
  laundry: {
    name: 'Laundry room',
    spots: LAUNDRY_SPOTS,
    camera: laundryCamera,
    draw: (minute, cameraX, figures) => (
      <LaundryScene minute={minute} cameraX={cameraX}>
        {figures}
      </LaundryScene>
    ),
  },
}

/** A plain stand-in for a person: PERSON_H tall, feet on GROUND_Y, with the spot's reach (6 paces) marked. */
function Stand({ x, label }: { x: number; label: string }) {
  const top = GROUND_Y - PERSON_H
  return (
    <g className="rg-stand">
      <rect x={x - 6 * PX_PER_PACE} y={GROUND_Y - 2} width={12 * PX_PER_PACE} height="4" rx="2" fill="#7cf5c8" opacity="0.55" />
      <circle cx={x} cy={top + 22} r="21" fill="#e9e3f2" />
      <path d={`M${x - 34} ${top + 58} q0 -12 14 -12 h40 q14 0 14 12 l-4 82 h-8 l-2 ${PERSON_H - 140} h-18 l-2 -70 l-2 70 h-18 l-2 ${-(PERSON_H - 140)} h-8 z`} fill="#e9e3f2" />
      <path d={`M${x - 34} ${top + 58} q0 -12 14 -12 h40 q14 0 14 12 l-4 82 h-8 l-2 ${PERSON_H - 140} h-18 l-2 -70 l-2 70 h-18 l-2 ${-(PERSON_H - 140)} h-8 z`} fill="none" stroke="#2b2433" strokeWidth="2" opacity="0.6" />
      <rect x={x - 34} y={GROUND_Y + 10} width="68" height="18" rx="9" fill="#1d1729" />
      <text x={x} y={GROUND_Y + 23} textAnchor="middle" className="rg-tag">
        {label}
      </text>
    </g>
  )
}

function Panel({ scene, time, cam, bare }: { scene: string; time: Time; cam: number | null; bare: boolean }) {
  const s = SCENES[scene]!
  const minute = TIMES[time]
  const xs = Object.values(s.spots)
  const centre = s.camera(cam ?? (Math.min(...xs) + Math.max(...xs)) / 2)
  const figures = bare ? null : Object.entries(s.spots).map(([k, v]) => <Stand key={k} x={v * PX_PER_PACE} label={k} />)
  const h = Math.floor(minute / 60) % 24
  return (
    <section className="rg-panel" data-scene={scene} data-time={time}>
      <header className="rg-head">
        <b>{s.name}</b>
        <span>
          {time}, {((h + 11) % 12) + 1}:{String(minute % 60).padStart(2, '0')} {h < 12 ? 'am' : 'pm'}
        </span>
        <span className="rg-spots">{Object.entries(s.spots).map(([k, v]) => `${k} ${v}`).join('   ')}</span>
        <span className="rg-cam">camera {centre.toFixed(1)} paces</span>
      </header>
      {s.draw(minute, centre, figures)}
    </section>
  )
}

export function RoomsGallery() {
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
  const only = q.get('scene')
  const at = q.get('time') as Time | null
  const camQ = q.get('cam')
  const cam = camQ === null ? null : Number(camQ)
  const bare = q.get('bare') === '1'
  const scenes = only && SCENES[only] ? [only] : Object.keys(SCENES)
  const times = at && at in TIMES ? [at] : (Object.keys(TIMES) as Time[])
  return (
    <div className="rg">
      {scenes.flatMap((sc) => times.map((t) => <Panel key={`${sc}-${t}`} scene={sc} time={t} cam={cam} bare={bare} />))}
    </div>
  )
}
