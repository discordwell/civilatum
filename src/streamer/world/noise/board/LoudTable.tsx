import { useEffect, useMemo, useState } from 'react'
import type { Group, Row } from '../check'

const GROUPS: readonly (readonly [Group, string])[] = [
  ['desk', "The desk's other games"], ['tour', 'The twelve chapters'], ['real', 'The island and the games, played by their bots'], ['thunk', 'The thunk, on each floor'], ['thing', 'Things, hit at full speed'], ['creature', 'Animals and people'], ['word', 'He makes the noise himself'], ['squeak', 'He squeaks'], ['special', 'Heard once'],
]
/** The scale, in decibels. */
const [LOW, HIGH] = [-56, -10]
const x = (db: number) => `${(Math.max(0, Math.min(1, (db - LOW) / (HIGH - LOW))) * 100).toFixed(1)}%`

/** How loud everything is, beside the desk's other games. The dot is its loudest third of a second, the bar goes back to all of it. */
export function LoudTable() {
  const [rows, setRows] = useState<Row[]>([])
  const [done, setDone] = useState<number | null>(null)
  const measure = async () => {
    const { noiseCheck } = await import('../check')
    setRows([])
    setDone(0)
    const all: Row[] = []
    await noiseCheck((row, part) => {
      all.push(row)
      setRows([...all])
      setDone(part)
    })
  }
  useEffect(() => {
    void import('../check').then((c) => Object.assign(window, { noiseCheck: c.noiseCheck, noiseJobs: c.JOBS, noiseWeight: c.weight }))
    return () => void Reflect.deleteProperty(window, 'noiseCheck')
  }, [])
  const wrong = useMemo(() => rows.filter((r) => r.problems.length), [rows])
  return (
    <section className="wn-loud">
      <div className="wn-title">
        <h2>How loud</h2>
        <button onClick={() => void measure()} disabled={done !== null && done < 1}>{done === null ? 'Measure everything' : done < 1 ? `${Math.round(done * 100)}%` : 'Measure again'}</button>
        {done === 1 && <p className={wrong.length ? 'bad' : ''}>{wrong.length ? `${wrong.length} are not as they should be` : `All ${rows.length} are as they should be`}</p>}
      </div>
      {rows.length > 0 && (
        <div className="wn-table" data-done={done === 1}>
          {GROUPS.map(([group, title]) => {
            const list = rows.filter((r) => r.group === group)
            return list.length > 0 && (
              <div key={group} className={`wn-group ${group}`}>
                <h3>{title}</h3>
                <div className="wn-scale" aria-hidden>{[-50, -40, -30, -20].map((d) => <span key={d} style={{ left: x(d) }}>{d} dB</span>)}</div>
                {list.map((r) => (
                  <div key={r.name} className={`wn-row ${r.problems.length ? 'bad' : ''}`} title={`Loudest third of a second ${r.loudDb.toFixed(1)} dB, all of it ${r.heardDb.toFixed(1)} dB, peak ${r.peak.toFixed(2)}, ${r.length.toFixed(1)} s${r.voices ? `, at most ${r.voices} voices` : ''}`}>
                    <span className="n">{r.name}{r.problems.length > 0 && <em>{r.problems.join(', ')}</em>}</span>
                    <span className="g"><i style={{ left: x(Math.min(r.heardDb, r.loudDb)), right: `calc(100% - ${x(Math.max(r.heardDb, r.loudDb))})` }} /><b style={{ left: x(r.loudDb) }} /></span>
                    <span className="v">{r.loudDb.toFixed(0)}</span>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
