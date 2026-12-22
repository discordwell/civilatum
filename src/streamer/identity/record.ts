// The player's channel as this browser keeps it, beside the run's save (localStorage `streamer/channel`): the last name
// used, and whether the run in progress has logged in. (user, 2026-12-21) "Name being the run's is fine; it should simply
// suggest the last name you used on a new run": each new run opens on the login with that name in the field, and a reload
// of a run in progress does not ask. It also keeps what the game's server answered for each name, so one name is asked
// for once from this browser. A dev page (?fixture=, ?only=) plays as the default name, or as ?channel=, never opens on
// the login and never reads or writes the record.
import { useSyncExternalStore } from 'react'
import { checkNicknames, cleanName } from '../../../nickname-server/rules.mjs'
import { isDevSession, query } from '../ui/url'
import { DEFAULT_CHANNEL, localNicks } from './channel'
import type { Channel } from './channel'

export const CHANNEL_KEY = 'streamer/channel'

/** What this browser keeps of the player. */
export interface ChannelRecord {
  /** The last name used; null in a browser that has never logged in. */
  name: string | null
  /** Whether the run in progress has logged in. Until it has, the login shows. */
  loggedIn: boolean
  /** They have played here before today's run: the tutorial can be skipped. */
  played: boolean
  /** The server's nicknames by lowercased name; null for a name asked for that brought none. */
  server: Record<string, string[] | null>
}

/** The address the game asks for nicknames, relative to its own page (deploy/Caddyfile.nicknames.example). */
export const NICKNAMES_PATH = 'api/nicknames'
/** How long the game waits for the server before it keeps its own nicknames for good. */
export const ASK_MS = 4000
/** Names whose answers are kept; the oldest goes first. */
const KEEP_NAMES = 40

const key = (name: string): string => name.toLocaleLowerCase('en')

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** The kept record, checked again as it is read: a hand-edited or older copy can hold anything. */
function load(): ChannelRecord {
  let raw: unknown = null
  try {
    raw = JSON.parse(storage()?.getItem(CHANNEL_KEY) ?? 'null')
  } catch {
    raw = null
  }
  const r = (raw ?? {}) as Partial<Record<keyof ChannelRecord, unknown>>
  const cleaned = typeof r.name === 'string' ? cleanName(r.name) : null
  const name = cleaned && 'name' in cleaned && cleaned.name !== '' ? cleaned.name : null
  const server: ChannelRecord['server'] = {}
  if (r.server && typeof r.server === 'object')
    for (const [k, v] of Object.entries(r.server as Record<string, unknown>)) {
      const nicks = v === null ? null : checkNicknames(v, k)
      server[k] = nicks && nicks.length > 0 ? nicks : null
    }
  return { name, loggedIn: name !== null && r.loggedIn === true, played: r.played === true || (r.played === undefined && name !== null), server }
}

let rec: ChannelRecord | null = null
let version = 0
const subs = new Set<() => void>()

function save(): void {
  if (isDevSession() || !rec) return
  try {
    storage()?.setItem(CHANNEL_KEY, JSON.stringify(rec))
  } catch {
    // storage blocked or full: the name lasts this session
  }
}

function changed(): void {
  version++
  for (const l of subs) l()
}

/** The record, read once a page. ?channel=<name> logs in as that name without the screen. */
function record(): ChannelRecord {
  if (rec) return rec
  const asked = query().get('channel')
  const named = asked === null ? null : cleanName(asked)
  const given = named && 'name' in named ? named.name || DEFAULT_CHANNEL : null
  if (isDevSession()) return (rec = { name: given ?? DEFAULT_CHANNEL, loggedIn: true, played: true, server: {} })
  rec = load()
  if (given !== null) {
    rec.name = given
    rec.loggedIn = true
    save()
    askOnce(given)
  }
  return rec
}

/** (user, 2026-12-22) "if you've played before you have an option to skip the tutorial" */
export const playedBefore = (): boolean => record().played

/** Day 1 is over: from now on this browser may skip it. */
export function rememberPlayed(): void {
  const r = record()
  if (r.played) return
  r.played = true
  save()
}

/** Has this run logged in? Until it has, the login comes before anything else. */
export const loggedIn = (): boolean => record().loggedIn

/** What the login's field opens with: the last name used here, or nothing in a browser that has used none. */
export const suggestedName = (): string => record().name ?? ''

let cached: { version: number; channel: Channel } | null = null

/** The channel as the views fill it: the last name used, or the default, with the server's nicknames once they came. */
export function channel(): Channel {
  const r = record()
  if (cached?.version === version) return cached.channel
  const name = r.name ?? DEFAULT_CHANNEL
  const server = r.server[key(name)]
  const c: Channel = server ? { name, nicks: server, from: 'server' } : { name, nicks: localNicks(name), from: 'local' }
  cached = { version, channel: c }
  return c
}

/**
 * Log in as `raw`, the field's text: an empty field is DEFAULT_CHANNEL. A name the rule refuses comes back with
 * the words for the field, and nothing changes.
 */
export function logIn(raw: string): { name: string } | { why: string } {
  const c = cleanName(raw)
  if ('why' in c) return c
  const name = c.name || DEFAULT_CHANNEL
  const r = record()
  r.name = name
  r.loggedIn = true
  save()
  changed()
  askOnce(name)
  return { name }
}

/** Log out: the login comes back with this name suggested, and the run waits behind it as it is. */
export function logOut(): void {
  record().loggedIn = false
  save()
  changed()
}

/** A new run logs in again, with the last name suggested. A dev page starts its new run at once. */
export function logInForNewRun(): void {
  if (!isDevSession()) logOut()
}

/**
 * Ask the game's server for likelier nicknames, once a name from this browser: it is marked asked before the request,
 * so a page closed mid-ask does not ask again. The game never waits: the local nicknames stand until an answer that
 * passes the check replaces them, and any failure leaves them standing and says nothing.
 */
function askOnce(name: string): void {
  if (isDevSession()) return
  const r = record()
  const k = key(name)
  if (k in r.server) return
  r.server[k] = null
  const names = Object.keys(r.server)
  for (const old of names.slice(0, Math.max(0, names.length - KEEP_NAMES))) delete r.server[old]
  save()
  void askServer(name).then((nicks) => {
    if (nicks.length === 0 || !(k in r.server)) return
    r.server[k] = nicks
    save()
    changed()
  })
}

/** One POST to the game's server for `name`'s nicknames, checked here again; [] for any failure at all. */
export async function askServer(name: string, fetchFn: typeof fetch = globalThis.fetch, ms = ASK_MS): Promise<string[]> {
  try {
    const at = new URL(NICKNAMES_PATH, typeof location === 'undefined' ? 'http://localhost/' : location.href)
    const res = await fetchFn(at, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
      signal: AbortSignal.timeout(ms),
    })
    if (!res.ok) return []
    const body = (await res.json()) as { nicknames?: unknown } | null
    return checkNicknames(body?.nicknames, name)
  } catch {
    return []
  }
}

const subscribe = (l: () => void): (() => void) => {
  subs.add(l)
  return () => void subs.delete(l)
}

/** The channel, re-rendering the caller when it changes (a login, a log out, the server's nicknames). */
export function useChannel(): Channel {
  useSyncExternalStore(subscribe, () => version, () => version)
  return channel()
}

/** Whether a channel is chosen, re-rendering the caller when that changes. */
export function useLoggedIn(): boolean {
  useSyncExternalStore(subscribe, () => version, () => version)
  return loggedIn()
}

/**
 * window.streamer.channel, for scripts: what the views fill with, whether a channel is chosen, logging in as a name
 * (the login's own rule and answer) and out.
 */
export function installChannelApi(): void {
  if (typeof window === 'undefined') return
  const w = window as unknown as { streamer?: Record<string, unknown> }
  w.streamer ??= {}
  w.streamer.channel = {
    get: (): Channel & { loggedIn: boolean } => ({ ...channel(), loggedIn: loggedIn() }),
    set: logIn,
    logOut,
  }
}
