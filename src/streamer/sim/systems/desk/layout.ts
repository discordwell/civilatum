// The desk's rules, as pure functions over a DeskState. Every action lands: nothing is refused, floats or leaves a hole.
import type { DeskAction, DeskState, LayoutSlot, OnAir, PaneId, PaneKind, Source, Zone } from './types'

export const kindOf = (p: PaneId): PaneKind => (p.startsWith('term:') ? 'terminal' : (p as PaneKind))

export const PANE_KINDS: readonly PaneKind[] = ['chat', 'gacha', 'deadwatch', 'terminal', 'roblox', 'inbox', 'facecam', 'shop']

/** Games are played on the stream: one key puts them there, and off it they are a still picture. */
export const isGamePane = (p: PaneId): boolean => p === 'gacha' || p === 'deadwatch' || p === 'roblox'

/** The order of the work row, whatever is in it: a thing is always left of the same things, so a hand finds it blind. */
const ROW: readonly PaneId[] = ['term:1', 'term:2', 'term:3', 'term:4', 'shop', 'gacha', 'deadwatch', 'roblox', 'inbox']

/** What the left one's share of the stream can be, two side by side. */
export const CUTS = [1 / 3, 1 / 2, 2 / 3] as const
const HALF = CUTS[1]
const WIDE = CUTS[2]

export const hasPane = (d: DeskState, pane: PaneId): boolean => d.panes.includes(pane)

/** What the stream shows, left to right. Empty: nothing has been put on it. */
export const shownOn = (d: DeskState): readonly PaneId[] => (d.faceFills ? ['facecam'] : d.air)

/** The work row: everything the run has that the stream does not show, in ROW's order. */
export const rowOf = (d: DeskState): PaneId[] => ROW.filter((p) => hasPane(d, p) && !shownOn(d).includes(p))

/** The mail is open as a letter in the work row: it has the keys there. */
export const letterOpen = (d: DeskState): boolean => d.focus === 'inbox' && !shownOn(d).includes('inbox')

/** The panes that can take the keys, as Tab walks them: the stream, the terminals under it, chat. */
function focusable(d: DeskState): PaneId[] {
  const row = rowOf(d).filter((p) => p.startsWith('term:') || p === 'shop' || p === d.focus)
  return [...shownOn(d).filter((p) => p !== 'facecam'), ...row.filter((p) => !isGamePane(p)), 'chat']
}

/** The keys to `pane`; the mail remembers who had them. */
function focus(d: DeskState, pane: PaneId): void {
  if (pane === 'facecam') return
  if (pane === 'inbox' && d.focus !== 'inbox') d.back = d.focus
  if (pane !== d.focus) d.lent = isGamePane(d.focus) ? d.focus : null
  d.focus = pane
}

/** A pane that left the stream may not take keys any more: they go to what is on it, else to who had them, else to chat. */
function fixFocus(d: DeskState): void {
  const can = focusable(d)
  if (!can.includes(d.focus)) d.focus = beforeMail(d)
}

/** Where the keys go when the mail is put away: where they were, if that still takes them. */
export function beforeMail(d: DeskState): PaneId {
  const can: PaneId[] = focusable(d).filter((p) => p !== 'inbox')
  return d.back && can.includes(d.back) ? d.back : can[0]!
}

function air(d: DeskState, pane: PaneId, zone: Zone | 'off'): void {
  if (pane === 'chat') return
  if (zone === 'off') {
    if (pane === 'facecam' && d.faceFills) d.faceFills = false
    else d.air = d.air.filter((p) => p !== pane)
    return
  }
  // Your face steps aside for whatever goes on. Filling the stream it lies over the rest, which is there when it goes back.
  if (pane === 'facecam' && zone === 'fill') {
    d.faceFills = true
    return
  }
  if (d.faceFills) d.faceFills = false
  if (zone === 'fill') {
    d.air = [pane]
    return
  }
  const others = d.air.filter((p) => p !== pane)
  // Beside it stays whoever is not where it lands; with nobody else there, your face.
  const beside = (zone === 'left' ? others.at(-1) : others[0]) ?? (pane === 'facecam' ? null : 'facecam')
  if (!beside) return air(d, 'facecam', 'fill')
  const was = d.air.indexOf(pane)
  const cut = d.air.length === 2 ? d.cut : HALF
  d.air = zone === 'left' ? [pane, beside] : [beside, pane]
  // Two that trade sides keep their sizes; a newcomer takes half.
  d.cut = was < 0 || d.air.length !== 2 ? HALF : was === (zone === 'left' ? 0 : 1) ? cut : flip(cut)
}

const flip = (cut: number): number => CUTS[CUTS.length - 1 - nearest(cut)]!
const nearest = (cut: number): number => CUTS.reduce((b, c, i) => (Math.abs(c - cut) < Math.abs(CUTS[b]! - cut) ? i : b), 0)

/**
 * Alt+digit on a game: onto the stream with the keys, in place of the game there (the bigger of two), else in place of your
 * face's half, else filling it. On it already, it only takes the keys.
 */
function show(d: DeskState, pane: PaneId): void {
  if (pane === 'facecam') {
    d.faceFills = !d.faceFills
    return
  }
  if (!isGamePane(pane)) return focus(d, pane)
  d.faceFills = false
  if (!d.air.includes(pane)) {
    const share = (i: number): number => (d.air.length < 2 ? 1 : i === 0 ? d.cut : 1 - d.cut)
    const games = d.air.map((p, i) => ({ p, i })).filter((x) => isGamePane(x.p))
    const slot = games.sort((a, b) => share(b.i) - share(a.i) || a.i - b.i)[0]?.i ?? (d.air.length === 2 ? d.air.indexOf('facecam') : -1)
    if (slot >= 0) d.air[slot] = pane
    else d.air = [pane]
  }
  focus(d, pane)
}

/** The terminal a layout puts beside a game: the one with the keys, else the one on the stream, else the first. Once his game is out, what people write about it. */
const codeOf = (d: DeskState): PaneId | undefined => {
  if (hasPane(d, 'shop')) return 'shop'
  const terms = d.panes.filter((p) => p.startsWith('term:'))
  return terms.find((p) => p === d.focus) ?? terms.find((p) => d.air.includes(p)) ?? terms.sort()[0]
}

function layout(d: DeskState, slot: LayoutSlot): void {
  const code = codeOf(d)
  const on = d.air.find((p) => p !== 'facecam')
  switch (slot) {
    case 0: {
      // One thing: what has the keys, else what is on.
      const one = d.focus !== 'chat' && d.focus !== 'inbox' ? d.focus : (on ?? 'gacha')
      return air(d, one, 'fill')
    }
    case 1:
      // (user, 2026-12-14) "you could do half Vibe Code, half Gacha". With another game on it is that one: he had Last Exit on, and it was
      // gone, here and back in the first layout (a newcomer, 2026-12-29).
      d.faceFills = false
      d.air = [d.air.find(isGamePane) ?? 'gacha', code ?? 'facecam']
      d.cut = HALF
      return
    case 2: {
      // A game big, the code beside it: the one being played, else the one you build.
      const game = isGamePane(d.focus) ? d.focus : (d.air.find(isGamePane) ?? (hasPane(d, 'roblox') ? 'roblox' : 'deadwatch'))
      d.faceFills = false
      d.air = [game, code ?? 'facecam']
      d.cut = WIDE
      return
    }
    case 3:
      d.faceFills = true
  }
}

/** Which layout the stream is in, for the top bar. */
export function layoutOf(d: DeskState): LayoutSlot | null {
  if (d.faceFills) return 3
  if (d.air.length === 0) return null
  return d.air.length === 1 ? 0 : d.cut === HALF ? 1 : 2
}

/** Day 1: (user, 2026-12-22) "You log in and you see a window showing what you're streaming and your chat." */
export const dayOneDesk = (): DeskState => ({
  panes: ['facecam', 'chat', 'gacha', 'deadwatch', 'inbox'],
  air: [],
  cut: HALF,
  faceFills: true,
  focus: 'chat',
  back: null, lent: null,
})

/**
 * His game is out and he goes on: of the terminals the first one stays, for there lies Claude; where the others were is the shop's page; and the finished game
 * fills the stream, with the keys.
 */
export function afterDesk(d: DeskState): void {
  d.panes = d.panes.filter((p) => !p.startsWith('term:') || p === 'term:1')
  for (const p of ['term:1', 'shop', 'roblox'] as const) addPane(d, p)
  Object.assign(d, { air: ['roblox'], cut: HALF, faceFills: false, focus: 'roblox', back: null, lent: null } satisfies Partial<DeskState>)
}

export function addPane(d: DeskState, pane: PaneId): void {
  if (!hasPane(d, pane)) d.panes.push(pane)
}

/** Apply one desk action. A pane the run does not have yet changes nothing. */
export function applyDeskAction(d: DeskState, a: DeskAction): void {
  if ('pane' in a && !hasPane(d, a.pane)) return
  switch (a.type) {
    case 'desk/focus':
      if (isGamePane(a.pane) && !shownOn(d).includes(a.pane)) show(d, a.pane)
      else focus(d, a.pane)
      break
    case 'desk/cycle': {
      const list = focusable(d)
      focus(d, list[(list.indexOf(d.focus) + a.dir + list.length) % list.length]!)
      break
    }
    case 'desk/show':
      show(d, a.pane)
      break
    case 'desk/air':
      air(d, a.pane, a.zone)
      break
    case 'desk/cut': {
      const i = shownOn(d).indexOf(a.pane)
      if (i < 0 || d.air.length < 2) return
      const to = nearest(d.cut) + (i === 0 ? a.by : -a.by)
      d.cut = CUTS[Math.max(0, Math.min(CUTS.length - 1, to))]!
      break
    }
    case 'desk/layout':
      layout(d, a.slot)
      break
  }
  // Nothing beside your face: it fills the stream.
  if (d.air.length === 1 && d.air[0] === 'facecam') {
    d.air = []
    d.faceFills = true
  }
  fixFocus(d)
}

// ---------- what viewers see ----------

const SOURCE_OF: Record<PaneKind, Source> = {
  chat: 'chat',
  gacha: 'gacha',
  deadwatch: 'deadwatch',
  roblox: 'roblox',
  terminal: 'terminal',
  inbox: 'inbox',
  facecam: 'chat',
  shop: 'shop',
}

export const SOURCES: readonly Source[] = ['gacha', 'deadwatch', 'chat', 'roblox', 'terminal', 'inbox', 'shop', 'empty']

export const noSources = (): Record<Source, number> => ({ gacha: 0, deadwatch: 0, chat: 0, roblox: 0, terminal: 0, inbox: 0, shop: 0, empty: 0 })

/** What the stream shows. Your face stands over a corner of it, as a streamer's camera does, and takes nothing off a share. */
export function onAir(d: DeskState): OnAir {
  const shown = shownOn(d)
  const share = noSources()
  const panes: Partial<Record<PaneId, number>> = {}
  if (shown.length === 0) share.empty = 1
  shown.forEach((p, i) => {
    const part = shown.length === 1 ? 1 : i === 0 ? d.cut : 1 - d.cut
    panes[p] = part
    share[SOURCE_OF[kindOf(p)]] += part
  })
  return { share, panes }
}

/** Broken rules of the desk, for the save check and the run test. Empty when the desk is sound. */
export function deskProblems(d: DeskState): string[] {
  const out: string[] = []
  if (new Set(d.panes).size !== d.panes.length) out.push('a pane twice')
  if (d.air.length > 2 || new Set(d.air).size !== d.air.length) out.push(`on air: ${d.air.join()}`)
  if (d.air.some((p) => p === 'chat' || !hasPane(d, p))) out.push(`on air and not on the desk: ${d.air.join()}`)
  if (!(CUTS as readonly number[]).includes(d.cut)) out.push(`cut at ${d.cut}`)
  if (!focusable(d).includes(d.focus)) out.push(`focus ${d.focus} takes no keys there`)
  return out
}
