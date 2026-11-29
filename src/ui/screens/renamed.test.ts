import { describe, expect, it } from 'vitest'
import { carryOldKeys } from './renamed'

function memoryStorage(init: Record<string, string>): Storage {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  }
}

describe('the rename to Civilatum', () => {
  it("carries a player's save, best scores and mute setting over from the old keys", () => {
    const st = memoryStorage({ 'civilatus/save': '{"v":1}', 'civilatus/best': '{"standard":7}', 'civilatus.muted': '1', other: 'x' })
    carryOldKeys(st)
    expect(st.getItem('civilatum/save')).toBe('{"v":1}')
    expect(st.getItem('civilatum/best')).toBe('{"standard":7}')
    expect(st.getItem('civilatum.muted')).toBe('1')
    expect(st.getItem('civilatus/save')).toBeNull()
    expect(st.getItem('other')).toBe('x')
  })
  it('never overwrites a key the new name already has', () => {
    const st = memoryStorage({ 'civilatus/best': '{"standard":9}', 'civilatum/best': '{"standard":5}' })
    carryOldKeys(st)
    expect(st.getItem('civilatum/best')).toBe('{"standard":5}')
  })
})
