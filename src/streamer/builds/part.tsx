// The builds on their own page: ?game=streamer&only=builds. Pick a tier, switch bugs on, play, report what breaks.
// A script can do the same through the URL (tier, bugs, seed, bot) and read window.__builds.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { BUG_IDS, BUGS } from './bugs'
import { botInput } from './bot'
import { BuildView, type BuildViewHandle } from './BuildView'
import { keyDriver } from './keyDriver'
import { BUILDS, FEATURES, TIERS } from './ladder'
import { bugsOnScreen, isClimb, isWorld, playtestReport } from './playtest'
import type { BugId, Cover, DriveInput, DriveState, FeatureId, PackCommand, PlayState, PlaytestReport, Tier } from './types'
import './part.css'

interface PageParams {
  tier: Tier
  bugs: BugId[]
  seed: number
  /** How often its goal has been reached before, for a game of the open world: the round it is. */
  level: number
  bot: boolean
  /** A fixed size for the Roblox window in CSS pixels, as a desk pane would give it (480x320 early, 840x535 late). */
  size: { w: number; h: number } | null
  /** A stand-in for the desk's facecam over the window (x,y,w,h in its CSS pixels), as the full game may put it. */
  cover: Cover | null
  /** The strip along the window's bottom its own controls keep (the Roblox window's: 38 px during a playtest). */
  floor: number
}

/**
 * Reads ?tier=3&bugs=wheelsOff,hornStuck&seed=7&level=2&bot=1&w=480&h=320&cover=362,0,228,200&floor=38. `bugs=all` switches
 * every bug on; the tier may be a build id.
 */
export function readParams(search: string): PageParams {
  const q = new URLSearchParams(search)
  const t = q.get('tier') ?? '1'
  const byId = TIERS.find((x) => x.build === t)
  const n = Number(t)
  const tier = (byId?.tier ?? (Number.isInteger(n) && n >= 0 && n < TIERS.length ? n : 1)) as Tier
  const raw = q.get('bugs') ?? ''
  const bugs = raw === 'all' ? [...BUG_IDS] : raw.split(',').filter((b): b is BugId => b in BUGS)
  const seed = Number(q.get('seed') ?? 7)
  const level = Math.max(0, Number(q.get('level')) || 0)
  const w = Number(q.get('w'))
  const h = Number(q.get('h'))
  const size = w > 0 && h > 0 ? { w, h } : null
  const [cx, cy, cw, ch] = (q.get('cover') ?? '').split(',').map(Number)
  const cover = cw! > 0 && ch! > 0 ? { x: cx!, y: cy!, w: cw!, h: ch! } : null
  const floor = Math.max(0, Number(q.get('floor')) || 0)
  return { tier, bugs, seed: Number.isFinite(seed) ? seed : 7, level, bot: q.get('bot') === '1', size, cover, floor }
}

function writeParams(p: PageParams): void {
  const q = new URLSearchParams(location.search)
  q.set('tier', String(p.tier))
  q.set('bugs', p.bugs.join(','))
  q.set('seed', String(p.seed))
  if (p.bot) q.set('bot', '1')
  else q.delete('bot')
  history.replaceState(null, '', `?${q}`)
}

/** A car prototype on its old engine: what the scripts below know how to drive. */
const drive = (s: PlayState | null | undefined): DriveState | null => (s && !isClimb(s) && !isWorld(s) ? s : null)

/** The keys the keyboard driver drives with: the arrows. */
const DRIVE_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' } as const

/** The key that sends each packing command (BuildView's PACK_KEYS). */
const PACK_PRESS: Record<PackCommand, string> = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  rotate: 'q',
  place: ' ',
  next: 'Tab',
  done: 'Enter',
}

/**
 * The keyboard drives the game. Any panel control but a text box hands it back once used, so W drives after a tick in
 * the bug list and Enter ends the packing instead of pressing the tier button again.
 */
const handKeysBack = () => (document.activeElement as HTMLElement | null)?.blur()
const isTextBox = (t: EventTarget) => t instanceof HTMLInputElement && (t.type === 'text' || t.type === 'number')

export default function BuildsPart() {
  const [params, setParams] = useState(() => readParams(location.search))
  const [run, setRun] = useState(0)
  const [report, setReport] = useState<PlaytestReport | null>(null)
  const [said, setSaid] = useState('')
  const [, setTick] = useState(0)
  const view = useRef<BuildViewHandle>(null)
  const plan = useRef<{ stop: () => void; take: () => { at: number; key: string; down: boolean }[] } | null>(null)
  const cfg = BUILDS[TIERS[params.tier]!.build]
  const input = useMemo(() => ({ tier: params.tier, seed: params.seed, bugs: params.bugs, level: params.level }), [params])

  const change = (next: Partial<PageParams>) => {
    const p = { ...params, ...next }
    setParams(p)
    writeParams(p)
    setReport(null)
    setRun((r) => r + 1)
  }

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>
    w.__builds = {
      state: () => view.current?.state(),
      report: () => {
        const s = view.current?.state()
        return s && playtestReport(s)
      },
      reportBug: (words?: string) => view.current?.report(words),
      onScreen: () => {
        const s = view.current?.state()
        return s && bugsOnScreen(s)
      },
      botWants: () => {
        const s = drive(view.current?.state())
        return s && botInput(s)
      },
      // For a script that plays by real key presses: a person on the keyboard (keyDriver.ts) decides once a game tick
      // here, and each key they press or let go is queued with when; the script takes the queue and presses those keys
      // through the browser's input with the same spacing, so a tap stays a tap. The page reads them as anyone's keys.
      keyPlan: (react?: number) => {
        plan.current?.stop()
        const queue: { at: number; key: string; down: boolean }[] = []
        let next: ((s: DriveState) => DriveInput) | null = null
        let of: DriveState | null = null
        let held = { up: false, down: false, left: false, right: false }
        let tick = -1
        const id = setInterval(() => {
          const s = drive(view.current?.state())
          if (!s || s.phase === 'over' || s.tick === tick) return
          tick = s.tick
          if (of !== s) {
            of = s
            next = keyDriver({ seed: s.seed, react })
          }
          const i = next!(s)
          const want = { up: i.throttle > 0, down: i.throttle < 0, left: i.steer < 0, right: i.steer > 0 }
          const at = performance.now()
          for (const k of ['up', 'down', 'left', 'right'] as const) {
            if (want[k] !== held[k]) queue.push({ at, key: DRIVE_KEYS[k], down: want[k] })
          }
          held = want
          const press = i.choice !== null ? String(i.choice + 1) : i.pack ? PACK_PRESS[i.pack] : null
          if (press) queue.push({ at, key: press, down: true }, { at, key: press, down: false })
        }, 1000 / 60)
        plan.current = { stop: () => clearInterval(id), take: () => queue.splice(0) }
      },
      keyQueue: () => plan.current?.take() ?? [],
      quit: () => view.current?.quit(),
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key === 'r' && !e.repeat) {
        setReport(null)
        setRun((r) => r + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    // The side panel's found list and live readouts follow the game at a few frames a second.
    const id = setInterval(() => setTick((n) => n + 1), 250)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearInterval(id)
      plan.current?.stop()
    }
  }, [])

  const s = view.current?.state()
  const byFeature = new Map<FeatureId, BugId[]>()
  for (const id of BUG_IDS) byFeature.set(BUGS[id].feature, [...(byFeature.get(BUGS[id].feature) ?? []), id])
  const toggle = (id: BugId) => change({ bugs: params.bugs.includes(id) ? params.bugs.filter((b) => b !== id) : [...params.bugs, id] })
  const featureBugs = (f: FeatureId) => byFeature.get(f) ?? []

  return (
    <main className="bp">
      <section className="bp-stage">
        <header className="bp-bar">
          {/* (user, 2026-12-14) "VIBESLOP is a good name" */}
          <span className="bp-dot" />
          <b>VIBESLOP</b>
          <span className="bp-title">Playtest: {cfg.title}</span>
          <span className="bp-tag">{cfg.tagline}</span>
        </header>
        <div
          className="bp-window"
          style={{
            ...(params.size ? { width: params.size.w, height: params.size.h, aspectRatio: 'auto' } : {}),
            ...(params.floor > 0 ? ({ '--floor': `${params.floor}px` } as CSSProperties) : {}),
          }}
        >
          <BuildView
            key={run}
            ref={view}
            input={input}
            bot={params.bot}
            cover={params.cover}
            onReport={(r) => setReport(r)}
          />
          {params.floor > 0 && <div className="bp-floor" style={{ height: params.floor }} />}
          {params.cover && (
            <div
              className="bp-cover"
              style={{ left: params.cover.x, top: params.cover.y, width: params.cover.w, height: params.cover.h }}
            >
              facecam
            </div>
          )}
        </div>
        <p className="bp-keys">
          <kbd>WASD</kbd> drive; in the air, press <kbd>W</kbd> <kbd>S</kbd> to flip and <kbd>A</kbd> <kbd>D</kbd> to
          spin ·{' '}
          <kbd>H</kbd> horn · <kbd>B</kbd> or click: report a bug ·{' '}
          <kbd>1</kbd> <kbd>2</kbd> answer a card · <kbd>Esc</kbd> stop · <kbd>R</kbd> play again.
          Packing: arrows, <kbd>Space</kbd> pack, <kbd>Q</kbd> turn, <kbd>Tab</kbd> skip, <kbd>Enter</kbd> drive.
          On the cheese: <kbd>W</kbd> <kbd>S</kbd> trot, <kbd>A</kbd> <kbd>D</kbd> lean, <kbd>Space</kbd> held and let go jumps.
        </p>
      </section>

      <aside className="bp-panel" onClick={(e) => isTextBox(e.target) || handKeysBack()}>
        <h1>VIBESLOP builds</h1>
        <p className="bp-sub">The Roblox game you are vibe coding, one build per tier.</p>
        <div className="bp-tiers" role="radiogroup" aria-label="Tier">
          {TIERS.map((t) => (
            <button
              key={t.tier}
              type="button"
              role="radio"
              aria-checked={t.tier === params.tier}
              className={t.tier === params.tier ? 'bp-on' : ''}
              onClick={() => change({ tier: t.tier })}
            >
              <small>{t.tier}</small>
              {t.title}
            </button>
          ))}
        </div>

        <h2>
          Bugs switched on <span>{params.bugs.filter((b) => cfg.features.includes(BUGS[b].feature)).length}</span>
          <button type="button" className="bp-link" onClick={() => change({ bugs: BUG_IDS.filter((b) => cfg.features.includes(BUGS[b].feature)) })}>
            all
          </button>
          <button type="button" className="bp-link" onClick={() => change({ bugs: [] })}>
            none
          </button>
        </h2>
        <div className="bp-bugs">
          {cfg.features.length === 0 && <p className="bp-sub">An empty baseplate has nothing to break.</p>}
          {cfg.features.map((f) => (
            <fieldset key={f}>
              <legend>{FEATURES[f].name}</legend>
              {featureBugs(f).map((id) => (
                <label key={id} className={s?.seen[id] ? 'bp-seen' : ''}>
                  <input type="checkbox" checked={params.bugs.includes(id)} onChange={() => toggle(id)} />
                  <span>{BUGS[id].name}</span>
                  <em className={`bp-sev-${BUGS[id].severity}`}>{BUGS[id].severity}</em>
                </label>
              ))}
            </fieldset>
          ))}
        </div>

        <div className="bp-row">
          <label className="bp-check">
            <input type="checkbox" checked={params.bot} onChange={() => change({ bot: !params.bot })} /> Let the bot drive
          </label>
          <label className="bp-seed">
            Seed{' '}
            <input
              type="number"
              value={params.seed}
              onChange={(e) => change({ seed: Number(e.target.value) || 0 })}
              onKeyDown={(e) => e.key === 'Enter' && handKeysBack()}
            />
          </label>
        </div>

        <h2>Report what broke</h2>
        <form
          className="bp-say"
          onSubmit={(e) => {
            e.preventDefault()
            view.current?.report(said)
            setSaid('')
            handKeysBack()
          }}
        >
          <input value={said} onChange={(e) => setSaid(e.target.value)} placeholder="the wheels came off" aria-label="Say or type what broke" />
          <button type="button" onClick={() => view.current?.report()}>
            Report bug
          </button>
        </form>
        <ul className="bp-found">
          {s?.found.map((b) => <li key={b}>{BUGS[b].name}</li>)}
          {s && s.found.length === 0 && <li className="bp-sub">Nothing reported yet.</li>}
        </ul>

        {report && (
          <details className="bp-report" open>
            <summary>
              Playtest report: {report.endReason}, {report.goalReached ? 'goal reached' : 'goal not reached'}
            </summary>
            <pre>{JSON.stringify({ ...report, moments: `${report.moments.length} moments` }, null, 1)}</pre>
          </details>
        )}
      </aside>
    </main>
  )
}
