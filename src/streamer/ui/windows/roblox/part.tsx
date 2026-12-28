// The Roblox window on its own: `?game=streamer&only=ui-windows-roblox&fixture=<lateRun|playtest|...>&scene=<idle|
// play|report|publish>`. idle: the build on autopilot with Play. play: the fixture's playtest, driven from the keys
// (the first window has focus). report: a whole playtest played by the builds' bot and filed, so the window shows what
// the sim filed. publish: 10,000 points with one feature left to stamp. It is drawn with two thirds of
// the stream and with half of it.
import { useEffect } from 'react'
import { MOUSE_FEATURES, botPlaytest } from '../../../builds'
import { drainOutbox } from '../../../sim/core'
import { TOTAL_POINTS, buildTo, stamp } from '../../../sim/systems/build'
import { addPane } from '../../../sim/systems/desk'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { act, getState, refresh, startTicker } from '../../store'
import { query } from '../../url'
import { Sample } from '../../desk/Sample'
import '../../desk/desk.css'

const SCENES = ['idle', 'play', 'report', 'publish'] as const
type Scene = (typeof SCENES)[number]

function setUp(scene: Scene): void {
  const s = getState()
  drainOutbox(s) // the fixture's earlier days are old news
  if (s.clock.phase === 'offline') act({ type: 'clock/goLive' })
  addPane(s, 'roblox')
  if (scene === 'publish') {
    buildTo(s, TOTAL_POINTS)
    stamp(s, MOUSE_FEATURES.slice(0, -1))
  }
  if ((scene === 'play' || scene === 'report') && !s.build.playtest) act({ type: 'build/playtest' })
  if (scene === 'report') {
    const pt = s.build.playtest!
    act({ type: 'build/report', report: botPlaytest({ tier: pt.tier, seed: pt.seed, bugs: pt.bugs }) })
  }
  if ((scene === 'idle' || scene === 'publish') && s.build.playtest) s.build.playtest = null
  s.desk.focus = 'roblox'
  refresh()
}

const scene: Scene = (SCENES as readonly string[]).includes(query().get('scene') ?? '')
  ? (query().get('scene') as Scene)
  : 'idle'
setUp(scene)

export default function RobloxPart() {
  useEffect(() => installKeys(), [])
  useEffect(() => (query().get('run') === '1' || scene === 'play' ? startTicker() : undefined), [])
  return (
    <Root>
      <div className="sm-screen rp-page">
        <style>{CSS}</style>
        <nav>
          {SCENES.map((x) => (
            <a key={x} className={x === scene ? 'on' : ''} href={`?game=streamer&only=ui-windows-roblox&fixture=${query().get('fixture') ?? 'lateRun'}&scene=${x}&seed=7`}>
              {x}
            </a>
          ))}
        </nav>
        <div className="rp-row">
          <Sample pane="roblox" form="wide" focused />
          {/* One playtest is driven by one window: a second would send its moments twice. */}
          {scene !== 'play' && <Sample pane="roblox" form="half" />}
        </div>
      </div>
    </Root>
  )
}

const CSS = `
.rp-page { padding: 16px 20px; display: flex; flex-direction: column; gap: 14px; overflow: hidden; }
.rp-page nav { display: flex; gap: 6px; }
.rp-page nav a { padding: 4px 10px; border-radius: 6px; color: var(--sm-text-2); text-decoration: none; font-weight: 650;
  background: rgba(214,236,240,.06); }
.rp-page nav a.on { color: var(--sm-text); background: rgba(214,236,240,.16); }
.rp-row { display: flex; gap: 16px; align-items: flex-start; }
`
