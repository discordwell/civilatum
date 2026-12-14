// Scores what the meter reported against a clip's manifest. Times are in the clip's own seconds.
//
//   readings: [{ t, talking, yelling }]   one per reading (every 50 ms)
//   starts:   [t]                          talk-start events, at the time the meter decided
//   yells:    [t]                          yell events
//
// Returns, per kind of segment: seconds, the share of readings that read talking and yelling, and the events inside;
// and for speech that starts after a pause, the delay from the voice's start to the talk-start event.
const SPEECHY = new Set(['speech', 'yell', 'loud', 'quiet'])

export function score(manifest, { readings, starts, yells }) {
  const segs = manifest.segments.filter((s) => s.kind !== 'beep')
  const end = manifest.seconds
  const inSeg = (t, s) => t >= s.start && t < s.end
  const byKind = {}
  for (const s of segs) {
    const key = s.kind + (s.what ? `:${s.what}` : '') + (s.under ? `:${s.under}` : '')
    const k = (byKind[key] ??= { kind: s.kind, n: 0, seconds: 0, readings: 0, talking: 0, yelling: 0, starts: 0, yells: 0 })
    k.n++
    k.seconds += s.end - s.start
    for (const r of readings) {
      if (!inSeg(r.t, s)) continue
      k.readings++
      if (r.talking) k.talking++
      if (r.yelling) k.yelling++
    }
    k.starts += starts.filter((t) => inSeg(t, s)).length
    k.yells += yells.filter((t) => inSeg(t, s)).length
  }
  const kinds = Object.fromEntries(
    Object.entries(byKind).map(([key, k]) => [
      key,
      {
        n: k.n,
        seconds: +k.seconds.toFixed(1),
        talkingShare: k.readings ? +(k.talking / k.readings).toFixed(3) : null,
        yellingShare: k.readings ? +(k.yelling / k.readings).toFixed(3) : null,
        talkStarts: k.starts,
        yellEvents: k.yells,
      },
    ]),
  )
  // Onset: speech segments after a pause of at least half a second.
  const delays = []
  let missed = 0
  segs.forEach((s, i) => {
    const prev = segs[i - 1]
    if (!SPEECHY.has(s.kind) || !prev || prev.kind !== 'pause' || prev.end - prev.start < 0.5) return
    const t = starts.find((x) => x >= s.start - 0.2 && x < s.end)
    if (t === undefined) missed++
    else delays.push(Math.round((t - s.start) * 1000))
  })
  delays.sort((a, b) => a - b)
  const q = (p) => (delays.length ? delays[Math.min(delays.length - 1, Math.floor(delays.length * p))] : null)
  // Yell segments caught, and yells anywhere else.
  const yellSegs = segs.filter((s) => s.kind === 'yell')
  const caught = yellSegs.filter((s) => yells.some((t) => t >= s.start && t < s.end + 0.3)).length
  const falseYells = yells.filter((t) => !yellSegs.some((s) => t >= s.start && t < s.end + 0.3)).length
  return {
    seconds: end,
    kinds,
    onset: { n: delays.length, missed, medianMs: q(0.5), p90Ms: q(0.9), maxMs: delays.length ? delays.at(-1) : null },
    yells: { segments: yellSegs.length, caught, falseYells },
  }
}

/** One line per kind, for a terminal. */
export function table(name, s) {
  const rows = Object.entries(s.kinds).map(
    ([k, v]) =>
      `  ${k.padEnd(24)} ${String(v.seconds).padStart(5)} s  talking ${pct(v.talkingShare)}  yelling ${pct(v.yellingShare)}  starts ${v.talkStarts}  yells ${v.yellEvents}`,
  )
  const o = s.onset
  return [
    `${name}  onset median ${o.medianMs ?? '-'} ms, p90 ${o.p90Ms ?? '-'} ms, max ${o.maxMs ?? '-'} ms (n ${o.n}, missed ${o.missed});  yells caught ${s.yells.caught}/${s.yells.segments}, false ${s.yells.falseYells}`,
    ...rows,
  ].join('\n')
}
const pct = (x) => (x === null ? '   -' : `${(x * 100).toFixed(0).padStart(3)}%`)
