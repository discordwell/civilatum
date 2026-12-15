// Builds the footage Chrome plays as a fake webcam for check/measure.mjs: 640x480 MJPEG at 30 fps, each segment
// stamped with its number in a strip of 16 black and white cells along the bottom 16 rows (the face spike's scheme),
// so every reading can be matched to the footage it came from. Built from the face spike's local footage, which is
// not in git (CREMA-D, ODbL 1.0 + DbCL 1.0; Wikimedia Commons stills and clips, licences in its sources.json).
//   node src/streamer/senses/camera/check/reel.mjs <spike folder> <out folder>
//   -> <out>/accuracy.mjpeg + .json   the 16 held-out actors (calibration clip played to 3.2 s, then their lines),
//                                     bored and control stills held 12 s each, an empty desk
//   -> <out>/probe.mjpeg + .json      one face resting, winking each eye, tilted each way, then leaving
//   -> <out>/face.mjpeg + .json       one actor talking from the first frame, for timing and frame-rate runs
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [spike, out] = process.argv.slice(2)
if (!spike || !out) throw new Error('usage: reel.mjs <spike folder> <out folder>')
const raw = join(spike, 'footage/raw')
const tmp = join(out, 'segments')
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp, { recursive: true })
const sources = JSON.parse(readFileSync(join(spike, 'footage/sources.json'), 'utf8'))

const TRUTH = { NEU: 'neutral', HAP: 'happy', ANG: 'frustrated', DIS: 'frustrated' }
const FIT = 'scale=640:480:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(oh-ih)/2:color=0x202020,setsar=1'
const NOISE = ['-f', 'lavfi', '-i', 'color=c=0x141414:s=640x480:r=30,noise=alls=18:allf=t']

function marker(id) {
  const boxes = ['drawbox=x=0:y=464:w=640:h=16:color=black:t=fill', 'drawbox=x=0:y=464:w=40:h=16:color=white:t=fill']
  for (let bit = 0; bit < 12; bit++)
    if ((id >> (11 - bit)) & 1) boxes.push(`drawbox=x=${(bit + 2) * 40}:y=464:w=40:h=16:color=white:t=fill`)
  return boxes.join(',')
}

const duration = (file) => {
  const res = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  return Number(String(res.stdout))
}

function reel(name) {
  const segs = []
  const add = (seg, input, filter, dur) => {
    const id = segs.length + 1
    const ffmpeg = { input, filter: `${filter},fps=30,format=yuvj420p,${marker(id)}` }
    segs.push({ id, dur: +dur.toFixed(3), ...seg, ffmpeg })
  }
  return {
    name,
    segs,
    gap: (dur = 1, what = 'camera covered') => add({ kind: 'gap', truth: 'away', what }, NOISE, 'null', dur),
    still: (seg, file, dur) => add(seg, ['-loop', '1', '-framerate', '30', '-i', file], FIT, dur),
    // A clip asked for longer than it runs starts over (flv cannot be seeked, so the frames loop in memory).
    clip: (seg, file, dur) => add(seg, ['-i', file], dur ? `loop=loop=-1:size=600,setpts=N/30/TB,${FIT}` : FIT,
      dur ?? duration(file)),
  }
}

const crema = (actor, emotion, role = 'test') =>
  sources.crema.clips.filter((c) =>
    c.split === 'test' && c.actor === actor && c.role === role && (!emotion || c.emotion === emotion))
const cremaFile = (c) => join(raw, 'crema', `${c.name}.flv`)

const accuracy = reel('accuracy')
accuracy.gap(6, 'lead-in while the tracker loads')
for (const { actor } of sources.crema.testActors) {
  accuracy.gap()
  // The camera reads a resting face over 2.5 s of face in view: the calibration clip plays on to 3.2 s.
  const [calib] = crema(actor, 'NEU', 'calib')
  accuracy.clip({ kind: 'calib', truth: 'neutral', set: 'crema', actor, clip: calib.name }, cremaFile(calib), 3.2)
  for (const c of crema(actor).filter((c) => TRUTH[c.emotion]))
    accuracy.clip({ kind: 'test', truth: TRUTH[c.emotion], set: 'crema', actor, clip: c.name }, cremaFile(c))
}
// A still face held long enough for the stillness that bored rests on; two stills of held-out actors as controls.
for (const c of sources.commons.filter((c) => c.truth === 'bored')) {
  accuracy.gap()
  accuracy.still({ kind: 'test', truth: 'bored', set: 'stills', clip: c.file }, join(raw, 'commons', c.file), 12)
}
for (const [actor, emotion, truth] of [['1058', 'NEU', 'neutral'], ['1029', 'HAP', 'happy']]) {
  const [c] = crema(actor, emotion)
  const png = join(tmp, `${c.name}.png`)
  spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '1.0', '-i', cremaFile(c), '-frames:v', '1', png])
  accuracy.gap()
  accuracy.still({ kind: 'test', truth, set: 'control-stills', clip: c.name }, png, 12)
}
accuracy.still({ kind: 'test', truth: 'away', set: 'empty', clip: 'Desktop_after_work_Unsplash_.jpg' },
  join(raw, 'commons', 'Desktop_after_work_Unsplash_.jpg'), 4)

// The probe: one face from the Commons blinking clip, its eyes open, then with one eye closed (the left or right half
// of the frame taken from a frame where both are shut), then tilted 20 degrees each way, then gone.
const probe = reel('probe')
const blink = join(raw, 'commons', '20140529_-_Blinking.webm')
const frameAt = (sec, png) =>
  spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(sec), '-i', blink, '-frames:v', '1', png])
const open = join(tmp, 'open.png'), shut = join(tmp, 'shut.png')
frameAt(1.75, open)
frameAt(0, shut)
const half = (side, png) => {
  const graph = side === 'right'
    ? '[1:v]crop=iw/2:ih:iw/2:0[h];[0:v][h]overlay=W/2:0'
    : '[1:v]crop=iw/2:ih:0:0[h];[0:v][h]overlay=0:0'
  spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', open, '-i', shut, '-filter_complex', graph, png])
}
// The image's right half shows the player's left eye: the camera faces them.
const theirLeftShut = join(tmp, 'their-left-shut.png'), theirRightShut = join(tmp, 'their-right-shut.png')
half('right', theirLeftShut)
half('left', theirRightShut)
probe.gap(6, 'lead-in while the tracker loads')
probe.still({ kind: 'calib', truth: 'neutral', set: 'probe', clip: 'eyes open' }, open, 4)
probe.still({ kind: 'probe', set: 'probe', clip: "the player's left eye shut" }, theirLeftShut, 3)
probe.still({ kind: 'probe', set: 'probe', clip: 'eyes open' }, open, 2)
probe.still({ kind: 'probe', set: 'probe', clip: "the player's right eye shut" }, theirRightShut, 3)
// ffmpeg's rotate turns clockwise for a positive angle, as the camera sees it.
for (const [deg, way] of [[20, 'clockwise'], [-20, 'anticlockwise']]) {
  probe.still({ kind: 'probe', set: 'probe', clip: `head tilted 20 degrees ${way}`, rollDeg: deg }, open, 3)
  const seg = probe.segs.at(-1).ffmpeg
  seg.filter = seg.filter.replace('setsar=1', `setsar=1,rotate=${deg}*PI/180:fillcolor=0x202020`)
}
probe.gap(3, 'the player leaves')

// A face in view from the first frame, talking, for timing and frame-rate runs: one held-out actor's lines.
const face = reel('face')
for (const c of crema('1001'))
  face.clip({ kind: 'test', truth: TRUTH[c.emotion] ?? null, set: 'crema', actor: '1001', clip: c.name }, cremaFile(c))

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-loglevel', 'error', '-y', ...args])
    let err = ''
    p.stderr.on('data', (d) => (err += d))
    p.on('exit', (code) => (code ? reject(new Error(`ffmpeg ${args.join(' ')}\n${err}`)) : resolve()))
  })
}

const only = process.argv.slice(4)
for (const r of [accuracy, probe, face].filter((r) => !only.length || only.includes(r.name))) {
  const file = (s) => join(tmp, `${r.name}-${String(s.id).padStart(4, '0')}.mkv`)
  const jobs = r.segs.map((s) => () =>
    run([...s.ffmpeg.input, '-t', String(s.dur), '-vf', s.ffmpeg.filter, '-an', '-c:v', 'mjpeg', '-q:v', '3', file(s)]))
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (jobs.length) await jobs.shift()()
  }))
  writeFileSync(join(tmp, `${r.name}.txt`), r.segs.map((s) => `file '${file(s)}'`).join('\n'))
  await run(['-f', 'concat', '-safe', '0', '-i', join(tmp, `${r.name}.txt`), '-c:v', 'mjpeg', '-q:v', '3', '-r', '30',
    '-f', 'mjpeg', join(out, `${r.name}.mjpeg`)])
  let t = 0
  const segments = r.segs.map(({ ffmpeg, ...s }) => {
    const seg = { ...s, start: +t.toFixed(3) }
    t += s.dur
    return seg
  })
  const manifest = { reel: r.name, seconds: +t.toFixed(1), segments }
  writeFileSync(join(out, `${r.name}.json`), JSON.stringify(manifest, null, 1))
  console.log(`${r.name}: ${segments.length} segments, ${t.toFixed(1)} s`)
}
rmSync(tmp, { recursive: true, force: true })
