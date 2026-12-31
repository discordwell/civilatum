import { clamp } from '../../../deadwatch/ending/mesh'

// What the arrow does with the window, by the clock: where it is, whether it looks at him, when it presses; when a window opens and when it folds. A script is a list and nothing
// moves by itself: whoever draws asks where everything is at `t` seconds, and whoever makes the rules says what is to be heard.

/** Where it goes: from where it was at work, onto the mountain, to where its menu opens and to the last row of that, beside the words, under his name, onto a button, to the end
 * of the last line, to where the window was a moment ago. */
export type Where = 'home' | 'heap' | 'menu' | 'empty' | 'words' | 'name' | 'OK' | 'x' | 'end' | 'gone'
export interface Key {
  t: number
  at: Where
  /** It turns to him, 0 or 1, and how many seconds that takes: slowly. */
  looks?: 0 | 1
  turns?: number
  /** Seconds it takes to get there. */
  long?: number
  /** It presses, that many seconds after `t`. */
  press?: number
  /** Which of the windows it is at, the one that opened last if it says nothing. */
  pane?: number
}
/** A window: from when to when, and how far beside the first one it stands, in parts of its height. */
export interface Pane { opens: number; shuts: number; du?: number; dv?: number; /** By which of its buttons. */ by?: 'OK' | 'x' }
/** `menu`: from when to when the mountain's own menu hangs there, and from when on the arrow is at `Empty Trash`. `ends`: from there on it brings it to an end, for whoever has come
 * too near. `he`: when he understands that he is meant. */
export interface Script { keys: readonly Key[]; panes: readonly Pane[]; long: number; ends: number; menu?: { opens: number; on: number; shuts: number }; he?: number }

export type How = 'first' | 'twice' | 'once' | 'waits' | 'cross' | 'three' | 'end'
export const OPENS = 0.24, FOLDS = 0.3
/** So many seconds before it folds its button goes down. */
export const PRESSED = 0.13

/**
 * It wants to empty the trash, as anybody would: `Empty Trash`. Then it reads as whoever is asked by a machine, up to the word it does not understand, and turns round. The first
 * time one has to see what it wants; from then on one knows (a check, 2026-12-30: no stranger could have said it).
 * The window is out of the way again after three seconds: somebody rode through a bend behind it for six and a half ("funny for three seconds, in the way for the other three", a stranger, 2026-12-31). The arrow stays a
 * moment longer, and looks at him.
 */
const first: Script = {
  keys: [
    { t: 0, at: 'menu', long: 0.5, press: 0.66 }, { t: 1.2, at: 'empty', long: 0.4, press: 0.7 }, { t: 2.15, at: 'words', long: 0.28 }, { t: 2.8, at: 'name', long: 0.35 },
    { t: 3.2, at: 'name', looks: 1, turns: 0.65 }, { t: 4.45, at: 'OK', looks: 0, turns: 0.2, long: 0.22, press: 0.42 }, { t: 5.2, at: 'gone', looks: 1, turns: 0.4, long: 0.35 }, { t: 6.5, at: 'home', long: 0.5 },
  ],
  menu: { opens: 0.7, on: 1.42, shuts: 1.95 }, panes: [{ opens: 2, shuts: 5, by: 'OK' }], long: 7.1, ends: 4.45, he: 3.4,
}
/** It presses OK. The window is there again. */
const twice: Script = {
  keys: [
    { t: 0, at: 'heap', long: 0.45, press: 0.6 }, { t: 0.95, at: 'words', long: 0.3 }, { t: 2.3, at: 'OK', long: 0.3, press: 0.4 },
    { t: 3.9, at: 'OK', looks: 1, turns: 0.6 }, { t: 5, at: 'OK', looks: 0, turns: 0.3, press: 0.45 }, { t: 5.95, at: 'home', long: 0.45 },
  ],
  panes: [{ opens: 0.68, shuts: 2.82, by: 'OK' }, { opens: 3.35, shuts: 5.55, by: 'OK' }], long: 6.5, ends: 5,
}
/** The same when whoever plays has pressed that OK himself: then it stays shut. "I tap OK and the window comes back": they took it for a tap that had not counted (a stranger, 2026-12-31). */
const once: Script = {
  keys: [...twice.keys.slice(0, 3), { t: 3.1, at: 'gone', looks: 1, turns: 0.4, long: 0.35 }, { t: 4.7, at: 'home', long: 0.45 }], panes: [twice.panes[0]!], long: 5.3, ends: 2.3,
}
/** Whichever goes on in another way once he has pressed. */
export const PRESSES: Partial<Record<How, How>> = { twice: 'once' }
/** It is on the button, and does not press it. It goes, and leaves the window standing: for a second, for one rides behind it ("before my nose for almost six seconds", a stranger, 2026-12-31). */
const waits: Script = {
  keys: [
    { t: 0, at: 'heap', long: 0.45, press: 0.6 }, { t: 0.95, at: 'words', long: 0.3 }, { t: 1.9, at: 'OK', long: 0.3 },
    { t: 2.7, at: 'OK', looks: 1, turns: 0.8 }, { t: 4.4, at: 'home', long: 0.5 },
  ],
  panes: [{ opens: 0.68, shuts: 5.4 }], long: 5.9, ends: 5.2,
}
/** It knows what is written there. */
const cross: Script = {
  keys: [
    { t: 0, at: 'heap', long: 0.4, press: 0.5 }, { t: 0.8, at: 'x', long: 0.22 }, { t: 2.1, at: 'x', long: 0.1, press: 0.12 },
    { t: 2.75, at: 'gone', long: 0.35, looks: 1, turns: 0.35 }, { t: 4.6, at: 'home', long: 0.4 },
  ],
  panes: [{ opens: 0.58, shuts: 2.36, by: 'x' }], long: 5.2, ends: 2.1,
}
/** Three clicks, three windows. Then it has to shut each of them. */
const three: Script = {
  keys: [
    { t: 0, at: 'heap', long: 0.4, press: 0.5 }, { t: 0.72, at: 'heap', long: 0.05, press: 0.12 }, { t: 1.02, at: 'heap', long: 0.05, press: 0.12 },
    { t: 1.6, at: 'words', long: 0.3 }, { t: 2.9, at: 'words', looks: 1, turns: 0.6 }, { t: 4.7, at: 'OK', looks: 0, turns: 0.3, long: 0.25, press: 0.4, pane: 2 },
    { t: 5.35, at: 'OK', long: 0.16, press: 0.22, pane: 1 }, { t: 5.8, at: 'OK', long: 0.16, press: 0.22, pane: 0 }, { t: 6.5, at: 'home', long: 0.45 },
  ],
  panes: [{ opens: 0.56, shuts: 6.1, du: -0.28, dv: 0.1, by: 'OK' }, { opens: 0.9, shuts: 5.65, du: -0.14, dv: -0.03, by: 'OK' }, { opens: 1.2, shuts: 5.2, dv: -0.16, by: 'OK' }], long: 7.1, ends: 4.7,
}
/** The line goes on where the window ends. It follows it, out of the picture; after a while it comes back. */
const end: Script = {
  keys: [
    { t: 0, at: 'heap', long: 0.45, press: 0.6 }, { t: 0.95, at: 'name', long: 0.3 }, { t: 1.7, at: 'end', long: 2.1 },
    { t: 4.9, at: 'words', long: 0.35 }, { t: 5.5, at: 'words', looks: 1, turns: 1 }, { t: 8, at: 'home', long: 0.5 },
  ],
  panes: [{ opens: 0.68, shuts: 9.6 }], long: 10.2, ends: 9.4,
}
export const SCRIPTS: Readonly<Record<How, Script>> = { first, twice, once, waits, cross, three, end }

const ease = (u: number): number => { const k = clamp(u); return k * k * (3 - 2 * k) }
/** As a hand moves it: off it shoots, and is there. */
const dart = (u: number): number => 1 - (1 - clamp(u)) ** 3

/** Where it is at `t`: on its way from one place to the next, how far it has turned to him, and how hard it presses just now. */
export function handAt({ keys }: Script, t: number): { from: Key | null; to: Key; u: number; looks: number; press: number } {
  let i = 0
  while (i + 1 < keys.length && keys[i + 1]!.t <= t) i++
  const to = keys[i]!, from = keys[i - 1] ?? null
  // Slowly along a line, and in a moment from one thing to the next.
  const long = to.long ?? 0.3, u = from && from.at === to.at && from.pane === to.pane ? 1 : long > 1 ? ease((t - to.t) / long) : dart((t - to.t) / long)
  const [was, is] = [from?.looks ?? 0, to.looks ?? 0]
  let press = 0
  for (const k of keys) if (k.press !== undefined && t >= k.t + k.press) press = Math.max(press, Math.exp(-(t - k.t - k.press) * 9))
  return { from, to, u, looks: was + (is - was) * ease((t - to.t) / (to.turns ?? 0.4)), press }
}
/** How far a window is open at `t`, 0 to 1 and a little over it as it springs up; and whether its button is down. */
export function paneAt({ opens, shuts, by }: Pane, t: number): { open: number; pressed: string | null } {
  const u = clamp((t - opens) / OPENS), k = clamp((t - shuts) / FOLDS)
  return { open: t < opens ? 0 : (u < 1 ? 1 - (1 - u) ** 3 + 0.12 * Math.sin(u * Math.PI) : 1) * (1 - k * k), pressed: by && t > shuts - PRESSED ? by : null }
}
/** The same of the menu, and which of its rows is chosen. */
export function menuAt({ menu }: Script, t: number): { open: number; on: number } {
  if (!menu || t < menu.opens) return { open: 0, on: -1 }
  return { open: (1 - (1 - clamp((t - menu.opens) / 0.16)) ** 3) * (1 - clamp((t - menu.shuts) / 0.1)), on: t > menu.on ? 2 : -1 }
}
/** What is to be heard, and when. */
export const cues = ({ keys, panes }: Script): [t: number, kind: string][] => [
  ...keys.flatMap((k): [number, string][] => (k.press === undefined ? [] : [[k.t + k.press, 'tk']])),
  ...panes.map((p): [number, string] => [p.opens, 'window']), ...panes.map((p): [number, string] => [p.shuts, 'window-shut']),
]
