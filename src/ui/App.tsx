// The frame of the game: the theme, the 1440x900 Stage, and which screen the state calls for. Title until a
// game starts, then the morning brief, the day, the night summary, and an ending.
// `?only=<part>` renders one part alone, in the box it gets in the game (with `?fixture=<name>` choosing the
// state), so each part can be built and screenshotted by itself. `?fixture=` also skips the title.
import './theme'
import { Component, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { initAudio } from './audio'
import { DemandPopup } from './hallway/DemandPopup'
import { HomeScreen } from './home/HomeScreen'
import { CloudTab } from './home/tabs/CloudTab'
import { FeedTab } from './home/tabs/FeedTab'
import { CallScene, PlanNote, PlanSheet } from './call/CallScene'
import { ResearchTab } from './home/tabs/ResearchTab'
import { Stage } from './kit'
import { KitGallery } from './kit/KitGallery'
import { PreviewPart } from './preview/PreviewPart'
import { AudioBench } from './audio/AudioBench'
import { BriefScreen } from './screens/BriefScreen'
import { EndingScreen } from './screens/EndingScreen'
import { endTrial, failTrial } from './screens/save'
import { SummaryScreen } from './screens/SummaryScreen'
import { TitleScreen } from './screens/TitleScreen'
import { WideNotice } from './screens/WideNotice'
import { DayScreen } from './shell/DayScreen'
import { Hud } from './shell/Hud'
import { Laptop } from './shell/Laptop'
import { Fanfare, PauseScreen } from './shell/Overlays'
import type { Phase } from '../sim/types'
import { useGame } from './store'
import { WorkScreen } from './work/WorkScreen'
import { WorldArtGallery } from './world/WorldArtGallery'
import { WorldView } from './world/WorldView'
import { RoomsGallery } from './world/RoomsGallery'
import './App.css'

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)

/** The box a part gets on the stage: the whole board, the HUD strip, the view area, a laptop's screen, or none. */
type Box = 'stage' | 'hud' | 'view' | 'work-screen' | 'home-screen' | 'raw'

const PARTS: Record<string, { box: Box; render: () => JSX.Element }> = {
  work: { box: 'work-screen', render: () => <WorkScreen /> },
  home: { box: 'home-screen', render: () => <HomeScreen /> },
  research: { box: 'home-screen', render: () => <ResearchTab /> },
  cloud: { box: 'home-screen', render: () => <CloudTab /> },
  feed: { box: 'home-screen', render: () => <FeedTab /> },
  // The walkable world, wherever the fixture stands you (?only=world&fixture=lobby); room and hallway are its old names.
  world: { box: 'view', render: () => <WorldView /> },
  hallway: { box: 'view', render: () => <WorldView /> },
  room: { box: 'view', render: () => <WorldView /> },
  preview: { box: 'view', render: () => <PreviewPart /> },
  audio: { box: 'raw', render: () => <AudioBench /> },
  hud: { box: 'hud', render: () => <Hud /> },
  demand: { box: 'stage', render: () => <DemandPopup /> },
  title: { box: 'stage', render: () => <TitleScreen onStart={() => {}} /> },
  brief: { box: 'stage', render: () => <BriefScreen /> },
  summary: { box: 'stage', render: () => <SummaryScreen /> },
  ending: { box: 'stage', render: () => <EndingScreen /> },
  day: { box: 'stage', render: () => <DayScreen /> },
  pause: { box: 'stage', render: () => <PauseScreen /> },
  // The improvement plan's call, your boss's, and the plan's two sheets (?only=call&fixture=hrAway, and &look=codex)
  call: { box: 'stage', render: () => <CallScene /> },
  plansheet: { box: 'stage', render: () => <PlanSheet /> },
  plannote: { box: 'stage', render: () => <PlanNote /> },
  fanfare: { box: 'stage', render: () => <FanfarePart /> },
  kit: { box: 'raw', render: () => <KitGallery /> },
  'world-art': { box: 'raw', render: () => <WorldArtGallery /> },
  'world-art-rooms': { box: 'raw', render: () => <RoomsGallery /> },
}

function PartBox({ box, children }: { box: Box; children: ReactNode }) {
  if (box === 'raw') return <>{children}</>
  const inner =
    box === 'work-screen' || box === 'home-screen' ? (
      <div className="app-view">
        <Laptop side={box === 'work-screen' ? 'work' : 'home'}>{children}</Laptop>
      </div>
    ) : (
      <div className={`app-${box}`}>{children}</div>
    )
  return <Stage>{inner}</Stage>
}

/** `?only=fanfare&tier=4`: the era fanfare for a tier (default: the state's tier), replayed on click. */
function FanfarePart() {
  const s = useGame()
  const tier = Number(params.get('tier')) || Math.max(1, s.project.tier)
  const [n, setN] = useState(0)
  return (
    <div className="app-fill" onClick={() => setN((x) => x + 1)}>
      <Fanfare key={n} tier={tier} onDone={() => {}} />
    </div>
  )
}

/** Browsers block sound until the player does something; start audio on the first press or click. */
function useAudioOnFirstGesture(): void {
  useEffect(() => {
    const start = () => {
      initAudio()
      window.removeEventListener('pointerdown', start, true)
      window.removeEventListener('keydown', start, true)
    }
    window.addEventListener('pointerdown', start, true)
    window.addEventListener('keydown', start, true)
    return () => {
      window.removeEventListener('pointerdown', start, true)
      window.removeEventListener('keydown', start, true)
    }
  }, [])
}

export function App() {
  useAudioOnFirstGesture()
  const only = params.get('only')
  const part = only ? PARTS[only] : undefined
  if (part) return <PartBox box={part.box}>{part.render()}</PartBox>
  return (
    <>
      <Stage>
        <Game />
      </Stage>
      <WideNotice />
    </>
  )
}

/** A screen that throws while drawing sends the page back to the title instead of leaving it black. */
class ScreenGuard extends Component<{ onCrash: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onCrash()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function Game() {
  const s = useGame()
  // A fixture is a game in progress, so it skips the title.
  const [started, setStarted] = useState(params.has('fixture'))
  // A Continue whose save could not draw: the title says it was discarded.
  const [lost, setLost] = useState(false)
  // Bedtime (or the bed) turns the lights out: the night summary fades up out of black.
  const phase = s.clock.phase
  const [seen, setSeen] = useState({ phase, nights: 0 })
  if (seen.phase !== phase) setSeen({ phase, nights: seen.nights + (seen.phase === 'day' && phase === 'summary' ? 1 : 0) })
  // A continued run's day has drawn. (If the day crashed instead, the guard's componentDidCatch already ran: React
  // calls it in the commit's layout phase, before this effect.)
  useEffect(() => {
    if (started && phase === 'day') endTrial()
  }, [started, phase])
  if (!started) return <TitleScreen lost={lost} onStart={() => setStarted(true)} />
  const crashed = () => {
    setLost(failTrial())
    setStarted(false)
  }
  return (
    <ScreenGuard onCrash={crashed}>
      {screenFor(phase)}
      {phase === 'summary' && seen.nights > 0 && <i key={seen.nights} className="app-lights-out" aria-hidden="true" />}
    </ScreenGuard>
  )
}

function screenFor(phase: Phase): JSX.Element {
  switch (phase) {
    case 'brief':
      return <BriefScreen />
    case 'day':
      return <DayScreen />
    case 'summary':
      return <SummaryScreen />
    case 'won':
    case 'lost':
      return <EndingScreen />
  }
}
