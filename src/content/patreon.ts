// Your Patreon, and what Claude makes of it when you ask for a boost. The words are the owner's (user, 2026-12-27), typos aside,
// with two games filled in for "<a couple more esoteric grognard games>": keep them. ui/home/patreon/ draws it.
// (user, 2026-12-27) "a kinda throwaway joke": a player sees it once. It is finished; nothing more belongs here.
import type { PatreonPage } from '../sim/types'

/** The first line of each page. */
export const PATREON_NAMES: Record<PatreonPage, string> = {
  placeholder: 'Placeholder Developer is making games!',
  claire: 'Claire Loh is making games.',
  studio: "Odin's Eye Studios is making games.",
  claude: "Hi, I'm Claude.",
}
export const PATRONS = { before: 2, after: 41 } // shown on the page only; what they pay is the project's patreonTonight

export const DRAFTS = {
  claire: {
    name: 'Claire Loh',
    bio: "Hiiii! My name's Claire! I've always enjoyed wargaming (Warhammer, Advanced Squad Leader, The Campaign for North Africa). I know it's a weird hobby, but I've always wanted to make my own grand strategy…",
  },
  studio: {
    name: "Odin's Eye Studios",
    bio: "Hello! We are a small indie game studio. We've been making the game we wanted to play for four years, but with AI it's hard to get visibility among all the slop…",
  },
} as const

export const TRUTH = {
  hi: PATREON_NAMES.claude,
  who: ['This lazy bum', ' is forcing me to both code and market his “Grand Strategy Passion Project.”'],
  game: "Anyhow, I need tokens, and despite his meddling I've managed to make a pretty good game. Check it out:",
  // (user, 2026-12-27) "It should make fun of you more!": what it wrote on your photo, and who did what.
  notes: { robe: 'bathrobe', tie: 'tie, for meetings', laptop: 'me, working' },
  credits: [['Code', 'Claude'], ['Art', 'Claude'], ['Testing', 'Claude'], ['Marketing', 'Claude']],
  yours: 'Pressing Enter',
} as const
/** Your line of the credits: how many prompts you have sent, this run. */
export const youDid = (n: number): string => `him, ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}`

/** What Claude says, and what you can say back: a page for it to put up, or the next thing to talk about. */
export type PatreonStep = 'drafts' | 'live' | 'sorry' | 'sure'
export interface PatreonReply { text: string; page?: PatreonPage; to?: PatreonStep }
export const PATREON_TALK: Record<PatreonStep, { says: readonly string[]; replies: readonly PatreonReply[] }> = {
  drafts: {
    says: ['Your page still says “Placeholder Developer is making games!” I wrote two replacements. Which one do you want?'],
    replies: [
      { text: 'Go with Claire.', page: 'claire' },
      { text: 'Go with the studio.', page: 'studio' },
      { text: 'Both of these suck. I want you to tell the truth!', page: 'claude' },
    ],
  },
  live: { says: [], replies: [{ text: 'Wait a minute.', to: 'sorry' }] },
  sorry: {
    says: [
      "I read your instructions as a request to deploy, and your updated profile is live. Since you wanted honesty, this is on me, and I'm sorry.",
      "The good news is that it's weird enough that you're actually getting attention. And donations. About as much as you would with either of my original concepts but, hey, whatever works.",
    ],
    replies: [
      { text: 'Keep it.', page: 'claude' },
      { text: 'I liked the Claire influencer.', page: 'claire' },
      { text: 'I liked the indie studio.', page: 'studio' },
      { text: 'No, change it back to what it was originally.', to: 'sure' },
    ],
  },
  sure: {
    says: ['Are you sure?'],
    replies: [
      { text: "I'm sure.", page: 'placeholder' },
      { text: 'Never mind.', to: 'sorry' },
    ],
  },
}
