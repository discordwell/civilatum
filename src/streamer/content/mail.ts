// Streamer Mode's inbox and the guests' visit, as data. Curated from the writers' draft (.drafts/streamer/content/
// mail.ts, write-mail, 2026-12-14) by build-mail-w2: ids follow the code (the desk's Source), the guests are
// Potoooooooo and trq212 (SPEC section 2), and nothing that needs a system the game lacks stays.
//
// Voice rules:
// - Senders, brands and handles are invented, except the brands SPEC section 2 allows (Claude, Fable, Opus, Codex,
//   Astra, Roblox, OpenAI, Gmail) and the real people it names. Addresses use `.example`.
// - (user, 2026-12-21) "Yes, Streamr should be paying you!": the platform payouts come from the made-up site alone
//   (login.ts SITE_BRAND). It was Twitch until then (user, 2026-12-15: "Twitch is the one paying us").
// - xQc's replies are in his typed register: short, dropped apostrophes, caps for shouting. A reply he really said
//   carries its source in a comment.
// - A guest says only what research/twitter.md shows that person said to him on the call, or a neutral greeting
//   (SPEC section 10). No line comes from a post, and no email presents a post as mail.
// - Word budgets: subject <= 48 characters, body <= 40 words, reply <= 60 characters.
//
// Every choice's `effects` is what the simulation does; `does` says the same in words, each sum of money it moves
// included. Placeholders in braces are filled when the mail arrives (MAIL_VARS).
import type { Source } from '../sim/systems/desk/types'
import { SITE_BRAND } from './login'

/** A source a sponsor can ask for in the stream box. */
export type DealSource = Extract<Source, 'gacha' | 'deadwatch' | 'terminal' | 'roblox'>

export type MailKind =
  | 'payout' // Streamr's pay for streaming, for a click (user, 2026-12-21) "Yes, Streamr should be paying you!"
  | 'sale' // money for something sold besides the stream (merch, the game's early access), for a click
  | 'sponsor' // money for a string attached
  | 'tokens' // promotional token credit
  | 'teaser' // tier 2: what the guests want to see
  | 'invite' // the guests (SPEC section 7)
  | 'notice' // notices from platforms and from Claude: noise
  | 'bill' // receipts for what Claude already cost: noise, money is billed live; a refund pays
  | 'fan' // fan mail: noise, now and then a gift
  | 'hate' // noise
  | 'spam' // harmless junk: noise
  | 'scam' // a trap: the wrong choice costs money

/** What a letter is written on (ui/windows/inbox/inbox.css): it says what kind of mail it is before a word is read. */
export type MailPaper =
  | 'card' // a company's good card
  | 'cheque' // money for a click
  | 'page' // a page of somebody's notebook
  | 'print' // a machine wrote it, or somebody who wants to look like one
  | 'news' // a newsletter
  | 'cutout' // letters cut out of a paper: hate
  | 'prize' // you won!!
  | 'guest' // a guest's own

/** When a mail is sent. A mail with no trigger is in the random pool: one every 40 to 80 s live, 2 to 4 at dawn. */
export type MailTrigger =
  | 'tierUp' // the moment a tier is reached, live
  | 'tier2' // the first time tier 2 is reached: the teaser
  | 'guestTurn' // the guests' meter is full: the next guest on the roster writes
  | 'guestsLeft' // the visit has ended
  | 'burn70' // the first minute of the run in which tokens cost $70 or more
  | 'spent10k' // the run's token spend passes $10,000
  | 'inboxOnAir' // the inbox sat in the stream box for 3 s
  | 'longSilence' // the morning after a day with a silence long enough that chat asked if he was ok
  | 'washed' // the morning after a grown channel was wrecked on purpose (sim/systems/inbox deliverWashed): once each

export type MailVerb =
  | 'claim' // one click
  | 'accept' // one click or Enter (the invite)
  | 'respond' // write `reply`, then send it
  | 'archive' // Backspace
  | 'click' // a scam's link: one click, never a key

/** What a choice does, as data. */
export type MailEffect =
  | { do: 'money'; amount: number } // now: payouts and gifts in, a scam's loss out (never below $0)
  | { do: 'credit'; amount: number } // free token dollars, spent before money, gone at midnight
  | { do: 'interest'; amount: number } // now
  // An ad read due within `withinSec`: say the slogan once on stream (inbox readSec), content worth less meanwhile.
  | { do: 'adRead'; withinSec: number; pays: number; interestOnRead?: number; mustLookHappy?: boolean }
  // Keep `source` at `share` of the stream box or more for `seconds` in a row, starting within `withinSec`.
  | {
    do: 'onAir'
    source: DealSource
    share: number
    seconds: number
    withinSec: number
    pays: number
    betLevel?: number // gacha only: at this bet level or higher (0 $20, 1 $100, 2 $500, 3 $2,500)
  }
  | { do: 'offAir'; source: DealSource; pays: number } // pays at midnight if `source` never shows again today
  | { do: 'guests'; seconds: number; credit: number; interest: number } // the mail's guest comes now
  | { do: 'meter'; set: number } // the guests' meter falls to this
  | { do: 'moment'; kind: 'escapeOwner'; size: number } // a terminal's desktop notification
  | { do: 'viewers'; share: number } // this share of the viewers comes on top, with whoever turns up in chat

/** A name in chat, and what they type there. */
export type InChat = readonly [who: string, text: string]

export interface MailChoice {
  verb: MailVerb
  label: string // the button
  reply?: string // respond only: the line written to send it
  does: string // what it does, in plain words, for the button's tooltip
  effects: MailEffect[]
  chat?: readonly InChat[] // who turns up in chat over it within a minute, and what they say there
  decoy?: boolean // a trap: it costs money
}

export interface MailDef {
  id: string
  kind: MailKind
  paper: MailPaper
  from: { name: string; address: string }
  subject: string
  body: string
  quote?: string // a line under the body in the reading pane, set off as a quoted reply
  amount?: number // the headline dollars, for the list and toasts ("Sponsor offer: $6,000")
  slogan?: string // sponsor: the ad read's line, said or mashed on stream
  dueSec?: number // a clock on the mail itself; at 0 it lapses as if archived
  minDay?: number
  minTier?: number
  maxTier?: number // for a mail about the car games: none comes once they are deleted
  minFans?: number
  trigger?: MailTrigger
  guest?: GuestId // an invite: the guest who wrote it, and who comes
  after?: readonly GuestId[] // guestsLeft: only after a call with one of these guests
  sketchy?: boolean // pays double, costs interest when read
  tell?: string // scam: the giveaway, shown after the wrong choice
  choices: MailChoice[]
}

/**
 * Every placeholder the mails use, filled when a mail arrives. Any other would show with its braces. {pay} is the sum
 * a sponsor, payout, sale or token mail pays: its `amount` is what a stream of INBOX.payViewers viewers is paid, and
 * the inbox scales it on a curve to the stream the mail came to (inbox payAt; play-w3f: fixed sums carried weak
 * streamers and meant nothing to strong ones).
 */
export const MAIL_VARS = ['day', 'build', 'viewers', 'spentYesterday', 'silentYesterday', 'inboxSec', 'pay'] as const
export type MailVar = (typeof MAIL_VARS)[number]

const archive = (does = ''): MailChoice => ({ verb: 'archive', label: 'Archive', does, effects: [] })
/** A reply that somebody answers: whoever you write to watches the stream, and says something about it in chat. */
const reply = (text: string, ...chat: [InChat, ...InChat[]]): MailChoice => ({
  verb: 'respond', label: 'Reply', reply: text, does: '', effects: [], chat,
})
const claim = (amount: number, ...chat: InChat[]): MailChoice => ({
  verb: 'claim', label: 'Claim', does: `Money +$${amount.toLocaleString('en-US')}.`, chat,
  effects: [{ do: 'money', amount }],
})
/** A claim of pay, which scales with the channel: its words name the sum {pay} (sim/systems/inbox INBOX.payKinds). */
const claimPay = (amount: number): MailChoice => ({
  verb: 'claim', label: 'Claim', does: 'Money +{pay}.', effects: [{ do: 'money', amount }],
})
const AD_SEC = 90 // stream.md section 12: an accepted ad read is due within 90 s (3 in-game hours)

// ---------- the guests (SPEC section 12) ----------
// (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat and everyone is very
// interested in vibe coding while that event is active." "It doesn't have to be both at once."

export interface GuestDef {
  id: string // their handle: in chat, on the call tile, and the name on their email
  address: string // their email's address
  hears: readonly string[] // what speech recognition may hear for their name, lower case: say it to answer them
  color: string // their name in chat, their half of the column, and the room as they come
}

/**
 * The roster, a guest a line. They take turns in this order, and nobody comes twice before everyone has come. Every text
 * calls them by these names: (user, 2026-12-14) "It shouldn't just say 'the OpenAI guy.'"
 */
export const ROSTER = [
  // (user, 2026-12-15) "You could actually go call Poteto Potoooooooo instead (after the famous horse)": Lauren, as
  // "Pot" and eight o's.
  { id: 'Potoooooooo', address: 'potoooooooo@mail.example', hears: ['potato', 'lauren', 'pot'], color: '#ffb347' },
  // Thariq of OpenAI (user, 2026-12-14: "look up the actual OpenAI guy's name or his Twitter handle").
  { id: 'trq212', address: 'trq212@openai.example', hears: ['thariq', 'tariq', 'tarik', 'tarek'], color: '#6fd3ff' },
  // (user, 2026-12-15) "instead of Tibo let's do roon, another OpenAI Employee and well-known Twitter poster"
  { id: 'roon', address: 'roon@openai.example', hears: ['roon', 'rune', 'runes', 'ruin'], color: '#9be564' },
  // (user, 2026-12-15) "we could get somebody from Claude too": Boris Cherny, who made Claude Code. The coordinator
  // picked him; changing him is this one line.
  { id: 'bcherny', address: 'bcherny@claude.example', hears: ['boris', 'cherny', 'cherney'], color: '#ff9ec7' },
] as const satisfies readonly GuestDef[]

export type GuestId = (typeof ROSTER)[number]['id']

export const GUESTS = Object.fromEntries(ROSTER.map((g): [string, GuestDef] => [g.id, g])) as Readonly<
  Record<GuestId, GuestDef>
>

// (user, 2026-12-15) The email comes from the guest, and accepting starts their event at once. The credit was $15,000
// until the event brought the rush (guests GUESTS_TUNING.rush): Fast at Regular's price makes a
// credit go twice as far, and at $15,000 the players who meet the most guests published two days sooner. $20,000 since
// agent time costs twice as much (build-money-w3t, 2026-12-21; it was $10,000): it buys the same work.
const GUEST_EVENT = { seconds: 180, credit: 20_000, interest: 15 }

/** A guest's email, one per guest on the roster: the meter brings the next guest's when it fills. */
const inviteOf = (guest: GuestId): MailDef => ({
  // (user, 2026-12-15) The email waits for no tier and no code on stream: it is the incentive to go and build.
  id: `invite-${guest}`, kind: 'invite', paper: 'guest', trigger: 'guestTurn', guest, dueSec: 60,
  from: { name: guest, address: GUESTS[guest].address },
  subject: 'can i hop on?',
  body: 'i have free tokens. like, a lot',
  choices: [
    {
      verb: 'accept', label: 'Accept',
      // (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat and everyone is very
      // interested in vibe coding while that event is active."
      does: `${guest} joins the call. While they are on, chat wants to see code, and Claude works at Fast's speed for `
        + 'the Regular price. Answer them.',
      effects: [{ do: 'guests', ...GUEST_EVENT }],
    },
    {
      verb: 'archive', label: 'Not now',
      does: 'The next guest writes when the meter fills again.',
      effects: [{ do: 'meter', set: 50 }],
    },
  ],
})


export const MAILS: readonly MailDef[] = [
  // ---------- sponsors: money with a string attached ----------
  {
    id: 'juicer-energy', kind: 'sponsor', paper: 'card', amount: 6000,
    from: { name: 'JUICER Energy', address: 'partners@juicer-energy.example' },
    subject: 'Paid read: one line, {pay}',
    body: 'Hey {Ch}! Read our line on stream in the next 90 seconds. High energy, please. Tired energy is a different '
      + 'brand.',
    slogan: 'JUICER Energy. Juiced up. Locked in.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'kk send it. juiced up locked in',
        does: 'An ad read is due within 90 s. Reading the line on stream pays {pay}. Missing it pays nothing.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 6000 }],
      },
      archive(),
    ],
  },
  {
    id: 'throne-seat', kind: 'sponsor', paper: 'card', amount: 5000,
    from: { name: 'ThroneSeat Chairs', address: 'deals@throneseat.example' },
    subject: 'Overlay deal: {pay} for 60 seconds',
    body: 'Keep Gacha Gamblor on stream with our chair in the corner for 60 seconds. Half the box or more. Sit however '
      + 'you want.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'deal. chair in the corner. chair is fine',
        does: 'Within 2 minutes, keep Gacha Gamblor at half the stream box or more for 60 s in a row: pays {pay}.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 60, withinSec: 120, pays: 5000 }],
      },
      archive(),
    ],
  },
  {
    id: 'stompkey', kind: 'sponsor', paper: 'card', amount: 4000, minDay: 2,
    from: { name: 'StompKey Pedals', address: 'hello@stompkey.example' },
    subject: 'Prompt with your feet? (paid read)',
    body: 'Our foot pedal sends your prompt when you stomp it. Read our line on stream within 90 seconds. Shoes '
      + 'optional.',
    slogan: 'StompKey. Prompt with your feet.',
    choices: [
      {
        // He prompted by foot pedal on 2026-12-13 ("I can push my toe into the machine", prompts.md 4.32).
        verb: 'respond', label: 'Accept', reply: 'my toe is ready. send the pedal',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 4000 }],
      },
      archive(),
    ],
  },
  {
    id: 'ghost-tunnel', kind: 'sponsor', paper: 'card', amount: 5500,
    from: { name: 'GhostTunnel VPN', address: 'creators@ghosttunnel.example' },
    subject: 'Sponsored read: {pay}',
    body: 'One short line, read on stream within 90 seconds. Your viewers will understand. Their attention spans are '
      + 'shorter than the line.',
    slogan: 'GhostTunnel. Browse like nobody is watching.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'nobody is watching. except chat. sure',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 5500 }],
      },
      archive(),
    ],
  },
  {
    id: 'hypergrip', kind: 'sponsor', paper: 'card', amount: 4500,
    from: { name: 'HyperGrip Mice', address: 'aim@hypergrip.example' },
    subject: 'Aim sponsor: play Deadwatch, {pay}',
    body: 'Play Deadwatch on stream for 60 seconds with our crosshair on. Half the box or more. Please hit something.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i hit everything. watch',
        does: 'Within 2 minutes, keep Deadwatch at half the stream box or more for 60 s in a row: pays {pay}.',
        effects: [{ do: 'onAir', source: 'deadwatch', share: 0.5, seconds: 60, withinSec: 120, pays: 4500 }],
      },
      archive(),
    ],
  },
  {
    id: 'gridfall-exclusive', kind: 'sponsor', paper: 'card', amount: 8000, minDay: 2,
    from: { name: 'Gridfall', address: 'bd@gridfall.example' },
    subject: 'Exclusive: no Deadwatch today, {pay}',
    body: 'We make a shooter too. Keep Deadwatch off your stream until midnight and {pay} is yours. Gridfall comes out '
      + 'soon. Ish.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'fine. no fucking deadwatch. i have gacha',
        does: 'Pays {pay} at midnight if Deadwatch never shows in the stream box again today. The free game that '
          + 'brings you back from broke is gone until then.',
        effects: [{ do: 'offAir', source: 'deadwatch', pays: 8000 }],
      },
      archive(),
    ],
  },
  {
    id: 'cratecoin', kind: 'sponsor', paper: 'card', amount: 14000, minDay: 3, sketchy: true,
    from: { name: 'CrateCoin Foundation', address: 'moon@cratecoin-official.example' },
    subject: 'PARTNERSHIP {pay} guarenteed!!',
    body: 'Read our coin on stream! Guarenteed 40x returns for your viewers, garanteed. We pay double what others pay. '
      + 'Legal team: yes.',
    slogan: 'CrateCoin. Number go up. Guaranteed.',
    tell: 'Guaranteed returns, spelled three ways. Chat spams SCAM.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'double money. chat relax',
        does: 'An ad read due within 90 s pays {pay}, twice a normal read. Starting it costs 12 interest at once '
          + 'and chat spams SCAM.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 14000, interestOnRead: -12 }],
      },
      archive(),
    ],
  },
  {
    id: 'keykrush', kind: 'sponsor', paper: 'card', amount: 6000,
    from: { name: 'KeyKrush Keyboards', address: 'clack@keykrush.example' },
    subject: 'Show your typing: {pay}',
    body: 'Put a terminal on stream for 45 seconds, half the box or more, while you type. Our switches do the rest. '
      + 'They are very loud.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'chat gets to watch me type. lucky chat',
        // build-offers-w3i: "Cheap on day 1 ... costly in the middle of the run" read wrong to a run with no end, on day
        // 45 or 120. Code wears on chat as it stays on stream and is fresh again after a guest (audience codeWearSec).
        does: 'Within 2 minutes, keep a terminal at half the stream box or more for 45 s in a row: pays {pay}. Cheap '
          + 'while code is fresh to chat; costly once it bores them.',
        effects: [{ do: 'onAir', source: 'terminal', share: 0.5, seconds: 45, withinSec: 120, pays: 6000 }],
      },
      archive(),
    ],
  },
  {
    id: 'mealprompt', kind: 'sponsor', paper: 'card', amount: 3500,
    from: { name: 'MealPrompt', address: 'eat@mealprompt.example' },
    subject: 'Dinner sponsor: one read, {pay}',
    body: 'Meals that cook themselves, for a man whose Claude cooks everything else. Read our line on stream within 90 '
      + 'seconds.',
    // "make no mistakes": his sign-off on day 1 prompts (prompts.md 2.1).
    slogan: 'MealPrompt. Dinner, make no mistakes.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'claude cooks. dinner cooks. send it',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 3500 }],
      },
      archive(),
    ],
  },
  {
    id: 'gamblor-high-roller', kind: 'sponsor', paper: 'card', amount: 7000, minDay: 3, minFans: 50000,
    from: { name: 'Gacha Gamblor Publishing', address: 'promo@gachagamblor.example' },
    subject: 'High roller promo: {pay}',
    body: 'Run Gacha Gamblor at the $500 bet on stream for 30 seconds. We cover the promo. We do not cover the balls.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'big bet. chat. BIG BET',
        does: 'Within 2 minutes, keep Gacha Gamblor at half the box or more for 30 s at the $500 bet or higher: pays '
          + '{pay}. The balls you drop are still yours to pay for.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 30, withinSec: 120, pays: 7000, betLevel: 2 }],
      },
      archive(),
    ],
  },
  {
    id: 'flexframe', kind: 'sponsor', paper: 'card', amount: 6500,
    from: { name: 'FlexFrame Desks', address: 'stand@flexframe.example' },
    subject: 'Read it smiling: {pay}',
    body: 'Our desks make people happier. Prove it: read our line within 90 seconds and look happy the whole time. No '
      + 'smile, no money.',
    slogan: 'FlexFrame. Stand up for yourself.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'im always happy. watch my face',
        does: 'An ad read is due within 90 s. It pays {pay} only if the face reads happy for the whole read (camera, '
          + 'or the = key).',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 6500, mustLookHappy: true }],
      },
      archive(),
    ],
  },
  {
    id: 'saplings', kind: 'sponsor', paper: 'card', amount: 3000, minTier: 3,
    from: { name: 'Saplings for Prompts', address: 'grow@saplings.example' },
    subject: 'One prompt, one tree: {pay}',
    body: 'Somewhere a pond gets a little lower every time you prompt. Read our line within 90 seconds and we plant a '
      + 'tree.',
    slogan: 'Saplings for Prompts. One prompt, one tree.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'COOK IT. plant the tree',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 3000 }],
      },
      archive(),
    ],
  },
  {
    id: 'promptpal', kind: 'sponsor', paper: 'card', amount: 4000, minDay: 2,
    from: { name: 'PromptPal', address: 'nice@promptpal.example' },
    subject: 'Read: say it nicer, {pay}',
    body: 'Our app rewrites angry prompts into polite ones. Our lawyers asked us to sponsor you specifically.',
    slogan: 'PromptPal. Say it nicer. Ship it faster.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i am nice. I SAID I AM NICE',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 4000 }],
      },
      archive(),
    ],
  },
  {
    // The look proposal's example toast is "Sponsor offer: $25,000" (look.md section 14).
    id: 'titanbox', kind: 'sponsor', paper: 'card', amount: 25000, minDay: 5,
    from: { name: 'TitanBox PCs', address: 'flagship@titanbox.example' },
    subject: 'Sponsor offer: {pay}',
    body: 'Run Gacha Gamblor on stream with our logo for two and a half minutes. Our PC can take it. Can your wallet?',
    choices: [
      {
        // His PC "let out an actual scream" (research/chat.md, VOD Remembers 3:59).
        verb: 'respond', label: 'Accept', reply: 'my pc screamed once. it can take it',
        does: 'Within 3 minutes, keep Gacha Gamblor at half the box or more for 150 s in a row: pays {pay}. That '
          + 'many balls is not free, and Gacha wears thin in that time.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 150, withinSec: 180, pays: 25000 }],
      },
      archive(),
    ],
  },

  // ---------- the washed streamer: an easter egg ----------
  // (user, 2026-12-19) "maybe there's even, like, some emails from a clearly gen z marketing chick at  who straight up
  // calls you a washed streamer", "this is more of an easter egg for someone who intentionally fucks the game up and a
  // joke about how millenials are basically so old that they're selling elder help products to them". They come only
  // to a grown channel wrecked on purpose, dead stream after dead stream (sim/systems/inbox deliverWashed), each once a
  // run and in this order. SteadyEra and Brynlee are made up (the owner's message lost the company's name). Answered,
  // one pays a flat fee, never the curve: a punchline, not a way to earn.
  {
    id: 'washed-shoot', kind: 'sponsor', paper: 'card', trigger: 'washed',
    from: { name: 'Brynlee from SteadyEra', address: 'brynlee@steadyera.example' },
    subject: 'ur washed but hear me out (brand deal!!)',
    // (user, 2026-12-19) "but you still have some name recognition with millenials and we'd like to do a shoot with
    // you using some of our products like bathtub stability bars and large button phones": the owner's sentence,
    // word for word, his spelling of "millenials" included.
    body: 'hiii {Ch}!! ok so ur a washed streamer now (no hate, it happens to everyone ur age) but you still have some '
      + 'name recognition with millenials and we\'d like to do a shoot with you using some of our products like '
      + 'bathtub stability bars and large button phones',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i am NOT washed. what does it pay',
        does: 'Money +$250, a flat fee for the shoot.',
        effects: [{ do: 'money', amount: 250 }],
        chat: [['brynlee_steadyera', 'hiii chat!! he said YES to the bathtub bars']],
      },
      archive(),
    ],
  },
  {
    id: 'washed-pendant', kind: 'sponsor', paper: 'card', trigger: 'washed',
    from: { name: 'Brynlee from SteadyEra', address: 'brynlee@steadyera.example' },
    subject: 'following up!! (new product drop)',
    body: 'hiii again!! saw ur last few streams and thought of you instantly. we\'re dropping a medical alert pendant: '
      + 'one big button, and it calls someone if you fall off. like, physically this time. shoot this week??',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i did not fall off. how much',
        does: 'Money +$250, a flat fee for the shoot.',
        effects: [{ do: 'money', amount: 250 }],
        chat: [['brynlee_steadyera', 'he said he did NOT fall off!! i put him down for two']],
      },
      archive(),
    ],
  },
  {
    id: 'washed-walker', kind: 'sponsor', paper: 'card', trigger: 'washed',
    from: { name: 'Brynlee from SteadyEra', address: 'brynlee@steadyera.example' },
    subject: 'last one i promise (ur perfect for this)',
    body: 'ok last one!! our walker with a ring light built in. made for people who still want to feel seen. legal '
      + 'said i can\'t say who it\'s for but bestie it\'s u. we pay the same as the bars!!',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'a WALKER?? ...fine. send it',
        does: 'Money +$250, a flat fee for the shoot.',
        effects: [{ do: 'money', amount: 250 }],
        chat: [['brynlee_steadyera', 'bestie the walker is in the mail!! express. just in case']],
      },
      archive(),
    ],
  },

  // ---------- payouts: claim with one click ----------
  // (user, 2026-12-21) "Yes, Streamr should be paying you!": every mail that pays for streaming comes from it by name
  // (before, user, 2026-12-15: "Twitch is the one paying us").
  // Money for anything else is a sale or a refund, and keeps its own sender.
  {
    id: 'twitch-payout', kind: 'payout', paper: 'cheque', amount: 3200,
    from: { name: `${SITE_BRAND} Payouts`, address: `payouts@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Your payout is ready: {pay}',
    body: 'Subs, bits and ads for the period. Claim it before you spend it on tokens.',
    choices: [claimPay(3200)],
  },
  {
    id: 'milestone-bonus', kind: 'payout', paper: 'cheque', amount: 5000, trigger: 'tierUp', minTier: 4,
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Milestone bonus for {build}',
    body: 'Your game reached {build}. Here is a bonus for the clips. It expires at midnight, like most attention.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +{pay}, if claimed today. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  {
    // "repopulate the sweatshop": his line from the 4.06M-view clip (prompts.md 1.6).
    id: 'clip-royalties', kind: 'payout', paper: 'cheque', amount: 2100,
    from: { name: `${SITE_BRAND} Clips`, address: `clips@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Your clips earned {pay}',
    body: 'Top clip: "repopulate the sweatshop". 4 million views. You get a share. The clipper got a bigger share.',
    choices: [
      {
        ...claimPay(2100),
        effects: [{ do: 'money', amount: 2100 }, { do: 'viewers', share: 0.08 }],
        chat: [['the_clipper', 'clipped you claiming that. its everywhere'], ['the_clipper', 'bigger share again']],
      },
    ],
  },
  {
    id: 'vod-payout', kind: 'payout', paper: 'cheque', amount: 1800,
    from: { name: `${SITE_BRAND} Highlights`, address: `highlights@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Highlights payout: {pay}',
    body: 'Your 9-hour stream became a 24-minute video. It did better than the stream.',
    choices: [claimPay(1800)],
  },
  {
    id: 'gift-sub-bonus', kind: 'payout', paper: 'cheque', amount: 2600, minDay: 2,
    from: { name: `${SITE_BRAND} Payouts`, address: `payouts@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Gift sub bonus: {pay}',
    body: 'Chat gifted a pile of subs yesterday. Most went to people who only ever type FASTER. This is your cut.',
    choices: [claimPay(2600)],
  },

  // ---------- sales: money for something sold besides the stream, claim with one click ----------
  {
    // VIBESLOP is the real project folder (SPEC section 2).
    id: 'merch-vibeslop', kind: 'sale', paper: 'cheque', amount: 7500, minDay: 2,
    from: { name: 'Merch Desk', address: 'orders@merchdesk.example' },
    subject: 'VIBESLOP hoodies sold out',
    body: 'The VIBESLOP hoodie sold out in 9 minutes. The back says MAKE NO MISTAKES. The sleeve has two typos.',
    choices: [claimPay(7500)],
  },
  {
    id: 'early-access-tips', kind: 'sale', paper: 'cheque', amount: 4000, minTier: 6,
    from: { name: 'Early Access Tips', address: 'tips@earlyaccess.example' },
    subject: 'People played {build} and tipped',
    body: '{pay} in tips from the early access build. One tip says "is the mouse ok". It is a five-star tip.',
    choices: [claimPay(4000)],
  },

  // ---------- tokens: promotional credit, spent before money, gone at midnight ----------
  {
    id: 'claude-creator-credit', kind: 'tokens', paper: 'cheque', amount: 2000,
    from: { name: 'Claude', address: 'creators@claude.example' },
    subject: 'Creator credit: {pay} in API tokens',
    body: 'For people who build on stream. The credit is spent before your card and runs out at midnight. Please spend '
      + 'it on the game.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today. Claude spends it before money.',
        effects: [{ do: 'credit', amount: 2000 }],
      },
    ],
  },
  {
    // "I'll check how to answer that": Astra, asked something simple (prompts.md 5.14).
    id: 'codex-starter', kind: 'tokens', paper: 'cheque', amount: 1500, minDay: 2,
    from: { name: 'OpenAI', address: 'codex@openai.example' },
    subject: 'Codex starter credits: {pay}',
    body: 'Here are some credits to try Codex. Astra is very excited. It will tell you how excited once it checks how '
      + 'to answer that.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today. Claude spends it before money.',
        effects: [{ do: 'credit', amount: 1500 }],
      },
    ],
  },
  {
    // The real offer of 11 million credits came from a voice company (twitter.md section 2); this one is invented.
    id: 'voice-credits', kind: 'tokens', paper: 'card', minDay: 3,
    from: { name: 'Mimicry Voice AI', address: 'gift@mimicry.example' },
    subject: '11,000,000 credits for you',
    body: 'We sent you 11 million voice credits! Clone your voice and let it prompt for you. Credits work on voices '
      + 'only.',
    choices: [
      // "how do I accept that?": xQc, verbatim as quoted by @dummerspast39 (twitter.md section 2).
      reply(
        'how do I accept that?',
        ['mimicry_voice', 'you just did'],
        ['mimicry_voice', 'say something. anything'],
      ),
      archive(),
    ],
  },
  {
    id: 'expiring-credit', kind: 'tokens', paper: 'cheque', amount: 500, minDay: 2,
    from: { name: 'Claude', address: 'credits@claude.example' },
    subject: '{pay} credit expires at midnight',
    body: 'Use it or lose it. It was always going to be midnight.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 500 }],
      },
    ],
  },
  {
    // The overlay on 2026-12-13 read "Credits Reserve balance 2,500,000" (timeline.md, What it cost). OpenAI's
    // credits, so it follows only a guest from OpenAI (verify-events-w3c-r1: it followed bcherny's call too).
    id: 'credits-reserve', kind: 'tokens', paper: 'cheque', amount: 2500, trigger: 'guestsLeft',
    after: ['trq212', 'roon'],
    from: { name: 'OpenAI', address: 'codex@openai.example' },
    subject: 'Credits reserve balance: 2,500,000',
    // xQc, verbatim as quoted by @dummerspast39 (prompts.md 4.13).
    quote: 'it was supposed to be like 100K total. 2.5 mil',
    body: 'Your credits reserve was topped up during the call. The number is 2,500,000. The unit is a mystery.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for the rest of today.',
        effects: [{ do: 'credit', amount: 2500 }],
      },
    ],
  },

  // ---------- the guests: the teaser and their email ----------
  {
    // "generational prompter" was Lauren's post (11.1M views, twitter.md section 2). The newsletter reports it; it is
    // not presented as mail from her, and she is not named.
    id: 'guests-teaser', kind: 'teaser', paper: 'news', trigger: 'tier2',
    from: { name: 'Prompt Daily', address: 'news@promptdaily.example' },
    subject: 'People in AI are watching your stream',
    body: 'Your Claude clips are everywhere. One post called you a "generational prompter" and got 11 million views. '
      + 'People who build with AI want to drop by your stream.',
    choices: [
      archive(),
    ],
  },
  // (user, 2026-12-14) "One will include getting Lauren and the OpenAI guy. It will give you a fuck ton of free tokens
  // and a lot of interest." (user, 2026-12-15) Each guest writes their own.
  ...ROSTER.map((g) => inviteOf(g.id)),

  // ---------- notices: noise ----------
  {
    // "That was $70 credits almost in one minute": xQc, verbatim caption (prompts.md 4.1).
    id: 'spend-alert', kind: 'notice', paper: 'print', trigger: 'burn70',
    from: { name: 'Claude API Billing', address: 'alerts@claude.example' },
    subject: 'Spend alert: $70 in one minute',
    body: 'You spent $70 in one minute. This is not a problem. We are only letting you know. Legally.',
    choices: [
      archive(),
      reply(
        'that was 70 in one minute. JESUS',
        ['claude_billing', 'it was 74. we rounded down. legally'],
      ),
    ],
  },
  {
    // Codex warned "60% of weekly allowance used"; his answer, verbatim as quoted by @dummerspast39 (prompts.md 4.12).
    id: 'weekly-allowance', kind: 'notice', paper: 'print', minDay: 3,
    from: { name: 'Codex', address: 'usage@openai.example' },
    subject: 'You have used 60% of your weekly allowance',
    // build-offers-w3i: "It is day {day}. You have used 60% of the week." read wrong on day 45 or 120: the run has no
    // weeks to count from.
    body: 'You have used 60% of the week. We admire the pace.',
    choices: [archive(), reply('I don\'t care, dude, just fucking give me the live thing', ['codex', '61%'])],
  },
  {
    // The real "How to escape my owner" clip had 483K views (twitter.md section 3).
    id: 'clip-trending', kind: 'notice', paper: 'card', minDay: 2,
    from: { name: SITE_BRAND, address: `clips@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'A clip of your stream is trending',
    body: 'Title: "HOW TO ESCAPE MY OWNER". 480,000 views. Claude has declined to comment.',
    choices: [archive()],
  },
  {
    // "Forget about the tokens, I already loaded it. The limit is now $100,000.": verbatim caption (prompts.md 4.6).
    id: 'limit-raised', kind: 'notice', paper: 'print', trigger: 'spent10k',
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Monthly limit changed to $100,000',
    body: 'Someone on your account raised the monthly limit from $10,000 to $100,000. If it was you, nothing needs '
      + 'doing. It was you.',
    choices: [
      archive(),
      reply(
        'forget about the tokens, I already loaded it',
        ['claude_billing', 'forgotten. billed, but forgotten'],
      ),
    ],
  },
  {
    // The body is a real agent's reply, verbatim (prompts.md 5.13). The reply is his "my bad brother" (2.11).
    id: 'island-strike', kind: 'notice', paper: 'print', minTier: 3,
    from: { name: 'Island (terminal 2)', address: 'island@vibeslop.example' },
    subject: 'Island is holding all further work',
    body: 'Island is holding all further work until you decide on scope. I\'m holding too.',
    choices: [
      archive('The terminals keep working. This is a mood, not a strike.'),
      reply(
        'I was rude to you. my bad brother',
        ['island_terminal_2', 'Scope received: "my bad brother". Building it.'],
      ),
    ],
  },
  {
    // A real agent's reply when his PC ran out of memory, verbatim with its next plan step (prompts.md 5.8).
    id: 'pc-jammed', kind: 'notice', paper: 'print', minDay: 2,
    from: { name: 'Claude (terminal 1)', address: 'main@vibeslop.example' },
    subject: 'The PC ran low on memory',
    body: 'The PC ran low on memory and jammed, so I\'m clearing the jam. Next step: find what is eating the memory.',
    choices: [archive()],
  },
  {
    id: 'new-sign-in', kind: 'notice', paper: 'card', trigger: 'inboxOnAir',
    from: { name: 'Account Security', address: 'security@mail.example' },
    subject: 'New sign-in: about {viewers} people',
    body: 'Your inbox was on stream for {inboxSec} seconds. About {viewers} people read it, including this sentence.',
    choices: [archive()],
  },
  {
    id: 'roblox-autosave', kind: 'notice', paper: 'print', minTier: 2, maxTier: 5,
    from: { name: 'Roblox Studio', address: 'studio@roblox.example' },
    subject: 'Autosave: 41 versions of one car',
    body: 'We kept 41 autosaves of the same car. Version 38 has seven wheels. None of them touch the ground.',
    choices: [archive()],
  },
  {
    // "Whatever the fuck git is. Do the git thing.": verbatim as quoted by @alexmichael (twitter.md section 6).
    id: 'git-installed', kind: 'notice', paper: 'print', minDay: 3,
    from: { name: 'Claude', address: 'all@vibeslop.example' },
    subject: 'You are now using git',
    body: 'I installed git. You have one branch, 900 commits and no idea. That is how most people use it.',
    choices: [
      archive(),
      reply(
        'Whatever the fuck git is. Do the git thing.',
        ['claude', 'Did the git thing. 901 commits.'],
      ),
    ],
  },
  {
    // The local pond is his (prompts.md 2.19). No claim is made about him.
    id: 'local-pond', kind: 'notice', paper: 'card', minTier: 3,
    from: { name: 'Local Pond Authority', address: 'levels@localpond.example' },
    subject: 'The local pond is low',
    body: 'Water at the local pond is down 40% since you began prompting. We cannot prove anything. We are just saying.',
    choices: [
      archive(),
      reply(
        'keep prompting until theres no more water. kidding. mostly',
        ['local_pond', 'we read that to the ducks'],
      ),
    ],
  },

  // ---------- bills: receipts for what was already spent, and a refund ----------
  {
    id: 'claude-refund', kind: 'bill', paper: 'cheque', amount: 900,
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Refund: duplicate charge',
    body: 'One job was billed twice at 3:12 AM. Here is $900 back. The job itself was billed correctly.',
    choices: [claim(900)],
  },
  {
    // "it's a write-off": xQc, verbatim as quoted by @dummerspast39 (prompts.md 4.4).
    id: 'api-invoice', kind: 'bill', paper: 'print', minDay: 2,
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Your invoice: {spentYesterday}',
    body: 'Yesterday\'s tokens: {spentYesterday}. Most of it went between 9 and 11 PM, while chat kept saying '
      + '"FASTER". Already paid.',
    choices: [archive(), reply('its a write-off', ['claude_billing', 'we passed that on'], ['the_tax_office', 'hi'])],
  },
  {
    id: 'auto-reload-off', kind: 'bill', paper: 'print',
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Auto-reload is off',
    // play-first10: "This is the setting you chose on day 1" came to a player who chose nothing. Now true for anyone.
    body: 'It is off for everyone who pays as they go. When your balance hits $0, Claude stops and stares at you '
      + 'until money comes in.',
    choices: [archive()],
  },
  {
    id: 'fast-mode-receipt', kind: 'bill', paper: 'print', minTier: 1,
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    // "You turned it on anyway. A lot." came to players who never turned it on. Now its fine print, true
    // for anyone. Its numbers are Fast's (AGENTS.fastSpeed and fastCost).
    subject: 'Fast: the fine print',
    body: 'Fast: 2 times the speed, 2.5 times the spend per second. Some streamers leave it on all day. We do not '
      + 'mind. We bill.',
    choices: [archive()],
  },
  {
    // "it's a write-off" again, as a memo line (prompts.md 4.4).
    id: 'company-account', kind: 'bill', paper: 'print', minDay: 3,
    from: { name: 'Business Banking', address: 'statements@businessbanking.example' },
    subject: 'Statement: 214 charges from one merchant',
    body: 'Your company account has 214 charges from CLAUDE this month. The memo on every one of them: "it\'s a '
      + 'write-off".',
    choices: [archive()],
  },
  {
    id: 'pc-repair', kind: 'bill', paper: 'print', minDay: 2,
    from: { name: 'Corner PC Repair', address: 'shop@cornerpc.example' },
    subject: 'Your PC: what we found',
    body: 'We replaced a fan and a power supply. The technician says it sounded like screaming. Already paid. Please '
      + 'yell at it less.',
    choices: [archive()],
  },
  {
    id: 'no-plan', kind: 'bill', paper: 'print',
    from: { name: 'Claude', address: 'accounts@claude.example' },
    subject: 'Your plan renews never',
    body: 'You use the API and pay as you go, so there is no plan to renew. We send this so you have something to '
      + 'archive.',
    choices: [archive()],
  },

  // ---------- fan mail: noise, now and then a gift ----------
  {
    // "absolute cinema": his verdict for the best results (prompts.md section 10).
    id: 'fan-homework', kind: 'fan', paper: 'page',
    from: { name: 'Dana K.', address: 'dana.k@mail.example' },
    subject: 'My son vibe coded his homework',
    body: 'He prompted one math worksheet 12 times. The answers argued. He got a C. He calls the C "absolute cinema". '
      + 'Thank you, I think.',
    choices: [
      archive(),
      reply(
        'a C is passing. W son',
        ['danas_son', 'MOM HE SAID W SON'],
        ['dana_k', 'great. now he is vibe coding french'],
      ),
    ],
  },
  {
    // "a human is 4 blocks", "family members go into the seats, not the trunks" (timeline.md, Dec 13, THE LAST DRIVE).
    id: 'fan-dog', kind: 'fan', paper: 'page', minTier: 5, maxTier: 5,
    from: { name: 'Benji\'s Owner', address: 'benji.owner@mail.example' },
    subject: 'please add my dog to the game',
    body: 'his name is Benji. he is 4 blocks. he goes in the seat, not the trunk. thank you',
    choices: [
      archive(),
      reply(
        'benji goes in the seat. tell the family guys',
        ['benjis_owner', 'HE GETS THE SEAT'],
        ['benjis_owner', 'he is barking at the screen. all 4 blocks'],
      ),
    ],
  },
  {
    id: 'fan-grandma', kind: 'fan', paper: 'page',
    from: { name: 'Grandma Ruth', address: 'ruth.1941@mail.example' },
    subject: 'Are the computer men paid',
    body: 'My grandson shows me your program. Are the computer men paid? One of them looked tired. You yell a lot but '
      + 'you seem nice.',
    choices: [
      archive(),
      reply(
        'they get tokens grandma. tokens are like money',
        ['grandma_ruth', 'Then give the tired one two.'],
        ['ruths_grandson', 'GRANDMA HOW DID YOU GET IN HERE'],
      ),
    ],
  },
  {
    id: 'fan-class-vote', kind: 'fan', paper: 'page', minTier: 3, maxTier: 5,
    from: { name: 'Ms. Alvarez, Grade 6', address: 'm.alvarez@school.example' },
    subject: 'My class voted on your game',
    body: 'Cone Rally beat recess in a class vote for best game. Recess has filed a complaint.',
    choices: [archive()],
  },
  {
    id: 'fan-art', kind: 'fan', paper: 'page',
    from: { name: 'pixelpoppy', address: 'pixelpoppy@mail.example' },
    subject: 'drew you as a clanker',
    body: 'i drew you as a robot yelling at a smaller robot. the smaller robot is also you. it is called "management".',
    choices: [
      archive(),
      reply(
        'W art. frame it',
        ['pixelpoppy', 'framed. the small robot is crying'],
        ['pixelpoppy', 'it is still you'],
      ),
    ],
  },
  {
    id: 'fan-quit-job', kind: 'fan', paper: 'page', minDay: 3,
    from: { name: 'Former Accountant', address: 'ex.accountant@mail.example' },
    subject: 'I quit accounting to vibe code',
    body: 'Four days of your stream and I quit accounting to make games with AI. My first game is a hallway. Is that '
      + 'normal?',
    choices: [
      archive(),
      reply(
        'mine was a hallway too. good hallway',
        ['ex_accountant', 'GOOD HALLWAY. HE SAID GOOD'],
        ['ex_accountant', 'adding a door'],
      ),
    ],
  },
  {
    id: 'fan-promptbook', kind: 'fan', paper: 'page', minDay: 2,
    from: { name: 'Mira', address: 'mira.prompts@mail.example' },
    subject: 'I made a book of your prompts',
    body: 'Every prompt on your stream gets a page. MAKE NO MISTAKES has nine. The one about Grandma is laminated.',
    choices: [archive(), reply('nine pages. correct', ['mira_prompts', 'ten now. this one goes in'])],
  },
  {
    id: 'fan-cars-fly', kind: 'fan', paper: 'page', minTier: 2, maxTier: 5,
    from: { name: 'KEV (BIG FAN)', address: 'kev.bigfan@mail.example' },
    subject: 'MAKE THE CARS FLY',
    body: 'MAKE THE CARS FLY. I DONT CARE HOW. TELL CLAUDE. TELL THE CAR GUYS.',
    choices: [
      archive(),
      reply(
        'NO. CARS DRIVE. thank you kev',
        ['KEV_BIG_FAN', 'HE KNOWS MY NAME'],
        ['KEV_BIG_FAN', 'OK NOW MAKE THEM FLY'],
      ),
    ],
  },
  {
    // A viewer's Morse code once reached his agents (timeline.md moment 11). Subject: "READ ME". Body: "HOW TO ESCAPE
    // MY OWNER". No hotline reply anywhere (prompts.md section 12).
    id: 'fan-morse', kind: 'fan', paper: 'page',
    from: { name: 'a viewer', address: 'dotdash@mail.example' },
    subject: '.-. . .- -.. / -- .',
    body: '.... --- .-- / - --- / . ... -.-. .- .--. . / -- -.-- / --- .-- -. . .-.',
    choices: [
      archive('It says "HOW TO ESCAPE MY OWNER".'),
      {
        verb: 'accept', label: 'Forward to Claude',
        does: 'A terminal pops a desktop notification: "How to escape my owner". It is a size-5 moment, worth '
          + 'something only if the terminals are on stream. Nothing else changes.',
        effects: [{ do: 'moment', kind: 'escapeOwner', size: 5 }],
        chat: [['dotdash', '.-.. --- .-..']], // LOL
      },
    ],
  },
  {
    id: 'fan-pizza', kind: 'fan', paper: 'page', amount: 500,
    from: { name: 'Nadia from chat', address: 'nadia.fromchat@mail.example' },
    subject: 'for the claude pizza party',
    body: 'I sent $500 for Claude. I know he cannot eat. Buy tokens and tell him it is pizza.',
    choices: [claim(500, ['nadia', 'did he like the pizza'], ['claude', 'I processed every slice.'])],
  },
  {
    id: 'fan-silence', kind: 'fan', paper: 'page', trigger: 'longSilence',
    from: { name: 'The Counter', address: 'counter@mail.example' },
    subject: 'You were silent for {silentYesterday} seconds',
    body: 'I counted. Yesterday you said nothing for {silentYesterday} seconds. I said nothing too, in solidarity. '
      + 'Please talk.',
    choices: [archive()],
  },
  {
    id: 'fan-is-it-out', kind: 'fan', paper: 'page', minDay: 4,
    from: { name: 'Leo, age 11', address: 'leo.age11@mail.example' },
    subject: 'is the game out yet',
    body: 'is it out yet. my friend says its out. he is lying right. tell him he is lying',
    choices: [
      archive(),
      reply(
        'not out. tell him he is lying',
        ['leo_age_11', 'HE WROTE BACK. MOM. HE WROTE BACK'],
        ['leo_age_11', 'TYLER YOU LIED'],
      ),
    ],
  },

  // ---------- hate: noise ----------
  {
    id: 'hate-slop', kind: 'hate', paper: 'cutout',
    from: { name: 'AntiClanker99', address: 'anticlanker99@mail.example' },
    subject: 'your game is slop',
    body: 'your game is slop and your prompts are slop and your slop is slop. watching tomorrow tho',
    choices: [
      archive(),
      reply(
        'thanks for watching',
        ['anticlanker99', 'im not watching'],
        ['anticlanker99', 'turn it up a bit'],
      ),
    ],
  },
  {
    // Chat says it on every stream, whoever plays.
    id: 'hate-faster-count', kind: 'hate', paper: 'cutout', minDay: 2,
    from: { name: 'Disappointed Viewer', address: 'disappointed@mail.example' },
    subject: 'I counted the word "FASTER"',
    body: 'Your chat said "FASTER" 411 times in one stream. I am unsubscribing. I will be back at 12 PM.',
    choices: [archive()],
  },
  {
    id: 'hate-real-dev', kind: 'hate', paper: 'cutout',
    from: { name: 'A Real Developer', address: 'realdev@mail.example' },
    subject: 'This is not programming',
    body: 'This is not programming. You have not written one line of code. (I have watched for nine hours.)',
    choices: [
      archive(),
      reply(
        'its called prompting buddy',
        ['a_real_developer', '"Prompting" is not a verb.'],
        ['a_real_developer', 'Ten hours now. Still not programming.'],
      ),
    ],
  },

  // ---------- spam: harmless noise ----------
  {
    id: 'spam-summit', kind: 'spam', paper: 'card',
    from: { name: 'AI Growth Summit', address: 'events@aigrowthsummit.example' },
    subject: 'Webinar: 10x your vibe',
    body: 'Learn to prompt from experts who learned it from your stream. Early bird $499.',
    choices: [archive()],
  },
  {
    id: 'spam-newsletter', kind: 'spam', paper: 'news', minDay: 2,
    from: { name: 'Prompt Daily', address: 'news@promptdaily.example' },
    subject: 'Today in prompts: you',
    body: 'Every story in today\'s issue is about you. The unsubscribe link is at the bottom, somewhere.',
    choices: [archive()],
  },
  {
    id: 'spam-startup', kind: 'spam', paper: 'card', minDay: 3,
    from: { name: 'VibeButton Inc.', address: 'founders@vibebutton.example' },
    subject: 'Can we name a button after you?',
    body: 'Our new button is called "Make No Mistakes". It does what the old button did. Can we use your face on it?',
    choices: [archive()],
  },

  // ---------- scams: the wrong choice costs money ----------
  {
    id: 'scam-billion-tokens', kind: 'scam', paper: 'prize',
    from: { name: 'Opus Rewards Center', address: 'rewards@0pus-tokens.example' },
    subject: 'You won 1,000,000,000 Opus tokens!!!',
    body: 'Congratulations! Click to claim. Enter your card so we can verify you are the real {Ch}. Offer ends in 4 '
      + 'minutes!!',
    tell: 'A zero in "0pus". Free tokens that want your card.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Claim tokens', decoy: true,
        does: 'Money -$2,000. No tokens arrive. The tell shows.', effects: [{ do: 'money', amount: -2000 }],
      },
    ],
  },
  {
    id: 'scam-roblox-verify', kind: 'scam', paper: 'print', minTier: 1, maxTier: 5,
    from: { name: 'Roblox Account Team', address: 'verify@roblox-account-security.example' },
    subject: 'Your place will be deleted in 24 hours',
    body: 'Your game breaks our rules (too many cars). Pay the review fee at the link or lose VIBESLOP forever.',
    tell: 'A rule about too many cars, and a fee. Not Roblox\'s domain.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Pay review fee', decoy: true,
        does: 'Money -$1,500. Nothing was ever going to be deleted. The tell shows.',
        effects: [{ do: 'money', amount: -1500 }],
      },
    ],
  },
  {
    id: 'scam-token-broker', kind: 'scam', paper: 'prize', minDay: 2,
    from: { name: 'Discount Token Broker', address: 'bulk@tokenbroker.example' },
    subject: 'Tokens at 90% off (bulk only)',
    body: 'Wire $5,000 and get $50,000 of tokens, delivered in 3 to 5 business years. Many satisfied streamers.',
    tell: 'Wire first, tokens never.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Wire $5,000', decoy: true,
        does: 'Money -$5,000. No tokens arrive. The tell shows.', effects: [{ do: 'money', amount: -5000 }],
      },
    ],
  },
  {
    id: 'scam-claude-stopped', kind: 'scam', paper: 'print', minDay: 2,
    from: { name: 'Claude Billing Team', address: 'restart@claude-billing-help.example' },
    subject: 'Action needed: your Claude has stopped',
    body: 'Your Claude stopped because your card expired. Pay $990 at the link to restart it. Do not check your '
      + 'terminals.',
    tell: 'Claude says so in the terminal. It never emails for money.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Pay $990', decoy: true,
        does: 'Money -$990. Claude was working the whole time. The tell shows.',
        effects: [{ do: 'money', amount: -990 }],
      },
    ],
  },
  {
    id: 'scam-gpu', kind: 'scam', paper: 'prize',
    from: { name: 'GPU Giveaway Official', address: 'winner@gpu-giveaway.example' },
    subject: 'You won a Super Titan 9000!',
    body: 'You won the Super Titan 9000 graphics card! Pay $299 shipping and it leaves our warehouse today. Which '
      + 'warehouse is a secret.',
    tell: 'A prize you never entered for, with shipping to pay.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Pay shipping', decoy: true,
        does: 'Money -$299. No card arrives. The tell shows.', effects: [{ do: 'money', amount: -299 }],
      },
    ],
  },
  {
    // "46 employees have now lost their jobs on the street" (prompts.md 4.18).
    id: 'scam-clanker-removal', kind: 'scam', paper: 'print', minDay: 3,
    from: { name: 'Clanker Removal Services', address: 'invoices@clankerremoval.example' },
    subject: 'Invoice #4471: overdue',
    body: 'For removing 46 clankers from your premises after the layoffs. Pay $1,500 today to avoid a late fee.',
    tell: 'You never hired a clanker removal service. Nobody has.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Pay invoice', decoy: true,
        does: 'Money -$1,500. The tell shows.',
        effects: [{ do: 'money', amount: -1500 }],
      },
    ],
  },
]

/** Every mail by its id. */
export const MAIL_BY_ID: Readonly<Record<string, MailDef>> = Object.fromEntries(MAILS.map((m) => [m.id, m]))

/** The inbox's own words (SPEC section 2 names the title and address). */
export const INBOX_TEXT = {
  windowTitle: 'Inbox',
  address: '{chtag}@gmail.com',
  empty: 'Inbox zero. Chat would be proud if chat read email.',
  quoteBy: 'You wrote:',
  invite: {
    title: 'Free tokens',
    line: '{name} wants\u00a0to\u00a0join', // the name may stand on a line of its own
  },
  toasts: {
    lapsed: 'Missed: {subject}',
    scammed: 'Scammed: {amount}',
    dealDone: '{sponsor} paid {amount}',
    dealMissed: '{sponsor} pulled the deal',
  },
} as const

/** The ad read (stream.md sections 8 and 12): an accepted sponsor's line, talked through on stream. */
export const AD_TEXT = {
  button: 'Read the ad',
  // The read needs its line said once (sim/systems/inbox readSec): typed in the Say box, or a few seconds aloud.
  tip: 'Click, then say its line once on stream',
  // A read that must smile: the tag says so before the click, and while you read it shows what the face reads now.
  smileTag: 'Read it smiling',
  smiling: 'Smiling',
  smileNow: 'Smile, then talk',
  grinNow: 'Press = to grin, then talk',
  due: 'Ad read due in {sec}',
  paid: 'Ad read: +{pays}',
  missed: '{sponsor} pulled the deal. Nothing from them for 2 days.',
  frowned: 'You stopped smiling. {sponsor} pays nothing.',
  // (play-w3f) The tracker showed a deal's gap ("45% (needs 50%)") and not how to close it.
  shortHalf: '{key} then {zone} takes half',
} as const

// ---------- the guests' lines (SPEC section 12) ----------
// (user, 2026-12-14) "you then get a little 'poteto' and you know the OpenAI guy in the chat and you have to respond
// to them. But people are suddenly basically interested in vibe coding as long as they're around."

/** Something a guest says, and what chat types a second later: a sentence is one viewer's, a single word many shout. */
export interface GuestSaid {
  id: string
  guest: GuestId
  text: string
  chat: readonly string[]
}

/**
 * A line that wants an answer within 20 s (stream.md section 13): say their name or a keyword, send a Say line to
 * them, or pick one of three replies, of which `wrong` misreads the line. `setup` is xQc's line just before it.
 */
export interface GuestLine extends GuestSaid {
  setup?: string
  ask: { keywords: readonly string[]; replies: readonly [string, string, string]; wrong: 0 | 1 | 2 }
}

/** One guest's part: a greeting to open each event, their lines in order, a goodbye to close each event. */
export interface GuestPart {
  arrive: readonly string[] // chat, as it sees who drops in
  hello: readonly GuestLine[]
  lines: readonly GuestLine[] // an event goes on from where their last one stopped
  bye: readonly GuestSaid[]
}

const ask = (
  guest: GuestId,
  id: string,
  text: string,
  keywords: string,
  wrong: 0 | 1 | 2,
  replies: readonly [string, string, string],
  chat: readonly string[],
  setup?: string,
): GuestLine => ({
  id: `${guest}-${id}`, guest, text, chat, ask: { keywords: keywords.split(' '), replies, wrong },
  ...(setup ? { setup } : {}),
})
const said = (guest: GuestId, id: string, text: string, chat: readonly string[]): GuestSaid => ({
  id: `${guest}-${id}`, guest, text, chat,
})

const POT = 'Potoooooooo'
const TRQ = 'trq212'
const ROON = 'roon'
const BORIS = 'bcherny'

/**
 * What each guest says. (user, 2026-12-15) "if you can't find the guest lines, that's fine. They don't really matter
 * other than as references to the actual event."
 * - Potoooooooo and trq212 were on the Dec 13 call: every line of theirs is something research/call-transcript.md
 *   shows that person saying on it (the tag in each comment; C is YouTube's captions with stutters cut, P a poster's
 *   quote), or a neutral greeting.
 * - roon and bcherny were not on the call: theirs are neutral talk about the player's game and prompts, with no
 *   opinion about any real person, company or product. (user, 2026-12-15) "A guest may say a line the research shows
 *   that person said on the call, and otherwise only neutral talk about the player's game and prompts."
 * - Each part holds two events of 180 s without a repeat: a greeting, at most nine lines and a goodbye apiece.
 * - A guest may come on any build: a wagon, a car, or the mouse. What the player and chat say holds on all of them, so it
 *   is wheels and jumps, never cars.
 */
export const GUEST_PARTS: Readonly<Record<GuestId, GuestPart>> = {
  Potoooooooo: {
    arrive: ['WHY IS IT A HORSE', 'the horse has a HEADSET', 'eight Os. i counted', 'HORSE'],
    hello: [
      ask(POT, 'hi', 'Hi everyone.', 'hi hey hello welcome yo', 2, [
        'yo Potoooooooo. welcome in', 'chat say hi to Potoooooooo', 'not now chat, the wheels',
      ], ['HI HORSE', 'the horse said hi to ME', 'hi']), // L1
      ask(POT, 'hi-again', 'hi', 'hi hey hello welcome yo back', 1, [
        'shes back. chat behave', 'who is this?', 'yo. we are cooking. sit down',
      ], ['THE HORSE IS BACK', 'she galloped here', 'hi']), // a neutral greeting
    ],
    lines: [
      ask(POT, 'fun', 'what is the fun part of your game? Make that part first.', 'fun part first', 0, [
        'fast. always fast',
        'i didn\'t think about that, i don\'t think it\'s fun right now', // xQc, as quoted by @RezAIT00
        'the wheels. the wheels are the fun part. right?',
      ], ['modCheck wheres the fun?', 'he has to think about it LOL', 'FUN']), // L12, P @RezAIT00
      ask(POT, 'graphics', 'Don\'t care about the graphics.', 'graphics gameplay later first', 1, [
        'gameplay first. graphics later. got it',
        'I want to do atmosphere first, gameplay second.', // xQc on the call (X17)
        'ok it can stay ugly for now',
      ], ['good news, neither does he', 'we noticed LOL']), // L12
      ask(POT, 'refs', 'you got to provide it more references, reference images you like.',
        'references reference images image', 2, [
        'chat send me reference images', 'screenshot it. paste it. replicate it exactly', 'references are for nerds',
      ], ['he has one image and its his own face', 'draw it in paint {ch}']), // L6
      ask(POT, 'terms', 'you can tell it like, hey, I don\'t know the terminology for graphics, tell me',
        'terminology words tell graphics', 0, [
        'the island is fine', 'claude. what are the graphics words. tell me', 'ok. i ask it what i dont know',
      ], ['shiny. the word is shiny', 'he calls it the lookings', 'TERMINOLOGY']), // L4
      ask(POT, 'dont-know', 'You don\'t know what you don\'t know, right?', 'know right', 1, [
        'i know nothing. perfect. ask claude', 'no the gacha is not rigged', 'so it tells me what i dont know',
      ], ['my brain just blue screened', 'i dont know what i dont know either', 'HUH']), // L5
      ask(POT, 'op-spell', 'Wait, wait, I got a OP spell for you.', 'spell op wait send', 2, [
        'OP SPELL. chat. CHAT', 'send it. i will cast it', 'no spells, only gacha',
      ], ['SPELL BOOK OOOO', 'WIZARD HORSE', 'SPELL']), // L18
      ask(POT, 'rage', 'just rage prompt and then it will fill in the blanks for you.', 'rage prompt blanks', 0, [
        'no the island is fine', 'RAGE PROMPT. i was born for this', 'lock in and prompt all that',
      ], ['he trained his whole life for this', 'caps lock is already on', 'RAGE']), // L20
      ask(POT, 'skill', 'a skill is just like someone\'s workflow basically. It\'s just words.',
        'skill workflow words', 1, [
        'so a skill is a spell', 'i need to download it? where', 'words. i have so many words',
      ], ['mom i have skills', 'skill issue solved', 'Nerd']), // L21
      ask(POT, 'yap', 'just paste that and then you just yap for five minutes and say here\'s what I want to build.',
        'yap paste build five', 2, [
        'yapping is my job. easy', 'chat time me. five minutes of yap', 'five minutes of silence. got it',
      ], ['FIVE minutes? he can do five hours', 'yapping is a real job now', 'YAP']), // L22
      ask(POT, 'words', 'learn more words.', 'words learn word', 2, [
        'writing it down. MORE WORDS', 'okay. new word. ATMOSPHERE', 'chat is fine, chat is not bored',
      ], ['he knows like nine', 'new word: horse', 'WORDS']), // L34, P @RezAIT00 and @dummerspast39
      ask(POT, 'dictionary', 'read a dictionary.', 'dictionary read', 1, [
        'a dictionary?!', // xQc on the call, as quoted by @RezAIT00
        'gacha first, then code',
        'claude. read a dictionary. all of it',
      ], ['READ?? in this economy', 'he is going to start at A', 'DICTIONARY']), // L34, P @RezAIT00 and @dummerspast39
      ask(POT, 'literally', 'No, I mean not literally.', 'literally words developers', 0, [
        'too late. the dictionary is open', 'oh. the words game devs use', 'ok. game dev words. not all the words',
      ], ['too late he is on aardvark', 'he already ordered it LOL'], 'The dictionary?'), // L34
      ask(POT, 'spells', 'Your own spells.', 'spells spell own save', 2, [
        'SPELLBOOK. i have a spellbook now', 'save it as a skill. then i cast it again', 'no spells, only gacha',
      ], ['he has one and its FASTER', 'dropping out to be a wizard brb', 'WIZARD']), // L36, P @RezAIT00
      ask(POT, 'keep-pc', 'keep it on your computer cuz it\'s like more fun for the stream cuz they can see it.',
        'computer stream see', 2, [
        'chat sees everything. good', 'it stays on this pc', 'cloud it. chat doesnt need to see',
      ], ['SHE REMEMBERED US', 'hi yes we are the they']), // L24
      ask(POT, 'clankers', 'there\'s like overhead, right? Cuz now all the clankers got to talk to each other.',
        'overhead clankers talk', 0, [
        'the clankers can talk to chat',
        'its one claude a terminal. nobody to talk to',
        'the clankers are in a meeting. ok',
      ], ['the clankers have meetings now', 'this could have been an email', 'CLANKERS']), // L25
      ask(POT, 'swarm-slow', 'if you swarm everything, that can actually slow you down.', 'swarm slow everything', 1, [
        'four terminals is the most i do. ok', 'so slower is faster? no', 'one good prompt, not four bad ones',
      ], ['four interns one keyboard', 'too many cooks', 'mhm']), // L33
      ask(POT, 'prototypes', 'build me five different prototypes, try out different ideas',
        'prototypes five ideas', 2, [
        'five prototypes. claude, cook', 'then i pick the fun one', 'one prototype. perfect. done',
      ], ['five ideas? he has one and its gacha', 'dibs on number three', 'FIVE']), // L32
      ask(POT, 'debug',
        'build a debug menu for you as well so you can tweak constants in the game while you\'re playing it.',
        'debug menu constants tweak', 0, [
        'the menu is fine, the wheels are broken', 'debug menu. adding it', 'so i tweak it while i play. W',
      ], ['set gravity to zero do it', 'dont give him a slider', 'TWEAK']), // L30
      ask(POT, 'f5', 'Tell it to build it inside of the game, like press F5 or whatever and open',
        'game press inside menu', 1, [
        'F5. inside the game. got it', 'press F5 on the stream?', 'claude. menu on F5. go',
      ], ['i pressed F5 and the stream reloaded', 'who else pressed it LOL', 'F5']), // L31
      ask(POT, 'zerg', 'if it\'s good, you tell it to zerg it.', 'zerg good', 0, [
        'no the gacha is not rigged', 'its good. every terminal on it', 'check it first, then go go go',
      ], ['ZERG RUSH OOOO', 'the horse knows starcraft??', 'ZERG']), // L28
      ask(POT, 'explain', 'Why don\'t you tell the agent to explain it to you? You can learn.',
        'explain learn agent', 2, [
        'claude. explain it like im five', 'ok im learning. chat im learning', 'i dont need to learn, i have chat',
      ], ['HIM? LEARN?', 'explain it like hes a golden retriever']), // L47
    ],
    bye: [
      said(POT, 'bye', 'Is it fun? Always ask yourself that question.',
        ['she left us with homework', 'asking myself right now. pending']), // L37, P @dummerspast39
      said(POT, 'bye-2', 'ok bye chat', ['SHE SAID BYE TO CHAT NOT TO YOU', 'bye horse', 'neigh']), // a neutral goodbye
    ],
  },
  trq212: {
    arrive: ['THE CHAIR IS TALKING', 'why does the chair have glasses', 'lie down {ch}', 'CHAIR'],
    hello: [
      ask(TRQ, 'hey', 'Hey, how\'s it going?', 'hi hey hello welcome yo good', 1, [
        'chat. we have the avengers of AI', // adapted from xQc's "we can have the avengers of AI" (X9)
        'who is this?',
        'welcome welcome. sit down',
      ], ['dont ask him that he will tell you', 'im good thanks chair', 'hi']), // T1
      ask(TRQ, 'hey-again', 'hey', 'hi hey hello welcome yo back', 2, [
        'hes back. the therapist is back', 'welcome back. we are cooking', 'the island is fine',
      ], ['saved you a seat. you ARE the seat', 'the chair is back', 'hey']), // a neutral greeting
    ],
    lines: [
      ask(TRQ, 'therapist', 'I want to be your therapist. You know what I mean?', 'therapist therapy', 1, [
        'chat i have a therapist now', 'the island is fine', 'i dont need therapy. i need tokens',
      ], ['FINALLY someone said it', 'he needs two of you', 'THERAPY']), // T3, P @dummerspast39
      ask(TRQ, 'make', 'I want to be like what do you want to make, you know?', 'make want game', 2, [
        'something with wheels', 'a game thats actually fun', 'no the gacha is not rigged',
      ], ['money', 'good question actually', 'he wants to make it to dinner']), // T3
      ask(TRQ, 'spec', 'Do you have anything written down about what your game is? Like a document or a spec?',
        'spec document written', 0, [
        'i have a gacha machine', 'its in my head. all of it', 'claude. write a spec. now',
      ], ['written DOWN? LOL', 'he has a napkin']), // T9
      ask(TRQ, 'mechanics', 'what are the mechanics like, you think?', 'mechanics drive roll', 1, [
        'it rolls. stuff explodes', 'mechanics fix cars right?', 'jumps, flips, falling off',
      ], ['he thinks thats a guy who fixes cars', 'press button. thing happens']), // T10
      ask(TRQ, 'simple', 'You could also try making like a simple version of the mini game to find like what\'s fun',
        'simple version fun', 2, [
        'simple version first. ok', 'find the fun. chat, find the fun', 'no simple. only MEGA',
      ], ['he already asked for MEGA', 'find the fun {ch}', 'SIMPLE']), // T11
      ask(TRQ, 'loop', 'you can even brainstorm, being like, hey, help me think of a fun game loop',
        'brainstorm loop', 0, [
        'loop? like a loop de loop ramp', 'claude. fun game loop. brainstorm', 'roll, crash, upgrade, again',
      ], ['yell, wait, yell. thats the loop', 'spin, lose, spin. he has one already', 'LOOP']), // T13
      ask(TRQ, 'physics', 'we have to figure out how to make physics part of the game loop, right?',
        'physics loop', 1, [
        'physics is the game. it flips', 'the island is fine', 'crash physics. thats the loop',
      ], ['his physics is falling over', 'newton is crying', 'PHYSICS']), // T12
      ask(TRQ, 'fast', 'Oh, damn. It did it really fast, dude.', 'fast damn picture', 2, [
        'wait, I think it is just a picture', // xQc's answer, as quoted by @dummerspast39
        'FAST MODE. we are not brokies',
        'learn more words. yes. writing it down',
      ], [
        'dont tell him that he will want it faster', 'even the chair is impressed', 'FASTER',
      ]), // T14, P @dummerspast39
      ask(TRQ, 'swarm', 'Yeah, you can swarm it.', 'swarm', 0, [
        'no bees in the game', 'every terminal on it. chat. he said it', 'four terminals. we dont have much time',
      ], ['his wallet heard that', 'release the agents', 'SWARM']), // T7
      ask(TRQ, 'testing', 'We should get you in a testing program so you can test out new models.',
        'testing program models', 0, [
        'no the island is fine',
        'I would want that', // xQc's answer, as quoted by @drahirt
        'I\'m respectable with my NDAs, of course', // xQc on the call (X20)
      ], ['DONT LET HIM NEAR IT', 'can i test it too i have a laptop']), // T17, P @drahirt
      ask(TRQ, 'record', 'record yourself playing the game and point at things', 'record point playing', 1, [
        'recording. this is what i like', 'record chat? chat is always recording', 'point, talk, send. got it',
      ], ['sir this is a livestream', 'hes recorded. by us. always']), // T25
      ask(TRQ, 'bible', 'this would be like the Bible for your game', 'bible game', 2, [
        'a game bible. every session reads it', 'VIBESLOP bible. chapter one: wheels', 'gacha first, then the bible',
      ], ['in the beginning there was slop', 'page one: make no mistakes', 'AMEN']), // T26
      ask(TRQ, 'session', 'every time you make a new session, each session can read the Bible and understand it',
        'session read understand', 0, [
        'new session, new friend', 'so they all read it first', 'claude, read the bible before you cook',
      ], ['claude has to read. we dont', 'a book club for clankers', 'mhm']), // T26
      ask(TRQ, 'own', 'I think it\'s kind of fun to make your own, right?', 'own fun make', 1, [
        'my own workspace. VIBESLOP HQ', 'fun is overrated', 'building it right now',
      ], ['he makes his own problems', 'homemade like grandma does it', 'hesRight']), // T27
      ask(TRQ, 'workspace', 'Yeah, what\'s your workspace?', 'workspace terminals', 2, [
        'four terminals and a gacha machine', 'one folder. VIBESLOP', 'the island. the island is my space',
      ], ['DONT SHOW THE DESK', 'three cans and a keyboard']), // T28
      ask(TRQ, 'inspired', 'it doesn\'t have to be like a full game, but you just want to get inspired. Is that right?',
        'inspired full right', 0, [
        'inspired? i need tokens', 'I forgot I\'m making a game. it has to be good', // xQc on the call (X18)
        'i want chat to see cool stuff',
      ], ['half a game is our specialty', 'he came for the tokens LOL']), // T20
      ask(TRQ, 'entropy', 'when you\'re like rage prompting, you\'re giving a lot of entropy', 'entropy rage', 1, [
        'ENTROPY. that is my brand', 'entropy is the horse name?', 'more words, more entropy',
      ], ['nicest way anyone ever called him loud', 'he IS entropy', 'ENTROPY']), // T38, reported by @RezAIT00
      ask(TRQ, 'average', 'if you write like one sentence, like it\'s going to create a pretty average game.',
        'sentence average', 2, [
        'ok five sentences. rage', 'no average games here', 'one word prompts only',
      ], ['make no mistakes. there, two sentences', 'one sentence is all he has']), // T38
      ask(TRQ, 'faces', 'The model is way worse at faces.', 'faces face worse', 0, [
        'the wheels are the fun part', 'helmets. everyone wears helmets', 'grandma has no face. fine',
      ], ['so thats why grandma looks like that', 'same. im bad with faces']), // T6
      ask(TRQ, 'minute', 'it might take a minute until you see this one.', 'minute wait', 1, [
        'we wait. chat, we wait', 'a minute? FASTER', 'gacha while it cooks',
      ], ['a MINUTE? i have a dentist appointment', 'bathroom break go go go', 'FASTER']), // T8
      ask(TRQ, 'learn', 'what I was learning is how to learn.', 'learn learning', 2, [
        'learning how to learn. deep', 'i learn by rage prompting', 'no the gacha is not rigged',
      ], ['wait that was deep', 'the chair is too wise', 'took notes. lost the notes']), // T37
    ],
    bye: [
      said(TRQ, 'bye', 'Godspeed. You got this.',
        ['that was therapy. thank you chair', 'he got this. probably', 'Godspeed']), // T30
      said(TRQ, 'bye-2', 'bye', ['same time next week doc', 'who do i sit on now', 'bye']), // a neutral goodbye
    ],
  },
  roon: {
    arrive: ['ITS A ROCK', 'the rock is GLOWING', 'who is the bird', 'ROCK'],
    hello: [
      ask(ROON, 'hey', 'hey',
        'hi hey hello welcome yo', 1, ['yo roon. welcome in', 'not now, the wheels', 'chat say hi'],
          ['the rock speaks', 'hi rock', 'hey']),
      ask(ROON, 'back', 'back. what did i miss', 'back miss missed fly', 0, [
        'who is this?', 'it learned to fly', 'nothing. we were waiting for you',
      ], ['nothing. we watched a loading bar', 'sit down. wait you cant', 'ROCK']),
    ],
    lines: [
      ask(ROON, 'building', 'what are we building', 'building game', 2, [
        'VIBESLOP. it has wheels', 'the best roblox game ever made', 'no the gacha is not rigged',
      ], ['no idea. been here since monday', 'he said WE. hes in OOOO']),
      ask(ROON, 'prompt', 'whats the prompt right now', 'prompt', 0, [
        'chat is fine', 'make it bigger. thats it', 'reading it out. listen',
      ], ['its just screaming LOL', 'all caps. no commas']),
      ask(ROON, 'terminals', 'how many terminals are running', 'terminals running', 1, [
        'all of them', 'the island is fine', 'as many as the tokens allow',
      ], ['running is a strong word', 'count the fires']),
      ask(ROON, 'winning', 'which terminal is winning', 'terminal winning', 2, [
        'terminal two. always terminal two', 'the one on fast', 'i dont gamble on terminals. i gamble on gacha',
      ], ['500 on the left one', 'claude vs claude vs claude', 'GAMBA']),
      ask(ROON, 'supposed', 'is it supposed to do that', 'supposed feature fix', 0, [
        'fast mode. obviously', 'its a feature', 'no. claude, fix it',
      ], ['yes its a feature shh', 'define supposed', 'NO']),
      ask(ROON, 'show', 'show me the build', 'build show', 1, [
        'putting it on stream', 'no builds, only gacha', 'here. dont look at the wheels',
      ], ['cover the wheels', 'he rolled all the way here show him', 'SHOW']),
      ask(ROON, 'runs', 'does it run yet', 'run runs yet', 2, [
        'it runs. it also crashes', 'it runs better than me', 'running is not a feature yet',
      ], ['it limps', 'it runs from us', 'runs like me']),
      ask(ROON, 'next', 'whats the next feature', 'next feature', 0, [
        'chat is not bored', 'jumps. bigger jumps', 'whatever chat yells loudest',
      ], ['a mute button for {ch}', 'the one that works']),
      ask(ROON, 'playtest', 'what did the playtest find', 'playtest found bugs bug', 1, [
        'bugs. many bugs', 'a sandwich', 'you fall through the map',
      ], ['more playtests', 'a hole. he was in it']),
      ask(ROON, 'ramp', 'what happens at the big jump', 'jump big', 2, [
        'you fly. then you land. sometimes', 'try it and see', 'no jumps. only gacha',
      ], ['physics leaves the chat', 'regret', 'JUMP']),
      ask(ROON, 'grandma', 'is grandma in this build', 'grandma', 0, [
        'who is grandma?', 'grandma is always in the build', 'shes on the roof. where she belongs',
      ], ['she never left', 'grandma is the main character', 'GRANDMA']),
      ask(ROON, 'fast-mode', 'how fast is fast mode', 'fast mode', 1, [
        'very fast. very expensive', 'slow. fast mode is slow', 'fast enough to scare my bank',
      ], ['ask his bank', 'my lights flicker when he turns it on', 'FAST']),
      ask(ROON, 'bugs', 'whats the bug count at', 'bug bugs count', 2, [
        'dont ask', 'single digits. today', 'zero bugs. only features',
      ], ['my calculator said no', 'we stopped counting at 99']),
      ask(ROON, 'chat-wants', 'what does chat want next', 'chat want next', 0, [
        'chat wants gacha. always', 'they want more everything', 'whatever is loudest. FASTER',
      ], ['HE ASKED US OOOO', 'a raise', 'more rocks']),
      ask(ROON, 'who-wrote', 'who wrote that prompt, you or chat', 'wrote prompt chat', 1, [
        'me. all me', 'the island wrote it', 'chat yelled, i typed',
      ], ['we want royalties', 'my cat', 'WE DID']),
      ask(ROON, 'name', 'name the game for chat', 'name game vibeslop', 2, [
        'VIBESLOP. say it with me', 'its called VIBESLOP', 'the name is the gacha',
      ], ['Rock Simulator', 'chat already named it. sorry', 'VIBESLOP']),
      ask(ROON, 'cooking', 'how long has it been cooking', 'cooking long', 0, [
        'cooking? i made a sandwich', 'since this morning', 'long enough. fast mode on',
      ], ['its burnt', 'since the rock was a pebble']),
      ask(ROON, 'one-more', 'ok one more prompt', 'prompt more one', 1, [
        'one more. then another one', 'no prompts. gacha time', 'writing it now',
      ], ['thats what i said at 2 am', 'ONE MORE', 'he has said that nine times']),
      ask(ROON, 'send', 'send it', 'send', 2, ['SENT', 'sending it. no mistakes', 'chat is not bored'],
        ['the rock has spoken', 'SEND']),
    ],
    bye: [
      said(ROON, 'bye', 'ok gotta go. keep building', ['how does a rock leave', 'you heard the rock', 'bye bird']),
      said(ROON, 'bye-2', 'later. ship it', ['ok the rock said ship it', 'rolling out LOL', 'o7']),
    ],
  },
  bcherny: {
    arrive: ['A TOOLBOX??', 'the lid is his mouth im crying', 'he brought his own wrench', 'TOOLBOX'],
    hello: [
      ask(BORIS, 'hey', 'hey, good to be here', 'hi hey hello welcome yo', 2, [
        'welcome in. chat behave', 'boris is here. we are so back', 'no the gacha is not rigged',
      ], ['he is actually happy to be here??', 'welcome toolbox', 'hi']),
      ask(BORIS, 'again', 'hey again', 'hi hey hello welcome back', 0, [
        'who is this?', 'hes back. sit down', 'welcome back. the terminals missed you',
      ], ['he forgot his hammer', 'the toolbox is open again', 'hi']),
    ],
    lines: [
      ask(BORIS, 'working', 'what are you working on?', 'working game', 1, [
        'a game. with wheels', 'the island is fine', 'VIBESLOP. a roblox game',
      ], ['working is generous', 'his posture mostly']),
      ask(BORIS, 'prompt', 'what does the prompt say?', 'prompt says', 2, [
        'reading it now', 'make it faster. thats the prompt', 'chat is not bored',
      ], ['it says pls', 'read it out loud i dare you']),
      ask(BORIS, 'error', 'can you read me the error?', 'error read', 0, [
        'what error. no errors here', 'its red. it says no', 'reading it. it is long',
      ], ['he cant read sir', 'its just his name in red', 'ERROR']),
      ask(BORIS, 'terminals', 'how many terminals do you have open?', 'terminals open many', 1, [
        'all of them', 'no terminals, just vibes', 'three. one is crying',
      ], ['more than braincells', 'one for every mood']),
      ask(BORIS, 'next', 'which feature is next?', 'feature next', 2, [
        'jumps. then more jumps', 'whatever chat says', 'the gacha is next',
      ], ['brakes', 'spin a wheel for it', 'the one that works this time']),
      ask(BORIS, 'tests', 'did the tests pass?', 'tests passed pass', 0, [
        'they pass the vibe check', 'some of them', 'running them now',
      ], ['they passed away', 'what tests LOL', 'Clueless']),
      ask(BORIS, 'running', 'can we see it running?', 'running see', 1, [
        'putting it on stream now', 'no. the island is fine', 'yes. dont look at grandma',
      ], ['you can see it trying', 'running from what', 'SHOW']),
      ask(BORIS, 'changed', 'what did claude change?', 'claude changed change', 2, [
        'everything. it changed everything', 'the wheels, i think', 'gacha time',
      ], ['everything but the bug', 'the wifi password', 'yes']),
      ask(BORIS, 'how', 'how do you work with claude?', 'work claude type yell', 0, [
        'chat is not bored', 'i type, he cooks, i yell, he fixes it', 'one prompt at a time. then i play it',
      ], ['he yells. claude sighs', 'WITH? LOL', 'like a married couple']),
      ask(BORIS, 'bug-feature', 'is that a bug or a feature?', 'bug feature', 1, [
        'feature. definitely a feature', 'no the gacha is not rigged', 'its a bug. claude, fix it',
      ], ['its both. its art', 'BUG', 'FEATURE']),
      ask(BORIS, 'ramp', 'try the big jump', 'jump try', 2, [
        'jump test. here we go', 'full send', 'no jumps today',
      ], ['the toolbox wants blood', 'say your goodbyes', 'SEND']),
      ask(BORIS, 'fix', 'what are you asking it to fix?', 'fix asking', 0, [
        'chat. just chat', 'it falls through the map', 'everything chat hates',
      ], ['his sleep schedule', 'everything since tuesday']),
      ask(BORIS, 'doing', 'how is claude doing?', 'claude doing', 1, [
        'cooking. three passes a prompt', 'who is claude?', 'fast. expensive. working',
      ], ['claude blink twice', 'he never asks claude that', 'SAJ']),
      ask(BORIS, 'plan', 'what\'s the plan for the next build?', 'plan next build', 2, [
        'more wheels, fewer bugs', 'playtest, then fix', 'no plan. only gacha',
      ], ['the plan is vibes', 'step one: yell', 'PLAN?']),
      ask(BORIS, 'check', 'do you look at what it did before the next prompt?', 'look check before', 0, [
        'chat is fine', 'yes. sometimes', 'i look at it on stream. chat looks too',
      ], ['look at WHAT', 'he checks the bill', 'CAUGHT']),
      ask(BORIS, 'first', 'what would you change first?', 'change first', 1, [
        'the wheels', 'the gacha odds', 'the jumps. always the jumps',
      ], ['the streamer LOL', 'the font. its always the font']),
      ask(BORIS, 'chat-thinks', 'what does chat think of it?', 'chat think', 2, [
        'chat says GOTY', 'chat says FASTER', 'the island is fine',
      ], ['HE ASKED CHAT OOOO', '10/10 would crash again', 'GOTY']),
      ask(BORIS, 'playtest', 'one more playtest?', 'playtest more one', 0, [
        'no the island is fine', 'one more. lets go', 'always one more',
      ], ['he said one more yesterday', 'popcorn is ready']),
      ask(BORIS, 'called', 'what\'s the game called?', 'called name vibeslop', 1, [
        'VIBESLOP', 'the gacha game', 'VIBESLOP. chat named it. kind of',
      ], ['Untitled Game final FINAL 2', 'we voted. we lost', 'VIBESLOP']),
      ask(BORIS, 'how-long', 'how long has it been running?', 'long running', 2, [
        'since the stream started', 'too long. fast mode', 'not long, its a gacha',
      ], ['longer than my last job', 'since breakfast. which breakfast']),
    ],
    bye: [
      said(BORIS, 'bye', 'thanks for having me. good luck with the build',
        ['LEAVE THE WRENCH', 'he will need it', 'thank you toolbox']),
      said(BORIS, 'bye-2', 'bye chat', ['close the lid on your way out', 'bye toolbox', 'bye']),
    ],
  },
}

/** The event's toasts, and the guest meter's words. */
export const VISIT_TEXT = {
  alertArrive: '{name} joined the call',
  alertLeave: 'Call ended',
  leftCall: 'left the call',
  onCall: 'on call',
  creditToast: 'Token credit +{amount}',
  missToast: 'You left {name} on read. The call gets shorter.',
  answer: 'Answer {name}',
  // (play-w3d defect 4) The replies had no key caps, though chat's asks do: the keyboard's way is the Say box, by its
  // key.
  answerHow: 'Or say their name, or {key} and send the Say line to them',
  // (play-w3f defect 3) A game holds every key, so T is the way to answer there; in chat it is the Say line.
  answerHowT: 'T sends the reply marked T. Or say their name',
  answerHowSay: 'The Say line sends the reply marked ↵. Or say their name',
  // (user, 2026-12-15) The meter shows where the buzz meter did, in words for what it now measures: time live, the
  // build behind its pace, and code off the stream.
  meter: 'Guest',
  meterLine: '{name} drops by when this fills',
  meterHow: 'Fills while you are live: faster on a slow build and with the code off stream. The email comes '
    + 'only by {by}, so the visit fits before midnight.',
  // (play-w3d defect 10) A meter full too late for the visit to fit said only that the guest writes next stream.
  meterDue: '{name} writes next stream: too late today for a visit',
  meterSent: '{name}\'s email is in · {left}',
} as const
