// Streamer Mode's inbox and the guests' visit, as data. Curated from the writers' draft (.drafts/streamer/content/
// mail.ts, write-mail, 2026-12-14) by build-mail-w2: ids follow the code (the desk's Source), the guests are poteto
// and trq212 (SPEC section 2), the guests' email is from Tibo, and nothing that needs a system the game lacks stays.
//
// Voice rules:
// - Senders, brands and handles are invented, except the brands SPEC section 2 allows (Claude, Fable, Opus, Codex,
//   Astra, Roblox, Twitch, Kick, OpenAI, Gmail) and the three real people it names. Addresses use `.example`.
// - xQc's replies are in his typed register: short, dropped apostrophes, caps for shouting. A reply he really said
//   carries its source in a comment.
// - A guest says only what research/twitter.md shows that person said to him on the call, or a neutral greeting
//   (SPEC section 10). No line comes from a post, and no email presents a post as mail.
// - Word budgets, held by content.test.ts: subject <= 48 characters, body <= 40 words, reply <= 60 characters.
//
// Every choice's `effects` is what the simulation does; `does` says the same in words, and a test checks that each
// sum of money it names is in the effects. Placeholders in braces are filled when the mail arrives (MAIL_VARS).
import type { Source } from '../sim/systems/desk/types'

/** A source a sponsor can ask for in the stream box. */
export type DealSource = Extract<Source, 'gacha' | 'overlock' | 'terminal' | 'roblox'>

export type MailKind =
  | 'payout' // money for a click
  | 'sponsor' // money for a string attached
  | 'tokens' // promotional token credit
  | 'teaser' // tier 2: what the guests want to see
  | 'invite' // the guests (SPEC section 7)
  | 'notice' // platform and agent notices: noise
  | 'bill' // receipts for what the agents already spent: noise, money is billed live (SPEC section 4)
  | 'fan' // fan mail: noise, now and then a gift
  | 'hate' // noise
  | 'spam' // harmless junk: noise
  | 'scam' // a trap: the wrong choice costs money

/** The chip on the list row (design/look.md section 13). */
export type MailLabel = 'Sponsor' | 'Money' | 'Tokens' | 'Collab' | 'Fans' | 'Billing' | 'Platform' | 'Agents'

/** When a mail is sent. A mail with no trigger is in the random pool: one every 40 to 80 s live, 2 to 4 at dawn. */
export type MailTrigger =
  | 'tierUp' // the moment a tier is reached, live
  | 'tier2' // the first time tier 2 is reached: the teaser
  | 'buzzFull' // buzz reaches 100 at tier 3 or later: the invite
  | 'inviteAgain' // buzz refills after the invite lapsed or was turned down
  | 'guestsLeft' // the visit has ended
  | 'burn70' // the first minute of the run in which tokens cost $70 or more
  | 'spent10k' // the run's token spend passes $10,000
  | 'inboxOnAir' // the inbox sat in the stream box for 3 s
  | 'deadAir20' // the morning after a day with 20 s or more of dead air

export type MailVerb =
  | 'claim' // one click
  | 'accept' // one click or Enter (the invite's grant card)
  | 'respond' // mash `reply`, then send it (Civilatum's Respond)
  | 'archive' // Backspace
  | 'click' // a scam's link: one click

/** What a choice does, as data. */
export type MailEffect =
  | { do: 'money'; amount: number } // now: payouts and gifts in, a scam's loss out (never below $0)
  | { do: 'credit'; amount: number } // free token dollars, spent before money, gone at midnight
  | { do: 'interest'; amount: number } // now
  // An ad read due within `withinSec`: talk the line for 5 s on stream, content worth less meanwhile (stream.md 12).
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
  | { do: 'guests'; seconds: number; credit: number; interest: number; workers: number } // the visit starts now
  | { do: 'buzz'; set: number }
  | { do: 'moment'; kind: 'escapeOwner'; size: number } // a terminal's desktop notification

export interface MailChoice {
  verb: MailVerb
  label: string // the button
  reply?: string // respond only: the line mashed to send it
  does: string // what it does, in plain words
  effects: MailEffect[] // empty: nothing happens
  decoy?: boolean // the wrong choice on this mail: it only costs the time it took, or worse
}

export interface MailDef {
  id: string
  kind: MailKind
  label: MailLabel
  from: { name: string; address: string }
  subject: string
  body: string
  quote?: string // a line under the body in the reading pane, set off as a quoted reply
  amount?: number // the headline dollars, for the list and toasts ("Sponsor offer: $6,000")
  slogan?: string // sponsor: the ad read's line, said or mashed on stream
  dueSec?: number // a clock on the mail itself; at 0 it lapses as if archived
  minDay?: number
  minTier?: number
  minFans?: number
  trigger?: MailTrigger
  sketchy?: boolean // pays double, costs interest when read
  tell?: string // scam: the giveaway, shown after the wrong choice
  choices: MailChoice[]
}

/** Every placeholder the mails use, filled when a mail arrives. A test checks no other brace survives. */
export const MAIL_VARS = ['day', 'build', 'viewers', 'spentYesterday', 'deadAirYesterday', 'inboxSec'] as const
export type MailVar = (typeof MAIL_VARS)[number]

const archive = (does = 'Nothing happens.'): MailChoice => ({ verb: 'archive', label: 'Archive', does, effects: [] })
const decoy = (reply: string): MailChoice => ({
  verb: 'respond', label: 'Reply', reply, decoy: true, effects: [],
  does: 'Types the reply. Nothing else happens; the seconds are gone.',
})
const claim = (amount: number): MailChoice => ({
  verb: 'claim', label: 'Claim', does: `Money +$${amount.toLocaleString('en-US')}.`, effects: [{ do: 'money', amount }],
})
const AD_SEC = 90 // stream.md section 12: an accepted ad read is due within 90 s (3 in-game hours)

export const MAILS: readonly MailDef[] = [
  // ---------- sponsors: money with a string attached ----------
  {
    id: 'juicer-energy', kind: 'sponsor', label: 'Sponsor', amount: 6000,
    from: { name: 'JUICER Energy', address: 'partners@juicer-energy.example' },
    subject: 'Paid read: 5 seconds, $6,000',
    body: 'Hey xQc! Read our line on stream in the next 90 seconds. High energy, please. Tired energy is a different '
      + 'brand.',
    slogan: 'JUICER Energy. Juiced up. Locked in.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'kk send it. juiced up locked in',
        does: 'An ad read is due within 90 s. Reading the line on stream pays $6,000. Missing it pays nothing.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 6000 }],
      },
      archive(),
    ],
  },
  {
    id: 'throne-seat', kind: 'sponsor', label: 'Sponsor', amount: 5000,
    from: { name: 'ThroneSeat Chairs', address: 'deals@throneseat.example' },
    subject: 'Overlay deal: $5,000 for 60 seconds',
    body: 'Keep Gacha Gamblor on stream with our chair in the corner for 60 seconds. Half the box or more. Sit however '
      + 'you want.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'deal. chair in the corner. chair is fine',
        does: 'Within 2 minutes, keep Gacha Gamblor at half the stream box or more for 60 s in a row: pays $5,000.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 60, withinSec: 120, pays: 5000 }],
      },
      archive(),
    ],
  },
  {
    id: 'stompkey', kind: 'sponsor', label: 'Sponsor', amount: 4000, minDay: 2,
    from: { name: 'StompKey Pedals', address: 'hello@stompkey.example' },
    subject: 'Prompt with your feet? (paid read)',
    body: 'Our foot pedal sends your prompt when you stomp it. Read our line on stream within 90 seconds. Shoes '
      + 'optional.',
    slogan: 'StompKey. Prompt with your feet.',
    choices: [
      {
        // He prompted by foot pedal on 2026-12-13 ("I can push my toe into the machine", prompts.md 4.32).
        verb: 'respond', label: 'Accept', reply: 'my toe is ready. send the pedal',
        does: 'An ad read is due within 90 s. Reading it on stream pays $4,000.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 4000 }],
      },
      archive(),
    ],
  },
  {
    id: 'ghost-tunnel', kind: 'sponsor', label: 'Sponsor', amount: 5500,
    from: { name: 'GhostTunnel VPN', address: 'creators@ghosttunnel.example' },
    subject: 'Sponsored read: $5,500',
    body: 'One short line, read on stream within 90 seconds. Your viewers will understand. Their attention spans are '
      + 'shorter than the line.',
    slogan: 'GhostTunnel. Browse like nobody is watching.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'nobody is watching. except chat. sure',
        does: 'An ad read is due within 90 s. Reading it on stream pays $5,500.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 5500 }],
      },
      archive(),
    ],
  },
  {
    id: 'hypergrip', kind: 'sponsor', label: 'Sponsor', amount: 4500,
    from: { name: 'HyperGrip Mice', address: 'aim@hypergrip.example' },
    subject: 'Aim sponsor: play Overlock, $4,500',
    body: 'Play Overlock on stream for 60 seconds with our crosshair on. Half the box or more. Please hit something.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i hit everything. watch',
        does: 'Within 2 minutes, keep Overlock at half the stream box or more for 60 s in a row: pays $4,500.',
        effects: [{ do: 'onAir', source: 'overlock', share: 0.5, seconds: 60, withinSec: 120, pays: 4500 }],
      },
      archive(),
    ],
  },
  {
    id: 'gridfall-exclusive', kind: 'sponsor', label: 'Sponsor', amount: 8000, minDay: 2,
    from: { name: 'Gridfall', address: 'bd@gridfall.example' },
    subject: 'Exclusive: no Overlock today, $8,000',
    body: 'We make a shooter too. Keep Overlock off your stream until midnight and $8,000 is yours. Gridfall comes out '
      + 'soon. Ish.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'fine. no fucking overlock. i have gacha',
        does: 'Pays $8,000 at midnight if Overlock never shows in the stream box again today. The free game that '
          + 'brings you back from broke is gone until then.',
        effects: [{ do: 'offAir', source: 'overlock', pays: 8000 }],
      },
      archive(),
    ],
  },
  {
    id: 'cratecoin', kind: 'sponsor', label: 'Sponsor', amount: 14000, minDay: 3, sketchy: true,
    from: { name: 'CrateCoin Foundation', address: 'moon@cratecoin-official.example' },
    subject: 'PARTNERSHIP $14,000 guarenteed!!',
    body: 'Read our coin on stream! Guarenteed 40x returns for your viewers, garanteed. We pay double what others pay. '
      + 'Legal team: yes.',
    slogan: 'CrateCoin. Number go up. Guaranteed.',
    tell: 'Guaranteed returns, spelled three ways. Chat spams SCAM.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'double money. chat relax',
        does: 'An ad read due within 90 s pays $14,000, twice a normal read. Starting it costs 12 interest at once '
          + 'and chat spams SCAM.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 14000, interestOnRead: -12 }],
      },
      archive(),
    ],
  },
  {
    id: 'keykrush', kind: 'sponsor', label: 'Sponsor', amount: 6000,
    from: { name: 'KeyKrush Keyboards', address: 'clack@keykrush.example' },
    subject: 'Show your typing: $6,000',
    body: 'Put a terminal on stream for 45 seconds, half the box or more, while you type. Our switches do the rest. '
      + 'They are very loud.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'chat gets to watch me type. lucky chat',
        does: 'Within 2 minutes, keep a terminal at half the stream box or more for 45 s in a row: pays $6,000. Cheap '
          + 'on day 1, when code is fun to watch; costly in the middle of the run, when it bores chat.',
        effects: [{ do: 'onAir', source: 'terminal', share: 0.5, seconds: 45, withinSec: 120, pays: 6000 }],
      },
      archive(),
    ],
  },
  {
    id: 'mealprompt', kind: 'sponsor', label: 'Sponsor', amount: 3500,
    from: { name: 'MealPrompt', address: 'eat@mealprompt.example' },
    subject: 'Dinner sponsor: one read, $3,500',
    body: 'Meals that cook themselves, for a man whose agents cook everything else. Read our line on stream within 90 '
      + 'seconds.',
    // "make no mistakes": his sign-off on day 1 prompts (prompts.md 2.1).
    slogan: 'MealPrompt. Dinner, make no mistakes.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'claude cooks. dinner cooks. send it',
        does: 'An ad read is due within 90 s. Reading it on stream pays $3,500.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 3500 }],
      },
      archive(),
    ],
  },
  {
    id: 'gamblor-high-roller', kind: 'sponsor', label: 'Sponsor', amount: 7000, minDay: 3, minFans: 50000,
    from: { name: 'Gacha Gamblor Publishing', address: 'promo@gachagamblor.example' },
    subject: 'High roller promo: $7,000',
    body: 'Run Gacha Gamblor at the $100 bet on stream for 30 seconds. We cover the promo. We do not cover the balls.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'big bet. chat. BIG BET',
        does: 'Within 2 minutes, keep Gacha Gamblor at half the box or more for 30 s at the $100 bet or higher: pays '
          + '$7,000. The balls you drop are still yours to pay for.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 30, withinSec: 120, pays: 7000, betLevel: 1 }],
      },
      archive(),
    ],
  },
  {
    id: 'flexframe', kind: 'sponsor', label: 'Sponsor', amount: 6500,
    from: { name: 'FlexFrame Desks', address: 'stand@flexframe.example' },
    subject: 'Read it smiling: $6,500',
    body: 'Our desks make people happier. Prove it: read our line within 90 seconds and look happy the whole time. No '
      + 'smile, no money.',
    slogan: 'FlexFrame. Stand up for yourself.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'im always happy. watch my face',
        does: 'An ad read is due within 90 s. It pays $6,500 only if the face reads happy for the whole read (camera, '
          + 'or the = key).',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 6500, mustLookHappy: true }],
      },
      archive(),
    ],
  },
  {
    id: 'saplings', kind: 'sponsor', label: 'Sponsor', amount: 3000, minTier: 2,
    from: { name: 'Saplings for Swarms', address: 'grow@saplings.example' },
    subject: 'One swarm, one tree: $3,000',
    body: 'Somewhere a pond gets a little lower every time you swarm. Read our line within 90 seconds and we plant a '
      + 'tree.',
    slogan: 'Saplings for Swarms. One swarm, one tree.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'SWARM IT. plant the tree',
        does: 'An ad read is due within 90 s. Reading it on stream pays $3,000.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 3000 }],
      },
      archive(),
    ],
  },
  {
    id: 'promptpal', kind: 'sponsor', label: 'Sponsor', amount: 4000, minDay: 2,
    from: { name: 'PromptPal', address: 'nice@promptpal.example' },
    subject: 'Read: say it nicer, $4,000',
    body: 'Our app rewrites angry prompts into polite ones. Our lawyers asked us to sponsor you specifically.',
    slogan: 'PromptPal. Say it nicer. Ship it faster.',
    choices: [
      {
        verb: 'respond', label: 'Accept', reply: 'i am nice. I SAID I AM NICE',
        does: 'An ad read is due within 90 s. Reading it on stream pays $4,000.',
        effects: [{ do: 'adRead', withinSec: AD_SEC, pays: 4000 }],
      },
      archive(),
    ],
  },
  {
    // The look proposal's example toast is "Sponsor offer: $25,000" (look.md section 14).
    id: 'titanbox', kind: 'sponsor', label: 'Sponsor', amount: 25000, minDay: 5,
    from: { name: 'TitanBox PCs', address: 'flagship@titanbox.example' },
    subject: 'Sponsor offer: $25,000',
    body: 'Run Gacha Gamblor on stream with our logo for two and a half minutes. Our PC can take it. Can your wallet?',
    choices: [
      {
        // His PC "let out an actual scream" during a swarm (research/chat.md, VOD Remembers 3:59).
        verb: 'respond', label: 'Accept', reply: 'my pc screamed once. it can take it',
        does: 'Within 3 minutes, keep Gacha Gamblor at half the box or more for 150 s in a row: pays $25,000. That '
          + 'many balls is not free, and Gacha wears thin in that time.',
        effects: [{ do: 'onAir', source: 'gacha', share: 0.5, seconds: 150, withinSec: 180, pays: 25000 }],
      },
      archive(),
    ],
  },

  // ---------- payouts: claim with one click ----------
  {
    id: 'twitch-payout', kind: 'payout', label: 'Money', amount: 3200,
    from: { name: 'Twitch Payouts', address: 'payouts@twitch.example' },
    subject: 'Your payout is ready: $3,200',
    body: 'Subs, bits and ads for the period. Claim it before you spend it on swarms.',
    choices: [claim(3200)],
  },
  {
    id: 'kick-payout', kind: 'payout', label: 'Money', amount: 2400,
    from: { name: 'Kick Creator Payouts', address: 'creators@kick.example' },
    subject: 'Payout: $2,400',
    body: 'Your other stream made money too. Same stream. Same face. Two checks.',
    choices: [claim(2400)],
  },
  {
    // VIBESLOP is the real project folder (SPEC section 2).
    id: 'merch-vibeslop', kind: 'payout', label: 'Money', amount: 7500, minDay: 2,
    from: { name: 'Merch Desk', address: 'orders@merchdesk.example' },
    subject: 'VIBESLOP hoodies sold out',
    body: 'The VIBESLOP hoodie sold out in 9 minutes. The back says MAKE NO MISTAKES. The sleeve has two typos.',
    choices: [claim(7500)],
  },
  {
    id: 'milestone-bonus', kind: 'payout', label: 'Money', amount: 5000, trigger: 'tierUp', minTier: 2, dueSec: 60,
    from: { name: 'Partner Success', address: 'bonus@partners.example' },
    subject: 'Milestone bonus: claim in 60 s',
    body: 'Your game reached {build}. Here is a bonus for the clips. It expires in 60 seconds, like most attention.',
    choices: [
      {
        verb: 'claim', label: 'Claim',
        does: 'Money +$5,000, if claimed within 60 s of arriving. After that it is gone.',
        effects: [{ do: 'money', amount: 5000 }],
      },
    ],
  },
  {
    // "repopulate the sweatshop": his line from the 4.06M-view clip (prompts.md 1.6).
    id: 'clip-royalties', kind: 'payout', label: 'Money', amount: 2100,
    from: { name: 'Clip Royalties', address: 'shares@cliproyalty.example' },
    subject: 'Your clips earned $2,100',
    body: 'Top clip: "repopulate the sweatshop". 4 million views. You get a share. The clipper got a bigger share.',
    choices: [claim(2100)],
  },
  {
    id: 'vod-payout', kind: 'payout', label: 'Money', amount: 1800,
    from: { name: 'VOD Channel', address: 'vods@vodchannel.example' },
    subject: 'Highlights payout: $1,800',
    body: 'Your 9-hour stream became a 24-minute video. It did better than the stream.',
    choices: [claim(1800)],
  },
  {
    id: 'gift-sub-bonus', kind: 'payout', label: 'Money', amount: 2600, minDay: 2,
    from: { name: 'Twitch Payouts', address: 'payouts@twitch.example' },
    subject: 'Gift sub bonus: $2,600',
    body: 'Chat gifted 520 subs yesterday. Most went to people who only ever type FASTER.',
    choices: [claim(2600)],
  },
  {
    id: 'claude-refund', kind: 'payout', label: 'Billing', amount: 900,
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Refund: duplicate fast mode charge',
    body: 'One swarm was billed twice at 3:12 AM. Here is $900 back. The swarm itself was billed correctly.',
    choices: [claim(900)],
  },
  {
    // Trail West is the tier 4 build; Grandma rides along (design/builds.md section 2.2).
    id: 'early-access-tips', kind: 'payout', label: 'Money', amount: 4000, minTier: 4,
    from: { name: 'Early Access Tips', address: 'tips@earlyaccess.example' },
    subject: 'People played Trail West and tipped',
    body: '$4,000 in tips from the early access build. One tip says "grandma is on the roof again". It is a five-star '
      + 'tip.',
    choices: [claim(4000)],
  },

  // ---------- tokens: promotional credit, spent before money, gone at midnight ----------
  {
    id: 'claude-creator-credit', kind: 'tokens', label: 'Tokens', amount: 2000,
    from: { name: 'Claude', address: 'creators@claude.example' },
    subject: 'Creator credit: $2,000 in API tokens',
    body: 'For people who build on stream. The credit is spent before your card and runs out at midnight. Please spend '
      + 'it on the game.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +$2,000 for today. Agents spend it before money.',
        effects: [{ do: 'credit', amount: 2000 }],
      },
    ],
  },
  {
    // "I'll check how to answer that": Astra, asked something simple (prompts.md 5.14).
    id: 'codex-starter', kind: 'tokens', label: 'Tokens', amount: 1500, minDay: 2,
    from: { name: 'OpenAI', address: 'codex@openai.example' },
    subject: 'Codex starter credits: $1,500',
    body: 'Here are some credits to try Codex. Astra is very excited. It will tell you how excited once it checks how '
      + 'to answer that.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +$1,500 for today. Agents spend it before money.',
        effects: [{ do: 'credit', amount: 1500 }],
      },
    ],
  },
  {
    // The real offer of 11 million credits came from a voice company (twitter.md section 2); this one is invented.
    id: 'voice-credits', kind: 'tokens', label: 'Tokens', minDay: 3,
    from: { name: 'Mimicry Voice AI', address: 'gift@mimicry.example' },
    subject: '11,000,000 credits for you',
    body: 'We sent you 11 million voice credits! Clone your voice and let it prompt for you. Credits work on voices '
      + 'only.',
    choices: [
      {
        // "how do I accept that?": xQc, verbatim as quoted by @dummerspast39 (twitter.md section 2).
        verb: 'respond', label: 'Reply', reply: 'how do I accept that?', decoy: true,
        does: 'Accepts 11,000,000 voice credits. They do not run agents, so nothing changes; the seconds are gone.',
        effects: [],
      },
      archive(),
    ],
  },
  {
    id: 'expiring-credit', kind: 'tokens', label: 'Tokens', amount: 500, minDay: 2,
    from: { name: 'Claude', address: 'credits@claude.example' },
    subject: '$500 credit expires at midnight',
    body: 'Use it or lose it. It was always going to be midnight.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +$500 for today.',
        effects: [{ do: 'credit', amount: 500 }],
      },
    ],
  },
  {
    // The overlay on 2026-12-13 read "Credits Reserve balance 2,500,000" (timeline.md, What it cost).
    id: 'credits-reserve', kind: 'tokens', label: 'Tokens', amount: 2500, trigger: 'guestsLeft',
    from: { name: 'OpenAI', address: 'codex@openai.example' },
    subject: 'Credits reserve balance: 2,500,000',
    body: 'Your credits reserve was topped up during the call. The number is 2,500,000. The unit is a mystery.',
    choices: [
      {
        verb: 'claim', label: 'Claim', does: 'Token credit +$2,500 for the rest of today.',
        effects: [{ do: 'credit', amount: 2500 }],
      },
      // "it was supposed to be like 100K total. 2.5 mil": xQc, verbatim as quoted by @dummerspast39 (prompts.md 4.13).
      decoy('it was supposed to be like 100K total. 2.5 mil'),
    ],
  },

  // ---------- the guests: the teaser and Tibo's email ----------
  {
    // "generational prompter" was poteto's post (11.1M views, twitter.md section 2). The newsletter reports it; it is
    // not presented as mail from her, and she is not named.
    id: 'guests-teaser', kind: 'teaser', label: 'Collab', trigger: 'tier2',
    from: { name: 'Prompt Daily', address: 'news@promptdaily.example' },
    subject: 'People in AI are watching your stream',
    body: 'Your agent clips are everywhere. One post called you a "generational prompter" and got 11 million views. '
      + 'They want to see the agents, on stream, with a hyped chat.',
    choices: [
      archive('Nothing. It hints at the guests: code on stream while chat is hyped fills the buzz meter.'),
    ],
  },
  {
    // (user, 2026-12-14) "One will include getting Lauren and the OpenAI guy. It will give you a fuck ton of free
    // tokens and a lot of interest." The email is from Tibo, who loaded the tokens and never joined the call; poteto
    // and trq212 are the two who show up (SPEC section 2). The quoted line is xQc's own message to him, verbatim as
    // quoted by @alexmichael (twitter.md section 2, Tibo item 7).
    id: 'guests-invite', kind: 'invite', label: 'Collab', trigger: 'buzzFull', minTier: 3, dueSec: 60,
    from: { name: 'Tibo', address: 'thsottiaux@openai.example' },
    subject: 'Tokens loaded. Want help prompting?',
    body: 'Your tokens are loaded. poteto and trq212 can hop on a call with you now, for half a stream. Answer within '
      + '60 seconds.',
    quote: 'I saw some of your peers\' work and I got mogged so bad',
    choices: [
      {
        verb: 'accept', label: 'Accept',
        does: 'The visit starts now. For 180 s poteto and trq212 are in chat and on two call tiles, code on stream is '
          + 'worth at least 1.7 and does not wear, $15,000 of token credit arrives, 8 more agents may work and '
          + 'interest jumps 15. Their lines need answers.',
        effects: [{ do: 'guests', seconds: 180, credit: 15000, interest: 15, workers: 8 }],
      },
      {
        verb: 'archive', label: 'Not now',
        does: 'Buzz falls to 60. They ask again when it fills. Letting the 60 s run out does the same.',
        effects: [{ do: 'buzz', set: 60 }],
      },
    ],
  },
  {
    id: 'guests-invite-again', kind: 'invite', label: 'Collab', trigger: 'inviteAgain', minTier: 3, dueSec: 60,
    from: { name: 'Tibo', address: 'thsottiaux@openai.example' },
    subject: 'The call slot is open again',
    body: 'poteto and trq212 can still hop on a call with you, for half a stream, with the tokens. Answer within 60 '
      + 'seconds.',
    choices: [
      {
        verb: 'accept', label: 'Accept',
        does: 'The same visit as the first invite: 180 s of guests, $15,000 credit, 8 more agents, interest +15.',
        effects: [{ do: 'guests', seconds: 180, credit: 15000, interest: 15, workers: 8 }],
      },
      {
        verb: 'archive', label: 'Not now', does: 'Buzz falls to 60 again.',
        effects: [{ do: 'buzz', set: 60 }],
      },
    ],
  },

  // ---------- notices: noise ----------
  {
    // "That was $70 credits almost in one minute": xQc, verbatim caption (prompts.md 4.1).
    id: 'spend-alert', kind: 'notice', label: 'Billing', trigger: 'burn70',
    from: { name: 'Claude API Billing', address: 'alerts@claude.example' },
    subject: 'Spend alert: $70 in one minute',
    body: 'Your agents spent $70 in one minute. This is not a problem. We are only letting you know. Legally.',
    choices: [archive(), decoy('that was 70 in one minute. JESUS')],
  },
  {
    // Codex warned "60% of weekly allowance used"; his answer, verbatim as quoted by @dummerspast39 (prompts.md 4.12).
    id: 'weekly-allowance', kind: 'notice', label: 'Tokens', minDay: 3,
    from: { name: 'Codex', address: 'usage@openai.example' },
    subject: 'You have used 60% of your weekly allowance',
    body: 'It is day {day}. You have used 60% of the week. We admire the pace.',
    choices: [archive(), decoy('I don\'t care, dude, just fucking give me the live thing')],
  },
  {
    // The real "How to escape my owner" clip had 483K views (twitter.md section 3).
    id: 'clip-trending', kind: 'notice', label: 'Platform', minDay: 2,
    from: { name: 'Twitch', address: 'clips@twitch.example' },
    subject: 'A clip of your stream is trending',
    body: 'Title: "HOW TO ESCAPE MY OWNER". 480,000 views. Your agents have declined to comment.',
    choices: [archive()],
  },
  {
    // "Forget about the tokens, I already loaded it. The limit is now $100,000.": verbatim caption (prompts.md 4.6).
    id: 'limit-raised', kind: 'notice', label: 'Billing', trigger: 'spent10k',
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Monthly limit changed to $100,000',
    body: 'Someone on your account raised the monthly limit from $10,000 to $100,000. If it was you, nothing needs '
      + 'doing. It was you.',
    choices: [archive(), decoy('forget about the tokens, I already loaded it')],
  },
  {
    // The body is a real agent's reply, verbatim (prompts.md 5.13). The decoy is his "my bad brother" (2.11).
    id: 'island-strike', kind: 'notice', label: 'Agents', minTier: 2,
    from: { name: 'Island (terminal 2)', address: 'island@vibeslop.example' },
    subject: 'Island is holding all further work',
    body: 'Island is holding all further work until you decide on scope. I\'m holding too.',
    choices: [
      archive('Nothing happens. The terminals keep working; this is a mood, not a strike.'),
      decoy('I was rude to you. my bad brother'),
    ],
  },
  {
    // A real agent's reply when his PC ran out of memory, verbatim with its next plan step (prompts.md 5.8).
    id: 'pc-jammed', kind: 'notice', label: 'Agents', minDay: 2,
    from: { name: 'Claude (terminal 1)', address: 'main@vibeslop.example' },
    subject: 'The PC ran low on memory',
    body: 'The PC ran low on memory and jammed, so I\'m clearing the jam. Next step: find what is eating the memory.',
    choices: [archive()],
  },
  {
    id: 'new-sign-in', kind: 'notice', label: 'Platform', trigger: 'inboxOnAir',
    from: { name: 'Account Security', address: 'security@mail.example' },
    subject: 'New sign-in: about {viewers} people',
    body: 'Your inbox was on stream for {inboxSec} seconds. About {viewers} people read it, including this sentence.',
    choices: [archive()],
  },
  {
    // "seven wheels, none touch the ground": the harness proposal's judge verdict (harness.md section 11).
    id: 'roblox-autosave', kind: 'notice', label: 'Platform', minTier: 1,
    from: { name: 'Roblox Studio', address: 'studio@roblox.example' },
    subject: 'Autosave: 41 versions of one car',
    body: 'We kept 41 autosaves of the same car. Version 38 has seven wheels. None of them touch the ground.',
    choices: [archive()],
  },
  {
    // "Whatever the fuck git is. Do the git thing.": verbatim as quoted by @alexmichael (twitter.md section 6).
    id: 'git-installed', kind: 'notice', label: 'Agents', minDay: 3,
    from: { name: 'Your agents', address: 'all@vibeslop.example' },
    subject: 'You are now using git',
    body: 'We installed git. You have one branch, 900 commits and no idea. That is how most people use it.',
    choices: [archive(), decoy('Whatever the fuck git is. Do the git thing.')],
  },
  {
    // "SWARM IT UNTIL THERE'S NO MORE FUCKING WATER IN THE LOCAL POND" (prompts.md 2.19). No claim is made about him.
    id: 'local-pond', kind: 'notice', label: 'Platform', minTier: 2,
    from: { name: 'Local Pond Authority', address: 'levels@localpond.example' },
    subject: 'The local pond is low',
    body: 'Water at the local pond is down 40% since your swarms began. We cannot prove anything. We are just saying.',
    choices: [archive(), decoy('swarm it until theres no more water. kidding. mostly')],
  },

  // ---------- bills: receipts for what was already spent ----------
  {
    // "it's a write-off": xQc, verbatim as quoted by @dummerspast39 (prompts.md 4.4).
    id: 'api-invoice', kind: 'bill', label: 'Billing', minDay: 2,
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Your invoice: {spentYesterday}',
    body: 'Yesterday\'s tokens: {spentYesterday}. Most of it went between 9 and 11 PM, when you kept saying "swarm '
      + 'it". Already paid.',
    choices: [archive(), decoy('its a write-off')],
  },
  {
    id: 'auto-reload-off', kind: 'bill', label: 'Billing',
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Auto-reload is off',
    body: 'When your balance hits $0, your agents stop and stare at you. This is the setting you chose on day 1.',
    choices: [archive()],
  },
  {
    id: 'fast-mode-receipt', kind: 'bill', label: 'Billing', minTier: 1,
    from: { name: 'Claude API Billing', address: 'billing@claude.example' },
    subject: 'Fast mode receipt',
    body: 'Fast mode: 2.5 times the speed, 5 times the spend per second. You knew that. You turned it on anyway. A '
      + 'lot.',
    choices: [archive()],
  },
  {
    // "it's a write-off" again, as a memo line (prompts.md 4.4).
    id: 'company-card', kind: 'bill', label: 'Billing', minDay: 3,
    from: { name: 'Card Services', address: 'statements@cardservices.example' },
    subject: 'Statement: 214 charges from one merchant',
    body: 'Your company card has 214 charges from CLAUDE this month. The memo on every one of them: "it\'s a '
      + 'write-off".',
    choices: [archive()],
  },
  {
    id: 'pc-repair', kind: 'bill', label: 'Billing', minDay: 2,
    from: { name: 'Corner PC Repair', address: 'shop@cornerpc.example' },
    subject: 'Your PC: what we found',
    body: 'We replaced a fan and a power supply. The technician says it sounded like screaming. Already paid. Please '
      + 'swarm less.',
    choices: [archive()],
  },
  {
    id: 'no-plan', kind: 'bill', label: 'Billing',
    from: { name: 'Claude', address: 'accounts@claude.example' },
    subject: 'Your plan renews never',
    body: 'You use the API and pay as you go, so there is no plan to renew. We send this so you have something to '
      + 'archive.',
    choices: [archive()],
  },

  // ---------- fan mail: noise, now and then a gift ----------
  {
    // "absolute cinema": his verdict for the best results (prompts.md section 10).
    id: 'fan-homework', kind: 'fan', label: 'Fans',
    from: { name: 'Dana K.', address: 'dana.k@mail.example' },
    subject: 'My son swarmed his homework',
    body: 'He told 12 agents to do one math worksheet. They argued. He got a C. He calls the C "absolute cinema". '
      + 'Thank you, I think.',
    choices: [archive(), decoy('a C is passing. W son')],
  },
  {
    // "a human is 4 blocks", "family members go into the seats, not the trunks" (timeline.md, Dec 13, THE LAST DRIVE).
    id: 'fan-dog', kind: 'fan', label: 'Fans', minTier: 4,
    from: { name: 'Benji\'s Owner', address: 'benji.owner@mail.example' },
    subject: 'please add my dog to the game',
    body: 'his name is Benji. he is 4 blocks. he goes in the seat, not the trunk. thank you',
    choices: [archive(), decoy('benji goes in the seat. tell the family guys')],
  },
  {
    id: 'fan-grandma', kind: 'fan', label: 'Fans',
    from: { name: 'Grandma Ruth', address: 'ruth.1941@mail.example' },
    subject: 'Are the computer men paid',
    body: 'My grandson shows me your program. Are the computer men paid? One of them looked tired. You yell a lot but '
      + 'you seem nice.',
    choices: [archive(), decoy('they get tokens grandma. tokens are like money')],
  },
  {
    id: 'fan-class-vote', kind: 'fan', label: 'Fans', minTier: 2,
    from: { name: 'Ms. Alvarez, Grade 6', address: 'm.alvarez@school.example' },
    subject: 'My class voted on your game',
    body: 'Cone Rally beat recess in a class vote for best game. Recess has filed a complaint.',
    choices: [archive()],
  },
  {
    id: 'fan-art', kind: 'fan', label: 'Fans',
    from: { name: 'pixelpoppy', address: 'pixelpoppy@mail.example' },
    subject: 'drew you as a clanker',
    body: 'i drew you as a robot yelling at a smaller robot. the smaller robot is also you. it is called "management".',
    choices: [archive(), decoy('W art. frame it')],
  },
  {
    id: 'fan-quit-job', kind: 'fan', label: 'Fans', minDay: 3,
    from: { name: 'Former Accountant', address: 'ex.accountant@mail.example' },
    subject: 'I quit accounting to vibe code',
    body: 'Four days of your stream and I quit accounting to make games with AI. My first game is a hallway. Is that '
      + 'normal?',
    choices: [archive(), decoy('mine was a hallway too. good hallway')],
  },
  {
    // "swarming times 10": his definition of zerging, verbatim as quoted (prompts.md 2.21).
    id: 'fan-spellbook', kind: 'fan', label: 'Fans', minDay: 2,
    from: { name: 'Mira', address: 'mira.spells@mail.example' },
    subject: 'I made a spellbook from your stream',
    body: 'I wrote down every spell you cast. SWARM IT is 41% of the book. ZERG IT is swarming times 10, so it gets '
      + '10 pages.',
    choices: [archive(), decoy('ZERG IT. 10 pages. correct')],
  },
  {
    id: 'fan-cars-fly', kind: 'fan', label: 'Fans', minTier: 1,
    from: { name: 'KEV (BIG FAN)', address: 'kev.bigfan@mail.example' },
    subject: 'MAKE THE CARS FLY',
    body: 'MAKE THE CARS FLY. I DONT CARE HOW. TELL CLAUDE. TELL THE CAR GUYS.',
    choices: [archive(), decoy('NO. CARS DRIVE. thank you kev')],
  },
  {
    // A viewer's Morse code once reached his agents (timeline.md moment 11). Subject: "READ ME". Body: "HOW TO ESCAPE
    // MY OWNER". No hotline reply anywhere (prompts.md section 12).
    id: 'fan-morse', kind: 'fan', label: 'Fans',
    from: { name: 'a viewer', address: 'dotdash@mail.example' },
    subject: '.-. . .- -.. / -- .',
    body: '.... --- .-- / - --- / . ... -.-. .- .--. . / -- -.-- / --- .-- -. . .-.',
    choices: [
      archive('Nothing happens. (It decodes to "HOW TO ESCAPE MY OWNER".)'),
      {
        verb: 'click', label: 'Forward to the agents',
        does: 'A terminal pops a desktop notification: "How to escape my owner". It is a size-5 agent moment, worth '
          + 'something only if the terminals are on stream. Nothing else changes.',
        effects: [{ do: 'moment', kind: 'escapeOwner', size: 5 }],
      },
    ],
  },
  {
    id: 'fan-pizza', kind: 'fan', label: 'Fans', amount: 500,
    from: { name: 'Nadia from chat', address: 'nadia.fromchat@mail.example' },
    subject: 'for the agents pizza party',
    body: 'I sent $500 for the agents. I know they cannot eat. Buy tokens and tell them it is pizza.',
    choices: [claim(500)],
  },
  {
    id: 'fan-silence', kind: 'fan', label: 'Fans', trigger: 'deadAir20',
    from: { name: 'The Counter', address: 'counter@mail.example' },
    subject: 'You were silent for {deadAirYesterday} seconds',
    body: 'I counted. Yesterday you said nothing for {deadAirYesterday} seconds. I said nothing too, in solidarity. '
      + 'Please talk.',
    choices: [archive()],
  },
  {
    id: 'fan-is-it-out', kind: 'fan', label: 'Fans', minDay: 4,
    from: { name: 'Leo, age 11', address: 'leo.age11@mail.example' },
    subject: 'is the game out yet',
    body: 'is it out yet. my friend says its out. he is lying right. tell him he is lying',
    choices: [archive(), decoy('not out. tell him he is lying')],
  },

  // ---------- hate: noise ----------
  {
    id: 'hate-slop', kind: 'hate', label: 'Fans',
    from: { name: 'AntiClanker99', address: 'anticlanker99@mail.example' },
    subject: 'your game is slop',
    body: 'your game is slop and your agents are slop and your slop is slop. watching tomorrow tho',
    choices: [archive(), decoy('thanks for watching')],
  },
  {
    id: 'hate-swarm-count', kind: 'hate', label: 'Fans', minDay: 2,
    from: { name: 'Disappointed Viewer', address: 'disappointed@mail.example' },
    subject: 'I counted the word "swarm"',
    body: 'You said "swarm" 411 times in one stream. I am unsubscribing. I will be back at 12 PM.',
    choices: [archive()],
  },
  {
    id: 'hate-real-dev', kind: 'hate', label: 'Fans',
    from: { name: 'A Real Developer', address: 'realdev@mail.example' },
    subject: 'This is not programming',
    body: 'This is not programming. You have not written one line of code. (I have watched for nine hours.)',
    choices: [archive(), decoy('its called prompting buddy')],
  },

  // ---------- spam: harmless noise ----------
  {
    id: 'spam-summit', kind: 'spam', label: 'Platform',
    from: { name: 'AI Growth Summit', address: 'events@aigrowthsummit.example' },
    subject: 'Webinar: 10x your vibe',
    body: 'Learn to prompt from experts who learned it from your stream. Early bird $499.',
    choices: [archive()],
  },
  {
    id: 'spam-newsletter', kind: 'spam', label: 'Platform', minDay: 2,
    from: { name: 'Prompt Daily', address: 'news@promptdaily.example' },
    subject: 'Today in prompts: you',
    body: 'Every story in today\'s issue is about you. The unsubscribe link is at the bottom, somewhere.',
    choices: [archive()],
  },
  {
    id: 'spam-startup', kind: 'spam', label: 'Platform', minDay: 3,
    from: { name: 'VibeButton Inc.', address: 'founders@vibebutton.example' },
    subject: 'Can we name a button after you?',
    body: 'Our new button is called "Swarm It". It does what the old button did. Can we use your face on it?',
    choices: [archive()],
  },

  // ---------- scams: the wrong choice costs money ----------
  {
    id: 'scam-billion-tokens', kind: 'scam', label: 'Tokens',
    from: { name: 'Opus Rewards Center', address: 'rewards@0pus-tokens.example' },
    subject: 'You won 1,000,000,000 Opus tokens!!!',
    body: 'Congratulations! Click to claim. Enter your card so we can verify you are the real xQc. Offer ends in 4 '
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
    id: 'scam-roblox-verify', kind: 'scam', label: 'Platform', minTier: 1,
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
    id: 'scam-token-broker', kind: 'scam', label: 'Tokens', minDay: 2,
    from: { name: 'Discount Token Broker', address: 'bulk@tokenbroker.example' },
    subject: 'Tokens at 90% off (bulk only)',
    body: 'Wire $5,000 and get $50,000 of tokens, delivered in 3 to 5 business years. Many satisfied swarms.',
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
    id: 'scam-agents-stopped', kind: 'scam', label: 'Billing', minDay: 2,
    from: { name: 'Claude Billing Team', address: 'restart@claude-billing-help.example' },
    subject: 'Action needed: your agents have stopped',
    body: 'Your agents stopped because your card expired. Pay $990 at the link to restart them. Do not check your '
      + 'terminals.',
    tell: 'Your agents say so in the terminal. They never email for money.',
    choices: [
      archive(),
      {
        verb: 'click', label: 'Pay $990', decoy: true,
        does: 'Money -$990. The agents were working the whole time. The tell shows.',
        effects: [{ do: 'money', amount: -990 }],
      },
    ],
  },
  {
    id: 'scam-gpu', kind: 'scam', label: 'Platform',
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
    id: 'scam-swarm-removal', kind: 'scam', label: 'Billing', minDay: 3,
    from: { name: 'Swarm Removal Services', address: 'invoices@swarmremoval.example' },
    subject: 'Invoice #4471: overdue',
    body: 'For removing 46 agents from your premises after the layoffs. Pay $1,500 today to avoid a late fee.',
    tell: 'You never hired a swarm removal service. Nobody has.',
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

/** The inbox window's own words (design/look.md section 13; SPEC section 2 names the title and address). */
export const INBOX_TEXT = {
  windowTitle: 'Inbox',
  address: 'xqc@gmail.com',
  compose: 'Compose',
  folders: { inbox: 'Inbox', sponsors: 'Sponsors', deals: 'Deals', archive: 'Archive' },
  search: 'Search mail',
  empty: 'Inbox zero. Chat would be proud if chat read email.',
  pick: 'Pick an email. Up and Down move, Enter opens.',
  quoteBy: 'You wrote:',
  // look.md section 13 gives the card's title, "Free tokens for half a day".
  grantCard: {
    title: 'Free tokens for half a day',
    line: 'poteto and trq212 join the stream for 180 seconds.',
  },
  mashHint: 'Type to write the reply',
  sendHint: 'Send',
  onAirWarning: 'Chat can read this',
  toasts: {
    arrived: 'New email',
    sponsorOffer: 'Sponsor offer: {amount}', // look.md section 14
    payout: 'Payout: {amount}. Claim it.',
    lapsed: 'Missed: {subject}',
    scammed: 'Scammed: {amount}',
    dealDone: '{sponsor} paid {amount}',
    dealMissed: '{sponsor} pulled the deal',
  },
} as const

/** The ad read (stream.md sections 8 and 12): an accepted sponsor's line, talked through on stream. */
export const AD_TEXT = {
  button: 'Read the ad',
  sayIt: 'Talk it on stream: "{slogan}"',
  // A read that must smile: the tag says so before the click, and while you read it shows what the face reads now.
  smileTag: 'Read it smiling',
  smiling: 'Smiling',
  smileNow: 'Smile, then talk',
  grinNow: 'Press = to grin, then talk',
  due: 'Ad read due in {sec}',
  paid: 'Ad read: +{pays}',
  missed: '{sponsor} pulled the deal. Nothing from them for 2 days.',
  frowned: 'You stopped smiling. {sponsor} pays nothing.',
} as const

// ---------- the guests' visit (stream.md section 13, SPEC sections 7 and 10) ----------
// (user, 2026-12-14) "you then get a little 'poteto' and you know the OpenAI guy in the chat and you have to respond
// to them. But people are suddenly basically interested in vibe coding as long as they're around."
// (user, 2026-12-14) "Okay look up the actual OpenAI guy's name or his Twitter handle. Potato is good. It shouldn't
// just say 'the OpenAI guy.'" He is Thariq, trq212 in chat.

export type GuestId = 'poteto' | 'trq212'

export interface GuestDef {
  id: GuestId
  name: string // in chat and on the call tile
  hears: string[] // what speech recognition may hear for their name, lower case: say it to answer them
  color: string // their name in chat and their tile's ring
}

export const GUESTS: Record<GuestId, GuestDef> = {
  poteto: { id: 'poteto', name: 'poteto', hears: ['poteto', 'potato', 'lauren'], color: '#ffb347' },
  trq212: { id: 'trq212', name: 'trq212', hears: ['thariq', 'tariq', 'trq', 'tarik'], color: '#6fd3ff' },
}

/**
 * A guest's line. With `ask`, it opens a 20 s window to answer it (stream.md section 13): say their name or a keyword,
 * send a Say line to them, or pick one of three replies, of which `wrong` misreads the line. `setup` is xQc's line
 * just before it, shown so the guest's answer lands.
 */
export interface GuestLine {
  id: string
  guest: GuestId
  text: string
  setup?: string
  ask?: { keywords: string[]; replies: [string, string, string]; wrong: 0 | 1 | 2 }
}

/**
 * The call, in order. Every `text` is a line research/twitter.md shows that guest said to him on the call (each
 * cited, "as quoted" meaning a clipper's transcription), or a neutral greeting. Nothing comes from their posts.
 */
export const GUEST_LINES: readonly GuestLine[] = [
  {
    id: 'poteto-hi', guest: 'poteto', text: 'hi', // a neutral greeting
    ask: {
      keywords: ['hi', 'hey', 'hello', 'welcome', 'yo'],
      replies: ['yo poteto. welcome in', 'chat say hi to poteto', 'not now chat, the cars'],
      wrong: 2,
    },
  },
  {
    id: 'trq-hey', guest: 'trq212', text: 'hey', // a neutral greeting
    ask: {
      keywords: ['hi', 'hey', 'hello', 'welcome', 'yo', 'avengers'],
      replies: [
        // Adapted from "we can have the avengers of AI", xQc verbatim as quoted by @drahirt (twitter.md section 4).
        'chat. we have the avengers of AI',
        'who is this?',
        'welcome welcome. sit down',
      ],
      wrong: 1,
    },
  },
  {
    // Thariq on joining, verbatim as quoted by @dummerspast39 (twitter.md section 2, Thariq item 5).
    id: 'trq-therapist', guest: 'trq212', text: 'I want to be your therapist',
    ask: {
      keywords: ['therapist', 'therapy'],
      replies: ['chat i have a therapist now', 'the cars are on the island', 'i dont need therapy. i need tokens'],
      wrong: 1,
    },
  },
  {
    // Lauren, verbatim as quoted by @RezAIT00 (twitter.md section 2, item 6).
    id: 'poteto-fun-part', guest: 'poteto', text: 'what is the fun part of your game?',
    ask: {
      keywords: ['fun', 'part'],
      replies: [
        'fast mode. always fast mode',
        // xQc's answer on the call, verbatim as quoted by @RezAIT00 (twitter.md section 4).
        'i didn\'t think about that, i don\'t think it\'s fun right now',
        'the cars. the cars are the fun part. right?',
      ],
      wrong: 0,
    },
  },
  {
    // xQc: "Taibo gave me some tokens"; Thariq: "Tibo's my boss". Both verbatim as quoted by @dummerspast39
    // (twitter.md section 2, Thariq item 5).
    id: 'trq-boss', guest: 'trq212', text: 'Tibo\'s my boss', setup: 'Taibo gave me some tokens',
    ask: {
      keywords: ['boss', 'tibo', 'thank'],
      replies: ['hes your BOSS? chat. CHAT', 'no the gacha is not rigged', 'tell your boss i said thank you'],
      wrong: 1,
    },
  },
  {
    // Lauren, verbatim as quoted by @RezAIT00 and @dummerspast39 (twitter.md section 2, item 6).
    id: 'poteto-more-words', guest: 'poteto', text: 'learn more words.',
    ask: {
      keywords: ['words', 'learn', 'word'],
      replies: ['writing it down. MORE WORDS', 'okay. new word. ZERG', 'chat is fine, chat is not bored'],
      wrong: 2,
    },
  },
  {
    // Lauren, verbatim as quoted (twitter.md section 2, item 6), right after "learn more words."
    id: 'poteto-dictionary', guest: 'poteto', text: 'read a dictionary.',
    ask: {
      keywords: ['dictionary', 'read'],
      replies: [
        'a dictionary?!', // xQc on the call, verbatim as quoted by @RezAIT00 (twitter.md section 4)
        'gacha first, then code',
        'claude. read a dictionary. swarm it',
      ],
      wrong: 1,
    },
  },
  {
    // Thariq, verbatim as quoted by @drahirt without its first words "Can we have you -" (twitter.md section 2,
    // Thariq item 4).
    id: 'trq-testing', guest: 'trq212', text: 'We can get you in testing programs for new models',
    ask: {
      keywords: ['testing', 'models', 'programs', 'program'],
      replies: [
        'no the island is fine',
        'I would want that', // xQc's answer, verbatim as quoted by @drahirt (same item)
        'I\'m respectable with my NDAs, of course', // xQc, verbatim as quoted by @dummerspast39 (same item)
      ],
      wrong: 0,
    },
  },
  {
    // Thariq, verbatim as quoted by @dummerspast39 without its last words (twitter.md section 2, Thariq item 5).
    id: 'trq-fast', guest: 'trq212', text: 'oh, damn. it did it really fast, dude.',
    ask: {
      keywords: ['fast', 'damn', 'picture'],
      replies: [
        'wait, I think it is just a picture', // xQc's answer, verbatim as quoted by @dummerspast39 (same item)
        'FAST MODE. we are not brokies',
        'learn more words. yes. writing it down',
      ],
      wrong: 2,
    },
  },
]

/** As they hang up: her last advice before hanging up, verbatim as quoted by @dummerspast39, and a neutral bye. */
export const GUEST_GOODBYES: readonly GuestLine[] = [
  { id: 'poteto-bye', guest: 'poteto', text: 'is it fun? always ask yourself this question' },
  { id: 'trq-bye', guest: 'trq212', text: 'bye' },
]

/** The visit's alert in the frame, its toasts, and the buzz meter's words. */
export const VISIT_TEXT = {
  alertArrive: 'poteto and trq212 joined the call',
  alertLeave: 'Call ended',
  leftCall: 'left the call',
  onCall: 'on call',
  creditToast: 'Token credit +{amount}',
  missToast: 'You left {name} on read. The call gets shorter.',
  answer: 'Answer {name}',
  answerHow: 'Or say their name, or send the Say line to them',
  left: '{sec} left on the call',
  buzz: 'Buzz',
  // stream.md section 13: the brief shows buzz once it passes 25 with this line.
  buzzLine: 'Clips of your agents are going around',
  buzzWaitsForTier: 'They want to see a real game first',
} as const
