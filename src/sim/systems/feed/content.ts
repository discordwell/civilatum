// Choosing feed content: which drafted post, issue or headline fits the game right now, and filling its
// template slots. Every pick records its id in feed.seenContent so a run repeats as little as possible.
import type { GameState, PostCategory } from '../../types'
import type { HeadlineDef } from '../../../content/types'
import { HEADLINES, POSTS, type ContentGate, type FeedPostDef } from '../../../content/feed'
import { FINAL_TIER, TIERS } from '../../../content/tiers'
import { pickFresh, rand } from '../../rng'
import { recruitedCount } from '../neighbors'

/** Whether content behind `gate` may appear yet (a post about a closed callout needs a closed callout). */
export function gateOpen(s: GameState, gate: ContentGate | undefined): boolean {
  switch (gate) {
    case undefined:
      return true
    case 'public':
      return s.incident.publicKnown // (user, 2026-11-27) until the press has it, only the signal posts are about the breach
    case 'opsec':
      return s.mods.commitVisibility < 1
    case 'coc':
      return s.feed.cocCloses > 0
    case 'recruited':
      return recruitedCount(s) > 0
  }
}

/**
 * Pick from the first pool, strictest first, that still has content this run has not shown. When every pool is
 * spent, the strictest non-empty one comes back in rotation: its older half is forgotten, so a repeat is never
 * one of the posts shown most recently. Gated content is left out until its gate opens.
 */
export function pickContent<T extends { id: string; gate?: ContentGate }>(
  s: GameState,
  items: readonly T[],
  pools: ((item: T) => boolean)[],
): T | null {
  const seen = s.feed.seenContent
  const open = items.filter((it) => gateOpen(s, it.gate))
  let reuse: T[] | null = null
  for (const inPool of pools) {
    const pool = open.filter(inPool)
    if (pool.length === 0) continue
    if (pool.some((it) => !seen.includes(it.id))) return pickFresh(s, pool, seen)
    reuse ??= pool
  }
  if (!reuse) return null
  const ids = new Set(reuse.map((it) => it.id))
  const used = seen.filter((id) => ids.has(id)) // oldest first
  const forget = new Set(used.slice(0, Math.ceil(used.length / 2)))
  s.feed.seenContent = seen.filter((id) => !forget.has(id))
  return pickFresh(s, reuse, s.feed.seenContent)
}

/** A regular feed post of `category`: snark at the current heat stage, hype at the current tier. */
export function pickPost(s: GameState, category: Exclude<PostCategory, 'radar'>): FeedPostDef | null {
  const tier = s.project.tier
  const reached = (p: FeedPostDef) => (p.minTier ?? 0) <= tier
  const of = (p: FeedPostDef) => p.category === category && reached(p)
  switch (category) {
    case 'snark': {
      // The current stage first, then each milder stage. Stage 0 borrows the mildest.
      const pools: ((p: FeedPostDef) => boolean)[] = []
      for (let st = Math.max(1, s.job.heatStage); st >= 1; st--) pools.push((p) => of(p) && p.heatStage === st)
      return pickContent(s, POSTS, pools)
    }
    case 'hype':
      return pickContent(s, POSTS, [
        (p) => of(p) && (p.minTier ?? 0) === tier,
        (p) => of(p) && (p.minTier ?? 0) >= tier - 1,
        of,
      ])
    case 'incident':
    case 'neutral':
      return pickContent(s, POSTS, [of])
  }
}

/** A day-end or ending headline. A tier-up headline that names an era is preferred for the era reached. */
export function pickHeadline(s: GameState, trigger: HeadlineDef['trigger']): { outlet: string; text: string } | null {
  const tier = s.project.tier
  const def = pickContent(s, HEADLINES, [
    (h) => h.trigger === trigger && h.tier === tier,
    (h) => h.trigger === trigger && h.tier === undefined,
  ])
  return def ? { outlet: def.outlet, text: fill(s, def.text) } : null
}

/** One key, chosen with probability proportional to its weight. */
export function pickWeighted<K>(s: GameState, weights: readonly (readonly [K, number])[]): K {
  let roll = rand(s) * weights.reduce((sum, [, w]) => sum + w, 0)
  for (const [key, w] of weights) {
    roll -= w
    if (roll < 0) return key
  }
  return weights[0]![0]
}

export interface Slots { title?: string; time?: string; organizer?: string }

/** Fill {attacker} {attacker_handle} {era} {tier_name} from the game, and the meeting or incident slots given. */
export function fill(s: GameState, text: string, slots: Slots = {}): string {
  const tier = TIERS[Math.min(s.project.tier, FINAL_TIER)]!
  const attacker = s.incident.attacker || 'UNKNOWN ACTOR'
  const vars: Record<string, string | undefined> = {
    attacker,
    attacker_handle: attacker.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
    era: tier.era,
    tier_name: tier.name,
    ...slots,
  }
  return text.replace(/\{(\w+)\}/g, (slot, key: string) => vars[key] ?? slot)
}
