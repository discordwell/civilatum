// The HUD over each build, drawn in that build's own state of finish: raw debug text on the first car, a real rally
// HUD on the lot, a stunt HUD, a road-trip card, then the finished game's gauges. It reads the state and nothing else.
import type { CSSProperties } from 'react'
import { BUGS } from './bugs'
import type { Camera } from './camera'
import { CARDS, DESTINATION, cargoDef } from './content'
import { configOf, has, on } from './core'
import {
  TOAST_SECONDS,
  bubbleWord,
  clockText,
  cornerToasts,
  distanceFromHome,
  fuelPercent,
  gateText,
  loopShows,
  moodFace,
  readoutBugs,
  shows,
  stuckSign,
  subtitle,
  testClock,
  thousands,
  toNextStop,
  trickPopup,
} from './hudText'
import { FEATURES } from './ladder'
import { canPlace, currentItem } from './packing'
import { playtestReport } from './playtest'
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
  const driving = s.phase === 'drive' || s.phase === 'over'
  return (
    <div className="bv-hud">
      {s.phase === 'title' && <TitleScreen />}
      {s.phase === 'pack' && <PackingGrid s={s} />}
      {driving && <BuildHud s={s} />}
      {s.phase === 'drive' && <TestClock s={s} />}
      {s.phase === 'drive' && <Bubble s={s} camera={camera} canvas={canvas} />}
      {s.card && <StopCard s={s} onChoice={onChoice} />}
      {s.paused && !s.card && <PauseMenu />}
      {stuckSign(s) && <StuckPause />}
      <Subtitle s={s} />
      <Toasts s={s} />
      {s.phase === 'over' ? <OverCard s={s} /> : <OverCardType />}
    </div>
  )
}

function Subtitle({ s }: { s: DriveState }) {
  const line = subtitle(s)
  if (!line) return null
  return (
    <p className="bv-subtitle" {...COVER} {...gives(loopShows(s) ? ['voiceLoop'] : [])}>
      <b>{line.who}</b> {line.line}
    </p>
  )
}

/** dogDriving: the family row names the dog as the driver. */
const dogAtWheel = (p: Passenger): boolean => p.name === 'Dog' && p.seat === 0 && !p.out

/** Marks an element with the bugs it gives away, for the check that the picture and the count agree (agree.ts). */
const gives = (bugs: readonly BugId[]) => (bugs.length > 0 ? { 'data-bug': bugs.join(' ') } : {})

/**
 * Marks a panel drawn over the picture with a backing dark or solid enough to hide what is under it: the view passes
 * each as a cover (BuildView screenOf), so a bug that shows only under one does not count.
 */
const COVER = { 'data-cover': '' }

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
    case 'lastExitBeta':
    case 'lastExit':
      return <ExitHud s={s} />
  }
}

/**
 * The playtest's own clock, apart from the build's HUD (a score attack counts the same seconds down itself, and there
 * it only says how the test ends): the seconds its cap leaves, top centre over
 * the sky (under the mirror on Last Exit), red for the last ten; once the goal is reached, that the stamps are kept and
 * what Esc does. play3-first: a new player's first test ended on a 30 s cap he could not see, having driven past the
 * green pad; play3-season: nothing said a reached goal was safe.
 */
function TestClock({ s }: { s: DriveState }) {
  const c = testClock(s)
  if (s.goalReached || s.closing) {
    return (
      <div className={`bv-left bv-left-done${s.closing?.why === 'held' ? ' bv-left-held' : ''}`} {...COVER}>
        <b>{c.big}</b>
        <span>{c.small}</span>
      </div>
    )
  }
  if (configOf(s).goal.kind === 'score') return null
  return (
    <div className={`bv-left${c.low ? ' bv-left-low' : ''}`} {...COVER}>
      <b>{c.big}</b> {c.small}
    </div>
  )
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
  const clock = clockText(s)
  const goal = configOf(s).goal
  const target = goal.kind === 'score' ? goal.target : 1
  return (
    <>
      <div className="bv-stunt">
        {/* A new score pops (keyed on it), and the bar under it fills toward what clears the build. */}
        <div className="bv-stunt-score" key={s.score} {...gives(readoutBugs(s, 'score'))}>
          {thousands(s.score)}
        </div>
        <div className="bv-stunt-row">
          <div className={`bv-stunt-goal ${s.goalReached ? 'bv-done' : ''}`}>
            <i style={{ width: `${Math.max(0, Math.min(1, s.score / target)) * 100}%` }} />
            <span>{s.goalReached ? 'cleared' : `${thousands(target)} to clear`}</span>
          </div>
          {/* A score attack: a gate only pays points, and its toast says so. */}
          <div className={`bv-stunt-time${testClock(s).low ? ' bv-low' : ''}`}>
            <span className="bv-clock" {...gives(readoutBugs(s, 'clock'))}>
              {clock}
            </span>
            {/^\d+$/.test(clock) ? 's' : ''}
          </div>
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

function Faces({ family, morale, bugs }: { family: Passenger[]; morale: number; bugs: readonly BugId[] }) {
  const mood = moodFace(morale)
  const mouth = { happy: '‿', okay: '–', sad: '⌢' }[mood]
  return (
    <div className="bv-faces" {...gives(bugs)}>
      {family.map((p) => (
        <span
          key={p.name}
          className={`bv-face ${p.out ? 'bv-out' : ''} ${p.seat === 0 && !p.out ? 'bv-driver' : ''}`}
          title={p.name}
          style={{ '--c': rgb(p.color) } as CSSProperties}
          {...gives(dogAtWheel(p) ? ['dogDriving'] : [])}
        >
          <i>{p.name === 'Dog' ? 'w' : mouth}</i>
          <small>{p.name}</small>
        </span>
      ))}
    </div>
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
        <div className="bv-trail-time">
          on the road{' '}
          <span className="bv-clock" {...gives(readoutBugs(s, 'clock'))}>
            {clockText(s)}
          </span>
        </div>
      </div>
      <div className="bv-trail-supplies" {...COVER}>
        <FuelMeter fuel={s.fuel} bugs={readoutBugs(s, 'fuel')} />
        <Meter label="Snacks" value={s.snacks} />
      </div>
      <Faces family={s.family} morale={s.morale} bugs={readoutBugs(s, 'family')} />
    </>
  )
}

function ExitHud({ s }: { s: DriveState }) {
  const release = has(s, 'menus')
  const goal = configOf(s).goal
  const target = goal.kind === 'distance' ? goal.target : 0
  const gap = Math.max(0, Math.round(Math.abs(s.car.pos[2] - s.storm.z)))
  return (
    <>
      <div className="bv-exit-dist" {...COVER}>
        <b>{thousands(distanceFromHome(s))}</b>
        <small>m from home</small>
        {release && (
          <div className="bv-exit-goal">
            <i style={{ width: `${Math.min(100, (distanceFromHome(s) / target) * 100)}%` }} />
          </div>
        )}
        {/* Under the distance, out of the crowded bottom row. */}
        <div className="bv-exit-sub">
          {release && <span>safe zone {thousands(target)} m</span>}
          {shows(s, 'clock') && (
            <span className="bv-exit-time bv-clock" {...gives(readoutBugs(s, 'clock'))}>
              {clockText(s)}
            </span>
          )}
        </div>
      </div>
      {s.phase === 'drive' && <div className="bv-rearcam">rear cam</div>}
      <div className="bv-exit-gauges" {...COVER}>
        <FuelMeter fuel={s.fuel} bugs={readoutBugs(s, 'fuel')} />
        <Meter label="Storm" value={stormNear(s)} tone="storm" />
        <div className={`bv-meter-row ${s.storm.dir > 0 ? '' : 'bv-storm-ahead'}`} {...gives(readoutBugs(s, 'storm'))}>
          <span>{s.storm.dir > 0 ? 'Behind' : 'Ahead'}</span>
          <b>{gap} m</b>
        </div>
        {release && (
          <div className="bv-meter-row">
            <span>Repairs</span>
            <b>{s.repairs}</b>
            <span className={`bv-lamp ${s.lights ? 'bv-lamp-on' : ''}`}>lights</span>
          </div>
        )}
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

function TitleScreen() {
  return (
    <div className="bv-title">
      <h1>Last Exit</h1>
      <p>pack the car. outrun the storm.</p>
      <span className="bv-title-go">
        Press <kbd>Enter</kbd>
      </span>
    </div>
  )
}

/** pauseSoftlock: the game never noticed it was resumed. */
function StuckPause() {
  return (
    <div className="bv-stuck" data-bug="pauseSoftlock">
      <b>Paused</b>
      <span>
        <kbd>P</kbd> to resume
      </span>
    </div>
  )
}

function PauseMenu() {
  return (
    <div className="bv-pause">
      <h2>Paused</h2>
      <p>
        <kbd>P</kbd> to resume
      </p>
    </div>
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
              className={`bv-pack-item ${d.gives === 'person' ? 'bv-person' : ''} ${it.w === 1 && it.h > 1 ? 'bv-tall' : ''}`}
              style={{ ...cell(it.x, it.y, it.w, it.h), background: rgb(d.color) }}
              {...gives(d.gives === 'person' ? ['familyInTrunk'] : [])}
            >
              {d.name}
            </div>
          )
        })}
        {item && <div className={`bv-pack-item bv-ghost ${ok ? '' : 'bv-bad'}`} style={cell(p.cursor.x, p.cursor.y, item.w, item.h)} />}
      </div>
      <div className="bv-pack-keys">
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

function Toasts({ s }: { s: DriveState }) {
  const fresh = cornerToasts(s)
  if (fresh.length === 0) return null
  return (
    <div className="bv-toasts">
      {fresh.map((x, i) => (
        <div key={`${x.t}-${i}`} className={x.text.startsWith('Bug noted') ? 'bv-toast-bug' : ''} {...COVER} {...gives(x.bugs ?? [])}>
          {x.text}
        </div>
      ))}
    </div>
  )
}

/**
 * The end card's type, set out of sight while the build runs. The first text a page sets in a font pays to find that
 * font (Baseplate's Courier New: 1.3 to 8.3 ms), and Baseplate draws no other text, so without this its end card paid
 * for it in the frame the playtest ended.
 */
function OverCardType() {
  return (
    <div className="bv-over bv-over-type" aria-hidden="true">
      <h3>A</h3>
      <p>
        <b>A</b> A
      </p>
    </div>
  )
}

function OverCard({ s }: { s: DriveState }) {
  const r = playtestReport(s)
  if (s.build === 'baseplate') {
    return (
      <div className="bv-over">
        <h3>There is nothing to play yet</h3>
        <p className="bv-dim">An empty baseplate. Build something first.</p>
      </div>
    )
  }
  // A score or a distance does not end the drive, so a playtest that reached its goal may still end by the tank or the
  // storm: the card leads with the goal, and says how the drive ended after it (verify-builds2-w3e-r1: Last Exit 1.0
  // reached its safe zone at 1,500 m and the card said only "Out of gas").
  const ended = {
    goal: 'Goal reached',
    time: 'Out of time',
    fuel: 'Out of gas',
    storm: 'The storm caught you',
    quit: 'Playtest stopped',
    held: 'Test done: a filed bug holds the car',
  }[r.endReason]
  const after = {
    goal: '',
    time: '',
    fuel: ', then out of gas',
    storm: ', then the storm caught you',
    quit: '',
    held: ', then a filed bug held the car',
  }[r.endReason]
  const found = r.bugs.filter((b) => b.found)
  const missed = r.bugs.filter((b) => !b.found && b.sightings > 0)
  return (
    <div className="bv-over">
      <h3>{r.goalReached ? 'Goal reached' : ended}</h3>
      <p className="bv-dim">
        {r.seconds}s of play, {thousands(r.distance)} m {configOf(s).world === 'highway' ? 'from home' : 'driven'}
        {r.score !== 0 ? `, score ${thousands(r.score)}` : ''}
        {r.goalReached ? after : ''}
      </p>
      <p>
        <b>Stamped</b> {r.stamped.length > 0 ? r.stamped.map((f) => FEATURES[f].name).join(', ') : 'nothing yet'}
      </p>
      {found.length > 0 && (
        <p>
          <b>Found</b> {found.map((b) => BUGS[b.id].name).join('; ')}
        </p>
      )}
      {missed.length > 0 && (
        <p className="bv-missed">
          <b>Seen, not reported</b> {missed.map((b) => BUGS[b.id].name).join('; ')}
        </p>
      )}
    </div>
  )
}

const rgb = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`
