// The clip of the day, where the stream was, playing over and over. The big scenes play again as they were: a big win, a
// match won or lost, a crash, ONESHOT. Anything else is a slow move over the still picture of the game it came from. With
// no clip there is your face, which did nothing all day.
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { CRASHES } from '../../content/coding'
import { GUESTS } from '../../content/mail'
import { makeEnding } from '../../deadwatch/ending/picture'
import { BIG_WIN_SEC } from '../../gacha/bigwin'
import { BigWinShow } from '../../gacha/BigWinShow'
import { Vtuber } from '../../senses/vtuber/Vtuber'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { useGrid } from '../desk/grid'
import { stillOf } from '../desk/stills'
import { headBox } from '../desk/stream'
import type { Box } from '../desk/stream'
import { YouFace } from '../senses/YouFace'
import { Crash } from '../windows/terminal/scenes/Crash'
import { OneShot } from '../windows/terminal/scenes/OneShot'

/** One time round: every big scene is this long. */
export const CLIP_SEC = BIG_WIN_SEC

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const GAMES: Partial<Record<PaneId, readonly string[]>> = {
  gacha: ['epic', 'rare', 'common', 'near miss', 'broke', 'legendary', 'jackpot'],
  deadwatch: ['multikill', 'headshot', 'death'],
  roblox: [
    'tier', 'tierUp', 'firstLook', 'fire', 'slop', 'itsBack', 'gag', 'filed', 'falseReport', 'trick', 'crash', 'goal', 'nearMiss', 'emptyBaseplate',
    'fall', 'save', 'thunk', 'hat', 'place', 'wow',
  ],
}

/** The game a moment came from, else the one that was on longest. */
function gameOf(s: GameState, kind: string): PaneId {
  const games = Object.keys(GAMES) as ('gacha' | 'deadwatch' | 'roblox')[]
  const sec = s.audience.today.shareSec
  return games.find((g) => GAMES[g]!.includes(kind)) ?? games.sort((a, b) => sec[b] - sec[a])[0]!
}

/** A scene that is drawn anew for every value of its clock, about twenty a second. */
function Again({ now, draw }: { now: () => number; draw: (sec: number) => ReactNode }) {
  const [sec, setSec] = useState(now)
  useEffect(() => {
    const id = window.setInterval(() => setSec(now()), 50)
    return () => window.clearInterval(id)
  }, [now])
  return draw(sec)
}

/** A match's ending, as Deadwatch drew it. */
function Match({ won, streak, now, cover }: { won: boolean; streak: number; now: () => number; cover: Box }) {
  const scene = useRef<HTMLCanvasElement>(null)
  const words = useRef<HTMLCanvasElement>(null)
  const live = useRef({ now, cover })
  live.current = { now, cover }
  useEffect(() => {
    const ending = makeEnding({ scene: scene.current!, words: words.current! })
    if (!ending) return
    let raf = requestAnimationFrame(function frame() {
      const { clientWidth: w, clientHeight: h } = scene.current!
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      for (const c of [scene.current!, words.current!]) {
        if (c.width !== Math.round(w * dpr)) c.width = Math.round(w * dpr)
        if (c.height !== Math.round(h * dpr)) c.height = Math.round(h * dpr)
      }
      ending.draw({ won, streak, sec: live.current.now(), w, h, dpr, cover: live.current.cover })
      raf = requestAnimationFrame(frame)
    })
    return () => {
      cancelAnimationFrame(raf)
      ending.dispose()
    }
  }, [won, streak])
  return (
    <>
      <canvas ref={scene} />
      <canvas ref={words} />
    </>
  )
}

export function ClipPicture({ s }: { s: GameState }) {
  const g = useGrid()
  const [from] = useState(() => (typeof performance === 'undefined' ? 0 : performance.now()))
  const [now] = useState(() => (): number => ((performance.now() - from) / 1000) % CLIP_SEC)
  const clip = s.audience.today.clip
  const win = s.gacha.best
  // Your face stands in the right corner all night.
  const cover = headBox(g)
  if (clip && win && clip.kind === win.slot)
    return (
      <div className="sm-clip win">
        <BigWinShow win={{ ...win, at: 0 }} now={now} cover={cover} from={() => ({ x: g.sw / 2, y: g.sh * 0.8 })} still={reduced()} onSlam={() => {}} />
      </div>
    )
  if (clip?.kind === 'victory' || clip?.kind === 'defeat')
    return (
      <div className="sm-clip match">
        <Match won={clip.kind === 'victory'} streak={s.deadwatch.streak} now={now} cover={cover} />
      </div>
    )
  if (clip?.source === 'terminal' && (clip.kind === 'crash' || clip.kind === 'oneshot')) {
    const words = CRASHES[Number(clip.about)] ?? CRASHES[0]!
    return (
      <div className="sm-clip term">
        <Again now={now} draw={(sec) => (clip.kind === 'crash' ? <Crash words={words} sec={sec} face={cover} /> : <OneShot sec={sec} face={cover} />)} />
      </div>
    )
  }
  const guest = s.guests.today.guests[0]
  if (clip?.kind === 'guests' && guest)
    return (
      <div className="sm-clip guest" style={{ '--ring': GUESTS[guest].color } as CSSProperties}>
        <i />
        <Vtuber who={guest} cut label={guest} mood="happy" />
        <b>{guest}</b>
      </div>
    )
  if (!clip) return <YouFace className="sm-clip" mood="bored" label="You, all day" />
  const pic = stillOf(gameOf(s, clip.kind), s, 'big')
  return <div className="sm-clip">{pic && <img src={pic} alt="" />}</div>
}
