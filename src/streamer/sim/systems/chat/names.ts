// Who types: the names in chat, and what a name always has (its colour, its badge, how long it has been subscribed).
import { HANDLES, HANDLE_PARTS } from '../../../content/chat'
import { afterwards } from '../../afterwards'
import { chance, pick, rand, randInt } from '../../rng'
import type { Dice } from '../../rng'
import type { GameState } from '../../types'
import { CHAT } from './tuning'
import type { Badge } from './types'

export function hash(text: string, salt: number): number {
  let h = salt
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0
  return h
}

/** A name's colour: one handle always has the same one, as on Twitch. */
export const hueOf = (name: string): number => hash(name, 7) % CHAT.hues

/** A name's badge, the same every time: about a third of chat is subscribed, a few gift, a handful are VIPs or mods. */
export function badgeOf(name: string): Badge | null {
  if (name === 'claude') return 'claude'
  const r = hash(name, 101) % 1000
  return r < 5 ? 'mod' : r < 15 ? 'vip' : r < 35 ? 'gifter' : r < 80 ? 'og' : r < 335 ? 'sub' : null
}

/** The months a viewer has been subscribed, the same all run: years for the long-time badge, less for the plain one. */
export const monthsOf = (s: GameState, name: string): number =>
  (badgeOf(name) === 'og' ? 37 : 2) + (hash(name, s.seed >>> 0) % (badgeOf(name) === 'og' ? 60 : 34))

const upFirst = (w: string): string => w[0]!.toUpperCase() + w.slice(1)

/**
 * Somebody in chat, named the way people name themselves: about a third after themselves, with a year or a letter held
 * down (Tomas1998, xKevinnn), the rest a written handle or two words run together.
 */
export const chatter = (s: GameState): string => (afterwards(s) ? customer(s.chat.dice) : viewer(s.chat.dice))

/** Some have named themselves after the work: they are called something else once it is over. */
const AFTER_IT = /prompt|agent|clank|claud|vibe|heckler|deploy|commit|_bot|tokens?_|terminal|adev_/i
export function customer(d: Dice): string {
  let name = viewer(d)
  for (let i = 0; i < 20 && AFTER_IT.test(name); i++) name = viewer(d)
  return name
}

function viewer(d: Dice): string {
  if (chance(d, CHAT.writtenHandles)) return pick(d, HANDLES)
  if (chance(d, CHAT.firstNames)) return firstName(d)
  const a = pick(d, HANDLE_PARTS.first)
  const b = pick(d, HANDLE_PARTS.second)
  const r = rand(d)
  if (r < 0.25) return a + b
  if (r < 0.45) return `${a}_${b}`
  if (r < 0.7) return `${a}${b}${randInt(d, 1, 99)}`
  if (r < 0.9) return `${upFirst(a)}${upFirst(b)}`
  return `${upFirst(a)}${upFirst(b)}${randInt(d, 1, 99)}`
}

function firstName(d: Dice): string {
  const n = pick(d, HANDLE_PARTS.names)
  const low = n.toLowerCase()
  const year = randInt(d, 1984, 2012)
  switch (randInt(d, 0, 9)) {
    case 0:
    case 1:
      return `${n}${year}`
    case 2:
      return `${low}_${year}`
    case 3:
      return `${n}${String(year).slice(2)}`
    case 4:
      return `x${n}${n.at(-1)!.repeat(2)}`
    case 5:
      return `Its${n}`
    case 6:
      return `${low}${low.at(-1)!.repeat(randInt(d, 1, 3))}_`
    case 7:
      return `${n}${pick(d, ['TV', 'Plays', 'Gaming', 'HD', '_irl', '_live'])}`
    case 8:
      return `not${n}`
    default:
      return `${low}${randInt(d, 10, 999)}`
  }
}

/** Somebody with this kind of badge: who resubscribes has one, and who subscribes for the first time has none. */
export function chatterWho(s: GameState, fits: (b: Badge | null) => boolean): string {
  let name = chatter(s)
  for (let i = 0; i < 12 && !fits(badgeOf(name)); i++) name = chatter(s)
  return name
}
