// The HUD over each car prototype, drawn in that build's own state of finish: a green screen on the wagon, raw debug text
// on the first car, a real rally HUD on the lot, a stunt HUD, then Last Exit's gauges. It reads the state and nothing else.
import type { CSSProperties } from 'react'
import type { Camera } from './camera'
import { CARDS, DESTINATION, cargoDef } from './content'
import { configOf, on } from './core'
import {
  TOAST_SECONDS,
  bubbleWord,
  clockText,
  distanceFromHome,
  fuelPercent,
  gateText,
  readoutBugs,
  thousands,
  toNextStop,
  trickPopup,
} from './hudText'
import { COVER, OverCard, OverCardType, TestClock, Toasts, gives } from './Overlays'
import { canPlace, currentItem } from './packing'
import { CAM_CORNER, project } from './picture'
import { stormNear } from './run'
import type { BugId, DriveState, Passenger } from './types'

interface HudProps {
  s: DriveState
  camera: Camera | null
  canvas: HTMLCanvasElement | null
  onChoice: (choice: 0 | 1) => void
}

export function Hud({ s, camera, canvas, onChoice }: HudProps) {
  return (
    <div className="bv-hud">
      {s.phase === 'pack' ? <PackingGrid s={s} /> : <BuildHud s={s} />}
      {s.phase === 'drive' && (
        <>
          <TestClock s={s} />
          <Bubble s={s} camera={camera} canvas={canvas} />
          {s.card && <StopCard s={s} onChoice={onChoice} />}
        </>
      )}
      <Toasts s={s} />
      {s.phase === 'over' ? <OverCard s={s} /> : <OverCardType />}
    </div>
  )
}

/** dogDriving: the family row names the dog as the driver. */
const dogAtWheel = (p: Passenger): boolean => p.name === 'Dog' && p.seat === 0 && !p.out

function BuildHud({ s }: { s: DriveState }) {
  switch (s.build) {
    case 'baseplate':
      return null
    case 'carGame':
      return <DebugHud s={s} />
    case 'coneRally':
      return <RallyHud s={s} />
    case 'flipLot':
      return <StuntHud s={s} />
    case 'trailWest':
      return <TrailHud s={s} />
    case 'lastExit':
      return <ExitHud s={s} />
  }
}

/** CAR GAME (1): whatever the agent printed first, at full float precision. */
function DebugHud({ s }: { s: DriveState }) {
  const c = s.car
  const speed = Math.hypot(c.vel[0], c.vel[1], c.vel[2])
  return (
    <pre className="bv-debug">
      {`CAR GAME v0.0.1 (DEBUG)\nspeed = ${speed}\npos = ${c.pos.join(', ')}\ngrounded = ${c.grounded}\n`}
      {`TODO: make the hud look good\ngoal: get to the green thing`}
    </pre>
  )
}

function RallyHud({ s }: { s: DriveState }) {
  return (
    <div className="bv-rally" {...COVER}>
      <div className="bv-rally-row">
        <span>Lap</span>
        <b className="bv-clock" {...gives(readoutBugs(s, 'clock'))}>
          {clockText(s)}
        </b>
      </div>
      <div className="bv-rally-row">
        <span>Gate</span>
        <b {...gives(readoutBugs(s, 'gates'))}>{gateText(s)}</b>
      </div>
      <div className="bv-rally-row bv-dim">
        <span>Best</span>
        <b>{s.lap.best === null ? '--' : s.lap.best.toFixed(1)}</b>
      </div>
    </div>
  )
}

function StuntHud({ s }: { s: DriveState }) {
  const trick = trickPopup(s)
  const goal = configOf(s).goal
  const target = goal.kind === 'score' ? goal.target : 1
  return (
    <>
      <div className="bv-stunt">
        {/* A new score pops (keyed on it), and the bar under it fills toward what clears the build. */}
        <div className="bv-stunt-score" key={s.score} {...gives(readoutBugs(s, 'score'))}>
          {thousands(s.score)}
        </div>
        <div className={`bv-stunt-goal ${s.goalReached ? 'bv-done' : ''}`}>
          <i style={{ width: `${Math.max(0, Math.min(1, s.score / target)) * 100}%` }} />
          <span>{s.goalReached ? 'cleared' : `${thousands(target)} to clear`}</span>
        </div>
        {s.combo > 1 && <div className="bv-stunt-combo">combo x{s.combo}</div>}
      </div>
      {trick && (
        <div className={`bv-trick ${trick.points < 0 ? 'bv-trick-neg' : ''}`} key={`${trick.name}${trick.points}`} {...gives(trick.bugs)}>
          <b>{trick.name}</b>
          <span>
            {trick.points > 0 ? '+' : ''}
            {trick.points}
          </span>
        </div>
      )}
    </>
  )
}

function TrailHud({ s }: { s: DriveState }) {
  const next = toNextStop(s)
  const last = s.stops.at[s.stops.at.length - 1]!
  const placeOf = (i: number) => (s.stops.cards[i] ? CARDS[s.stops.cards[i]!]!.place : DESTINATION)
  const along = Math.min(1, distanceFromHome(s) / last)
  return (
    <>
      <div className="bv-trail" {...COVER}>
        <div className="bv-trail-next">
          {s.card ? `At ${CARDS[s.card.card]?.place ?? DESTINATION}` : next === null ? 'You made it' : `${placeOf(s.stops.reached)} in ${next} m`}
        </div>
        <div className="bv-trail-route">
          <i className="bv-trail-home" />
          {s.stops.at.map((z, i) => (
            <i key={z} className={`bv-trail-stop ${i < s.stops.reached ? 'bv-done' : ''}`} style={{ left: `${(z / last) * 100}%` }} />
          ))}
          <i className="bv-trail-car" style={{ left: `${along * 100}%` }} />
        </div>
      </div>
      <div className="bv-trail-supplies" {...COVER}>
        <FuelMeter fuel={s.fuel} bugs={readoutBugs(s, 'fuel')} />
        <Meter label="Snacks" value={s.snacks} />
      </div>
    </>
  )
}

function ExitHud({ s }: { s: DriveState }) {
  const goal = configOf(s).goal
  const target = goal.kind === 'distance' ? goal.target : 0
  const gap = Math.max(0, Math.round(Math.abs(s.car.pos[2] - s.storm.z)))
  return (
    <>
      <div className="bv-exit-dist" {...COVER}>
        <b>{thousands(distanceFromHome(s))}</b>
        <small>m from home</small>
        <div className="bv-exit-goal">
          <i style={{ width: `${Math.min(100, (distanceFromHome(s) / target) * 100)}%` }} />
        </div>
        <div className="bv-exit-sub">safe zone {thousands(target)} m</div>
      </div>
      {s.phase === 'drive' && <div className="bv-rearcam">rear cam</div>}
      <div className="bv-exit-gauges" {...COVER}>
        <FuelMeter fuel={s.fuel} bugs={readoutBugs(s, 'fuel')} />
        <Meter label="Storm" value={stormNear(s)} tone="storm" />
        <div className={`bv-meter-row ${s.storm.dir > 0 ? '' : 'bv-storm-ahead'}`} {...gives(readoutBugs(s, 'storm'))}>
          <span>{s.storm.dir > 0 ? 'Behind' : 'Ahead'}</span>
          <b>{gap} m</b>
        </div>
      </div>
      <div className="bv-exit-family" {...gives(readoutBugs(s, 'family'))}>
        {s.family.map((p) => (
          <span
            key={p.name}
            className={p.out ? 'bv-out' : p.inTrunk ? 'bv-trunk' : p.seat === 0 ? 'bv-driver' : ''}
            {...COVER}
            {...gives(dogAtWheel(p) ? ['dogDriving'] : p.inTrunk && !p.out ? ['familyInTrunk'] : [])}
          >
            {p.name}
          </span>
        ))}
      </div>
    </>
  )
}

/** The fuel gauge, with its number: a tank that fills as you drive (fuelBackwards) reads past 100%. */
function FuelMeter({ fuel, bugs }: { fuel: number; bugs: readonly BugId[] }) {
  const pct = fuelPercent(fuel)
  return (
    <div className={`bv-meter-row bv-fuel ${pct > 100 ? 'bv-fuel-over' : ''}`} {...gives(bugs)}>
      <span>Fuel</span>
      <div className="bv-meter">
        <i style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
      <b>{pct}%</b>
    </div>
  )
}

function Meter({ label, value, tone }: { label: string; value: number; tone?: 'storm' }) {
  return (
    <div className="bv-meter-row">
      <span>{label}</span>
      <div className={`bv-meter ${tone ? `bv-meter-${tone}` : ''}`}>
        <i style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }} />
      </div>
    </div>
  )
}

/** What the car says, over the car: a horn that sounds (blinking), or a dog at the wheel. */
function Bubble({ s, camera, canvas }: { s: DriveState; camera: Camera | null; canvas: HTMLCanvasElement | null }) {
  const word = bubbleWord(s)
  if (!word || !camera || !canvas) return null
  const c = s.car.pos
  // A car at the edge of the picture (or past it, or behind the camera: the horn is heard there too) honks from just
  // inside the edge, above the bottom row of gauges and names, and left of the cam corner. The engine counts hornStuck
  // whenever the bubble says HONK (hudText.ts bubbleWord), so it is always drawn then.
  const at = project(camera, canvas.width, canvas.height, [c[0], c[1] + 1.8, c[2]]) ?? [canvas.width / 2, canvas.height]
  const w = canvas.width
  const top = Math.min(Math.max(at[1], canvas.height * 0.1), canvas.height * 0.74)
  const right = top < CAM_CORNER.h + 30 ? w - CAM_CORNER.w - 30 : w * 0.93
  const left = Math.min(Math.max(at[0], w * 0.07), right)
  return (
    <div className="bv-honk" style={{ left, top }} {...gives(word === 'HONK' ? (on(s, 'hornStuck') ? ['hornStuck'] : []) : ['dogDriving'])}>
      {word}
    </div>
  )
}

function StopCard({ s, onChoice }: { s: DriveState; onChoice: (c: 0 | 1) => void }) {
  const def = CARDS[s.card!.card]
  if (!def) return null
  return (
    <div className="bv-card" role="dialog" aria-label={def.place} {...COVER}>
      <div className="bv-card-place">
        {def.place}
        {s.card!.reopened > 0 && (
          <span className="bv-card-again" data-bug="stopEverySecond">
            {' '}
            again ({s.card!.reopened + 1})
          </span>
        )}
      </div>
      <p>{def.text}</p>
      <div className="bv-card-choices">
        {def.choices.map((c, i) => (
          <button key={c.label} type="button" onClick={() => onChoice(i as 0 | 1)}>
            <kbd>{i + 1}</kbd> {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** What each thing to pack looks like: a line drawing in a 24 x 24 box. */
const PICTURES: Record<string, string> = {
  gas: 'M6 8h12v13H6zM8 8V4h6l2 4M9 12l6 6M15 12l-6 6',
  gas2: 'M6 8h12v13H6zM8 8V4h6l2 4M9 12l6 6M15 12l-6 6',
  tape: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M20 16l3 5h-9',
  tools: 'M2 10h20v10H2zM8 10V6h8v4M2 14h20M12 13v3',
  snacks: 'M4 7h16v14H4zM4 7l3-4h10l3 4M9 12h6M9 16h6',
  water: 'M3 9h7v12H3zM5 9V5h3v4M14 9h7v12h-7zM16 9V5h3v4M3 14h7M14 14h7',
  tent: 'M12 4L2 21h20zM12 4v17M9 21l3-7 3 7',
  lamp: 'M8 3h8l3 8H5zM12 11v9M8 21h8',
  tv: 'M2 5h20v13H2zM8 22h8M12 18v4M5 8h14v7H5z',
  dog: 'M3 7h18v13H3zM7 7v13M12 7v13M17 7v13M9 7V4h6v3',
}

/** A thing in the trunk: its picture, and its name where there is room for it (the panel says what is in hand). */
function Thing({ id, w, h }: { id: string; w: number; h: number }) {
  const picture = PICTURES[id]
  return (
    <>
      {picture && (
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d={picture} />
        </svg>
      )}
      {(!picture || (w > 1 && h > 1)) && <span>{cargoDef(id)!.name}</span>}
    </>
  )
}

function PackingGrid({ s }: { s: DriveState }) {
  const p = s.packing!
  const item = currentItem(p)
  const ok = item !== null && canPlace(p, p.cursor.x, p.cursor.y, item.w, item.h)
  const cell = (x: number, y: number, w: number, h: number): CSSProperties => ({
    left: `calc(${x} * var(--cell) + 2px)`,
    top: `calc(${y} * var(--cell) + 2px)`,
    width: `calc(${w} * var(--cell) - 2px)`,
    height: `calc(${h} * var(--cell) - 2px)`,
  })
  // What comes after the thing in hand: the next three by name, the rest as a count, so it reads in a line or two.
  const rest = p.queue.slice(1).map((id) => cargoDef(id)?.name ?? id)
  const next = rest.length === 0 ? 'nothing' : rest.slice(0, 3).join(', ') + (rest.length > 3 ? ` +${rest.length - 3}` : '')
  // The corner's toasts wait for the drive; while packing, the panel says what just went in.
  const last = s.toasts.at(-1)
  const said = last && s.t - last.t < TOAST_SECONDS ? last : null
  return (
    <div className="bv-pack" {...COVER}>
      <h3>
        Pack the car <span>{Math.ceil(p.secondsLeft)}s</span>
      </h3>
      <div className="bv-pack-sub">
        Holding <b>{item?.name ?? 'nothing'}</b>
      </div>
      <div className="bv-pack-grid" style={{ '--cols': p.cols, '--rows': p.rows } as CSSProperties}>
        {Array.from({ length: p.cols * p.rows }, (_, i) => (
          <i key={i} />
        ))}
        {p.placed.map((it, i) => {
          const d = cargoDef(it.id)!
          return (
            <div
              key={i}
              className={`bv-pack-item ${d.gives === 'person' ? 'bv-person' : ''}`}
              style={{ ...cell(it.x, it.y, it.w, it.h), background: rgb(d.color) }}
              {...gives(d.gives === 'person' ? ['familyInTrunk'] : [])}
            >
              <Thing id={it.id} w={it.w} h={it.h} />
            </div>
          )
        })}
        {item && (
          <div
            className={`bv-pack-item bv-ghost ${ok ? '' : 'bv-bad'}`}
            style={{ ...cell(p.cursor.x, p.cursor.y, item.w, item.h), background: rgb(cargoDef(item.id)!.color) }}
          >
            <Thing id={item.id} w={item.w} h={item.h} />
          </div>
        )}
      </div>
      <div className="bv-pack-keys">
        <span>
          <kbd>←→↑↓</kbd>move
        </span>
        <span>
          <kbd>Space</kbd>pack
        </span>
        <span>
          <kbd>Q</kbd>turn
        </span>
        <span>
          <kbd>Tab</kbd>skip
        </span>
        <span>
          <kbd>Enter</kbd>drive
        </span>
      </div>
      <div className="bv-pack-queue">Next: {next}</div>
      {said && <div className="bv-pack-said">{said.text}</div>}
    </div>
  )
}

const rgb = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`
