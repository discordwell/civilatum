// What the HUD says: every number and every word on the shooter's picture, worked out here once so both looks say the
// same true things and a test can read them. A look decides only how they are drawn. The memory holds what outlasts the
// step it happened in: the mark on the crosshair, the points floating up, the banner. Pure.
import { DOWN_SEC, GUNS, MATCH, MAX_HP, downsLeft, lastRound, lookAlong, nextWaveIn, waveLeft, wrap } from './engine'
import type { DeadwatchEvent, DeadwatchState, Part, Point3 } from './engine'
import { PLANT_SEC } from './queue'
import { killsAMinute, roundHitRate } from './report'

/** A box in the picture's pixels. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface Hud {
  round: number
  /** Matches won in a row. (user, 2026-12-22) try not to be "happy about losing your Deadwatch streak" */
  streak: number
  /** Times the player can still go down this round before the match is lost, of how many. */
  downs: { left: number; of: number }
  /** The dead left in this wave, in the building or still to come; null between waves. */
  left: number | null
  score: number
  kills: number
  hp: number
  /**
   * The last blow: seconds ago, where from (radians right of straight ahead), and what it hit. Null when it has faded.
   */
  hurt: { age: number; from: number; part: Part } | null
  gun: { name: string; ammo: number; mag: number; spare: number | null; reload: number | null }
  /** The mark on the crosshair for the last hit. */
  mark: { kind: 'body' | 'head' | 'kill'; age: number } | null
  /** Points floating up from where they were earned. */
  pops: { text: string; big: boolean; age: number; at: Point3 }[]
  banner: { text: string; sub: string; age: number; tone: 'good' | 'bad' | 'plain' } | null
  /** Down: seconds until up again. */
  down: number | null
  /** Between waves, and in the count-in: what comes and when. */
  next: string | null
  /** The round's scoreboard, while the wave is cleared and the next is on its way. */
  card: { title: string; rows: { label: string; value: string }[] } | null
  /** One of the dead is close and out of sight: radians right of straight ahead. */
  behind: number | null
  /** The last of a wave, and he has not had them before his gun for a while: radians right of straight ahead. */
  last: number | null
  /** What to press, while the player still needs telling; `keys` are drawn as key caps. */
  keys: { keys: string[]; words: string }[]
  /** The one line in the middle of the picture when the player's hands are not on the game. */
  ask: string | null
  /**
   * One small line. While the mouse is taken: how to give it back, and how fast it turns the view. While it is not: how to
   * take it, until a magazine is shot on the keys.
   */
  note: string | null
  /** What lies over the picture and hides it (the desk's facecam): no word goes under it. */
  cover: Box | null
}

/** What the view knows and the match does not. */
export interface Hands {
  /** The keys reach the match. */
  focused: boolean
  /** The mouse is taken: moving it turns the view. */
  locked: boolean
  /** A script is playing: nothing to say about keys. */
  scripted: boolean
  /** The match stands still and the desk says when it goes on: no word here of what comes next, or to click and play. */
  held?: boolean
  /** How fast the mouse turns the view (controls.ts MOUSE_SPEED). */
  mouseSpeed: number
  cover: Box | null
}

export interface HudMemory {
  mark: { kind: 'body' | 'head' | 'kill'; at: number } | null
  pops: { text: string; big: boolean; born: number; at: Point3 }[]
  banner: { text: string; sub: string; at: number; tone: 'good' | 'bad' | 'plain' } | null
  /** What the player has shown they know: each key line goes once it has been done enough. */
  walked: number
  /** He has aimed up or down; how far he has turned, in radians, and how he stood a moment ago. */
  tilted: boolean
  turned: number
  yaw: number | null
  shots: number
  reloads: number
  swaps: number
  /** When one of the dead was last before his gun, or the wave had more to come. */
  sawAt: number
  /** The same for any of them, anywhere in the picture. */
  anyAt: number
  /** The mouse was taken in this match: once given back, the note tells how to take it again. */
  moused: boolean
}

export const createHudMemory = (): HudMemory => ({ mark: null, pops: [], banner: null, walked: 0, tilted: false, turned: 0, yaw: null, shots: 0, reloads: 0, swaps: 0, sawAt: 0, anyAt: 0, moused: false })

const MARK_SEC = 0.22
const POP_SEC = 0.9
const BANNER_SEC = 1.6
const HURT_SEC = 1

/** What is left for the shotgun, in it and carried. */
const shotgunRounds = (s: DeadwatchState): number => s.player.mag.shotgun + s.player.shells

/** Takes in one step's events. */
export function hear(m: HudMemory, s: DeadwatchState, events: readonly DeadwatchEvent[]): void {
  for (const e of events) {
    switch (e.type) {
      case 'shot':
        m.shots++
        break
      case 'reload':
        m.reloads++
        break
      case 'swap':
        // Back to the pistol with shells left: only Q does that.
        if (e.gun === 'pistol' && shotgunRounds(s) > 0) m.swaps++
        break
      case 'footstep':
        m.walked++
        break
      case 'hit':
        m.mark = { kind: e.part, at: s.t }
        break
      case 'kill':
        m.mark = { kind: 'kill', at: s.t }
        m.pops.push({ text: e.headshot ? `HEADSHOT +${e.points}` : `+${e.points}`, big: e.headshot, born: s.t, at: e.at })
        break
      case 'multikill':
        // The third, the fifth, the tenth: said at each kill of a burst it was on screen most of a late round.
        if (e.count !== 3 && e.count % 5 !== 0) break
        m.banner = { text: e.count === 3 ? 'THREE DOWN' : e.count === 5 ? 'FIVE DOWN' : `${e.count} DOWN`, sub: `+${e.points}`, at: s.t, tone: 'good' }
        break
      case 'wave':
        m.banner = { text: `ROUND ${e.round} OF ${lastRound(s)}`, sub: e.round === lastRound(s) ? 'Clear it and you win' : '', at: s.t, tone: 'plain' }
        break
      case 'spawn':
        // Not before it moves: the room has to wonder first.
        if (s.ghouls.some((g) => g.id === e.id && g.plant)) m.banner = { text: 'THE PLANT', sub: 'dead as well', at: s.t + PLANT_SEC, tone: 'bad' }
        // One sees him come. That every window is open one has to be told: he gets up half a second after that, and took the words away.
        else if (e.kind === 'brute' && !(s.queue && s.t - s.queue.lunchAt < BANNER_SEC)) m.banner = { text: 'A BIG ONE', sub: 'it carries a shotgun', at: s.t, tone: 'bad' }
        break
      case 'filed':
        // Nobody goes before it is his turn, but it is in his file.
        m.pops.push({ text: e.done ? 'NOTED' : 'NOT YET', big: false, born: s.t, at: e.at })
        break
      case 'sly':
        if (e.what === 'seen') m.banner = { text: 'HE JUMPED THE QUEUE', sub: 'They all saw it', at: s.t, tone: 'bad' }
        if (e.what === 'caught') m.banner = { text: 'QUEUE JUMPER', sub: 'They thank you', at: s.t, tone: 'good' }
        break
      case 'whistle':
        m.banner = { text: 'EVERYBODY OUT', sub: 'The pool is closing', at: s.t, tone: 'bad' }
        break
      case 'slip':
        m.banner = { text: 'NO RUNNING', sub: 'It says so on the wall', at: s.t, tone: 'bad' }
        break
      case 'lunch':
        m.banner = { text: 'LUNCH IS OVER', sub: 'Every window is open', at: s.t, tone: 'bad' }
        break
      case 'pickup':
        m.banner = { text: 'SHOTGUN', sub: '', at: s.t, tone: 'good' }
        break
      case 'respawn':
        m.banner = { text: 'BACK UP', sub: downsLeft(s) === 1 ? 'Last life' : `${downsLeft(s)} lives left`, at: s.t, tone: 'good' }
        break
      case 'match':
        m.mark = null
        m.banner = null
        m.pops = []
        break
      case 'death':
        // What comes up now is said over the middle of the picture: nothing floats across it.
        m.banner = null
        m.pops = []
        break
      default:
        break
    }
  }
  m.pops = m.pops.filter((p) => s.t - p.born < POP_SEC).slice(-8)
  if (Math.abs(s.player.pitch) > 0.03) m.tilted = true
  if (m.yaw !== null) m.turned += Math.abs(wrap(s.player.yaw - m.yaw))
  m.yaw = s.player.yaw
  if (s.phase !== 'play' || s.ghouls.length === 0 || s.ghouls.some((g) => g.clear && Math.abs(turnOf(s, g)) < SEEN_RAD)) m.anyAt = s.t
  if (s.phase !== 'play' || s.toCome > 0 || s.ghouls.length > LAST || s.ghouls.some((g) => g.clear && Math.abs(turnOf(s, g)) < BEFORE_RAD)) m.sawAt = s.t
}

/** So few left are the last; so far from the middle of the picture may be behind his own face; and seconds he looks for them himself. */
const LAST = 2
const BEFORE_RAD = 0.3
const LOOKS_SEC = 2.5
/** And with more of them left and not one before him: "8 LEFT and nobody to see, they are behind me" (a stranger, 2026-12-29). */
const SEEN_RAD = 0.62
const NOBODY_SEC = 4

/** Radians right of straight ahead one of them is. */
const turnOf = (s: DeadwatchState, g: { x: number; z: number }): number => wrap(Math.atan2(g.x - s.player.x, s.player.z - g.z) - s.player.yaw)

// Regression (three newcomers, 2026-12-29): "one zombie left somewhere, and I do not find him", and one stood exactly behind his face.
function lastOf(s: DeadwatchState, m: HudMemory): number | null {
  if (s.phase !== 'play' || s.ghouls.length === 0 || (s.t - m.sawAt < LOOKS_SEC && s.t - m.anyAt < NOBODY_SEC)) return null
  const far = (g: { x: number; z: number }): number => Math.hypot(g.x - s.player.x, g.z - s.player.z)
  return turnOf(s, s.ghouls.reduce((a, g) => (far(g) < far(a) ? g : a)))
}

/** Closer than this and out of sight, a ghoul is worth a warning. */
const BEHIND_M = 3.5

function behindOf(s: DeadwatchState): number | null {
  const p = s.player
  let near = BEHIND_M
  let at: number | null = null
  for (const g of s.ghouls) {
    const dx = g.x - p.x
    const dz = g.z - p.z
    const d = Math.hypot(dx, dz)
    if (d >= near || !g.clear) continue
    const from = wrap(Math.atan2(dx, -dz) - p.yaw)
    if (Math.abs(from) < 0.75) continue
    near = d
    at = from
  }
  return at
}

function cardOf(s: DeadwatchState): Hud['card'] {
  if (s.phase !== 'over') return null
  const t = s.roundTotals
  const rate = roundHitRate(s)
  return {
    title: `ROUND ${s.round} CLEARED`,
    rows: [
      { label: 'Kills', value: `${t.kills}` },
      { label: 'Headshots', value: `${t.headshots}` },
      { label: 'Hits', value: rate === null ? '0%' : `${Math.round(100 * rate)}%` },
      { label: 'Kills a minute', value: killsAMinute(s).toFixed(1) },
      { label: 'Times down', value: `${t.deaths}` },
      { label: 'Score', value: s.score.toLocaleString('en-US') },
    ],
  }
}

/** The key lines a player still needs: how to play first, then the ones a moment calls for. */
function keysOf(s: DeadwatchState, m: HudMemory, h: Hands): Hud['keys'] {
  if (h.scripted || !h.focused || h.held) return []
  const out: Hud['keys'] = []
  const p = s.player
  if (m.walked < 6) out.push({ keys: ['W', 'A', 'S', 'D'], words: 'walk' })
  if (m.walked < 6) out.push({ keys: ['Shift'], words: 'run' })
  // Whoever swims lies below the middle of the picture, and he may have played for days without a need to look down.
  if (!h.locked && (s.pool ? m.shots < 4 || !m.tilted : m.turned < 1)) out.push(s.pool ? { keys: ['←', '→', '↑', '↓'], words: 'aim' } : { keys: ['←', '→'], words: 'turn' })
  if (m.shots < 4) out.push({ keys: [h.locked ? 'Click' : 'Space'], words: 'shoot' })
  const low = p.mag[p.gun] <= 3 && p.reloadUntil === null && (p.gun === 'pistol' || p.shells > 0)
  // Each stays until he has done it: two of these had gone before a stranger with two fingers had turned or loaded once (2026-12-29).
  if (m.reloads === 0 || (m.reloads < 3 && low)) out.push({ keys: ['R'], words: 'reload' })
  if (m.swaps < 2 && shotgunRounds(s) > 0) out.push({ keys: ['Q'], words: 'swap guns' })
  return out
}

function noteOf(m: HudMemory, h: Hands): string | null {
  if (h.locked) return `Esc frees the mouse   [ ] mouse speed ${h.mouseSpeed.toFixed(1)}`
  return m.moused || m.shots < GUNS.pistol.mag ? 'Click to aim with the mouse' : null
}

export function hudOf(s: DeadwatchState, m: HudMemory, h: Hands, now = s.t): Hud {
  const p = s.player
  const g = GUNS[p.gun]
  // The scoreboard has the middle of the picture to itself: nothing floats behind it.
  const card = cardOf(s)
  const banner = !card && m.banner && now >= m.banner.at && now - m.banner.at < BANNER_SEC ? { ...m.banner, age: now - m.banner.at } : null
  const hurtAge = now - p.lastHurtAt
  const coming = nextWaveIn(s)
  return {
    round: s.round,
    streak: s.streak,
    downs: { left: s.phase === 'over' ? MATCH.downs : downsLeft(s), of: MATCH.downs },
    left: s.phase === 'over' || s.phase === 'intro' ? null : waveLeft(s),
    score: s.score,
    kills: s.totals.kills - s.killsBefore,
    hp: Math.ceil(p.hp),
    hurt: hurtAge < HURT_SEC ? { age: hurtAge, from: wrap(p.hurtFrom - p.yaw), part: p.hurtPart } : null,
    gun: {
      name: g.name,
      ammo: p.mag[p.gun],
      mag: g.mag,
      spare: p.gun === 'shotgun' ? p.shells : null,
      reload: p.reloadUntil === null ? null : Math.max(0, Math.min(1, 1 - (p.reloadUntil - now) / g.reload)),
    },
    mark: m.mark && now - m.mark.at < MARK_SEC ? { kind: m.mark.kind, age: now - m.mark.at } : null,
    pops: (card ? [] : m.pops).map((x) => ({ text: x.text, big: x.big, age: now - x.born, at: x.at })),
    banner,
    down: s.phase === 'down' ? Math.max(0, s.phaseAt + DOWN_SEC - now) : null,
    next: coming === null || h.held ? null : `Round ${s.phase === 'intro' ? s.round : s.round + 1} in ${Math.ceil(coming)}`,
    card,
    behind: s.phase === 'play' ? behindOf(s) : null,
    last: lastOf(s, m),
    keys: keysOf(s, m, h),
    // They come whether his hands are on it or not: only between waves does it wait for him.
    ask: h.scripted || h.focused || h.held ? null : s.phase === 'play' ? 'Click to shoot back' : 'Click to play',
    note: h.scripted || !h.focused || h.held ? null : noteOf(m, h),
    cover: h.cover,
  }
}

export const healthShare = (hud: Hud): number => hud.hp / MAX_HP

/**
 * The HUD's size for a picture's: 1 at 960 x 540, no smaller than its words can be read and no bigger than they need.
 */
export const hudUnit = (w: number, h: number): number => Math.max(0.62, Math.min(1.3, Math.min(w / 700, h / 540)))

/**
 * Where the HUD's three corners are, in the picture's pixels: the round, the score, the downs and the streak top left, the
 * health bottom left, the gun bottom right. A look draws each inside its box, and what else it writes low starts from them.
 * `cover` is your face over a bottom corner: the health and the gun stand beside it, or over it where that is too narrow
 * for both.
 */
export function hudBoxes(w: number, h: number, cover: Box | null = null): { round: Box; health: Box; gun: Box } {
  const u = hudUnit(w, h)
  const health = { w: 210 * u, h: 58 * u }
  const gun = { w: 180 * u, h: 70 * u }
  let from = 0
  let to = w
  let foot = h
  if (cover && cover.y + cover.h > h - gun.h) {
    if (cover.x + cover.w / 2 < w / 2) from = cover.x + cover.w
    else to = cover.x
    if (to - from < health.w + gun.w && cover.y > h / 3) {
      from = 0
      to = w
      foot = cover.y
    }
  }
  return {
    round: { x: 0, y: 0, w: 190 * u, h: 112 * u },
    health: { x: from, y: foot - health.h, ...health },
    // With your face in its own corner the gun is beside the health.
    gun: { x: to < w ? 218 * u : w - gun.w, y: foot - gun.h, ...gun },
  }
}

/**
 * The boxes of labels, oldest first, each moved up off the newer ones it would lie over: what was just earned stays
 * where it was earned.
 */
export function apart(boxes: readonly Box[]): Box[] {
  const out: Box[] = []
  for (const box of [...boxes].reverse()) {
    let { y } = box
    // Lowest first: a box moved up off one can only meet those above it.
    for (const o of [...out].sort((a, b) => b.y - a.y))
      if (box.x < o.x + o.w && o.x < box.x + box.w && y < o.y + o.h && o.y < y + box.h) y = o.y - box.h - 1
    out.push({ ...box, y })
  }
  return out.reverse()
}

/** Where a point of the place is in the picture, in pixels, or null when it is behind the eye. */
export function toPicture(
  eye: { x: number; y: number; z: number; yaw: number; pitch: number; fovY: number },
  p: Point3,
  w: number,
  h: number,
): { x: number; y: number; depth: number } | null {
  const f = lookAlong(eye.yaw, eye.pitch)
  const right = { x: Math.cos(eye.yaw), z: Math.sin(eye.yaw) }
  const up = { x: -Math.sin(eye.yaw) * Math.sin(eye.pitch), y: Math.cos(eye.pitch), z: Math.cos(eye.yaw) * Math.sin(eye.pitch) }
  const dx = p.x - eye.x
  const dy = p.y - eye.y
  const dz = p.z - eye.z
  const depth = dx * f.x + dy * f.y + dz * f.z
  if (depth < 0.05) return null
  const k = h / 2 / Math.tan(eye.fovY / 2) / depth
  return { x: w / 2 + (dx * right.x + dz * right.z) * k, y: h / 2 - (dx * up.x + dy * up.y + dz * up.z) * k, depth }
}
