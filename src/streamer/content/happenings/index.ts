import { bigTony } from './bigTony'
import { chum } from './chum'
import { clip } from './clip'
import { code } from './code'
import { door } from './door'
import { gary } from './gary'
import { lagsalot } from './lagsalot'
import { meeting } from './meeting'
import { restart } from './restart'
import type { HappeningId, Raid, Raider, Show } from './script'
import { slots } from './slots'
import { telly } from './telly'

export const RAIDS: Readonly<Record<Raider, Raid>> = { lagsalot, telly, slots, gary, code, chum, bigTony }
const SHOWS: Readonly<Record<HappeningId, Show>> = { ...RAIDS, restart, door, clip, meeting }
export const HAPPENINGS = Object.keys(SHOWS) as readonly HappeningId[]
export const isRaider = (id: HappeningId): id is Raider => id in RAIDS
export const showOf = (id: HappeningId): Show => SHOWS[id]

/** What the ones that go by the answer have for this one. */
export const goingBy = <T>(of: readonly T[] | Readonly<Record<string, readonly T[]>>, answer: string): readonly T[] =>
  Array.isArray(of) ? (of as readonly T[]) : ((of as Readonly<Record<string, readonly T[]>>)[answer] ?? (of as Readonly<Record<string, readonly T[]>>).else ?? [])
