// Prints a measure.mjs result file as Markdown tables: per kind of sound, the share read as talking and as yelling
// under each processing setting; then onsets and yells per clip.
//
//   node src/streamer/senses/voice/bench/summarize.mjs <measure.json>
import { readFileSync } from 'node:fs'

const runs = JSON.parse(readFileSync(process.argv[2], 'utf8')).filter((r) => !r.failed)
const settings = [...new Set(runs.map((r) => r.setting))]
const pct = (x) => (x === null || x === undefined ? '-' : `${Math.round(x * 100)}%`)

const rows = new Map() // "clip kind" -> setting -> { talking, yelling }
for (const r of runs.filter((r) => !r.calibrate)) {
  for (const [kind, v] of Object.entries(r.kinds)) {
    if (kind === 'pause') continue
    const key = `${r.clip} · ${kind}`
    if (!rows.has(key)) rows.set(key, {})
    rows.get(key)[r.setting] = v
  }
}
console.log(`| sound | ${settings.map((s) => `talking (${s})`).join(' | ')} | yelling (${settings[0]}) |`)
console.log(`|---|${settings.map(() => '---:').join('|')}|---:|`)
for (const [key, bySetting] of rows) {
  console.log(`| ${key} | ${settings.map((s) => pct(bySetting[s]?.talkingShare)).join(' | ')} | ${pct(bySetting[settings[0]]?.yellingShare)} |`)
}

console.log('\n| clip | setting | calibrated | talk onset median / p90 / max (ms) | yells caught | false yells |')
console.log('|---|---|---|---|---:|---:|')
for (const r of runs) {
  if (!r.onset.n && !r.yells.segments && !r.yells.falseYells) continue
  const o = r.onset
  console.log(`| ${r.clip} | ${r.setting} | ${r.calibrate ? 'yes' : 'no'} | ${o.medianMs ?? '-'} / ${o.p90Ms ?? '-'} / ${o.maxMs ?? '-'} | ${r.yells.caught}/${r.yells.segments} | ${r.yells.falseYells} |`)
}
const requests = runs.reduce((a, r) => a + r.requestsAfterStart.length, 0)
console.log(`\n${runs.length} runs; network requests after the microphone opened: ${requests}; page errors: ${runs.reduce((a, r) => a + r.errors.length, 0)}.`)
