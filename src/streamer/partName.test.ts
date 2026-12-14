import { describe, expect, it } from 'vitest'
import { partName } from './partName'

describe('partName', () => {
  it('names a part by its folder path', () => {
    expect(partName('./gacha/part.tsx')).toBe('gacha')
    expect(partName('./ui/desk/part.tsx')).toBe('ui-desk')
  })
})
