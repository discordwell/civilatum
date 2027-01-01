import { describe, expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { alp } from '../../map'
import { gladeOf } from './storm'

describe('the high meadow', () => {
  const w = buildNow(alp)
  it('leaves him on Greg while he is looked at, though he goes on holding W', () => {
    const s = create(w, { at: w.spots['meadow.above']!, ride: 'wheel', seed: 1 }), said = new Set<string>()
    let rang = 0
    for (let i = 0; i < 60 * 30 && !(rang && s.tick > rang + 60 * 8); i++) {
      step(w, s, { drive: 1 })
      for (const m of s.moments) if (m.tick === s.tick && (rang || m.kind === 'bell')) said.add(m.kind)
      if (!rang && said.has('bell')) rang = s.tick
    }
    expect(rang).toBeGreaterThan(0)
    expect(said).not.toContain('lost')
    expect(s.ride.at[1]).toBeGreaterThan(w.spots['meadow.view']!.at[1] + 18)
  })
  it('has forty clocks waiting', () => { expect(gladeOf(w)).toHaveLength(40) })
})
