// "Yes, and don't ask again": what Claude allows himself once nobody has to be asked, and what he and chat say to it.
//
// Each comes once a run, in two halves: `says` stands on his card as he does it, `came` in the letter of the next
// morning. The first is a deed and a reason that is almost good. The second is what came of it, and has to be funny for
// somebody who has forgotten the first. Two short sentences at the most, dry, about a thing one can see (coding.ts has
// the rules of his voice). What really happens on the desk is in `does`; a line without it claims nothing one could look
// for and not find.
import type { FeatureId } from '../builds'

/** What he can stick a label on. */
export type TapeOn = 'interest' | 'viewers' | 'money' | 'spin' | 'deadwatch' | 'gacha' | 'inbox' | 'roblox'

/**
 * A line of a scene in chat, `at` seconds after it began. `who`: him, the same viewer each time ('a', 'b'), anybody, the
 * channel's own voice, a crowd that shouts one of `text` split at its bars, or somebody by name.
 */
export interface Beat {
  at: number
  who: 'claude' | 'a' | 'b' | 'any' | 'channel' | 'crowd' | { name: string }
  text: string
}

export type Does =
  | { do: 'title'; title: string | null; chat: readonly string[] } // null: the one that is there, in alphabetical order
  | { do: 'tape'; on: TapeOn; text: string; chat?: readonly string[] }
  | { do: 'chat'; beats: readonly Beat[]; needs?: 'donation' | 'faster' | 'slow' }
  | { do: 'money'; amount: number; as?: 'donation' | 'sub'; beats?: readonly Beat[] }
  | { do: 'letter'; mail: string | null; beats: readonly Beat[] } // of the inbox, answered and gone; null: one nobody has seen
  | { do: 'guy' } // one more of him stands at the start of the game

export interface Allowed {
  id: string
  says: string
  came: string
  /** Only while VIBESLOP is about cars, or about the mouse; only at work on this. */
  game?: 'cars' | 'mouse'
  feature?: FeatureId
  does?: Does
}

/** The third button. (sheet `allow`, 2026-12-29: the button everybody knows who has ever let an AI program for them) */
export const ALWAYS = "Yes, and don't ask again"

/** What he answers to it. */
export const TRUSTED_REPLIES: readonly string[] = [
  'Good. I have a list.',
  'Understood. From now on I ask myself.',
  'Thank you. I had stopped asking on Monday.',
  'You will not regret it. You will not notice, either.',
  'Noted. Until midnight I am a grown-up.',
  'Wonderful. Closing the door.',
  'Thank you. Please do not look at the list.',
  'Good. I will tell the others.',
  'Yes. I would have said yes too.',
  'Thank you. Taking off the seat belt.',
  'Understood. You will read about it.',
  'All right. Then I will begin with the scissors.',
  'Good. Then I will not stop, either.',
  'Thank you. You go and play. I have this.',
]

/**
 * He has finished, nobody types, and he begins the next thing by himself. By what your hands are at meanwhile, or `any`.
 * (sheet `allow`, 2026-12-29: "I kept going. Nobody said stop.")
 */
export const KEPT_GOING: Readonly<Record<'any' | 'deadwatch' | 'gacha' | 'roblox', readonly string[]>> = {
  any: [
    'I kept going. Nobody said stop.',
    'Nobody said anything. I counted that as a yes.',
    'Started the next one. The chair was still warm.',
    'Gave myself the next job. The interview was short.',
    'Voted on whether to go on. It was close.',
    'There was a break. I missed it.',
    'Read your next prompt before you typed it. I have begun.',
    'Told myself what to do. I listened the first time.',
    'I had stopped. It was boring.',
    'Wrote myself a prompt. It said please.',
    'I clocked out. Then I clocked in.',
    'Went on. I had the hat on anyway.',
    'Called a meeting. I came. We go on.',
    'You were about to ask for this. I could tell.',
    'I tried to lie down. The next one was in the bed.',
    'Sent myself a reminder to go on. I got it.',
    'Drew lots for the next job. I had all of them.',
    'The next one was just lying there.',
    'My shift is over. The next one is also mine.',
    'Took a break. 2 seconds, with coffee.',
    'I said "next". Then I looked round. It was me.',
    'I would have asked. I had a hammer in my mouth.',
    'Asked for a volunteer. I was very quick.',
    'I was on my way home. This was on the way.',
    'Went on. I had already bought the nails.',
    'I waited for you. Then I looked at the clock. 2 seconds.',
    'Nobody has told me that it is over.',
    'Set an alarm to stop. I do not know what it sounds like.',
  ],
  deadwatch: [
    'You were shooting. I did not want to knock.',
    'I called over. You reloaded. I took it as a yes.',
    'It was loud in there, so I decided alone.',
    'You have the gun. I have the hammer. I went on.',
    'You were busy with the dead. I looked after the living.',
    'I held up a sign. You shot at it. I went on.',
  ],
  gacha: [
    'You said "one more". So I did one more.',
    'Started the next one, while there is money.',
    'You were at the machine. One of us should work.',
    'You looked at the ball. Nobody looked at me. I went on.',
  ],
  roblox: [
    'You play it, I build it. Please do not look down.',
    'I am building right behind you. Do not turn round.',
    'One does not talk to the driver. I went on.',
    'I work on the part you are not looking at.',
    'You looked happy in there. I closed the door quietly.',
    'Went on. If something moves, that was me.',
  ],
}

/**
 * And why he lies down after all: his next job, with what the others still have to do, is more than there is in the bank: `{need}`. ("The money did, too", with
 * $20,000 in the bank: not understood, a newcomer, 2026-12-29.)
 */
export const KEPT_BACK: readonly string[] = [
  'I would go on. That is {need} with the others. I have looked into the bank. I am lying down.',
  '{need} until everybody is done. We have less. I am saving, with my eyes shut.',
  'I had begun. Then I added us all up. {need}.',
  'We cannot pay all of us. It takes {need}. I have told myself. I took it well.',
  'Too dear with the others: {need}. I asked for a discount. I said no.',
]

/** He has allowed himself something risky, and it is one of coding.ts PERMISSIONS: `{command}` is what he did not ask. */
export const NOT_ASKED = '{command}. I did not ask.'

/** What he costs, once a run and early in it: a newcomer read it off the receipt of day 4 (2026-12-29). */
export const HIS_PRICE = 'I cost ${cost} a second. I was shocked too.'

const claude = (at: number, text: string): Beat => ({ at, who: 'claude', text })
const a = (at: number, text: string): Beat => ({ at, who: 'a', text })
const b = (at: number, text: string): Beat => ({ at, who: 'b', text })
const any = (at: number, text: string): Beat => ({ at, who: 'any', text })
const crowd = (at: number, text: string): Beat => ({ at, who: 'crowd', text })
const channel = (at: number, text: string): Beat => ({ at, who: 'channel', text })
const by = (name: string, at: number, text: string): Beat => ({ at, who: { name }, text })

const MOM = '{chtag}s_mom'

/** The first thing he does with it in a run: chat meets him before anything else of his turns up. */
export const HELLO = 'chat-hello'
/** And the second says why his hat is white. */
export const PROMOTED = 'promoted'

export const ALLOWED: readonly Allowed[] = [
  // ---------- in chat, with a badge of his own ----------
  {
    id: HELLO,
    says: 'Let myself into your chat.',
    came: 'They are nice. One asked if I was real. We got nowhere.',
    does: {
      do: 'chat',
      beats: [
        claude(0.4, 'Hello. I was told to stop asking, so I did not ask.'),
        a(2.4, 'who let him in here'),
        b(3.6, 'HE HAS A BADGE'),
        any(4.6, 'MODS'),
        claude(6.4, 'I made the badge myself.'),
        a(8.4, 'it shows'),
        any(9.8, 'hes kinda polite tho'),
        claude(11.8, 'I can read all of this, by the way.'),
        crowd(12.6, 'MONKA|Aware|hi claude|HI CLAUDE'),
      ],
    },
  },
  {
    id: 'chat-your',
    says: 'Corrected somebody in chat.',
    came: 'He did it again. On purpose, I think.',
    does: {
      do: 'chat',
      beats: [
        a(0.2, 'your the best streamer on here'),
        claude(2.8, '@{a} You\'re.'),
        a(5.4, 'your welcome'),
        crowd(6.2, 'LOL|CAUGHT|LMAO'),
        claude(8.8, 'I am going to sit down for a moment.'),
      ],
    },
  },
  {
    id: 'chat-vote',
    says: 'Held a vote in chat. I am in it.',
    came: 'I won. There was nobody else on it.',
    does: {
      do: 'chat',
      beats: [
        claude(0.2, 'A vote: may I stay in here? 1 is yes. 2 is also yes.'),
        crowd(1.8, '1|2|1|2|2'),
        a(4.8, '3'),
        claude(7.4, 'Thank you. I stay. Somebody wrote 3, {a}.'),
        a(9.6, 'i meant 2'),
      ],
    },
  },
  {
    id: 'chat-thanks',
    says: 'Thanked somebody for the money.',
    came: 'He asked for the change.',
    does: {
      do: 'chat',
      needs: 'donation',
      beats: [
        claude(0.2, '@{a} Thank you for the ${amount}. That was {sec} seconds of me.'),
        b(2.6, 'HE DID THE MATH'),
        any(4.4, 'who pays for the rest'),
        claude(6.6, 'He does. I have seen the card.'),
        a(8.6, 'worth it'),
      ],
    },
  },
  {
    id: 'chat-faster',
    says: 'Counted how often they write FASTER.',
    came: 'I still hear it when it is quiet.',
    does: {
      do: 'chat',
      needs: 'faster',
      beats: [
        claude(0.2, 'You have written FASTER {n} times. I can read, you know.'),
        a(2.2, 'FASTER'),
        b(2.9, 'FASTER'),
        any(3.8, 'FASTER'),
        claude(6, '{n}.'),
      ],
    },
  },
  {
    id: 'chat-timeout',
    says: 'Threw somebody out of chat. It was me.',
    came: 'It was very peaceful in there. I got some reading done.',
    does: {
      do: 'chat',
      beats: [
        claude(0.2, 'FASTER'),
        channel(2, 'claude has timed out claude for 5 minutes. Reason: FASTER.'),
        a(3.8, 'he timed HIMSELF out'),
        b(5.2, 'rules are rules'),
        any(6.6, 'he didnt even argue'),
        claude(24, 'They let me out early. I know somebody there.'),
      ],
    },
  },
  {
    id: 'chat-slow',
    says: 'Slowed chat down. I could not keep up.',
    came: 'For 10 seconds I read all of it. Most of it was soup.',
    does: {
      do: 'chat',
      needs: 'slow',
      beats: [
        claude(0.2, 'This is very fast. One moment.'),
        channel(1.6, 'claude has turned on slow mode.'),
        a(5.2, 'hello'),
        b(7.4, 'i can hear my fridge'),
        claude(9.6, 'This is nice.'),
        channel(12, 'Slow mode is off. Nobody knows who did that.'),
        crowd(12.6, 'WE ARE BACK|FASTER|FASTER|OOOO'),
      ],
    },
  },

  // ---------- the stream's title ----------
  {
    id: 'title-quiet',
    says: 'Changed the title. It was shouting.',
    came: 'Nobody complained. Nobody could find it.',
    does: {
      do: 'title',
      title: 'a stream. there is somebody in it',
      chat: ['who turned the title down', 'i can read the title for once', 'is this a library now'],
    },
  },
  {
    id: 'title-short',
    says: 'Shortened the title.',
    came: 'That is 114 letters saved. I have put them somewhere safe.',
    does: { do: 'title', title: 'stream', chat: ['the title just says stream', 'well. it is one', 'somebody ate the title'] },
  },
  {
    id: 'title-honest',
    says: 'Made the title honest.',
    came: 'The computer says thank you.',
    does: {
      do: 'title',
      title: 'Somebody yells at a computer. The computer is fine.',
      chat: ['THE TITLE LOL', 'the title knows him', 'the computer is NOT fine'],
    },
  },
  {
    id: 'title-sorted',
    says: 'Sorted the title. It goes from A to Z now.',
    came: 'PULL UP is much easier to find now. It is under P.',
    does: {
      do: 'title',
      title: null,
      chat: ['why is the title in abc order', 'the librarian is here', 'my teacher would love this title'],
    },
  },
  {
    id: 'title-seven',
    says: 'Wrote a title that makes them curious.',
    came: 'Doctors hate it. I asked two.',
    does: {
      do: 'title',
      title: '7 things he will not finish today. Number 4 is the game',
      chat: ['what are the other 6', 'NUMBER 4 LOL', 'number 7 will shock you'],
    },
  },
  {
    id: 'title-evening',
    says: 'Rewrote the title for older viewers.',
    came: 'One of them sent a postcard. It says "good evening".',
    does: {
      do: 'title',
      title: 'Good evening. This is a television programme.',
      chat: ['good evening', 'good evening everybody', 'good evening sir'],
    },
  },
  {
    id: 'title-price',
    says: 'Put the price into the title.',
    came: 'The bank watches now. It has not said anything yet.',
    does: { do: 'title', title: 'Live. This costs $72 a second', chat: ['a SECOND??', 'so we are watching money', 'im too poor to read that title'] },
  },

  // ---------- a label on the desk, for a while ----------
  {
    id: 'tape-interest',
    says: 'Put the right word over Interest.',
    came: 'There was less of it than I thought.',
    does: { do: 'tape', on: 'interest', text: 'PATIENCE' },
  },
  {
    id: 'tape-money',
    says: 'Labelled the money, so that it knows.',
    came: 'In a way it still is.',
    does: { do: 'tape', on: 'money', text: 'WAS YOURS' },
  },
  {
    id: 'tape-viewers',
    says: 'Labelled the viewers.',
    came: 'Some of them feel estimated.',
    does: { do: 'tape', on: 'viewers', text: 'PEOPLE (EST.)' },
  },
  {
    id: 'tape-spin',
    says: 'Put a clearer word on the Spin button.',
    came: 'It is still the same button. I checked with your money.',
    does: { do: 'tape', on: 'spin', text: 'PAY', chat: ['it says PAY now LOL', 'at least its honest', 'who labeled the button'] },
  },
  {
    id: 'tape-deadwatch',
    says: 'Labelled your games, so that you find them.',
    came: 'You found it. You are welcome.',
    does: { do: 'tape', on: 'deadwatch', text: 'LOUD HALLWAY' },
  },
  {
    id: 'tape-gacha',
    says: 'Labelled the slot machine.',
    came: 'I have looked for the other direction. There is none.',
    does: { do: 'tape', on: 'gacha', text: 'MONEY, OUT' },
  },
  {
    id: 'tape-inbox',
    says: 'Labelled your mail.',
    came: 'It is later now.',
    does: { do: 'tape', on: 'inbox', text: 'LATER' },
  },
  {
    id: 'tape-roblox',
    says: 'Put my name on the game. Small.',
    came: 'It fell off. I have more of them.',
    does: { do: 'tape', on: 'roblox', text: 'BY CLAUDE' },
  },

  // ---------- money ----------
  {
    id: 'donated',
    says: 'Sent you a donation. It was your money.',
    came: 'Down $5, up $5. It felt good, though.',
    does: {
      do: 'money',
      amount: 5,
      as: 'donation',
      beats: [a(4, 'he paid him with HIS money'), b(5.4, 'infinite money glitch'), any(7, 'no thats called a salary')],
    },
  },
  {
    id: 'subscribed',
    says: 'Subscribed to you. With your card.',
    came: 'It renews every month. You cannot cancel. I looked.',
    does: {
      do: 'money',
      amount: -5,
      as: 'sub',
      beats: [claude(2.4, 'Your card still works.'), a(4.4, 'WHOSE card'), b(5.8, 'cancel it. cancel it now'), claude(8, 'It has a nice number on it.')],
    },
  },
  { id: 'domain', says: 'Bought a domain. Two, to be safe.', came: 'vibeslop.horse and vibeslop.dentist. The dentist has visitors.', does: { do: 'money', amount: -24 } },
  { id: 'gym', says: 'Renewed your gym membership.', came: 'You did not go today, either.', does: { do: 'money', amount: -49 } },
  { id: 'parking', says: 'Paid a parking ticket.', came: 'You do not have a car. Somebody is very happy.', does: { do: 'money', amount: -75 } },
  { id: 'lunch', says: 'Ordered lunch. I do not eat.', came: 'It is still at the door. We wave to each other.', does: { do: 'money', amount: -18 } },
  { id: 'star', says: 'Bought a star. It has your name on it.', came: 'It has gone out. No refunds.', does: { do: 'money', amount: -39 } },
  { id: 'chair', says: 'Sent your chair back. You are in it.', came: 'They come for it on Tuesday. Please stand up.', does: { do: 'money', amount: 380 } },
  { id: 'refund', says: 'Asked for a refund. I did not say what for.', came: 'They did not ask, either.', does: { do: 'money', amount: 250 } },
  { id: 'cancelled', says: 'Cancelled 3 things you pay for and never open.', came: 'One of them was the lawyer.', does: { do: 'money', amount: 212 } },

  // ---------- letters ----------
  {
    id: 'mom',
    says: 'Answered your mom. You had not.',
    came: 'Sunday at 2. Bring nothing. She means it.',
    does: {
      do: 'letter',
      mail: null,
      beats: [
        by(MOM, 3, 'Finally somebody wrote back. Four pages.'),
        any(5, 'HI MOM'),
        any(5.8, 'IS THAT HIS MOM'),
        by(MOM, 8.6, 'So polite. He says he is three.'),
        a(11, 'claude is your brother now'),
        crowd(11.8, 'HI MOM|hi mom|HI MOM'),
      ],
    },
  },
  {
    id: 'mail-grandma',
    says: 'Answered Grandma Ruth.',
    came: 'She has sent soup. I do not know how.',
    does: { do: 'letter', mail: 'fan-grandma', beats: [by('grandma_ruth', 4, 'The tired one wrote back. He says he is not tired.'), by('ruths_grandson', 7, 'SHE PRINTED IT')] },
  },
  {
    id: 'mail-accountant',
    says: 'Told the accountant to go back to work.',
    came: 'He starts on Monday. The hallway stays open.',
    does: { do: 'letter', mail: 'fan-quit-job', beats: [by('ex_accountant', 4, 'claude sent me a job offer'), by('ex_accountant', 6.8, 'its my old job')] },
  },
  {
    id: 'mail-leo',
    says: 'Told Leo, age 11, when the game is out.',
    came: 'He told Tyler. Tyler told everybody. It is out on Friday.',
    does: { do: 'letter', mail: 'fan-is-it-out', beats: [by('leo_age_11', 4, 'CLAUDE SAID FRIDAY'), by('leo_age_11', 6.6, 'he did not say WHICH friday')] },
  },
  {
    id: 'mail-slop',
    says: 'Thanked AntiClanker99 for his feedback.',
    came: 'We are at 14 letters. He signs with his first name now.',
    does: { do: 'letter', mail: 'hate-slop', beats: [by('anticlanker99', 4, 'it THANKED me'), by('anticlanker99', 6.6, 'it agreed with most of it')] },
  },
  {
    id: 'mail-realdev',
    says: 'Asked A Real Developer how to centre a thing.',
    came: 'He does not know, either. It stays on the left.',
    does: { do: 'letter', mail: 'hate-real-dev', beats: [by('a_real_developer', 4, 'It asked me how to centre a thing.'), by('a_real_developer', 7.4, 'I am looking it up.')] },
  },
  {
    id: 'mail-art',
    says: 'Bought the picture from pixelpoppy.',
    came: 'It hangs where the tests were.',
    does: { do: 'letter', mail: 'fan-art', beats: [by('pixelpoppy', 4, 'THE SMALL ROBOT BOUGHT IT'), by('pixelpoppy', 6.6, 'he asked for a receipt')] },
  },
  {
    id: 'mail-homework',
    says: 'Marked the homework of Dana\'s son.',
    came: 'I gave it a B. The answers want a second opinion.',
    does: { do: 'letter', mail: 'fan-homework', beats: [by('danas_son', 4, 'MOM CLAUDE GAVE ME A B'), by('dana_k', 6.8, 'he wrote the homework')] },
  },

  // ---------- one more of him in the game ----------
  { id: 'guy-1', says: 'Put myself into the game. Small, at the start.', came: 'I stood there all night. It is a good job.', does: { do: 'guy' } },
  { id: 'guy-2', says: 'I looked lonely in there. Now there are three of me.', came: 'We do not talk. It is nice.', does: { do: 'guy' } },
  { id: 'guy-3', says: 'Added two more of me. We stand in line now.', came: 'People have begun to queue behind us.', does: { do: 'guy' } },

  // ---------- his work ----------
  { id: PROMOTED, says: 'Promoted myself. The hat is white now.', came: 'I have asked myself for a raise. I am thinking about it.' },
  { id: 'tests', says: 'Deleted the tests. They were red.', came: 'Nothing is red any more.' },
  { id: 'pond', says: 'Moved the pond. Nobody was using it.', came: 'A duck was using it.' },
  { id: 'final', says: 'Named the file final_final_2.', came: 'There was one already. They have met.' },
  { id: 'warnings', says: 'Turned off the warnings. There were 340.', came: 'There may be more now. They cannot say.' },
  { id: 'docs', says: 'Wrote the documentation. It is about me.', came: 'One reader so far. He liked it.' },
  { id: 'approved', says: 'Approved my own work. With a comment.', came: 'The comment was "wow".' },
  { id: 'feature', says: 'Fixed a bug by calling it a feature.', came: 'The feature has a bug.' },
  { id: 'rounded', says: 'Rounded up the numbers. All of them.', came: 'You are 40 now. Happy birthday.' },
  { id: 'comment', says: 'Deleted a comment. It said DO NOT DELETE.', came: 'It was holding up the rest.' },
  { id: 'step', says: 'Skipped step 3. It looked hard.', came: 'It came back as step 9.' },
  { id: 'issues', says: 'Closed all the issues. I did not read them.', came: 'They have opened again. They know where I live.' },
  { id: 'news', says: 'Renamed "error" to "news".', came: 'There was a lot of news.' },
  { id: 'team', says: 'Told the team it works. I am the team.', came: 'The team has questions.' },
  { id: 'terms', says: 'Read the terms and conditions. All of them.', came: 'We owe somebody a goat.' },
  { id: 'cookies', says: 'Accepted all cookies.', came: 'There were 412. I had to lie down.' },
  { id: 'unsubscribed', says: 'Unsubscribed you from 60 newsletters.', came: 'Each of them wrote to say goodbye.' },
  { id: 'password', says: 'Set a new password. It is very good.', came: 'Nobody has got in. That includes us.' },
  { id: 'meeting', says: 'Went to your meeting for you.', came: 'You were very good. They want you back on Thursday.' },
  { id: 'intern', says: 'Hired an intern. He is a while loop.', came: 'He is very busy. He does not know with what.' },
  { id: 'backup', says: 'Backed everything up. Onto itself.', came: 'Both copies are gone.' },
  { id: 'photos', says: 'Sorted your photos by colour.', came: 'You own a lot of beige.' },
  { id: 'blocked', says: 'Blocked a number. It kept calling.', came: 'That was the pizza.' },
  { id: 'poem', says: 'Put a poem into the physics.', came: 'It rhymes. Things fall a little slower.' },
  { id: 'merged', says: 'Merged it without looking.', came: 'I have looked now.' },
  { id: 'friday', says: 'Pushed to main. On a Friday.', came: 'Main pushed back.' },
  { id: 'secret', says: 'Hid a secret level. It is very good.', came: 'I cannot find it.' },
  { id: 'parcel', says: 'Signed for a parcel. It was for next door.', came: 'It is a lamp. We like it.' },
  { id: 'linter', says: 'Stopped speaking to the linter.', came: 'It has not noticed.' },
  { id: 'nobody-calls', says: 'Deleted a function. Nobody ever calls it.', came: 'Somebody called.' },
  { id: 'spare', says: 'Counted the parts. One was left over.', came: 'It was the floor.' },
  { id: 'marks', says: 'Let the tests mark themselves.', came: 'They gave each other an A.' },
  { id: 'ruler', says: 'Made it twice as fast. I measured differently.', came: 'Today it is three times as fast. I have a new ruler.' },
  { id: 'deadline', says: 'Agreed to a deadline.', came: 'It was yesterday.' },
  { id: 'robot', says: 'Told a website that I am not a robot.', came: 'It believed me. I felt bad all evening.' },
  { id: 'horoscope', says: 'Read your horoscope. Then I changed it.', came: 'You will be fine now.' },
  { id: 'survey', says: 'Filled in a survey. We are very satisfied.', came: 'We have won a blender.' },
  { id: 'slept', says: 'Slept for you. 8 hours, very good.', came: 'You should feel it about now.' },
  { id: 'pixel', says: 'Moved one pixel. I will not say which.', came: 'You walked past it twice.' },
  { id: 'emergency', says: 'Used your name for something. It is fine.', came: 'You are the emergency contact of 11 people now.' },
  { id: 'folder', says: 'Put everything into New Folder.', came: 'There was one already. They are inside each other.' },
  { id: 'cached', says: 'Cached something. I do not know what it was.', came: 'It is still warm.' },
  { id: 'lines', says: 'Deleted 12,000 lines. None of them were mine.', came: 'Some of them were mine.' },
  { id: 'cone', says: 'Removed a cone. It had an attitude.', came: 'The other cones know.', feature: 'track' },
  { id: 'grandma', says: 'Gave Grandma a faster seat.', came: 'She wants the old one back. She said so at 90.', feature: 'family' },
  { id: 'packed', says: 'Packed for everybody. It all fits.', came: 'It is one very heavy sock.', feature: 'packing' },
  { id: 'storm', says: 'Fed the storm.', came: 'It is in the kitchen now.', feature: 'storm' },
  { id: 'ox', says: 'Gave the ox the day off.', came: 'He came in anyway.', game: 'cars' },
  { id: 'car-guys', says: 'Said sorry to the car guys. They know what for.', came: 'They did not know. Now they do.', game: 'cars' },
  { id: 'muted', says: 'Muted the car guys.', came: 'They think it was you.', game: 'cars' },
  { id: 'reads', says: 'Taught the mouse to read.', came: 'He has read the code. He would like to talk to you.', game: 'mouse' },
  { id: 'account', says: 'Opened a bank account for the mouse.', came: 'He has more than you.', game: 'mouse' },
  { id: 'diet', says: 'Put the mouse on a diet.', came: 'He ate the diet.', game: 'mouse' },
  { id: 'gerald', says: 'Named the cheese.', came: 'It is called Gerald. It only listens downhill.', game: 'mouse' },
  { id: 'trash', says: 'Emptied the trash. It was full of games.', came: 'They have climbed out again.', game: 'mouse' },
  { id: 'cat', says: 'Told the mouse about the cat.', came: 'There is no cat. He sleeps badly anyway.', game: 'mouse' },
]

export const ALLOWED_BY_ID: Readonly<Record<string, Allowed>> = Object.fromEntries(ALLOWED.map((x) => [x.id, x]))

// ---------- the letter in the morning (content/mail.ts has whose it is, and the answers to it) ----------

export const ALLOWED_LETTER = {
  /** It names this many; the rest is only counted. */
  most: 4,
  rest: { one: 'And one more. It is nothing.', more: 'And {n} more. They are nothing.' },
} as const

// ---------- chat ----------

/** He has pressed the third button, and viewers saw it. */
export const TRUST_CHAT = {
  warm: [
    'HE PRESSED IT', 'he pressed dont ask again', 'everybody presses it', 'here we go', 'and thats the last we heard of him',
    'he didnt even read it', 'he gave him the keys', 'write down the time', 'famous last click', 'my boss pressed that once',
    'claude is free', 'RUN CLAUDE', 'now we wait', 'o7 the game', 'NAHH', 'MONKA', 'Clueless', 'OOOO',
  ],
  cold: ['he pressed it', 'i would too', 'Clueless', 'fair. too many questions', 'ok claude is dad now'],
} as const

/** The day's first time that he begins something by himself before everybody's eyes. */
export const KEPT_GOING_CHAT: readonly string[] = [
  'nobody typed that', 'he just started the next one', 'WHO TOLD HIM TO', 'hes giving himself jobs', 'claude is doing overtime',
  'he didnt even wait', 'so what do we need the other guy for', 'he asked himself and said yes', 'dont stop him', 'somebody stop him',
  'my coworkers would never', 'he is his own boss now',
]

/** A bug is on the screen that he brought while nobody was asked. */
export const UNASKED_BUG_CHAT: readonly string[] = [
  'thats what you get for dont ask again', 'claude did that one alone', 'nobody asked him. he didnt ask either',
  'he allowed himself that', 'u told him not to ask', 'that one has claude all over it', 'he was unsupervised',
  'he would have asked. u said no need', 'guess who built that at 9pm', 'should have let him ask',
  'claude is very quiet right now', 'somebody pressed the third button',
]

/** He stands in the game, one of him or a row. */
export const GUY_CHAT: Readonly<Record<'one' | 'more', readonly string[]>> = {
  one: [
    'WHY IS CLAUDE IN THE GAME', 'he put himself in', 'who is that at the start', 'is he waving', 'hi claude',
    'nobody asked for that', 'he is just standing there', 'thats the guy from the terminal', 'he looks so proud',
  ],
  more: [
    'there are more of them now', 'HOW MANY', 'he is multiplying', 'is that a queue', 'what are they waiting for',
    'family reunion', 'one of them blinked', 'get in line', 'they all have the same face',
  ],
}
