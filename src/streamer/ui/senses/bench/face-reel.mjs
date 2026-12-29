// Where the big-face line must sit (SPEC 11): a reel of CREMA-D actors saying one line at each acted intensity (LO,
// MD, HI), played to the camera part page as a fake webcam, and every mood the camera reported, kept for face-line.ts
// to score against the game's rule. Uses the camera library's own scheme: each segment is stamped with its number in a
// strip along the bottom, and the resting face is read again whenever an actor's calibration clip comes on.
//
//   node src/streamer/ui/senses/bench/face-reel.mjs fetch <crema dir>
//       downloads the clips (CREMA-D, ODbL 1.0 + DbCL 1.0) for 14 actors the face spike never fitted or tested on
//   node src/streamer/ui/senses/bench/face-reel.mjs reel <crema dir> <out dir>
//       -> <out>/intensity.mjpeg + intensity.json
//   BASE=http://127.0.0.1:5451/ node src/streamer/ui/senses/bench/face-reel.mjs record <out dir>
//       -> <out>/intensity-record.json (a dev server or a build must be serving BASE)
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

export const ACTORS = ['1010', '1014', '1017', '1018', '1019', '1026', '1040', '1041', '1044', '1045', '1046', '1047',
  '1054', '1056']
const LINES = ['HAP_LO', 'HAP_MD', 'HAP_HI', 'ANG_LO', 'ANG_MD', 'ANG_HI', 'DIS_LO', 'DIS_MD', 'DIS_HI']
const TRUTH = { HAP: 'happy', ANG: 'frustrated', DIS: 'frustrated' }
const URL_OF = (name) =>
  `https://media.githubusercontent.com/media/CheyneyComputerScience/CREMA-D/master/VideoFlash/${name}.flv`
const FIT = 'scale=640:480:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(oh-ih)/2:color=0x202020,setsar=1'
const NOISE = ['-f', 'lavfi', '-i', 'color=c=0x141414:s=640x480:r=30,noise=alls=18:allf=t']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function marker(id) {
  const boxes = ['drawbox=x=0:y=464:w=640:h=16:color=black:t=fill', 'drawbox=x=0:y=464:w=40:h=16:color=white:t=fill']
  for (let bit = 0; bit < 12; bit++)
    if ((id >> (11 - bit)) & 1) boxes.push(`drawbox=x=${(bit + 2) * 40}:y=464:w=40:h=16:color=white:t=fill`)
  return boxes.join(',')
}

const duration = (file) =>
  Number(String(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).stdout))

function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-loglevel', 'error', '-y', ...args])
    let err = ''
    p.stderr.on('data', (d) => (err += d))
    p.on('exit', (code) => (code ? reject(new Error(err)) : resolve()))
  })
}

async function fetchClips(dir) {
  mkdirSync(dir, { recursive: true })
  for (const a of ACTORS)
    for (const c of ['NEU_XX', ...LINES]) {
      const name = `${a}_IEO_${c}`
      const file = join(dir, `${name}.flv`)
      if (existsSync(file)) continue
      const res = await fetch(URL_OF(name), { headers: { 'User-Agent': 'streamer-bench/1.0' } })
      if (res.ok) writeFileSync(file, Buffer.from(await res.arrayBuffer()))
      else console.log(`missing ${name}: ${res.status}`)
    }
}

async function buildReel(dir, out) {
  const tmp = join(out, 'segments')
  rmSync(tmp, { recursive: true, force: true })
  mkdirSync(tmp, { recursive: true })
  const segs = []
  let start = 0
  const add = (seg, input, filter, dur) => {
    const id = segs.length + 1
    segs.push({ id, dur: +dur.toFixed(3), start: +start.toFixed(3), ...seg, ff: { input, filter: `${filter},fps=30,format=yuvj420p,${marker(id)}` } })
    start += dur
  }
  add({ kind: 'gap', truth: 'away', what: 'lead-in while the tracker loads' }, NOISE, 'null', 6)
  for (const a of ACTORS) {
    const calib = join(dir, `${a}_IEO_NEU_XX.flv`)
    if (!existsSync(calib)) continue
    add({ kind: 'gap', truth: 'away', what: 'camera covered' }, NOISE, 'null', 1)
    add({ kind: 'calib', truth: 'neutral', actor: a, clip: `${a}_IEO_NEU_XX` }, ['-i', calib],
      `loop=loop=-1:size=600,setpts=N/30/TB,${FIT}`, 3.2)
    for (const line of LINES) {
      const file = join(dir, `${a}_IEO_${line}.flv`)
      if (!existsSync(file)) continue
      const [emotion, level] = line.split('_')
      add({ kind: 'test', truth: TRUTH[emotion], level, emotion, actor: a, clip: `${a}_IEO_${line}` }, ['-i', file], FIT,
        duration(file))
    }
  }
  const file = (s) => join(tmp, `${String(s.id).padStart(4, '0')}.mkv`)
  const jobs = segs.map((s) => () =>
    ffmpeg([...s.ff.input, '-t', String(s.dur), '-vf', s.ff.filter, '-an', '-c:v', 'mjpeg', '-q:v', '5', file(s)]))
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (jobs.length) await jobs.shift()()
  }))
  writeFileSync(join(tmp, 'list.txt'), segs.map((s) => `file '${file(s)}'`).join('\n'))
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', join(tmp, 'list.txt'), '-c', 'copy', '-f', 'mjpeg',
    join(out, 'intensity.mjpeg')])
  rmSync(tmp, { recursive: true, force: true })
  const seconds = +start.toFixed(3)
  writeFileSync(join(out, 'intensity.json'),
    JSON.stringify({ reel: 'intensity', seconds, segments: segs.map(({ ff, ...s }) => s) }, null, 1))
  console.log(`${segs.length} segments, ${seconds} s`)
}

/** In the page: every mood the camera reports, with the reel segment on screen (read off the stamp). */
function installRecorder(calibIds) {
  const sense = window.cameraPart.sense
  const rec = { moods: [], statuses: [], segStarts: {}, lastSeg: -1 }
  window.__rec = rec
  const ctx = new OffscreenCanvas(640, 16).getContext('2d', { willReadFrequently: true })
  let video = null
  const marker = () => {
    const h = video.videoHeight
    ctx.drawImage(video, 0, h - 16 * (h / 480), video.videoWidth, 16 * (h / 480), 0, 0, 640, 16)
    const px = ctx.getImageData(0, 0, 640, 16).data
    const lum = (cell) => {
      let s = 0
      for (let y = 5; y < 11; y++)
        for (let x = cell * 40 + 14; x < cell * 40 + 26; x++) {
          const i = (y * 640 + x) * 4
          s += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11
        }
      return s / 72
    }
    const hi = lum(0), lo = lum(1)
    if (hi - lo <= 60) return -1
    let id = 0
    for (let c = 2; c < 14; c++) id = (id << 1) | (lum(c) > (hi + lo) / 2 ? 1 : 0)
    return id
  }
  sense.subscribe((e) => {
    if (e.type === 'status') rec.statuses.push({ at: e.at, status: e.status })
    const stream = sense.snapshot().preview
    if (!video && stream) {
      video = document.createElement('video')
      video.muted = true
      video.srcObject = stream
      video.play()
    }
    const seg = video && video.readyState >= 2 ? marker() : -1
    if (seg >= 0 && seg !== rec.lastSeg) {
      rec.segStarts[seg] ??= e.at
      if (calibIds.includes(seg)) sense.recalibrate()
      rec.lastSeg = seg
    }
    if (e.type === 'mood') rec.moods.push({ seg, at: e.at, mood: e.mood, strength: e.strength })
  })
}

async function record(out) {
  const base = process.env.BASE ?? 'http://127.0.0.1:5451/'
  const manifest = JSON.parse(readFileSync(join(out, 'intensity.json'), 'utf8'))
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    args: ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${join(out, 'intensity.mjpeg')}`],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['camera'] })
  const page = await context.newPage()
  await page.goto(`${base}?game=streamer&only=senses-camera`)
  await page.waitForFunction(() => window.cameraPart)
  await page.evaluate(installRecorder, manifest.segments.filter((s) => s.kind === 'calib').map((s) => s.id))
  await page.getByRole('button', { name: /Turn the camera on/ }).click()
  const last = manifest.segments.at(-1).id
  const t0 = Date.now()
  for (;;) {
    await sleep(3000)
    const seg = await page.evaluate(() => window.__rec.lastSeg)
    process.stdout.write(`\r${Math.round((Date.now() - t0) / 1000)} s, segment ${seg} of ${last}   `)
    if (seg === last) {
      await sleep(manifest.segments.at(-1).dur * 1000 + 500)
      break
    }
    if (Date.now() - t0 > (manifest.seconds + 60) * 1000) break
  }
  const rec = await page.evaluate(() => window.__rec)
  await browser.close()
  console.log()
  writeFileSync(join(out, 'intensity-record.json'), JSON.stringify({ reel: 'intensity', rec }))
}

const [cmd, a, b] = process.argv.slice(2)
if (cmd === 'fetch') await fetchClips(a)
else if (cmd === 'reel') await buildReel(a, b)
else if (cmd === 'record') await record(a)
else console.log('usage: face-reel.mjs fetch <crema dir> | reel <crema dir> <out dir> | record <out dir>')
