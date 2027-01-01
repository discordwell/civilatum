// ?game=streamer&only=launch&scene=show|site|card&at=28&name=...&size=small|huge&solo&play&still&hats=9&drawn
// The show is on the island, once that is built; `drawn` is the one without it. window.launchCost() says what the live ones take, window.launchSound() is all of its sound as a file (film.mjs).
// window.launchAt(9.2) goes to a second, and what is played from there waits for its buttons.
// H hides the controls. Play goes from Publish into the directory. Any key there brings up the ending.
import { lazy, Suspense, useEffect, useState } from 'react'
import { TitleCard, still } from '../builds/titles'
import type { CHANNELS } from '../content/login'
import { DEFAULT_CHANNEL } from '../identity/channel'
import { YouFace } from '../ui/senses/YouFace'
import { shipping } from '../ui/windows/facecam/you'
import { AllPlaying, directorySec } from './AllPlaying'
import { EndingCard, type RunReceipt } from './EndingCard'
import { LaunchShow } from './LaunchShow'
import { hats } from '../world/hats'
import { useStill } from './still'
import { asksAt, comesOf, launch, showAt } from './timing'
import { hurry, isReady, prepareShow } from './ready'
import './part.css'

const scenes = ['show', 'site', 'card'] as const
type Scene = typeof scenes[number]
const numbers = {
  small: { viewers: 3, tokens: 537, net: 4 },
  normal: { viewers: 173874, tokens: 784109, net: -412805 },
  huge: { viewers: 9932457, tokens: 10009328810, net: -9082123001 },
}
const params = new URLSearchParams(location.search)
const first = scenes.find(s => s === params.get('scene')) ?? 'show'
const initialSize = (Object.keys(numbers) as (keyof typeof numbers)[]).find(n => n === params.get('size')) ?? 'normal'
/** With both waits. */
const duration = { show: launch.end + 8, site: directorySec, card: 15 }
const cover = { show: launch.slam + 3, site: 1.65, card: still }
const ending = { title: 'Prompt Godhood', text: 'You never wrote a line of code. You never read one either.' }
const longName = 'one_more_prompt_i_promise'
const run = { seed: 7, hats: hats.slice(0, Number(params.get('hats') ?? 9)).map(h => h.id), names: ['greg_fan', 'PixelKid', 'mom_of_3', 'karinn_'] }

const Strip = lazy(() => import('./strips/Strip'))
/** `scene=strip&feed=gary`: what strips/shoot.mjs takes its pictures from. */
export default function LaunchPart() {
  return params.get('scene') === 'strip'
    ? <Suspense fallback={null}><Strip feed={params.get('feed') as keyof typeof CHANNELS | 'greg'}/></Suspense>
    : <Scenes/>
}

function Scenes() {
  const [scene, choose] = useState<Scene>(first)
  const [at, seek] = useState(Number(params.get('at') ?? (params.has('play') ? 0 : cover[first])))
  const [play, setPlay] = useState(params.has('play'))
  const [built, isBuilt] = useState(params.has('drawn'))
  useEffect(() => {
    hurry()
    // The island is enough to begin with: the alp comes while that is seen.
    if (!built) prepareShow().then(() => isBuilt(true), console.error)
    const look = window.setInterval(() => isReady()?.slop.on.done && (isBuilt(true), window.clearInterval(look)), 100)
    Object.assign(window, { launchAt: (t: number) => { setPlay(false); seek(t) }, launchCost: async () => (await import('./steam/Live')).cost, launchSound: async () => (await import('./tape')).tape() })
  }, [])
  const [name, rename] = useState(params.get('name') || DEFAULT_CHANNEL)
  const [size, resize] = useState(initialSize)
  const [solo, hide] = useState(params.has('solo'))
  const [quiet, freeze] = useState(params.has('still'))
  const systemStill = useStill()
  const reduced = systemStill || quiet
  const { viewers, tokens, net } = numbers[size], [pressed, press] = useState<{ take: number | null; release: number | null }>({ take: null, release: null })
  const l = { at: 0, viewers, ...comesOf(viewers), ...pressed }, { playing } = l
  const receipt: RunReceipt = {
    day: 10, time: '11:47 PM', longestFall: 27, bugsFound: 183, gamesDeleted: 5, things: 4, nonsense: 42_500,
    biggestWin: size === 'huge' ? 313079120 : 41208, faster: 34516, tokens, net,
  }

  function change(next: Scene, start = false) {
    choose(next)
    press({ take: null, release: null })
    seek(start ? 0 : cover[next])
    setPlay(start)
  }

  useEffect(() => {
    if (!play || reduced) return
    const origin = performance.now() - at * 1000
    function tick(now: number) {
      const elapsed = Math.max(0, (now - origin) / 1000)
      if (scene === 'show' && showAt({ at: 0, ...pressed }, elapsed).t >= launch.end) return change('site', true)
      seek(elapsed)
      frame = requestAnimationFrame(tick)
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [scene, play, reduced, pressed])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented) return
      if (e.target instanceof HTMLSelectElement) return
      if (e.target instanceof HTMLInputElement && e.key !== 'h' && e.key !== 'Enter') return
      if (e.key.toLowerCase() === 'h') hide(x => !x)
      else if (e.key === 'Tab' || e.target instanceof HTMLButtonElement) return
      else if (scene === 'site') change('card', play)
      else if (scene === 'card' && e.key === 'Enter') change('show')
      else if (scene === 'show' && play && shown.asks && (e.key === 'Enter' || e.key === ' ')) onPress()
      else if (e.key === ' ' && !reduced) toggle()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  function toggle() {
    if (!play && (at === cover[scene] || at >= duration[scene])) seek(0)
    setPlay(!play)
  }

  const t = reduced && scene !== 'show' ? cover[scene] : at
  // Gone to by hand the seconds are the show's own.
  const shown = play ? showAt(l, at) : { t: at, asks: asksAt(at), waited: 0 }
  const onPress = (): void => { if (shown.asks) press({ ...pressed, [shown.asks]: shown.waited }) }
  const face = <YouFace cut at={reduced ? still : t} pose={shipping({ at: 0, take: 0, release: 0 }, shown.t, false)} mood={shown.t >= launch.slam ? 'happy' : 'neutral'} voice={{ talk: 0 }}/>
  const time = at > duration[scene] ? at % duration[scene] : at
  return <div className="sm-root ln-part" data-solo={solo}>
    <div className="ln-stage">
      {scene === 'show' && <div className="ln-monitor">
        {built && <LaunchShow at={shown.t} life={at} asks={shown.asks} waited={shown.waited} onPress={onPress} l={l} name={name} face={face} run={run} still={quiet} late={params.has('drawn') ? -1 : Infinity}/>}
      </div>}
      {scene === 'site' && <AllPlaying at={t} name={name} playing={playing} still={reduced}/>}
      {scene === 'card' && <EndingCard game={<TitleCard build="bigCheese" at={still + t}/>}
        name={name} ending={ending} receipt={receipt} onGoOn={() => change('show')} onNewRun={() => change('show')}/>}
    </div>
    {!solo && <div className="ln-controls" onClick={e => {
      if (e.target instanceof HTMLButtonElement) e.target.blur()
    }}>
      {scenes.map(s => <button key={s} aria-pressed={scene === s} onClick={() => change(s)}>
        {{ show: 'Publish', site: 'Streamr.tv', card: 'Ending' }[s]}
      </button>)}
      <button disabled={reduced} onClick={toggle}>{play && !reduced ? 'Pause' : 'Play'}</button>
      <input aria-label="Seconds" type="range" step=".01" min="0" max={duration[scene]} value={time}
        disabled={reduced} onChange={e => { setPlay(false); seek(+e.target.value) }}/>
      <output>{time.toFixed(2)} s</output>
      <select aria-label="Channel" value={name} onChange={e => rename(e.target.value)}>
        {Array.from(new Set([DEFAULT_CHANNEL, 'Q', longName, name])).map(n =>
          <option key={n} value={n}>{n}</option>)}
      </select>
      <select aria-label="Numbers" value={size} onChange={e => resize(e.target.value as keyof typeof numbers)}>
        <option value="small">Small</option><option value="normal">Normal</option><option value="huge">Huge</option>
      </select>
      <label><input type="checkbox" checked={reduced} disabled={systemStill}
        onChange={e => freeze(e.target.checked)}/> Still</label>
      <button onClick={() => hide(true)}>Hide (H)</button>
    </div>}
  </div>
}
