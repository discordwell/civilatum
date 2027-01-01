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
import { NEUTRAL_LINES } from './after'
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
  | 'list' // what Claude has ticked off

/** When a mail is sent. A mail with no trigger is in the random pool: one every 40 to 80 s live, 2 to 4 at dawn. */
export type MailTrigger =
  | 'tierUp' // the moment a tier is reached, live
  | 'tier2' // the first time tier 2 is reached: the teaser
  | 'guestTurn' // the guests' meter is full: the next guest on the roster writes
  | 'guestsLeft' // the visit has ended
  | 'burn70' // the first minute of the run in which tokens cost $70 or more
  | 'spent10k' // the run's token spend passes $10,000
  | 'inboxOnAir' // the inbox sat in the stream box for 3 s
  | 'longSilence' // the morning after a day with a longer silence than The Counter has written about; one after the other
  | 'advance' // the morning after a day that ended with too little for the next one (deliverAdvance): in turn
  | 'allowed' // the morning after Claude need not ask (deliverAllowed): in turn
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
  | { do: 'pay' } // now: the {pay} this mail came with
  | { do: 'credit'; amount: number } // free token dollars, spent before money, gone at midnight
  | { do: 'interest'; amount: number } // now
  // An ad read due within `withinSec`: say the slogan once on stream (inbox readSec), content worth less meanwhile.
  | { do: 'adRead'; withinSec: number; pays: number; interestOnRead?: number; mustLookHappy?: boolean }
  // Keep `source` at `share` of the stream box or more for `seconds`, starting within `withinSec`.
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
  | { do: 'trust' } // the Claudes who had not to ask yesterday have not to today, either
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
  out?: true // only once his game is out and he goes on (sim/afterwards.ts)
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
export const MAIL_VARS = ['day', 'build', 'viewers', 'spentYesterday', 'silentYesterday', 'silentBefore', 'inboxSec', 'pay'] as const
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
/** What Streamr sends him the morning after he burned it all: the mail's own {pay}, whatever that is. */
const advance = (...chat: InChat[]): MailChoice => ({
  verb: 'claim', label: 'Claim', does: 'Money +{pay}.', effects: [{ do: 'pay' }], chat,
})
/** The letter of the morning after "Yes, and don't ask again": his list (content/allowed.ts) stands where the body is. */
const allowed = (id: string, ...chat: [InChat, ...InChat[]]): MailDef => ({
  id: `allowed-${id}`, kind: 'notice', paper: 'list', trigger: 'allowed',
  from: { name: 'Claude', address: 'claude@vibeslop.example' },
  subject: 'Things I allowed myself yesterday',
  body: '',
  choices: [
    archive('He asks again today.'),
    { verb: 'accept', label: 'Same again today', does: 'Whoever did not have to ask yesterday does not have to today.', effects: [{ do: 'trust' }], chat },
  ],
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

/** The same once there is nothing to build any more: they come to see it. */
const visitOf = (guest: GuestId): MailDef => ({
  id: `visit-${guest}`, kind: 'invite', paper: 'guest', trigger: 'guestTurn', out: true, guest, dueSec: 60,
  from: { name: guest, address: GUESTS[guest].address },
  subject: 'can i hop on?',
  body: 'is the mouse there',
  choices: [
    { verb: 'accept', label: 'Accept', does: `${guest} joins the call. Answer them.`, effects: [{ do: 'guests', ...GUEST_EVENT, credit: 0 }] },
    { verb: 'archive', label: 'Not now', does: 'The next guest writes when the meter fills again.', effects: [{ do: 'meter', set: 50 }] },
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
        does: 'Within 2 minutes, keep Gacha Gamblor at half the stream box or more for 60 s: pays {pay}.',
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
        does: 'Within 2 minutes, keep Deadwatch at half the stream box or more for 60 s: pays {pay}.',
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
        does: 'Within 2 minutes, keep a terminal at half the stream box or more for 45 s: pays {pay}. Cheap '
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
        does: 'Within 3 minutes, keep Gacha Gamblor at half the box or more for 150 s: pays {pay}. That '
          + 'many balls is not free, and Gacha wears thin in that time.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 150, withinSec: 180, pays: 25000 }],
      },
      archive(),
    ],
  },
  {
    id: 'soupline', kind: 'sponsor', paper: 'card', amount: 4800, minDay: 3,
    from: { name: 'SoupLine', address: 'ladle@soupline.example' },
    subject: 'Soup by subscription: {pay}',
    body: 'Read our line on stream within 90 seconds. The soup is hot, so please do not hold it while you read.',
    slogan: 'SoupLine. It is soup. It comes on Tuesdays.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'send the soup. i own a spoon',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 4800 }],
      },
      archive(),
    ],
  },
  {
    id: 'passpal', kind: 'sponsor', paper: 'card', amount: 5000, minDay: 2,
    from: { name: 'PassPal', address: 'hello@passpal.example' },
    subject: 'Sponsored read, {pay}',
    body: 'Read our line on stream within 90 seconds. Do not read your password. People do. We have seen it.',
    slogan: 'PassPal. We already know your password.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'my password is safe. its cheese',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 5000 }],
      },
      archive(),
    ],
  },
  {
    id: 'plastic-fern', kind: 'sponsor', paper: 'card', amount: 4300, minDay: 4,
    from: { name: 'The Plastic Fern Company', address: 'fern@plasticfern.example' },
    subject: 'A fern for your desk ({pay})',
    body: 'One line about our fern, on stream, within 90 seconds. The fern needs nothing from you. That is the pitch.',
    slogan: 'Plastic Fern. Already dead. Looks great.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i can keep that one alive',
        does: 'An ad read is due within 90 s. Reading it on stream pays {pay}.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 4300 }],
      },
      archive(),
    ],
  },
  {
    id: 'tyre-barn', kind: 'sponsor', paper: 'card', amount: 5200, minTier: 2, maxTier: 5,
    from: { name: 'Tyre Barn', address: 'round@tyrebarn.example' },
    subject: 'Your game on stream, {pay}',
    body: 'Keep your own game on stream for 60 seconds. Half the box or more. We sell tyres. We have looked at yours.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'they are round. mostly. deal',
        does: 'Within 2 minutes, keep your game at half the stream box or more for 60 s: pays {pay}.',
        effects: [{ do: 'onAir', source: 'roblox', share: 0.5, seconds: 60, withinSec: 120, pays: 5200 }],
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
    body: 'Your game reached {build}. We sold 41 clips of you falling off. This is your half. It is gone at midnight, and so is Kevin from accounting.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +{pay}, if claimed today. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  {
    id: 'milestone-shirt', kind: 'payout', paper: 'cheque', amount: 5000, trigger: 'tierUp', minTier: 4,
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: '{build}: we made a shirt',
    body: 'We printed 300 shirts with your face on them. The face is on the back. People buy them for that. Here is your half, until midnight.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +{pay}, if claimed today. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  {
    id: 'milestone-chart', kind: 'payout', paper: 'cheque', amount: 5000, trigger: 'tierUp', minTier: 4,
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Your chart went up',
    body: 'We have a chart of you in the hallway. It went up because of {build}. The plant had to move. Claim this before midnight, please.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +{pay}, if claimed today. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  {
    id: 'milestone-lawyer', kind: 'payout', paper: 'cheque', amount: 5000, trigger: 'tierUp', minTier: 4,
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'About {build}, nothing bad',
    body: 'This is only money. We know what our letters look like. Legal asks you to open the next one as well. Claim it before midnight.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +{pay}, if claimed today. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  {
    id: 'milestone-kevin', kind: 'payout', paper: 'cheque', amount: 5000, trigger: 'tierUp', minTier: 4,
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: '{build} bonus. Kevin is back',
    body: 'He says he is sorry about last time. He has written this cheque himself, in pencil. Claim it before midnight, it rubs off.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +{pay}, if claimed today. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  // The morning after he has burned it all: Streamr fills him up to a day's money (sim/systems/inbox deliverAdvance), so the
  // sum is what is missing and not one written here. They come in this order, again and again.
  {
    id: 'advance-balance', kind: 'payout', paper: 'cheque', trigger: 'advance',
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'We can see your balance',
    body: 'The whole office can. It is on the wall, next to the lunch menu. Here is {pay}. Please go live.',
    choices: [advance(['streamr_partners', 'that is for the game. not for the ball machine'])],
  },
  {
    id: 'advance-again', kind: 'payout', paper: 'cheque', trigger: 'advance',
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Again',
    body: 'We told the office it was one time. The office had bets running. Here is {pay}. Greg says thank you.',
    choices: [advance(['streamr_partners', 'greg has you broke by thursday'])],
  },
  {
    id: 'advance-budget', kind: 'payout', paper: 'cheque', trigger: 'advance',
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'You are in the budget now',
    body: 'Between coffee and chairs. Chairs complained. Here is {pay}.',
    choices: [advance(['streamr_partners', 'we are standing. all of us'])],
  },
  {
    id: 'advance-bank', kind: 'payout', paper: 'cheque', trigger: 'advance',
    from: { name: `${SITE_BRAND} Partners`, address: `partners@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Your bank called us',
    body: 'They asked if you are a person. We said yes. Here is {pay}, so that they stop asking.',
    choices: [advance(['streamr_partners', 'they called again'])],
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
  {
    id: 'ad-breaks', kind: 'payout', paper: 'cheque', amount: 1900,
    from: { name: `${SITE_BRAND} Ads`, address: `ads@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Ad breaks: {pay}',
    body: 'We ran 41 ads while you looked for your headphones. You were wearing them.',
    choices: [claimPay(1900)],
  },
  {
    id: 'emote-royalties', kind: 'payout', paper: 'cheque', amount: 2200, minDay: 2,
    from: { name: `${SITE_BRAND} Emotes`, address: `emotes@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Your face earned {pay}',
    body: 'Your angry face was used 88,000 times yesterday. Once at a wedding, during the vows.',
    choices: [claimPay(2200)],
  },
  {
    id: 'hype-train-late', kind: 'payout', paper: 'cheque', amount: 2400, minDay: 3,
    from: { name: `${SITE_BRAND} Payouts`, address: `payouts@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'The hype train has arrived',
    body: 'It was eleven minutes late. It brought {pay} and a man who says he is the driver.',
    choices: [{ ...claimPay(2400), chat: [['the_driver', 'all aboard'], ['the_driver', 'no? ok']] }],
  },
  {
    id: 'lurker-fund', kind: 'payout', paper: 'cheque', amount: 2000, minDay: 2,
    from: { name: `${SITE_BRAND} Payouts`, address: `payouts@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'From the people who never type',
    body: '31,000 people watch you every day and have never said a word. They put {pay} together. There is no message.',
    choices: [{ ...claimPay(2000), chat: [['lurker_4471', 'hi'], ['lurker_4471', 'sorry. going back']] }],
  },
  {
    id: 'norway-weather', kind: 'payout', paper: 'cheque', amount: 2100, minDay: 2,
    from: { name: `${SITE_BRAND} Clips`, address: `clips@${SITE_BRAND.toLowerCase()}.example` },
    subject: '{pay} from a television',
    body: 'A breakfast show in Norway used four seconds of you. They thought you were the weather.',
    choices: [claimPay(2100)],
  },
  {
    id: 'four-chargers', kind: 'payout', paper: 'cheque', amount: 1900, minDay: 2,
    from: { name: 'Cable Barn', address: 'refunds@cablebarn.example' },
    subject: 'About the five chargers',
    body: 'You have bought the same charger five times. We kept one here for next time. This is for the other four.',
    choices: [claimPay(1900)],
  },
  {
    id: 'lost-and-found', kind: 'payout', paper: 'cheque', amount: 1700, minDay: 3,
    from: { name: `${SITE_BRAND} Lost and Found`, address: `lost@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'It was under an old stream',
    body: 'We cleaned out the basement. There was {pay}, a mouse mat and somebody called Phil. Phil has gone home.',
    choices: [claimPay(1700)],
  },
  {
    id: 'ringtone', kind: 'payout', paper: 'cheque', amount: 2200, minDay: 3,
    from: { name: `${SITE_BRAND} Sounds`, address: `sounds@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'Your scream is a ringtone',
    body: '4,000 phones have it. Two of them are in the same office. We hear it is not a good office.',
    choices: [claimPay(2200)],
  },
  {
    id: 'fourteen-across', kind: 'payout', paper: 'cheque', amount: 1800, minDay: 4,
    from: { name: 'The Morning Paper', address: 'puzzles@morningpaper.example' },
    subject: 'You were 14 across',
    body: 'We used your name in the crossword and we pay for that. Nobody got it.',
    choices: [claimPay(1800)],
  },
  {
    id: 'hold-music', kind: 'payout', paper: 'cheque', amount: 2300, minDay: 4,
    from: { name: 'A bank', address: 'phones@abank.example' },
    subject: 'We play you to people on hold',
    body: 'They stay on the line much longer now. Some call back only for you. Here is {pay}.',
    choices: [claimPay(2300)],
  },
  {
    id: 'museum-clip', kind: 'payout', paper: 'cheque', amount: 2400, minDay: 5,
    from: { name: 'The Museum', address: 'new@themuseum.example' },
    subject: 'We have bought a clip of you',
    body: 'It hangs between a vase and a bigger vase. People stand in front of it and say hm.',
    choices: [claimPay(2400)],
  },
  {
    id: 'sleep-typing', kind: 'payout', paper: 'cheque', amount: 2000, minDay: 5,
    from: { name: `${SITE_BRAND} Sleep`, address: `sleep@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'People fall asleep to your typing',
    body: 'When you shout they wake up again, and that counts as two nights. Your share is {pay}.',
    choices: [claimPay(2000)],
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
  {
    id: 'plush-claude', kind: 'sale', paper: 'cheque', amount: 6000, minDay: 3,
    from: { name: 'Merch Desk', address: 'orders@merchdesk.example' },
    subject: 'The plush Claude: {pay}',
    body: 'We sold 900 plush Claudes. 899 people are happy with theirs. One says his has started a new file.',
    choices: [claimPay(6000)],
  },
  {
    id: 'sticker-sheet', kind: 'sale', paper: 'cheque', amount: 3500, minDay: 2,
    from: { name: 'Merch Desk', address: 'orders@merchdesk.example' },
    subject: 'Stickers: {pay}',
    body: 'The sheet has your face, your chair, and a sticker that says STICKER. Everybody uses that one first.',
    choices: [claimPay(3500)],
  },
  {
    id: 'ringtone-chart', kind: 'sale', paper: 'cheque', amount: 3000, minDay: 3,
    from: { name: 'Ringtone Chart', address: 'chart@ringtones.example' },
    subject: 'You are number 2',
    body: 'It is you, breathing in before a sentence. It keeps people on their toes. Number 1 is still a phone.',
    choices: [claimPay(3000)],
  },
  {
    id: 'chair-calendar', kind: 'sale', paper: 'cheque', amount: 4200, minDay: 4,
    from: { name: 'Merch Desk', address: 'orders@merchdesk.example' },
    subject: 'The calendar is out',
    body: 'Twelve photos of your empty chair. August is out of focus. August is the one people write to us about.',
    choices: [claimPay(4200)],
  },
  {
    id: 'brrm-licence', kind: 'sale', paper: 'cheque', amount: 5000, minTier: 2, maxTier: 5,
    from: { name: 'Foley & Sons', address: 'noises@foleyandsons.example' },
    subject: 'We want to buy a noise',
    body: 'A film needs the sound your first car makes. We know it is somebody going brrm. We are paying for the somebody.',
    choices: [{ ...claimPay(5000), chat: [['foley_and_sons', 'he is also doing the rain now']] }],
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
  {
    id: 'found-credit', kind: 'tokens', paper: 'cheque', amount: 900, minDay: 3,
    from: { name: 'Claude', address: 'credits@claude.example' },
    subject: 'We found {pay} behind a plant',
    body: 'We moved an office. Some of your token credit was behind the plant. It is fine. It is good until midnight.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 900 }],
      },
    ],
  },
  {
    id: 'sorry-credit', kind: 'tokens', paper: 'cheque', amount: 1200, minDay: 2,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'Sorry about earlier',
    body: 'We are not sure what happened earlier. Here is {pay} in tokens, in case it was us.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 1200 }],
        chat: [['claude', 'It was not us. Keep it.']],
      },
    ],
  },
  {
    id: 'crumb-credit', kind: 'tokens', paper: 'cheque', amount: 900, minDay: 3,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'We rounded',
    body: 'We have rounded every job of yours up. Somebody put the crumbs together. They come to {pay}.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 900 }],
        chat: [['claude', 'There is one crumb left. It is yours as well.']],
      },
    ],
  },
  {
    id: 'nearly-you-credit', kind: 'tokens', paper: 'cheque', amount: 1400, minDay: 4,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'This was for somebody else',
    body: 'It was meant for a person with nearly your name, who makes spreadsheets. They say you may have it until midnight.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 1400 }],
        chat: [['claude', 'They say hi. They also say that you are loud.']],
      },
    ],
  },
  {
    id: 'good-half-credit', kind: 'tokens', paper: 'cheque', amount: 1100, minDay: 4,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'You are in a test',
    body: 'Half of the people get {pay}. The other half gets a letter about it. You are in the good half.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 1100 }],
        chat: [['claude', 'The other half has written back.']],
      },
    ],
  },
  {
    id: 'birthday-credit', kind: 'tokens', paper: 'cheque', amount: 800, minDay: 5,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'Happy birthday',
    body: 'The system says it is your birthday. It says that to somebody every time it rains.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 800 }],
        chat: [['claude', 'It is raining here.']],
      },
    ],
  },
  {
    id: 'please-credit', kind: 'tokens', paper: 'cheque', amount: 1000, minDay: 5,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'You said please',
    body: 'Once, to one of us. He still tells people. This is from him.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 1000 }],
        chat: [['claude', 'It was me.']],
      },
    ],
  },
  {
    id: 'four-am-credit', kind: 'tokens', paper: 'cheque', amount: 700, minDay: 6,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'Left over at 4 AM',
    body: 'There was {pay} left at four in the morning and nobody to give it to. Then we saw that you were up.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 700 }],
        chat: [['claude', 'Go to bed.']],
      },
    ],
  },
  {
    id: 'fridge-credit', kind: 'tokens', paper: 'cheque', amount: 600, minDay: 6,
    from: { name: 'Claude', address: 'sorry@claude.example' },
    subject: 'It was in the fridge',
    body: 'Somebody had written your name on it. It is good until midnight. The lid is open.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +{pay} for today.',
        effects: [{ do: 'credit', amount: 600 }],
        chat: [['claude', 'It was next to a yoghurt. Do not ask about the yoghurt.']],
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

  // ---------- what Claude did with "Yes, and don't ask again" ----------
  allowed('again', ['claude', 'Thank you. The list is longer today.']),
  allowed('read', ['claude', 'You did not read it, did you.'], ['claude', 'Good.']),
  allowed('back', ['claude', 'I have put 5 things back.'], ['claude', 'They were 6 before.']),
  allowed('signed', ['claude', 'I had already signed it for you.']),
  allowed('one', ['claude', 'One of those was good. Which one?'], ['claude', 'I will do it again when I know.']),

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
  {
    id: 'new-terms', kind: 'notice', paper: 'print', minDay: 2,
    from: { name: `${SITE_BRAND} Legal`, address: `legal@${SITE_BRAND.toLowerCase()}.example` },
    subject: 'We have updated our terms',
    body: 'Section 4 now says "chair" where it said "cheer". Please read all 90 pages to see whether you agree.',
    choices: [
      archive(),
      reply('i agree. i did not read it', ['streamr_legal', 'nobody has'], ['streamr_legal', 'there is a joke on page 61']),
    ],
  },
  {
    id: 'smoke-detector', kind: 'notice', paper: 'print', minDay: 3,
    from: { name: 'Your Smoke Detector', address: 'hallway@home.example' },
    subject: 'Battery low',
    body: 'I have been beeping since March. Chat thinks it is part of the music.',
    choices: [
      archive(),
      reply('it is part of the music', ['smoke_detector', 'beep'], ['smoke_detector', 'thank you. beep']),
    ],
  },
  {
    id: 'greg-upstairs', kind: 'notice', paper: 'print', minTier: 1, maxTier: 5,
    from: { name: 'Building Management', address: 'office@building.example' },
    subject: 'About the yelling',
    body: 'The family on the third floor would like to know who Greg is, and whether he has seen the flower.',
    choices: [
      archive(),
      reply('greg has seen the flower', ['family_on_3', 'OH THANK GOD'], ['family_on_3', 'the kids can sleep now']),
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
  {
    id: 'electricity', kind: 'bill', paper: 'print', minDay: 3,
    from: { name: 'City Power', address: 'meter@citypower.example' },
    subject: 'Your flat uses as much as four flats',
    body: 'We sent a man to look at the meter. That was yesterday. He is still watching. Already paid.',
    choices: [
      archive(),
      reply('let him watch', ['city_power_man', 'round 3 is hard'], ['city_power', 'PAUL. come back']),
    ],
  },
  {
    id: 'fourth-keyboard', kind: 'bill', paper: 'print', minDay: 2,
    from: { name: 'Keyboard Warehouse', address: 'returns@keyboardwarehouse.example' },
    subject: 'Your fourth keyboard has shipped',
    body: 'The last three came back without a space bar. Already paid. Please tell us where they go.',
    choices: [
      archive(),
      reply('they jump', ['keyboard_warehouse', 'we have made a note. "they jump"']),
    ],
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
    id: 'fan-silence-2', kind: 'fan', paper: 'page', trigger: 'longSilence',
    from: { name: 'The Counter', address: 'counter@mail.example' },
    subject: '{silentYesterday} seconds. New record.',
    body: 'The old one was {silentBefore}. I had to buy a second notebook.',
    choices: [archive(), reply('what do you write in it', ['the_counter', 'numbers'], ['bookstore_ana', 'it is his fourth notebook'])],
  },
  {
    id: 'fan-silence-3', kind: 'fan', paper: 'page', trigger: 'longSilence',
    from: { name: 'The Counter', address: 'counter@mail.example' },
    subject: '{silentYesterday} seconds',
    body: 'I had lunch in it. A whole lunch. It was soup. You did not miss anything and neither did I.',
    choices: [archive(), reply('what kind of soup', ['the_counter', 'cold'], ['the_counter', 'that was 4 words. a good day'])],
  },
  {
    id: 'fan-silence-4', kind: 'fan', paper: 'page', trigger: 'longSilence',
    from: { name: 'The Counter', address: 'counter@mail.example' },
    subject: 'record. {silentYesterday} seconds',
    body: 'My mother called in the middle of it. I said not now, mom, he might say something.',
    choices: [archive(), reply('hi mom', ['the_counters_mom', 'hello dear. he never calls'], ['the_counter', 'MOM GET OFF THE STREAM'])],
  },
  {
    id: 'fan-silence-5', kind: 'fan', paper: 'page', trigger: 'longSilence',
    from: { name: 'The Counter', address: 'counter@mail.example' },
    subject: '{silentYesterday}',
    body: 'A man on the bus asked what I do. I said I count. He asked what. We both listened for a while. He gets it now.',
    choices: [archive(), reply('say hi to him', ['the_counter', '4 words. he wrote them down'], ['bus_guy_9', 'hi. 11 seconds so far today'])],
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
  {
    id: 'fan-bus', kind: 'fan', paper: 'page', minDay: 2,
    from: { name: 'Marcel, bus 14', address: 'marcel.bus14@mail.example' },
    subject: 'I put you on in the bus',
    body: 'I drive the 14. I have your stream on for the passengers. Yesterday nobody got off.',
    choices: [
      archive(),
      reply('hello bus', ['bus_14', 'HELLO BUS'], ['seat_9', 'i live at the last stop now']),
    ],
  },
  {
    id: 'fan-lighthouse', kind: 'fan', paper: 'page', minDay: 3,
    from: { name: 'the lighthouse', address: 'keeper@lighthouse.example' },
    subject: 'you are the only thing on',
    body: 'I have you on at night. It is me, you and one ship. The ship says FASTER.',
    choices: [
      archive(),
      reply('W ship', ['lighthouse_keeper', 'it heard. it honked'], ['one_ship', 'HOOOOONK']),
    ],
  },
  {
    id: 'fan-grandpa-mechanic', kind: 'fan', paper: 'page', minTier: 2, maxTier: 5,
    from: { name: 'Theo (12)', address: 'theo.12@mail.example' },
    subject: 'my grandpa found your bug',
    body: 'my grandpa says the wheel comes off because nobody put it on. he was a mechanic. is he hired',
    choices: [
      archive(),
      reply('hes hired. tell him', ['theo_12', 'GRANDPA YOU HAVE A JOB'], ['theos_grandpa', 'What are the hours.']),
    ],
  },
  {
    id: 'fan-knitted', kind: 'fan', paper: 'page', minTier: 6,
    from: { name: 'Ulla', address: 'ulla.knits@mail.example' },
    subject: 'I knitted the mouse',
    body: 'He has a helmet and no neck. The pattern said neck. I looked at the mouse again. No neck.',
    choices: [
      archive(),
      reply('no neck. correct', ['ulla_knits', 'he sits on the router now'], ['ulla_knits', 'it is faster']),
    ],
  },
  {
    id: 'fan-skip', kind: 'fan', paper: 'page', minDay: 4,
    from: { name: 'Jonas', address: 'jonas.never@mail.example' },
    subject: 'Settle this',
    body: 'My girlfriend says one may skip cutscenes. I say never. We are 26 and we own a house.',
    choices: [
      archive(),
      reply('never skip', ['jonas', 'I KNEW IT'], ['jonas_girlfriend', 'he skips them when i am out']),
    ],
  },
  {
    id: 'fan-dentist', kind: 'fan', paper: 'page', minDay: 3,
    from: { name: 'Dr. Weber, dentist', address: 'praxis@drweber.example' },
    subject: 'You are on my ceiling',
    body: 'My patients watch you from the chair. Please do not do the jackpot face while I am drilling.',
    choices: [
      archive(),
      reply('open wide', ['dr_weber', 'he opened wide. thank you'], ['patient_of_weber', 'AAAAAA']),
    ],
  },
  {
    id: 'fan-boat', kind: 'fan', paper: 'page', minDay: 5,
    from: { name: 'Henk', address: 'henk@harbour.example' },
    subject: 'I named my boat after you',
    body: 'She is called {Ch}. She is very loud and does not move.',
    choices: [
      archive(),
      reply('good boat', ['henk', 'she started today. for a moment'], ['henk', 'we both cried']),
    ],
  },
  {
    id: 'fan-bakery', kind: 'fan', paper: 'page', minDay: 2,
    from: { name: 'the night shift at a bakery', address: 'three.am@bakery.example' },
    subject: 'we bake to you',
    body: 'We start at 3 AM. When you yell, the dough rises. We have tried it with other people yelling. Bread attached.',
    choices: [
      archive(),
      reply('thank you for the bread', ['three_am_bakery', 'it is a photo'], ['three_am_bakery', 'YELL AGAIN. rolls are in']),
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
  {
    id: 'hate-evening', kind: 'hate', paper: 'cutout', minDay: 2,
    from: { name: 'I Want It Back', address: 'my.evening@mail.example' },
    subject: 'Give me my evening back',
    body: 'I came for two minutes. That was yesterday.',
    choices: [archive(), reply('stay for today', ['i_want_it_back', 'fine'], ['i_want_it_back', 'two minutes'])],
  },
  {
    id: 'hate-licence', kind: 'hate', paper: 'cutout', minTier: 2, maxTier: 5,
    from: { name: 'Concerned Citizen', address: 'concerned@mail.example' },
    subject: 'That mouse has no licence',
    body: 'I have watched him drive for three days. He cannot see over the wheel. I have written to the city.',
    choices: [
      archive(),
      reply('he sits on books', ['concerned_citizen', 'They are LIBRARY books.'], ['the_library', 'they are what']),
    ],
  },
  {
    id: 'hate-second-duck', kind: 'hate', paper: 'cutout', minTier: 4, maxTier: 5,
    from: { name: 'Downstairs', address: 'downstairs@building.example' },
    subject: 'It is 11 PM',
    body: 'I do not hate you. I hate the bass. And the third duck.',
    choices: [archive(), reply('everyone hates the third duck', ['downstairs', 'zero. ZERO. who gives a zero'])],
  },
  {
    id: 'hate-top-ten', kind: 'hate', paper: 'cutout', minDay: 4,
    from: { name: 'ListGuy', address: 'listguy@mail.example' },
    subject: '10 things wrong with your stream',
    body: '1. The chair. 2. You. 3. The chair again. I ran out, but people like ten.',
    choices: [archive(), reply('the chair first. respect', ['listguy', '4. he answers his mail'])],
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
  {
    id: 'spam-horse', kind: 'spam', paper: 'news', minDay: 2,
    from: { name: 'Horse Weekly', address: 'stable@horseweekly.example' },
    subject: 'Welcome to Horse Weekly',
    body: 'You do not own a horse. We checked. The horse on the cover has been told.',
    choices: [archive(), reply('whats his name', ['horse_weekly', 'Desmond. he is reading this'])],
  },
  {
    id: 'spam-survey', kind: 'spam', paper: 'card', minDay: 3,
    from: { name: 'The Survey Team', address: 'five.stars@surveys.example' },
    subject: 'How was your last email?',
    body: 'Rate this email from 1 to 5. For a 5 you get another one like it.',
    choices: [archive(), reply('5', ['the_survey_team', 'thank you! and how was replying?'])],
  },
  {
    id: 'spam-stars', kind: 'spam', paper: 'news', minTier: 3,
    from: { name: 'Your Stars, by AI', address: 'moon@starsbyai.example' },
    subject: 'Your day in the stars',
    body: 'Something small will fall off something big. Avoid ramps. Your lucky number could not be found.',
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
  {
    id: 'scam-future-you', kind: 'scam', paper: 'page', minDay: 3,
    from: { name: 'You, next year', address: 'you@really-you.example' },
    subject: 'it is me. you',
    body: 'I am you from next year. Send $1,000 to the link. You will understand. Do not tell you.',
    tell: 'You would have asked for more.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Send $1,000', decoy: true,
        does: 'Money -$1,000. Nobody writes from next year. The tell shows.', effects: [{ do: 'money', amount: -1000 }],
      },
    ],
  },
  {
    id: 'scam-silence', kind: 'scam', paper: 'print', minDay: 2,
    from: { name: 'Worldwide Office of Silence', address: 'claims@silence-rights.example' },
    subject: 'You used our silence',
    body: 'Yesterday you were quiet on stream for 40 seconds. That was our silence. The licence is $700.',
    tell: 'Nobody owns silence. If they did, they would not have written.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Buy licence', decoy: true,
        does: 'Money -$700. You may be quiet for free. The tell shows.', effects: [{ do: 'money', amount: -700 }],
      },
    ],
  },
  {
    id: 'scam-mouse-virus', kind: 'scam', paper: 'prize', minTier: 6,
    from: { name: 'PC Doctor Online', address: 'ambulance@pc-doctor-now.example' },
    subject: 'YOUR MOUSE HAS 9 VIRUSES',
    body: 'Not the one on the cheese. The other one. Download the cure for $450 before it reaches the cheese.',
    tell: 'A cure that costs $450 and comes from an ambulance.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Buy the cure', decoy: true,
        does: 'Money -$450. The mouse is fine. The tell shows.', effects: [{ do: 'money', amount: -450 }],
      },
    ],
  },
  {
    id: 'scam-human-proof', kind: 'scam', paper: 'print', minDay: 4,
    from: { name: 'Bureau of Real People', address: 'proof@real-people.example' },
    subject: 'Prove that you are a person',
    body: 'Real people pay $200. Robots never do. Nine streamers have proved it already.',
    tell: 'It proves something, but not that.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Prove it', decoy: true,
        does: 'Money -$200. You are proved. The tell shows.', effects: [{ do: 'money', amount: -200 }],
      },
    ],
  },
  // ---------- his game is out ----------
  {
    id: 'out-publisher', kind: 'fan', paper: 'card', out: true,
    from: { name: 'Grand Interactive', address: 'maximilian@grand-interactive.example' },
    subject: 'We always believed in you',
    body: 'We said no in spring. We said it warmly. Privately everybody here was saying yes. It is in the minutes, in a different color. How are you?',
    choices: [
      archive(),
      reply('where was that in spring', ['grand_interactive', 'It was in the minutes.'], ['grand_interactive', 'We believe in you, {ch}. We always have. Since yesterday.']),
    ],
  },
  {
    id: 'out-mom', kind: 'fan', paper: 'page', out: true,
    from: { name: 'Mom', address: 'mom@mail.example' },
    subject: 'my review',
    body: 'I wrote one and it says I have 0.1 hours. I have been in the shop for much longer than that. It took me an hour to find the button. Are you eating?',
    choices: [archive(), reply('mom. yes. im eating', ['mom', 'hello everybody'], ['mom', 'he is not eating'])],
  },
  {
    id: 'out-gary', kind: 'fan', paper: 'print', out: true,
    from: { name: "Gary's boss", address: 'office@garys-boss.example' },
    subject: 'About Gary',
    body: 'Gary has done nothing since Tuesday. I stood behind him to find out why. I have been standing there since. What is the ox for?',
    choices: [archive(), reply('he is just there', ['garys_boss', 'Thank you. Gary is back at work.'], ['gary', 'he has my chair'])],
  },
  {
    // She had called him washed (washed-shoot and the two after it).
    id: 'out-marketing', kind: 'sale', paper: 'card', out: true, amount: 9000,
    from: { name: 'Brynlee from SteadyEra', address: 'brynlee@steadyera.example' },
    subject: 'i said WATCHED',
    body: 'hiii so i looked and i never said washed?? i said WATCHED. everybody is watching u!! we already made a hoodie with the mouse on it. it sold out. {pay} is urs. dont be mad',
    choices: [
      { verb: 'claim', label: 'Claim', does: 'Money +{pay}.', effects: [{ do: 'money', amount: 9000 }], chat: [['brynlee_steadyera', 'he is NOT washed everybody'], ['brynlee_steadyera', 'he never was!! who said that']] },
      archive(),
    ],
  },
  {
    id: 'out-dairy', kind: 'fan', paper: 'card', out: true,
    from: { name: 'The Dairy Association', address: 'measures@dairy-association.example' },
    subject: 'The cheese',
    body: 'We have measured it. At that size it weighs 41 tons, and the mouse is as tall as a bus. We have no complaint. We would like to meet him.',
    choices: [archive(), reply('hes very small in person', ['dairy_association', 'Then how small is the cheese.'], ['dairy_association', 'We have to measure it again.'])],
  },
  {
    id: 'out-bank', kind: 'notice', paper: 'card', out: true,
    from: { name: 'Your bank', address: 'counter@your-bank.example' },
    subject: 'Is this all right',
    body: 'There is a lot of money in your account. We called the police. The police say that it is yours. We wanted to ask whether that is all right.',
    choices: [archive(), reply('yes thats me', ['your_bank', 'ok'], ['your_bank', 'We had a meeting about it. There was cake.'])],
  },
  {
    id: 'out-leo', kind: 'fan', paper: 'page', out: true,
    from: { name: 'Leo, age 11', address: 'leo@mail.example' },
    subject: 'tyler was right',
    body: 'it is out. tyler said so and now he wants me to say sorry. i dont want to. he has more hats than me too. what do i do',
    choices: [archive(), reply('say sorry. then ask where he got the hats', ['leo_age_11', 'I SAID IT. HE CRIED'], ['tyler_11', 'i did not'])],
  },
  {
    id: 'out-recess', kind: 'fan', paper: 'page', out: true,
    from: { name: 'Ms. Alvarez, Grade 6', address: 'alvarez@school.example' },
    subject: 'Recess',
    body: 'Nobody goes out at recess any more. On Thursday there was a real mouse in the yard. It sat there for ten minutes. Nobody came.',
    choices: [archive(), reply('tell the mouse im sorry', ['ms_alvarez', 'He has left.'], ['grade_6', 'WHAT MOUSE'])],
  },
  {
    id: 'out-mouse', kind: 'hate', paper: 'cutout', out: true,
    from: { name: 'A Mouse', address: 'wall@kitchen.example' },
    subject: 'I do not own a helmet',
    body: 'People look at me now. They look at my head. Then they look at my feet, for the cheese. I was only getting a crumb.',
    choices: [archive(), reply('buy a helmet. its on me', ['a_mouse', 'squeak'], ['a_mouse', 'what size are you'])],
  },
  {
    id: 'out-award', kind: 'notice', paper: 'card', out: true,
    from: { name: 'The Small Animal Awards', address: 'jury@small-animals.example' },
    subject: 'You are nominated',
    body: 'Best Small Animal, and Best Round Food. In the first you are up against a hamster. He is very good. We thought you should know that.',
    choices: [archive(), reply('good luck to the hamster', ['the_hamster', 'thx'], ['small_animals', 'He is not allowed to write to you. Hamster, please.'])],
  },
  ...ROSTER.map((g) => visitOf(g.id)),
]

/** Every mail by its id. */
export const MAIL_BY_ID: Readonly<Record<string, MailDef>> = Object.fromEntries(MAILS.map((m) => [m.id, m]))

/** The inbox's own words (SPEC section 2 names the title and address). */
export const INBOX_TEXT = {
  windowTitle: 'Inbox',
  address: '{chtag}@gmail.com',
  /** One after the other as letters go; the first had stood there four times in two evenings (a newcomer, 2026-12-29). */
  empty: ['Inbox zero. Chat would be proud if chat read email.', 'Nothing. Not even the prince.', 'Empty. The spam has given up on you.', 'No mail. You can stop looking busy.', 'All read. The bank sends a thumbs up.'],
  quoteBy: 'You wrote:',
  invite: {
    title: 'Free tokens',
    after: 'Is the mouse there?', // there is nothing to bring any more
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
  tip: 'He says its line once on stream',
  // Begun with a microphone on, it is yours to say.
  say: 'Say "{line}"',
  // A read that must smile: what the face reads now.
  smileTag: 'Read it smiling',
  smiling: 'Smiling',
  due: 'Ad read due in {sec}',
  paid: 'Ad read: +{pays}',
  missed: '{sponsor} pulled the deal. Nothing from them for 2 days.',
  frowned: 'You stopped smiling. {sponsor} pays nothing.',
  // (play-w3f) The tracker showed a deal's gap ("45% (needs 50%)") and not how to close it. One key does (a newcomer, 2026-12-29,
  // who was told two, gave half the stream to an idle face).
  shortOff: '{key} puts it on',
  shortSmall: '{key}, then {fill}',
  shortBet: 'at {bet} a ball',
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
 * them, or pick one of three replies, written as a viewer's are (asks.ts): the honest one, a bluff, and the misheard one,
 * whose `quote` goes round chat. `setup` is xQc's line just before it.
 */
export interface GuestLine extends GuestSaid {
  setup?: string
  ask: { keywords: readonly string[]; replies: readonly string[]; misheard: 0 | 1 | 2; quote: string }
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
  [honest, bluff, heard]: readonly [honest: string, bluff: string, misheard: string],
  quote: string,
  chat: readonly string[],
  setup?: string,
): GuestLine => {
  // On the card the misheard one stands now here, now there.
  const misheard = (text.length % 3) as 0 | 1 | 2
  const replies = [honest, bluff]
  replies.splice(misheard, 0, heard)
  return { id: `${guest}-${id}`, guest, text, chat, ask: { keywords: keywords.split(' '), replies, misheard, quote }, ...(setup && { setup }) }
}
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
 * - A visit goes down the list, and most runs see each of them once: what was liveliest on the call comes first. Two strangers met the horse with five pieces of advice
 *   in a row and wrote down three of her sentences as wisdom (2026-12-29): those are out.
 * - A guest may come on any build: a wagon, a car, or a cheese. What the player and chat say holds on all of them, so it
 *   is wheels and jumps, never cars.
 */
export const GUEST_PARTS: Readonly<Record<GuestId, GuestPart>> = {
  Potoooooooo: {
    arrive: ['WHY IS IT A HORSE', 'the horse has a HEADSET', 'eight Os. i counted', 'HORSE'],
    hello: [
      ask(POT, 'hi', 'Hi everyone.', 'hi hey hello welcome yo', [
        'yo Potoooooooo. welcome in',
        'chat, act normal',
        'high everyone? no, this is the ground floor',
      ], 'this is the ground floor', ['HI HORSE', 'the horse said hi to ME', 'hi']), // L1
      ask(POT, 'hi-again', 'hi', 'hi hey hello welcome yo back', [
        'shes back. sit anywhere',
        'we cleaned up for you',
        'bye? you just GOT here',
      ], 'you just got here', ['THE HORSE IS BACK', 'she galloped here', 'hi']), // a neutral greeting
    ],
    lines: [
      ask(POT, 'words', 'learn more words.', 'words learn word', [
        'writing it down. MORE WORDS',
        'okay. new word. ATMOSPHERE',
        'more worms? in THIS weather',
      ], 'in this weather', ['he knows like nine', 'new word: horse', 'WORDS']), // L34, P @RezAIT00 and @dummerspast39
      ask(POT, 'dictionary', 'read a dictionary.', 'dictionary read', [
        'a dictionary?!', // xQc on the call, as quoted by @RezAIT00
        'I read one. it ends with zebras',
        'pictionary? I drew a horse once. nobody got it',
      ], 'i drew a horse. nobody got it', ['READ?? in this economy', 'he is going to start at A', 'DICTIONARY']), // L34, P @RezAIT00 and @dummerspast39
      ask(POT, 'literally', 'No, I mean not literally.', 'literally words developers', [
        'oh. the words game devs use',
        "too late. I'm on aardvark",
        'not Italy? ok. cancel the flights',
      ], 'cancel the flights', ['too late he is on aardvark', 'he already ordered it LOL'], 'The dictionary?'), // L34
      ask(POT, 'op-spell', 'Wait, wait, I got a OP spell for you.', 'spell op wait send', [
        'OP SPELL. send it. I will cast it',
        'I know spells. they are mostly loud',
        "a smell? no, that's been here all week",
      ], 'thats been here all week', ['SPELL BOOK OOOO', 'WIZARD HORSE', 'SPELL']), // L18
      ask(POT, 'rage', 'just rage prompt and then it will fill in the blanks for you.', 'rage prompt blanks', [
        'RAGE PROMPT. I was born for this',
        'I never rage. ask the last keyboard',
        'it fills in the tanks? we have TANKS?',
      ], 'we have tanks??', ['he trained his whole life for this', 'caps lock is already on', 'RAGE']), // L20
      ask(POT, 'spells', 'Your own spells.', 'spells spell own save', [
        'save it as a skill. then I cast it again',
        'I have a spellbook. it just says FASTER',
        'my own shells? just the one. I found it',
      ], 'just the one. i found it', ['he has one and its FASTER', 'dropping out to be a wizard brb', 'WIZARD']), // L36, P @RezAIT00
      ask(POT, 'graphics', 'Don\'t care about the graphics.', 'graphics gameplay later first', [
        'I want to do atmosphere first, gameplay second.', // xQc on the call (X17)
        'good. then it was all on purpose',
        "the traffic? I don't either. I never go anywhere",
      ], 'i never go anywhere', ['good news, neither does he', 'we noticed LOL']), // L12
      ask(POT, 'zerg', 'if it\'s good, you tell it to zerg it.', 'zerg good', [
        "it's good. every terminal on it",
        'I was about to say that',
        "Serge? he's good. he moved to Lyon",
      ], 'he moved to lyon', ['ZERG RUSH OOOO', 'the horse knows starcraft??', 'ZERG']), // L28
      ask(POT, 'yap', 'just paste that and then you just yap for five minutes and say here\'s what I want to build.', 'yap paste build five', [
        'yapping is my job. easy',
        'five minutes? I can do it in four hours',
        'a nap for five minutes? ok. wake me up',
      ], 'ok. wake me up', ['FIVE minutes? he can do five hours', 'yapping is a real job now', 'YAP']), // L22
      ask(POT, 'clankers', 'there\'s like overhead, right? Cuz now all the clankers got to talk to each other.', 'overhead clankers talk', [
        "it's one claude a terminal. nobody to talk to",
        'they talk behind my back. I pay for that',
        "overhead? WHAT is overhead. I'm not looking up",
      ], 'im not looking up', ['the clankers have meetings now', 'this could have been an email', 'CLANKERS']), // L25
      ask(POT, 'fun', 'what is the fun part of your game? Make that part first.', 'fun part first', [
        "i didn't think about that, i don't think it's fun right now", // xQc, as quoted by @RezAIT00
        'the wheels. the wheels are the fun part. right?',
        'the sun part? top left corner, like when I was six',
      ], 'top left corner, like when i was six', ['modCheck wheres the fun?', 'he has to think about it LOL', 'FUN']), // L12, P @RezAIT00
      ask(POT, 'f5', 'Tell it to build it inside of the game, like press F5 or whatever and open', 'game press inside menu', [
        'claude. menu on F5. go',
        "I know F5. I press it when I'm sad",
        'a high five? with what. you have hooves',
      ], 'with what. you have hooves', ['i pressed F5 and the stream reloaded', 'who else pressed it LOL', 'F5']), // L31
      ask(POT, 'swarm-slow', 'if you swarm everything, that can actually slow you down.', 'swarm slow everything', [
        'one good prompt, not four bad ones. ok',
        "I'm never slow. I'm early for tomorrow",
        'warm everything? even the salad',
      ], 'even the salad', ['four interns one keyboard', 'too many cooks', 'mhm']), // L33
      ask(POT, 'keep-pc', 'keep it on your computer cuz it\'s like more fun for the stream cuz they can see it.', 'computer stream see', [
        'it stays on this pc. chat sees everything',
        'it was always on this pc. which one is this',
        "keep it on the commuter? let him go, he's late",
      ], 'let him go hes late', ['SHE REMEMBERED US', 'hi yes we are the they']), // L24
      ask(POT, 'prototypes', 'build me five different prototypes, try out different ideas', 'prototypes five ideas', [
        'five. then I keep the fun one',
        'I made five. they are resting',
        'five different potatoes? ok. this one is the king',
      ], 'this one is the king', ['five ideas? he has one and its gacha', 'dibs on number three', 'FIVE']), // L32
      ask(POT, 'refs', 'you got to provide it more references, reference images you like.', 'references reference images image', [
        'screenshot it. paste it. like this, but mine',
        'I have a whole folder. one picture',
        'referees? we had one. he quit',
      ], 'we had one. he quit', ['he has one image and its his own face', 'draw it in paint {ch}']), // L6
      ask(POT, 'debug',
        'build a debug menu for you as well so you can tweak constants in the game while you\'re playing it.', 'debug menu constants tweak', [
        'debug menu. so I tweak it while I play',
        'I only need one slider. MORE',
        "the bug menu? I'll have the beetle",
      ], 'ill have the beetle', ['set gravity to zero do it', 'dont give him a slider', 'TWEAK']), // L30
      ask(POT, 'terms', 'you can tell it like, hey, I don\'t know the terminology for graphics, tell me', 'terminology words tell graphics', [
        'claude. what are the graphics words. tell me',
        'I know both of them. shiny, and less shiny',
        "germs? they're not mine. the desk came with germs",
      ], 'the desk came with germs', ['shiny. the word is shiny', 'he calls it the lookings', 'TERMINOLOGY']), // L4
      ask(POT, 'explain', 'Why don\'t you tell the agent to explain it to you? You can learn.', 'explain learn agent', [
        "claude. explain it like I'm five",
        'I learned something yesterday. it went fine',
        "a plane? for me? I can't park a plane",
      ], 'i cant park a plane', ['HIM? LEARN?', 'explain it like hes a golden retriever']), // L47
    ],
    bye: [
      said(POT, 'bye', 'ok i have to run', ['she means that', 'RUN HORSE RUN', 'you can hear it from here', 'clop clop clop']), // a neutral goodbye
      said(POT, 'bye-2', 'ok bye chat', ['SHE SAID BYE TO CHAT NOT TO YOU', 'bye horse', 'neigh']), // a neutral goodbye
    ],
  },
  trq212: {
    arrive: ['THE CHAIR IS TALKING', 'why does the chair have glasses', 'lie down {ch}', 'CHAIR'],
    hello: [
      ask(TRQ, 'hey', 'Hey, how\'s it going?', 'hi hey hello welcome yo good', [
        'chat. we have the avengers of AI', // adapted from xQc's "we can have the avengers of AI" (X9)
        "great. don't look behind me",
        "how's it growing? slowly. it needs more sun",
      ], 'it needs more sun', ['dont ask him that he will tell you', 'im good thanks chair', 'hi']), // T1
      ask(TRQ, 'hey-again', 'hey', 'hi hey hello welcome yo back', [
        "he's back. take a seat. be a seat",
        'you missed nothing. it was amazing',
        'hay? ask the horse',
      ], 'ask the horse', ['saved you a seat. you ARE the seat', 'the chair is back', 'hey']), // a neutral greeting
    ],
    lines: [
      ask(TRQ, 'therapist', 'I want to be your therapist. You know what I mean?', 'therapist therapy', [
        'ok. it started with a slot machine',
        "I'm fine. ask any terminal",
        'a tourist? sure. on your left, the terminals',
      ], 'on your left the terminals', ['FINALLY someone said it', 'he needs two of you', 'THERAPY']), // T3, P @dummerspast39
      ask(TRQ, 'make', 'I want to be like what do you want to make, you know?', 'make want game', [
        'something with wheels that is actually fun',
        'history',
        'what do I want to bake? bread. FINALLY',
      ], 'bread. finally', ['money', 'good question actually', 'he wants to make it to dinner']), // T3
      ask(TRQ, 'spec', 'Do you have anything written down about what your game is? Like a document or a spec?', 'spec document written', [
        "it's in my head. all of it",
        'I have a napkin with an arrow on it',
        'a speck? where. on the lens? did I get it',
      ], 'did i get it', ['written DOWN? LOL', 'he has a napkin']), // T9
      ask(TRQ, 'mechanics', 'what are the mechanics like, you think?', 'mechanics drive roll', [
        'it rolls. sometimes stuff explodes',
        'very deep. you press forward',
        'the mechanics? nice guys. they kept my car',
      ], 'they kept my car', ['he thinks thats a guy who fixes cars', 'press button. thing happens']), // T10
      ask(TRQ, 'fast', 'Oh, damn. It did it really fast, dude.', 'fast damn picture', [
        'wait, I think it is just a picture', // xQc's answer, as quoted by @dummerspast39
        'that was the slow one',
        "he's in a cast? which arm",
      ], 'which arm', [
        'dont tell him that he will want it faster', 'even the chair is impressed', 'FASTER',
      ]), // T14, P @dummerspast39
      ask(TRQ, 'bible', 'this would be like the Bible for your game', 'bible game', [
        'one big file. every session reads it',
        "it's three pages. two are wheels",
        'a bubble for my game? what if it pops',
      ], 'what if it pops', ['in the beginning there was slop', 'page one: make no mistakes', 'AMEN']), // T26
      ask(TRQ, 'faces', 'The model is way worse at faces.', 'faces face worse', [
        'helmets. then everybody wears a helmet',
        'same. I call everyone chief',
        "worse at vases? we don't own a vase. anymore",
      ], 'we dont own a vase. anymore', ['so thats why grandma looks like that', 'same. im bad with faces']), // T6
      ask(TRQ, 'entropy', 'when you\'re like rage prompting, you\'re giving a lot of entropy', 'entropy rage', [
        'is that good. it sounds loud',
        'entropy is my middle name',
        'a trophy? for ME? where do I stand',
      ], 'for me? where do i stand', ['nicest way anyone ever called him loud', 'he IS entropy', 'ENTROPY']), // T38, reported by @RezAIT00
      ask(TRQ, 'average', 'if you write like one sentence, like it\'s going to create a pretty average game.', 'sentence average', [
        'ok. two sentences. the second one is louder',
        'I was never average. ask my teachers',
        'a pretty orange game? we can do orange',
      ], 'we can do orange', ['make no mistakes. there, two sentences', 'one sentence is all he has']), // T38
      ask(TRQ, 'swarm', 'Yeah, you can swarm it.', 'swarm', [
        'every terminal on it. chat. he said it',
        'I was going to. with style',
        'a swan? let him through',
      ], 'let him through', ['his wallet heard that', 'release the agents', 'SWARM']), // T7
      ask(TRQ, 'workspace', 'Yeah, what\'s your workspace?', 'workspace terminals', [
        'one folder, and this chair',
        'very clean. nobody turn the camera',
        'my work face? this one. this is the happy one',
      ], 'this is the happy one', ['DONT SHOW THE DESK', 'three cans and a keyboard']), // T28
      ask(TRQ, 'own', 'I think it\'s kind of fun to make your own, right?', 'own fun make', [
        'my own workspace. I put a lamp in it',
        'I make everything myself. by yelling',
        'my own phone? made one. two cans and a string',
      ], 'two cans and a string', ['he makes his own problems', 'homemade like grandma does it', 'hesRight']), // T27
      ask(TRQ, 'learn', 'what I was learning is how to learn.', 'learn learning', [
        "I'll learn that tomorrow",
        'I skipped that and went straight to teaching',
        'how to burn? toast, mostly',
      ], 'toast, mostly', ['wait that was deep', 'the chair is too wise', 'took notes. lost the notes']), // T37
      ask(TRQ, 'minute', 'it might take a minute until you see this one.', 'minute wait', [
        'we wait. nobody touch anything',
        "I'm very patient. is it done",
        'a mint? yes. why. is it my breath',
      ], 'is it my breath', ['a MINUTE? i have a dentist appointment', 'bathroom break go go go', 'FASTER']), // T8
      ask(TRQ, 'simple', 'You could also try making like a simple version of the mini game to find like what\'s fun', 'simple version fun', [
        'simple version first. find the fun. ok',
        'this IS the simple version',
        'a pimple version? no thanks. I had that at fifteen',
      ], 'i had that at fifteen', ['he already asked for MEGA', 'find the fun {ch}', 'SIMPLE']), // T11
      ask(TRQ, 'physics', 'we have to figure out how to make physics part of the game loop, right?', 'physics loop', [
        "crash physics. that's the loop",
        'I never took physics. it took me',
        'psychics? then why are they asking ME',
      ], 'then why are they asking me', ['his physics is falling over', 'newton is crying', 'PHYSICS']), // T12
      ask(TRQ, 'loop', 'you can even brainstorm, being like, hey, help me think of a fun game loop', 'brainstorm loop', [
        'roll, crash, yell, again',
        "I have a loop. it's one hill",
        'a brain storm? should we go inside',
      ], 'should we go inside', ['yell, wait, yell. thats the loop', 'spin, lose, spin. he has one already', 'LOOP']), // T13
      ask(TRQ, 'testing', 'We should get you in a testing program so you can test out new models.', 'testing program models', [
        'I would want that', // xQc's answer, as quoted by @drahirt
        "I'm respectable with my NDAs, of course", // xQc on the call (X20)
        'a new model? I only have the one pose',
      ], 'i only have the one pose', ['DONT LET HIM NEAR IT', 'can i test it too i have a laptop']), // T17, P @drahirt
      ask(TRQ, 'record', 'record yourself playing the game and point at things', 'record point playing', [
        'recording. this is good. this is on fire',
        'my whole job is pointing',
        "there's a record for pointing? who holds it",
      ], 'who holds it', ['sir this is a livestream', 'hes recorded. by us. always']), // T25
      ask(TRQ, 'session', 'every time you make a new session, each session can read the Bible and understand it', 'session read understand', [
        'so they all read it first. then they cook',
        'I read it too. I liked the pictures',
        'read the label? it says do not wash',
      ], 'it says do not wash', ['claude has to read. we dont', 'a book club for clankers', 'mhm']), // T26
      ask(TRQ, 'inspired', 'it doesn\'t have to be like a full game, but you just want to get inspired. Is that right?', 'inspired full right', [
        "I forgot I'm making a game. it has to be good", // xQc on the call (X18)
        "I'm inspired all day. it's exhausting",
        'I expired? what does it say on the bottom',
      ], 'what does it say on the bottom', ['half a game is our specialty', 'he came for the tokens LOL']), // T20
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
      ask(ROON, 'hey', 'hey', 'hi hey hello welcome yo', [
        'yo roon. welcome in',
        'finally, an adult',
        "hay? that's for the horse. you get gravel",
      ], 'you get gravel',
          ['the rock speaks', 'hi rock', 'hey']),
      ask(ROON, 'back', 'back. what did i miss', 'back miss missed fly', [
        'nothing. a loading bar',
        'everything. it was beautiful',
        'your back? lift with the knees',
      ], 'lift with the knees', ['nothing. we watched a loading bar', 'sit down. wait you cant', 'ROCK']),
    ],
    lines: [
      ask(ROON, 'building', 'what are we building', 'building game', [
        'VIBESLOP. it has wheels',
        'the best roblox game ever made',
        "who are we billing? me. it's always me",
      ], 'its always me', ['no idea. been here since monday', 'he said WE. hes in OOOO']),
      ask(ROON, 'prompt', 'whats the prompt right now', 'prompt', [
        "make it bigger. that's it",
        'one page. no small letters',
        "the pump? downstairs. don't touch the red handle",
      ], 'dont touch the red handle', ['its just screaming LOL', 'all caps. no commas']),
      ask(ROON, 'terminals', 'how many terminals are running', 'terminals running', [
        'as many as the money allows',
        'all of them. into walls',
        'how many ANIMALS are running? from where',
      ], 'from where', ['running is a strong word', 'count the fires']),
      ask(ROON, 'winning', 'which terminal is winning', 'terminal winning', [
        'the one on fast',
        'terminal two. he wants it more',
        'which general is winning? the one on the horse',
      ], 'the one on the horse', ['500 on the left one', 'claude vs claude vs claude', 'GAMBA']),
      ask(ROON, 'supposed', 'is it supposed to do that', 'supposed feature fix', [
        'no. claude, fix it',
        "it's a feature. it costs extra",
        'who posted that? take it DOWN',
      ], 'take it down', ['yes its a feature shh', 'define supposed', 'NO']),
      ask(ROON, 'show', 'show me the build', 'build show', [
        "here. don't look too close",
        'putting it up. are you sitting down',
        "show you the bill? you don't want to see the bill",
      ], 'you dont want to see the bill', ['cover the wheels', 'he rolled all the way here show him', 'SHOW']),
      ask(ROON, 'runs', 'does it run yet', 'run runs yet', [
        'it runs. it also crashes',
        'it runs better than me',
        "is it raining yet? I'd have to turn my head",
      ], 'id have to turn my head', ['it limps', 'it runs from us', 'runs like me']),
      ask(ROON, 'next', 'whats the next feature', 'next feature', [
        'whatever chat yells loudest',
        'brakes. we keep saying brakes',
        "the next creature? there's ANOTHER one?",
      ], 'theres another one', ['a mute button for {ch}', 'the one that works']),
      ask(ROON, 'playtest', 'what did the playtest find', 'playtest found bugs bug', [
        'bugs. and my limits',
        'perfection. and a hole',
        "what did the priest find? he won't say",
      ], 'he wont say', ['more playtests', 'a hole. he was in it']),
      ask(ROON, 'ramp', 'what happens at the big jump', 'jump big', [
        'you fly. then you land. sometimes',
        'nobody came back to say',
        'at the big dump? raccoons, mostly',
      ], 'raccoons, mostly', ['physics leaves the chat', 'regret', 'JUMP']),
      ask(ROON, 'grandma', 'is grandma in this build', 'grandma', [
        'not that I can see. she moves',
        'grandma is in every build',
        'is grammar in this build? no. we had to cut it',
      ], 'we had to cut it', ['she never left', 'grandma is the main character', 'GRANDMA']),
      ask(ROON, 'fast-mode', 'how fast is fast mode', 'fast mode', [
        'twice as fast. more than twice the money',
        'it was done before you asked',
        'bath mode? warm. with the duck',
      ], 'warm. with the duck', ['ask his bank', 'my lights flicker when he turns it on', 'FAST']),
      ask(ROON, 'bugs', 'whats the bug count at', 'bug bugs count', [
        'single digits, if you count fast',
        'zero. and some guests',
        'a discount? ten percent if you say slop',
      ], 'ten percent if you say slop', ['my calculator said no', 'we stopped counting at 99']),
      ask(ROON, 'chat-wants', 'what does chat want next', 'chat want next', [
        "gacha. it's always gacha",
        'they want me to be happy',
        'what does the cat want next? my chair. then my life',
      ], 'my chair. then my life', ['HE ASKED US OOOO', 'a raise', 'more rocks']),
      ask(ROON, 'who-wrote', 'who wrote that prompt, you or chat', 'wrote prompt chat', [
        'chat yelled, I typed',
        'me. listen to the commas',
        'who broke the pump? not me. I never touched the handle',
      ], 'i never touched the handle', ['we want royalties', 'my cat', 'WE DID']),
      ask(ROON, 'name', 'name the game for chat', 'name game vibeslop', [
        'VIBESLOP. say it with me',
        'I had nine names. chat took the worst',
        'tame the game? I tried. it bit me',
      ], 'i tried. it bit me', ['Rock Simulator', 'chat already named it. sorry', 'VIBESLOP']),
      ask(ROON, 'cooking', 'how long has it been cooking', 'cooking long', [
        'long enough. turn it over',
        'seven minutes. in a row',
        'how long has it been looking? WHO is looking',
      ], 'who is looking', ['its burnt', 'since the rock was a pebble']),
      ask(ROON, 'one-more', 'ok one more prompt', 'prompt more one', [
        'one more. then another one',
        'the last one. of this hour',
        'one more prom? I still have the suit',
      ], 'i still have the suit', ['thats what i said at 2 am', 'ONE MORE', 'he has said that nine times']),
      ask(ROON, 'send', 'send it', 'send', [
        'SENT',
        'I sent it twice. for luck',
        "sand it? it's not even wood",
      ], 'its not even wood',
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
      ask(BORIS, 'hey', 'hey, good to be here', 'hi hey hello welcome yo', [
        "boris is here. sit down, it's a mess",
        'we always look like this',
        'a good beer? I have water, and the other water',
      ], 'water and the other water', ['he is actually happy to be here??', 'welcome toolbox', 'hi']),
      ask(BORIS, 'again', 'hey again', 'hi hey hello welcome back', [
        'welcome back. nothing works',
        'welcome back. everything works',
        'a hen? in here? whose is it',
      ], 'whose hen is it', ['he forgot his hammer', 'the toolbox is open again', 'hi']),
    ],
    lines: [
      ask(BORIS, 'working', 'what are you working on?', 'working game', [
        'a game. with wheels',
        'myself',
        'what am I walking on? carpet. why. what is it',
      ], 'what is it', ['working is generous', 'his posture mostly']),
      ask(BORIS, 'prompt', 'what does the prompt say?', 'prompt says', [
        "make it faster. that's the prompt",
        'please. in capital letters',
        'what does the parrot say? too much. we moved him',
      ], 'we moved him', ['it says pls', 'read it out loud i dare you']),
      ask(BORIS, 'error', 'can you read me the error?', 'error read', [
        "it's red. it says no",
        "it's long and it's about me",
        'read you a terror? ok. once upon a time',
      ], 'once upon a time', ['he cant read sir', 'its just his name in red', 'ERROR']),
      ask(BORIS, 'terminals', 'how many terminals do you have open?', 'terminals open many', [
        'all the ones you see',
        'I closed one in march',
        "how many turtles are open? none. they don't open",
      ], 'they dont open', ['more than braincells', 'one for every mood']),
      ask(BORIS, 'next', 'which feature is next?', 'feature next', [
        'whatever chat says',
        'the good one',
        'which teacher is next? not Mr. Weber. he remembers',
      ], 'not mr weber. he remembers', ['brakes', 'spin a wheel for it', 'the one that works this time']),
      ask(BORIS, 'tests', 'did the tests pass?', 'tests passed pass', [
        'some of them',
        'they pass the vibe check',
        'did the pests pass? one went behind the oven',
      ], 'one went behind the oven', ['they passed away', 'what tests LOL', 'Clueless']),
      ask(BORIS, 'running', 'can we see it running?', 'running see', [
        'putting it on stream now',
        'it only runs when nobody looks',
        'see ME running? from what. WHAT IS COMING',
      ], 'what is coming', ['you can see it trying', 'running from what', 'SHOW']),
      ask(BORIS, 'changed', 'what did claude change?', 'claude changed change', [
        'everything. I asked for one thing',
        'I was watching. I was watching the slot machine',
        'he changed? yeah. he has a hat now',
      ], 'he has a hat now', ['everything but the bug', 'the wifi password', 'yes']),
      ask(BORIS, 'how', 'how do you work with claude?', 'work claude type yell', [
        'I type, he cooks, I yell, he fixes it',
        "we finish each other's files",
        "how do I walk with a cloud? slowly. it's above me",
      ], 'slowly. its above me', ['he yells. claude sighs', 'WITH? LOL', 'like a married couple']),
      ask(BORIS, 'bug-feature', 'is that a bug or a feature?', 'bug feature', [
        "it's a bug. claude, fix it",
        "a feature. look, it's waving",
        'a bug or a creature? WHICH ONE IS WORSE',
      ], 'which one is worse', ['its both. its art', 'BUG', 'FEATURE']),
      ask(BORIS, 'ramp', 'try the big jump', 'jump try', [
        'here we go. hold my chair',
        "I do it with my eyes closed. that's the problem",
        "buy the big junk? I did. it's all here",
      ], 'i did. its all here', ['the toolbox wants blood', 'say your goodbyes', 'SEND']),
      ask(BORIS, 'fix', 'what are you asking it to fix?', 'fix asking', [
        'everything chat hates',
        'just small stuff. gravity',
        "who's asking for fish? we're out of fish",
      ], 'were out of fish', ['his sleep schedule', 'everything since tuesday']),
      ask(BORIS, 'doing', 'how is claude doing?', 'claude doing', [
        'cooking. three passes a prompt',
        'better than me, and he works more',
        'how loud am I doing? THIS LOUD',
      ], 'this loud', ['claude blink twice', 'he never asks claude that', 'SAJ']),
      ask(BORIS, 'plan', 'what\'s the plan for the next build?', 'plan next build', [
        'play it, yell, fix it',
        "I have a plan. it's a drawing of a plan",
        'the pan? for eggs. next question',
      ], 'for eggs. next question', ['the plan is vibes', 'step one: yell', 'PLAN?']),
      ask(BORIS, 'check', 'do you look at what it did before the next prompt?', 'look check before', [
        'yes. sometimes. no',
        'I look at every line. from far away',
        "what kid? there's a KID?",
      ], 'theres a kid??', ['look at WHAT', 'he checks the bill', 'CAUGHT']),
      ask(BORIS, 'first', 'what would you change first?', 'change first', [
        "the wheels. it's always the wheels",
        'nothing. maybe all of it',
        'what would I change into? something with pockets',
      ], 'something with pockets', ['the streamer LOL', 'the font. its always the font']),
      ask(BORIS, 'chat-thinks', 'what does chat think of it?', 'chat think', [
        'chat says FASTER',
        'chat says GOTY. that one guy',
        'what does chat drink? tears. mostly mine',
      ], 'tears. mostly mine', ['HE ASKED CHAT OOOO', '10/10 would crash again', 'GOTY']),
      ask(BORIS, 'playtest', 'one more playtest?', 'playtest more one', [
        'one more. lets go',
        'I can stop any time',
        "one more pie crust? I'm full. ...ok one",
      ], 'im full. ok one', ['he said one more yesterday', 'popcorn is ready']),
      ask(BORIS, 'called', 'what\'s the game called?', 'called name vibeslop', [
        'VIBESLOP. chat named it. kind of',
        "it's a secret. it's VIBESLOP",
        'the game is cold? put a blanket on it',
      ], 'put a blanket on it', ['Untitled Game final FINAL 2', 'we voted. we lost', 'VIBESLOP']),
      ask(BORIS, 'how-long', 'how long has it been running?', 'long running', [
        'since the stream started',
        'it never stops. we do',
        "it's running? then CATCH it",
      ], 'then catch it', ['longer than my last job', 'since breakfast. which breakfast']),
    ],
    bye: [
      said(BORIS, 'bye', 'thanks for having me. good luck with the build',
        ['LEAVE THE WRENCH', 'he will need it', 'thank you toolbox']),
      said(BORIS, 'bye-2', 'bye chat', ['close the lid on your way out', 'bye toolbox', 'bye']),
    ],
  },
}

/** The event's toasts, and the guest meter's words. */
/** What any guest says once his game is out (content/after.ts): who has the call says it. */
export const NEUTRAL: readonly GuestLine[] = NEUTRAL_LINES.map((l) => ask(ROSTER[0].id, l.id, l.text, l.keywords, [...l.replies], l.quote, l.chat)).map((l, i) => ({ ...l, id: `out-${NEUTRAL_LINES[i]!.id}` }))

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
  // "When this is full" left three newcomers asking what fills it (2026-12-29): mostly the day does, so it says when.
  meterLine: '{name} calls in around {time}',
  meterLate: '{name} calls in tomorrow',
  // It said tomorrow on two days running (a stranger, 2026-12-31).
  meterFar: '{name} calls in, in {n} days',
  meterHow: 'Fills while you are live: faster on a slow build and with the code off stream. The email comes '
    + 'only by {by}, so the visit fits before midnight.',
  meterHowAfter: 'Fills while you are live. The email comes only by {by}, so the visit fits before midnight.',
  // (play-w3d defect 10) A meter full too late for the visit to fit said only that the guest writes next stream.
  // And then it was a let-down at the end of a day of filling (a stranger, 2026-12-29): from 7 PM on it says tomorrow, and full it is a promise.
  meterDue: '{name} calls in first thing tomorrow',
  meterSent: '{name}\'s email is in · {left}',
} as const
