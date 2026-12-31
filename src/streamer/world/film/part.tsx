// ?game=streamer&only=world-film: a dozen things that happen on the island, and the film that is made of each.
//   &clip=fall (scenes.ts), or `bot` whatever the game's own hands do  &long=6 pressed after so many seconds  &cut=0 which cut  &play=bigCheese  &hats=box,party  &strip=1 twenty-four pictures of it on a sheet, in place of the film  &upright=1 for a phone  &n=24
// From a script: film.strip('fall', 0) , film.big('fall', 0, 0.5) one picture in full size, film.times() what it costs.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { painter as paint } from '../draw'
import { create, step } from '../ride'
import type { Game, State, World } from '../types'
import { filmOf, type Film as Cut } from './cut'
import { forget, remember, type Tape } from './memory'
import { asked } from './worth'
import { make } from './make'
import { reel } from './reel'
import { SCENES, spotOf, type Scene } from './scenes'

const Reels = lazy(() => import('./reels/Reels'))
const query = new URLSearchParams(location.search)
const upright = query.get('upright') === '1'

let got: { w: World; game: Game } | null = null
async function island(): Promise<{ w: World; game: Game }> {
  if (got) return got
  const game = await GAMES[query.get('play') ?? 'bigCheese']!()
  return (got = { game, w: buildNow(game.maps?.(0) ?? game.map) })
}
/** He plays it, at once, and presses C at the end of it: `&long=` so many seconds. */
async function played(id: string): Promise<Tape> {
  const { w, game } = await island()
  const scene: Scene = SCENES.find((x) => x.id === id) ?? { id, at: 'start', long: 30, keys: () => (s: State) => game.bot(s.game, s, w) }
  forget()
  const s = create(w, { ride: game.ride, seed: 3, at: spotOf(w, scene), found: query.get('hats')?.split(',') ?? scene.hats })
  s.game = game.begin(s, w, 0)
  const keys = scene.keys()
  for (let i = 0; i < Number(query.get('long') ?? scene.long) * 60; i++) {
    const k = keys(s, w, i), input = game.input?.(s.game, s, w, k) ?? k
    step(w, s, input)
    game.step(s.game, s, w, input)
    remember(w, game, s, k)
  }
  return asked()!
}
function at<T>(work: Generator<void, T, void>): T {
  for (;;) {
    const x = work.next()
    if (x.done) return x.value
  }
}

/** `&reel=<name>` is one that somebody has directed (reels/), and not one of these. */
export default function FilmPart() {
  return query.get('reel') ? <Suspense fallback={null}><Reels /></Suspense> : <Clips />
}

function Clips() {
  const sheet = useRef<HTMLCanvasElement>(null)
  const [told, tell] = useState('')
  useEffect(() => {
    const canvas = document.createElement('canvas')
    const painter = paint(canvas)
    const films = new Map<string, Cut>()
    const film = async (id: string, n: number): Promise<Cut> => {
      const key = `${id} ${n}`
      if (!films.has(key)) films.set(key, at(filmOf(await played(id), n)))
      return films.get(key)!
    }
    const says = (f: Cut): string => `${f.great.what} ${f.great.name ?? ''} ${f.great.worth.toFixed(1)}: ${f.shots.map((x) => `${x.kind} ${((x.b - x.a) / 60).toFixed(1)}`).join(', ')}; ${(f.length / 60).toFixed(1)} s`
    const door = {
      film,
      /** So many pictures of it, evenly, on one sheet. */
      async strip(id: string, n = 0, many = 24, up = upright): Promise<string> {
        const f = await film(id, n), r = reel(f)
        const [w, h, cols] = up ? [540, 960, 8] : [960, 540, 4]
        Object.assign(canvas, { width: w, height: h })
        const [sw, sh] = up ? [270, 480] : [480, 270]
        const out = sheet.current!
        Object.assign(out, { width: cols * (sw + 4), height: Math.ceil(many / cols) * (sh + 4) })
        Object.assign(out.style, { width: `${out.width}px`, height: `${out.height}px` })
        const c = out.getContext('2d')!
        c.imageSmoothingQuality = 'high'
        let cut = -1
        for (let i = 0; i < many; i++) {
          const k = Math.round(((i + 0.5) / many) * f.length)
          r.draw(painter, k, w, h, { look: { fine: true } })
          const [x, y] = [(i % cols) * (sw + 4), Math.floor(i / cols) * (sh + 4)]
          c.drawImage(canvas, x, y, sw, sh)
          const now = f.shots.indexOf(f.shotAt(k))
          c.fillStyle = now === cut ? '#0008' : '#d22'
          c.fillRect(x, y, 120, 18)
          c.fillStyle = '#fff'
          c.font = '12px system-ui'
          c.fillText(`${(k / 60).toFixed(1)} ${f.shotAt(k).kind}`, x + 4, y + 13)
          cut = now
        }
        tell(says(f))
        return says(f)
      },
      async big(id: string, n = 0, u = 0.5, up = upright): Promise<string> {
        const f = await film(id, n), r = reel(f)
        const [w, h] = up ? [1080, 1920] : [1920, 1080]
        Object.assign(canvas, { width: w, height: h })
        r.draw(painter, Math.round(u > 1 ? u * 60 : u * f.length), w, h, { look: { fine: true } })
        const out = sheet.current!
        Object.assign(out, { width: w, height: h })
        Object.assign(out.style, { width: `${w}px`, height: `${h}px` })
        out.getContext('2d')!.drawImage(canvas, 0, 0)
        return says(f)
      },
    }
    const test = {
      ...door,
      /** Where the time goes when a file is made: milliseconds a picture, drawn alone, and with it handed over to the encoder. */
      async times(id: string): Promise<object> {
        const f = await film(id, 0), r = reel(f), n = Math.min(240, f.length)
        Object.assign(canvas, { width: 1920, height: 1080 })
        const gl = canvas.getContext('webgl2')!, one = new Uint8Array(4)
        const run = async (each: (i: number) => void, end = (): unknown => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one)): Promise<number> => {
          const from = performance.now()
          for (let i = 0; i < n; i++) each(i)
          await end()
          return Math.round(((performance.now() - from) / n) * 100) / 100
        }
        const out: Record<string, unknown> = { rules: await run((i) => r.to(i)), drawn: await run((i) => r.draw(painter, i, 1920, 1080, { look: { fine: true } })) }
        for (const hardwareAcceleration of ['prefer-hardware', 'prefer-software', 'no-preference'] as const) {
          const config: VideoEncoderConfig = { codec: 'avc1.64002a', width: 1920, height: 1080, bitrate: 8e6, framerate: 60, hardwareAcceleration, avc: { format: 'avc' } }
          if (!(await VideoEncoder.isConfigSupported(config)).supported) { out[hardwareAcceleration] = 'no'; continue }
          let size = 0
          const e = new VideoEncoder({ output: (c) => void (size += c.byteLength), error: console.error })
          e.configure(config)
          out[hardwareAcceleration] = await run((i) => { r.draw(painter, i, 1920, 1080, { look: { fine: true } }); const v = new VideoFrame(canvas, { timestamp: i * 16667 }); e.encode(v); v.close() }, () => e.flush())
          out[`${hardwareAcceleration} kB`] = Math.round(size / 1000)
          e.close()
        }
        return out
      },
      /** The file, and how long it took; `keep`: it is put on the page as something to save. */
      async file(id: string, n = 0, up = upright): Promise<object> {
        const f = await film(id, n)
        const from = performance.now()
        const made = await make(f, { canvas, painter }, { size: up ? [1080, 1920] : [1920, 1080], done: () => {}, gone: () => false })
        const took = performance.now() - from
        const a = document.createElement('a')
        Object.assign(a, { href: URL.createObjectURL(made.blob), download: `${id}${up ? '-up' : ''}.${made.name.split('.').at(-1)}` })
        a.click()
        return { ...made, blob: undefined, megabytes: Math.round(made.blob.size / 1e4) / 100, seconds: f.length / 60, took: Math.round(took) }
      },
    }
    Object.assign(window, { film: test })
    if (query.get('clip')) void door.strip(query.get('clip')!, Number(query.get('cut') ?? 0))
    return () => painter.dispose()
  }, [])
  return <main style={{ background: '#222', color: '#fff', minHeight: '100vh' }}>
    <canvas ref={sheet} style={{ display: 'block' }} />
    <p style={{ font: '13px system-ui', margin: 8 }}>{told}</p>
  </main>
}
