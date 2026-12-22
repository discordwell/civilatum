// (user, 2026-11-29) "so let's make the threats less of an unmistakeable thing. When I got fired it was a fucking
// surprise, so it gets to be a bit of a surprise for the player as well. They get a text message from their boss at
// every threshold, with the final one being a notification that they've been put on a performance improvement plan."
// Your boss texting your personal phone as job security falls through each rung (sim job/boss.ts): one line, a dozen
// words at most, deadpan. The last rung is the performance improvement plan.
import type { BossTextKind, HrTextKind } from '../sim/types'
import type { BossLinesDef } from './types'

/**
 * Your boss, whom the bureau's mail already names (content/work.ts), on her own phone this time. (user, 2026-12-22) "the
 * player is more just like a bureaucrat ... Office Space, rather than, say, Succession": she has a boss, who has a boss.
 */
export const BOSS = { name: 'Harriet Tolliver', title: 'Associate Deputy Director', initials: 'HT' }

/** Your phone reminding you of a meeting (sim work/meetings.ts). */
export const CALENDAR = { name: 'Calendar', title: 'Your phone', initials: 'Cal' }

export const BOSS_TEXTS: Record<Exclude<BossTextKind, HrTextKind | 'calendar'>, BossLinesDef> = {
  // A letter from Congress (sim work/letter.ts): the one text that is not about you slipping. {by} is when.
  letter: {
    first: [
      'Congress wrote to the top. It has reached you. Answer it {by}.',
      "There's a letter from Congress in your inbox. I'd answer it {by}.",
      'A letter from Congress just landed on you. Reply {by}. Do reply.',
    ],
    again: [
      'Another letter from Congress. You know the drill. Answer it {by}.',
      'Congress again. Same inbox. They want it {by}.',
    ],
  },
  letterLate: {
    first: [
      'Congress called about the letter. They asked for you by title.',
      'The letter is late. It gets later every hour, I checked.',
      'My boss asked about the letter. So did theirs. Please answer it.',
    ],
    again: [
      'The letter. Still. Answer it before I have to know what is in it.',
      'Congress is holding. They like the music. Answer the letter.',
    ],
  },
  noticed: {
    first: [
      'Quick check-in. IT says your laptop has been idle since breakfast.',
      'Saw your status. Bold choice.',
      'Noticed some things today. Probably nothing. Writing them down anyway.',
      'Friendly reminder: the work laptop counts as work.',
      'My boss asked which CIO you are. I said ours, tentatively.',
    ],
    again: [
      'Remember the plan? The plan remembers you.',
      'Seeing old patterns. HR kept your folder warm.',
      'Noticing things again. My notes app has a section now.',
    ],
  },
  concerned: {
    first: [
      "Let's find fifteen minutes. Not today. Soon. Ominously soon.",
      "HR asked how you're doing. I said 'great question.'",
      'Your name came up in a meeting. Not the good meeting.',
      'Added a recurring 1:1 to your calendar. No agenda. On purpose.',
    ],
    again: [
      'This is starting to feel familiar. I hate familiar.',
      'HR asked if we should bookmark the plan template. Should we?',
    ],
  },
  talk: {
    first: [
      'We need to talk. HR will also be talking.',
      "I've started a document about you. It has a table of contents.",
      'Please stop by tomorrow. Bring your badge, while it works.',
      "Legal asked if you have a personal email. Unrelated, I'm sure.",
      "Don't worry about the meeting I just scheduled. Worry about the attendees.",
    ],
    again: [
      'Same document as last time. I added a chapter.',
      "We're back to talking, aren't we. HR brought snacks last time.",
    ],
  },
  // (user, 2026-12-22) "It's a video conference and you have to call in": every one of these says where HR is.
  pip: {
    first: [
      "You're on a performance improvement plan. HR is waiting on Conferral. Call in.",
      "I've put you on a performance improvement plan. HR is on Conferral. Go call in.",
      'Improvement plan. Not my idea. Not not my idea. HR is on Conferral, call in.',
      'HR is on Conferral about your performance improvement plan. She has slides. Call in.',
    ],
    again: [
      'Performance improvement plan, round two. HR is back on Conferral. Call in.',
      'Back on a performance improvement plan. HR kept the link. Call in on Conferral.',
    ],
    // (user, 2026-12-22) "If somehow you get on a third one, they just fire you."
    third: [
      'Patrice is on Conferral for you. She says it will be quick. Call in.',
      'HR wants a quick chat on Conferral. No slides this time. Call in.',
    ],
  },
  offPip: {
    first: [
      "You're off the performance improvement plan. Don't make me reopen it.",
      "Performance improvement plan closed. You've been upgraded to 'monitored.'",
      'Off the performance improvement plan. HR had already made a binder.',
    ],
    again: [
      'Off the plan again. HR is printing you a punch card.',
      "Plan closed, again. Let's not make this a quarterly tradition.",
    ],
  },
}
