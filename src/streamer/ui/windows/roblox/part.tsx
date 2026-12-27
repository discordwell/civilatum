// The Roblox window on its own: `?game=streamer&only=ui-windows-roblox&fixture=<lateRun|playtest|...>&scene=<idle|
// play|report|publish>`. idle: the build on autopilot with Play. play: the fixture's playtest, driven from the keys
// (the first window has focus). report: a whole playtest played by the builds' bot and filed, so the window shows what
// the sim filed. publish: 10,000 points with one feature left to stamp. The window is drawn at its smallest (4x3) and
// at the on-stream size of the Show and build layout (7x5).
import { useEffect } from 'react'
import { MOUSE_FEATURES, botPlaytest } from '../../../builds'
import { drainOutbox } from '../../../sim/core'
import { TOTAL_POINTS, buildTo, stamp } from '../../../sim/systems/build'
import { addPane } from '../../../sim/systems/desk'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { act, getState, refresh, startTicker } from '../../store'
import { query } from '../../url'
import RobloxBody from './body'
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

function Sample({ w, h, focused }: { w: number; h: number; focused: boolean }) {
  const width = 110 * w + 8 * (w - 1)
  const height = 96 * h + 8 * (h - 1)
  const s = getState()
  return (
    <figure className="rp-sample" style={{ width, height }}>
      <figcaption>
        {s.build.playtest ? 'Playtest' : 'Roblox'} <small>{`${w}x${h}`}</small>
      </figcaption>
      <div className="sm-win-body" style={{ height: height - 32 }}>
        <RobloxBody pane="roblox" cells={{ w, h }} onAir={false} focused={focused} />
      </div>
    </figure>
  )
}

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
          <Sample w={7} h={5} focused />
          {/* One playtest is driven by one window: a second would send its moments twice. */}
          {scene !== 'play' && <Sample w={4} h={3} focused={false} />}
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
.rp-sample { margin: 0; display: flex; flex-direction: column; border-radius: 12px; overflow: hidden;
  background: var(--sm-glass); box-shadow: var(--sm-shadow-window); }
.rp-sample figcaption { height: 32px; flex: none; display: flex; align-items: center; gap: 6px; padding: 0 12px;
  font-weight: 650; color: var(--sm-text-2); background: var(--sm-glass-bar); }
.rp-sample figcaption small { color: var(--sm-text-3); font-weight: 500; }
`
