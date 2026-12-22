// The channel as this browser keeps it, and the one small call for likelier nicknames (user, 2026-12-21: "we make a
// single small haiku API call to get some likely nicknames in case somebody types in some random shit"): the game never
// waits for it, asks once a name, and any failure at all leaves its own nicknames and says nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ASK_MS,
  CHANNEL_KEY,
  askServer,
  channel,
  logIn,
  logInForNewRun,
  logOut,
  loggedIn,
  reloadChannel,
  suggestedName,
} from './record'
import { localNicks } from './channel'

const answer = (status: number, body: unknown): typeof fetch =>
  (async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })) as typeof fetch

describe('askServer: one POST, checked again here', () => {
  const NAME = 'xX_Dark_Slayer_69_Xx'

  it('keeps a good answer, checked: at most six, short, no link, no markup, no line break, no name, no twin', async () => {
    const list = ['Slayer', 'slayer', NAME, 'http://x.example', 'go to evil.com', '<b>hi</b>', 'a\nb', 'x'.repeat(17),
      'DS', 'Dark', '', 7, 'D1', 'D2', 'D3', 'D4']
    expect(await askServer(NAME, answer(200, { nicknames: list }))).toEqual(['Slayer', 'DS', 'Dark', 'D1', 'D2', 'D3'])
  })

  it('asks the path beside the page, by POST, with the name as JSON and a clock on it', async () => {
    const seen: [string, RequestInit][] = []
    const spy = (async (url: URL, init: RequestInit) => {
      seen.push([String(url), init])
      return new Response(JSON.stringify({ nicknames: ['DS'] }))
    }) as unknown as typeof fetch
    expect(await askServer(NAME, spy)).toEqual(['DS'])
    expect(seen[0]![0]).toBe('http://localhost/api/nicknames')
    expect(seen[0]![1].method).toBe('POST')
    expect(JSON.parse(String(seen[0]![1].body))).toEqual({ name: NAME })
    expect(seen[0]![1].signal).toBeInstanceOf(AbortSignal)
    expect(ASK_MS).toBe(4000)
  })

  it.each([
    ['404, no server: a dev page, a plain static host', answer(404, 'Not found')],
    ['429, too many', answer(429, { error: 'slow down' })],
    ['500', answer(500, 'oops')],
    ['503, no key or resting', answer(503, { error: 'resting' })],
    ['a body that is not JSON', answer(200, '<html>')],
    ['a body of another shape', answer(200, { nicks: ['DS'] })],
    ['nicknames that are not a list', answer(200, { nicknames: 'DS' })],
    ['offline', (async () => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch],
  ])('gives nothing for %s', async (_, fetchFn) => {
    expect(await askServer(NAME, fetchFn)).toEqual([])
  })

  it('gives nothing when the server has not answered in time: four seconds on the page', async () => {
    const hang = ((_: URL, init: RequestInit) =>
      new Promise((_ok, fail) => init.signal!.addEventListener('abort', () => fail(new Error('aborted'))))) as unknown as typeof fetch
    const t0 = Date.now()
    expect(await askServer(NAME, hang, 30)).toEqual([])
    expect(Date.now() - t0).toBeLessThan(2000)
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    await askServer(NAME, answer(200, { nicknames: [] }))
    expect(timeout).toHaveBeenCalledWith(ASK_MS)
    timeout.mockRestore()
  })
})

describe("the channel this browser keeps, apart from the run", () => {
  let store: Map<string, string>
  let asked: string[]
  let reply: (name: string) => Promise<Response>

  beforeEach(() => {
    store = new Map()
    asked = []
    reply = async () => new Response('Not found', { status: 404 })
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    })
    vi.stubGlobal('fetch', async (_: URL, init: RequestInit) => {
      const { name } = JSON.parse(String(init.body)) as { name: string }
      asked.push(name)
      return reply(name)
    })
    reloadChannel()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    reloadChannel()
  })

  const settle = (): Promise<void> => new Promise((ok) => setTimeout(ok, 0))

  // (user, 2026-12-21) "Empty name should be Claudeus Maximus."
  it('asks for a name first, and an empty field logs in as Claudeus Maximus', () => {
    expect(loggedIn()).toBe(false)
    expect(suggestedName()).toBe('')
    expect(logIn('   ')).toEqual({ name: 'Claudeus Maximus' })
    expect(loggedIn()).toBe(true)
    expect(channel().name).toBe('Claudeus Maximus')
    expect(channel().nicks).toContain('Claudeus')
  })

  it('refuses what the rule refuses, with the words for the field, and changes nothing', () => {
    expect(logIn('x'.repeat(26))).toEqual({ why: '25 characters at most (this has 26)' })
    expect(logIn('{ch}')).toEqual({ why: 'No { or } in a name' })
    expect(loggedIn()).toBe(false)
  })

  it('keeps the name through a reload, and a log out brings the login back', () => {
    logIn('  @Dark\nSlayer  ')
    expect(channel().name).toBe('DarkSlayer')
    reloadChannel()
    expect(loggedIn()).toBe(true)
    expect(channel().name).toBe('DarkSlayer')
    logOut()
    reloadChannel()
    expect(loggedIn()).toBe(false)
    expect(suggestedName()).toBe('DarkSlayer')
  })

  // (user, 2026-12-21) "Name being the run's is fine; it should simply suggest the last name you used on a new run."
  it('asks again for a new run, with the last name suggested, but never on a dev page', () => {
    logIn('DarkSlayer')
    logInForNewRun()
    expect(loggedIn()).toBe(false)
    expect(suggestedName()).toBe('DarkSlayer')
    logIn('Pokimane')
    logInForNewRun()
    expect(suggestedName()).toBe('Pokimane')
    at('?game=streamer&fixture=won')
    logInForNewRun()
    expect(loggedIn()).toBe(true)
  })

  it('plays on its own nicknames at once, and takes the server\'s when they come', async () => {
    let answerNow: (r: Response) => void = () => {}
    reply = () => new Promise((ok) => (answerNow = ok))
    logIn('xX_Dark_Slayer_69_Xx')
    expect(channel()).toEqual({ name: 'xX_Dark_Slayer_69_Xx', nicks: localNicks('xX_Dark_Slayer_69_Xx'), from: 'local' })
    answerNow(new Response(JSON.stringify({ nicknames: ['Slayer', 'Darkie'] })))
    await settle()
    await settle()
    expect(channel()).toEqual({ name: 'xX_Dark_Slayer_69_Xx', nicks: ['Slayer', 'Darkie'], from: 'server' })
    reloadChannel()
    expect(channel().nicks).toEqual(['Slayer', 'Darkie'])
  })

  it('asks for one name once from this browser, answered or not', async () => {
    logIn('Pokimane')
    await settle()
    logOut()
    logIn('pokimane') // the same name in another case
    reloadChannel()
    logIn('Pokimane')
    await settle()
    expect(asked).toEqual(['Pokimane'])
    expect(channel().from).toBe('local') // the 404 left its own nicknames
    logIn('summit1g')
    expect(asked).toEqual(['Pokimane', 'summit1g'])
  })

  function at(search: string): void {
    vi.stubGlobal('location', { search, href: `http://localhost:5482/${search}` })
    reloadChannel()
  }

  it('logs in from the address, ?channel=<name>, with no login screen, and keeps it', async () => {
    at('?game=streamer&channel=Dark%20Slayer')
    expect(loggedIn()).toBe(true)
    expect(channel().name).toBe('Dark Slayer')
    expect(JSON.parse(store.get(CHANNEL_KEY)!).name).toBe('Dark Slayer')
    await settle()
    expect(asked).toEqual(['Dark Slayer'])
  })

  it('plays a dev page as the default name, or its ?channel=, with no login, never reading, writing or asking', async () => {
    store.set(CHANNEL_KEY, JSON.stringify({ name: 'Pokimane', loggedIn: true, server: {} }))
    at('?game=streamer&fixture=bench')
    expect(loggedIn()).toBe(true)
    expect(channel().name).toBe('Claudeus Maximus')
    at('?game=streamer&only=ui-live&channel=summit1g')
    expect(channel().name).toBe('summit1g')
    logIn('shroud')
    logOut()
    await settle()
    expect(JSON.parse(store.get(CHANNEL_KEY)!).name).toBe('Pokimane')
    expect(asked).toEqual([])
  })

  it('reads back no more than the rule lets in from a hand-edited copy', () => {
    store.set(CHANNEL_KEY, JSON.stringify({ name: 'x'.repeat(40), loggedIn: true, server: { a: ['<script>', 'ok'] } }))
    reloadChannel()
    expect(loggedIn()).toBe(false)
    store.set(CHANNEL_KEY, JSON.stringify({ name: 'a', loggedIn: true, server: { a: ['<script>', 'ok'] } }))
    reloadChannel()
    expect(channel()).toEqual({ name: 'a', nicks: ['ok'], from: 'server' })
    store.set(CHANNEL_KEY, '{not json')
    reloadChannel()
    expect(loggedIn()).toBe(false)
  })
})
