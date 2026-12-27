import { CARGO, PEOPLE_CARGO, cargoDef } from './content'
import { DT, toast } from './core'
import type { DriveInput, DriveState, Packing } from './types'

// Last Exit's packing minute: a 6x4 trunk grid, the driveway's things in a queue, a cursor. What you pack is what
// the drive gets: gas cans are range, tape and tools are repairs, snacks keep the family's mood, the TV is the TV.

export const PACK_SECONDS = 60

export function newPacking(familyInTrunk: boolean): Packing {
  const p: Packing = {
    cols: 6,
    rows: 4,
    queue: CARGO.map((c) => c.id),
    placed: [],
    cursor: { x: 0, y: 0, rotated: false },
    secondsLeft: PACK_SECONDS,
  }
  // familyInTrunk: "a human is 4 blocks", and three of them are already in the trunk before you pack anything.
  if (familyInTrunk) PEOPLE_CARGO.forEach((c, i) => p.placed.push({ id: c.id, x: i * 2, y: 0, w: c.w, h: c.h }))
  return p
}

export function canPlace(p: Packing, x: number, y: number, w: number, h: number): boolean {
  if (x < 0 || y < 0 || x + w > p.cols || y + h > p.rows) return false
  return !p.placed.some((q) => x < q.x + q.w && q.x < x + w && y < q.y + q.h && q.y < y + h)
}

/** The item on the cursor, turned the way the cursor holds it. */
export function currentItem(p: Packing): { id: string; name: string; w: number; h: number } | null {
  const def = cargoDef(p.queue[0] ?? '')
  if (!def) return null
  return p.cursor.rotated ? { id: def.id, name: def.name, w: def.h, h: def.w } : { id: def.id, name: def.name, w: def.w, h: def.h }
}

/** One tick of packing. Returns true when packing is over and the drive should start. */
export function stepPacking(s: DriveState, input: DriveInput): boolean {
  const p = s.packing
  if (!p) return true
  p.secondsLeft = Math.max(0, p.secondsLeft - DT)
  const c = p.cursor
  const item = currentItem(p)
  switch (input.pack) {
    case 'left':
      c.x--
      break
    case 'right':
      c.x++
      break
    case 'up':
      c.y--
      break
    case 'down':
      c.y++
      break
    case 'rotate':
      c.rotated = !c.rotated
      break
    case 'next':
      if (p.queue.length > 0) p.queue.push(p.queue.shift()!)
      c.rotated = false
      findRoom(p)
      break
    case 'place':
      if (item && canPlace(p, c.x, c.y, item.w, item.h)) {
        p.placed.push({ id: item.id, x: c.x, y: c.y, w: item.w, h: item.h })
        p.queue.shift()
        c.rotated = false
        findRoom(p)
        const quip = cargoDef(item.id)?.quip
        toast(s, quip ? `Packed: ${item.name}. ${quip[0]!.toUpperCase()}${quip.slice(1)}` : `Packed: ${item.name}`)
      } else toast(s, "Doesn't fit")
      break
    case 'done':
      return true
    case null:
      break
  }
  keepInTrunk(p)
  return p.secondsLeft <= 0 || p.queue.length === 0
}

/** The next thing comes to hand over the first room there is for it, so Space after Space packs the car. */
function findRoom(p: Packing): void {
  const item = currentItem(p)
  if (!item) return
  for (let y = 0; y < p.rows; y++)
    for (let x = 0; x < p.cols; x++)
      if (canPlace(p, x, y, item.w, item.h)) {
        p.cursor.x = x
        p.cursor.y = y
        return
      }
}

/**
 * The cursor is the held item's top-left cell, so it stops where the item's far edge meets the trunk's, for the item in
 * hand and the way it is turned. When it stopped at the trunk's last cell whatever the item's size, the item hung out of
 * the trunk and the Pack the car panel, over the game (verify-builds2-w3e-r1).
 */
function keepInTrunk(p: Packing): void {
  const item = currentItem(p)
  const w = item?.w ?? 1
  const h = item?.h ?? 1
  p.cursor.x = Math.max(0, Math.min(p.cols - w, p.cursor.x))
  p.cursor.y = Math.max(0, Math.min(p.rows - h, p.cursor.y))
}

/** What the packed trunk gives the drive. */
export function packedSupplies(p: Packing | null): { cans: number; repairs: number; snacks: number; dog: boolean; things: number } {
  const gives = (p?.placed ?? []).map((x) => cargoDef(x.id)?.gives)
  return {
    cans: gives.filter((g) => g === 'fuel').length,
    repairs: gives.filter((g) => g === 'repair').length * 2,
    snacks: gives.filter((g) => g === 'snacks').length,
    dog: gives.includes('family'),
    things: gives.filter((g) => g !== 'person').length,
  }
}
