// What HR and your boss say on a call: the improvement plan's video conference, and your boss ringing your phone.
// (user, 2026-12-22) "This is a question of: how do you translate gameplay mechanics into something that sounds like it
// could actually come out of an HR person's mouth, where it has to be instructive without saying, 'Ah, use this
// interface'?" So every line about a cause says a true rule of the game in in-game time and in points, as the person
// would: "gone fifty minutes", never "25 seconds"; "come back and do one thing", never a key or a window. The numbers
// come in as facts (ui/call/script.ts), so a changed rule changes what she says.
// Two sentences a line, about thirty words at most.
import type { GoalKind, JobCause } from '../sim/types'

/** HR's side of the call: the HR partner the bureau's chat already names (content/work.ts). */
export const HR = { name: 'Patrice Ommundsen', first: 'Patrice', title: 'HR Business Partner', initials: 'PO' }

/** What the calendar calls it. */
export const HR_MEETING = 'Performance discussion (mandatory)'

/** What a line can quote. */
export interface CauseFacts {
  points: number // job security this cause took
  count: number // how many things took it (away: in-game minutes)
  graceMin: number // in-game minutes off the work laptop before you show as Away
  hourOfAway: number // good replies an hour of Away undoes
  warningMin: number // in-game minutes from a system's warning to its fall
  mailMin: readonly [least: number, most: number] // in-game minutes an email waits, the urgent to the routine
}
type Say = (f: CauseFacts) => string

// ---------- numbers as people say them ----------

const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
/** 38 as "thirty-eight"; digits past 99. */
export function spoken(n: number): string {
  const r = Math.max(0, Math.round(n))
  if (r < 20) return ONES[r]!
  if (r > 99) return String(r)
  return r % 10 === 0 ? TENS[r / 10]! : `${TENS[Math.floor(r / 10)]}-${ONES[r % 10]}`
}
/** In-game minutes as people say them: "fifty minutes", "an hour", "two and a half hours". */
export function spokenSpan(min: number): string {
  if (min < 55) return `${spoken(Math.max(5, Math.round(min / 5) * 5))} minutes`
  const halves = Math.round(min / 30)
  if (halves <= 2) return 'an hour'
  if (halves === 3) return 'an hour and a half'
  const h = spoken(Math.floor(halves / 2))
  return halves % 2 ? `${h} and a half hours` : `${h} hours`
}
export const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
const N = (n: number): string => cap(spoken(n))
const many = (n: number, one: string, more: string): string => (Math.round(n) === 1 ? one : more)

// ---------- the causes ----------

export interface CauseWords {
  label: string // on the slide HR shares, and in the night's "biggest cost"
  /** The worst cause: what it is, how it works, what to do about it. */
  main: Say[]
  /** The second or third: one line. */
  also: Say
  /** Your boss on the phone: what she has seen, and what she wants. */
  boss: [seen: Say, wants: Say]
  /** The morning's tip the day after it cost the most: nine words at most. */
  tip: string
}

export const CAUSES: Record<JobCause, CauseWords> = {
  away: {
    label: 'Showing as Away',
    main: [
      (f) => `${N(f.points)} of them are one thing. Availability. You showed as Away for ${spokenSpan(f.count)}.`,
      (f) => `Nobody minds a short break. But once you've been off your machine for ${spokenSpan(f.graceMin)} it marks you Away, and then it takes points for every minute until you're back.`,
      (f) => `An hour of that undoes about ${spoken(f.hourOfAway)} good replies. So come back before the ${spokenSpan(f.graceMin)} are up, even if it's only to do one thing.`,
    ],
    also: (f) => `You also showed as Away for ${spokenSpan(f.count)}. Once you've been gone ${spokenSpan(f.graceMin)}, it takes points by the minute.`,
    boss: [
      (f) => `You've shown as Away for ${spokenSpan(f.count)}. I can explain slow. I can't explain gone.`,
      (f) => `Get back to your desk, and don't be gone ${spokenSpan(f.graceMin)} at a time. That's when it flags you.`,
    ],
    tip: 'Away cost you most yesterday. Check in more often.',
  },
  mail: {
    label: 'Missed mail',
    main: [
      (f) => `${N(f.points)} of them are mail. ${N(f.count)} ${many(f.count, 'person', 'people')} wrote to you and never heard back.`,
      (f) => `You get ${spoken(f.mailMin[0] / 60)} to ${spoken(f.mailMin[1] / 60)} hours, depending on who's asking. The urgent ones run out first, and they cost you the most.`,
      () => 'And they add up. Miss a few in a row while you\'re away from your desk, and each one costs more than the last.',
    ],
    also: (f) => `Then mail. ${N(f.count)} ${many(f.count, 'person', 'people')} never heard back. You have a couple of hours on each, and the urgent ones cost the most.`,
    boss: [
      (f) => `People are writing to me because you're not writing to them. ${N(f.count)} so far today.`,
      () => "Start with whatever runs out first. If it isn't asking for anything, just file it.",
    ],
    tip: 'Missed mail cost you most. Urgent ones first.',
  },
  chat: {
    label: 'Missed chat',
    main: [
      (f) => `${N(f.points)} of them are chat. ${N(f.count)} ${many(f.count, 'person', 'people')} asked you something and watched it sit there.`,
      () => "Mail can wait a couple of hours. Chat can't. You have most of an hour before people decide you're ignoring them.",
      () => 'So look in on it more often than feels natural. A short answer is fine. A polite one is better.',
    ],
    also: (f) => `Chat's on here. ${N(f.count)} ${many(f.count, 'message', 'messages')}, no answer. People give those most of an hour, not most of a day.`,
    boss: [
      () => 'Somebody asked you a simple question on chat and it just sat there. I know, because then they asked me.',
      () => 'Look at chat more. They give you most of an hour, and then they give up on you.',
    ],
    tip: 'Missed chat cost you most. Look in often.',
  },
  meetings: {
    label: 'Missed meetings',
    main: [
      (f) => `${N(f.points)} of them are meetings. ${many(f.count, 'Once', `${N(f.count)} times`)} you weren't there, or somebody said your name and nobody spoke.`,
      () => "You don't have to contribute. Join when it rings, and be at your desk when they say your name. In between, nobody's looking.",
    ],
    also: () => 'And meetings. Skipping one costs more than ignoring a message. Sitting in one costs nothing.',
    boss: [
      (f) => (Math.round(f.count) === 1 ? 'You and I had a meeting today. I was in it.' : `You and I had ${spoken(f.count)} meetings today. I was in them.`),
      () => "You don't have to say anything smart. Be there when it rings, and be there when they say your name.",
    ],
    tip: 'Missed meetings cost you most. Join when they ring.',
  },
  mistakes: {
    label: 'Wrong calls',
    main: [
      (f) => `${N(f.points)} of them are answers you did send. ${N(f.count)} of those made things worse.`,
      () => "Read who it's from before you reply. Some of it doesn't need an answer, it needs filing. And some of it isn't from who it says.",
    ],
    also: (f) => `${N(f.count)} of your answers made things worse. Not everything needs a reply. Some of it just needs filing.`,
    boss: [
      (f) => `What are you sending people? I've had ${many(f.count, 'one', spoken(f.count))} forwarded to me.`,
      () => "Read it before you answer it. If it isn't asking for anything, file it. If it's asking for gift cards, it isn't me.",
    ],
    tip: 'Wrong calls cost you most. No question? Archive it.',
  },
  systems: {
    label: 'Systems down',
    main: [
      (f) => `${N(f.points)} of them are systems. ${N(f.count)} went down on your watch, and they go on costing you until somebody deals with them.`,
      (f) => `Security sees these coming. You have about ${spokenSpan(f.warningMin)} from the warning. Stopping one early takes a moment. Cleaning one up takes a lot longer.`,
    ],
    also: (f) => `${N(f.count)} ${many(f.count, 'system', 'systems')} went down on your watch. You get about ${spokenSpan(f.warningMin)} of warning, and stopping one is much quicker than cleaning it up.`,
    boss: [
      (f) => `Doug says we've lost ${spoken(f.count)} ${many(f.count, 'system', 'systems')} and nobody picked up. You're who picks up.`,
      () => "When he flags one, drop what you're doing and stay on it. It's quick then. It's a lot slower after.",
    ],
    tip: 'Downed systems cost you most. Contain them early.',
  },
  public: {
    label: 'Public attention',
    main: [
      (f) => `${N(f.points)} of them are attention. The internet has noticed how much code you publish between nine and five.`,
      () => "It costs you a little for every hour they're talking about it. What you do after five isn't on my form.",
    ],
    also: () => "And people online have noticed what you publish between nine and five. After five isn't on my form.",
    boss: [
      () => "My nephew sent me a chart of your commits. There's a mountain on it, and it's at two in the afternoon.",
      () => 'Whatever that is, do it after five.',
    ],
    tip: 'The internet noticed you. Code after five.',
  },
  review: {
    label: 'Bad reviews',
    main: [
      (f) => `${N(f.points)} of them came off at night. A day that grades out at a D or an F costs extra.`,
      () => 'That one fixes itself. The grade is only what you dealt with that day, against what you missed.',
    ],
    also: () => 'And the bad days cost extra at night. That part fixes itself when the rest does.',
    boss: [
      () => 'Your name keeps coming up today, and never in a good sentence.',
      () => "Go to your desk and start answering things. Anything. I'd feel better.",
    ],
    tip: 'Bad grades cost you. Answer what comes in.',
  },
  agents: {
    label: 'Automated assistant',
    main: [
      (f) => `${N(f.points)} of them say, and I'm reading this out, 'automated assistant.' Something of yours did something to something of ours.`,
      () => "I don't know what that means, and I'd rather not. I'd keep it on a shorter leash.",
    ],
    also: () => "There's also a line that only says 'automated assistant.' I'd keep it on a shorter leash.",
    boss: [
      () => 'Something with your name on it did something today, and it had better manners than you do.',
      () => 'Whatever it is, watch it. And answer your mail yourself.',
    ],
    tip: 'Your agents cost you most. Watch them more closely.',
  },
}

// ---------- the changes ----------

export interface GoalWords {
  /** The line on the plan, as HR would write it. */
  ask: (need: number) => string
  /** What Patrice sends when it is done. */
  signedOff: string
}

export const GOALS: Record<GoalKind, GoalWords> = {
  away: { ask: (n) => `${N(n / 60)} hours in a row without showing as Away`, signedOff: 'Hours at your desk, in a row. I checked twice. Signed off.' },
  mail: { ask: (n) => `${N(n)} emails dealt with before they run out`, signedOff: 'People are getting answers. One of them called to ask why. Signed off.' },
  chat: { ask: (n) => `${N(n)} chat messages answered in time`, signedOff: 'You answered chat, and nobody was upset by it. Signed off.' },
  meetings: { ask: (n) => `The next ${spoken(n)} meetings: there, and awake`, signedOff: 'You were in the meetings. There are witnesses. Signed off.' },
  mistakes: { ask: (n) => `${N(n)} right calls in a row`, signedOff: 'Nothing you sent today has been forwarded to me. Signed off.' },
  systems: { ask: (n) => `${N(n)} break-ins stopped before anything goes down`, signedOff: 'Security says thank you. They have never said that before. Signed off.' },
}

// ---------- the call ----------

/** What the plan's own lines can quote. */
export interface PlanFacts {
  start: number // where everybody starts
  now: number
  pass: number
  changes: number
  boost: number
  early: number // how many times more a reply is worth at once than at the last minute
  due: string // "Thursday"
}
type PlanSay = (f: PlanFacts) => string

export interface HrCallWords {
  open: string[] // one of these
  frame: string
  share: PlanSay
  // the causes come here
  helps: PlanSay
  changes: PlanSay
  first: string
  due: PlanSay
  stakes: string
  harriet: string[] // one of these
  questions: string
  close: string
}

/** The first plan of the run, and the second, which is the last. */
export const HR_CALL: [first: HrCallWords, second: HrCallWords] = [
  {
    open: [
      "Hi. There you are. You're on mute, which is fine. I'll do most of the talking.",
      "Hi, thanks for calling in. You're on mute. That's all right, it usually goes faster.",
      "Good, you found the link. You're on mute. Also, is that a bed? Don't answer. If you answer I have to write it down.",
    ],
    frame: "As of today you're on a performance improvement plan. People hear that and start packing. Don't pack yet.",
    share: (f) => `Let me share my screen. Everybody starts at ${spoken(f.start)}. You're at ${spoken(f.now)}. This is what took the points, worst first.`,
    helps: (f) => `Now the good part. Answering things brings it back up, and answering them early brings it up about ${spoken(f.early)} times as much.`,
    changes: (f) => `So I'm asking for ${spoken(f.changes)} ${many(f.changes, 'change', 'changes')}. The moment you make one I sign it off myself, and that's ${spoken(f.boost)} points back.`,
    first: "Start with the top one. It's on top for a reason.",
    due: (f) => `I need to see ${spoken(f.pass)} by five o'clock on ${f.due}. ${N(f.pass - 1)} doesn't count. I've had people ask.`,
    stakes: "If it isn't there, we have one more call, and it's a short one.",
    harriet: ["I don't want to hire again. It took eleven months and we got you.", 'For the record, I argued for you. Briefly.'],
    questions: "Any questions? You're still on mute, so put it in the chat.",
    close: "All right. I'll put you down as 'acknowledged.' Go answer somebody.",
  },
  {
    open: ['Hi again. I kept your file out. I had a feeling.', "Hello again. You're on mute again. I find that comforting."],
    frame: "This is a second plan. It's shorter than the first, and there isn't a third. The form only has two signature lines.",
    share: (f) => `Same screen as last time. You're back at ${spoken(f.now)}, and this is what took the points.`,
    helps: () => "You know how it comes back up. You've done it once.",
    changes: (f) => `${N(f.changes)} ${many(f.changes, 'change', 'changes')} again. ${N(f.boost)} points each, the moment you make them.`,
    first: 'Top one first.',
    due: (f) => `${N(f.pass)}, by five o'clock on ${f.due}.`,
    stakes: 'After that I run out of forms.',
    harriet: ["I told people you'd turned it around. They remember that I said that."],
    questions: 'Any questions this time? Chat is fine.',
    close: 'Acknowledged, again. I mean this kindly: go answer somebody.',
  },
]

/** What you can put in the chat at the end, by what the call was about; the last three fit any call. */
export interface QuestionWords { about: GoalKind | null; ask: string; answer: Say }
export const QUESTIONS: QuestionWords[] = [
  { about: 'away', ask: 'How long can I be gone?', answer: (f) => `${cap(spokenSpan(f.graceMin))}. Then it marks you. Come back, do one thing, and the ${spokenSpan(f.graceMin)} start over.` },
  { about: 'mail', ask: "What if I can't answer it all?", answer: () => "Nobody can. Take what's about to run out, then whatever's urgent. File anything that isn't a question." },
  { about: 'chat', ask: 'Is chat really that important?', answer: () => 'Ignoring a message costs you more than missing a routine email. I don\'t make the weights. I have asked who does.' },
  { about: 'meetings', ask: 'Do I have to talk in meetings?', answer: () => "Only when they say your name. They'll wait about a quarter of an hour. I've timed it." },
  { about: 'mistakes', ask: 'How do I spot a fake one?', answer: () => 'Look at the address, not the name. And Harriet has never asked anybody for a gift card.' },
  { about: 'systems', ask: 'What do I do when an alarm goes off?', answer: () => "Go to it, and stay with it until it's done. If you walk off halfway, it isn't contained." },
  { about: null, ask: 'Can I still work on my game?', answer: () => "I don't know what you mean, and I'd like to keep it that way. Your evenings are yours." },
  { about: null, ask: 'What happens if I make it?', answer: () => "I close the file, and you go back to being nobody's problem. I'd like that too." },
  { about: null, ask: "What if I don't?", answer: () => 'Somebody comes for the laptop. The work one.' },
]
export const NO_QUESTIONS = 'No questions'

/** Your boss on the phone. (user, 2026-12-22) "they're like, 'Hey what's going on?'" */
export const BOSS_CALL = {
  open: "Hey. What's going on?",
  close: ["That's it. I'm hanging up before this turns into a meeting.", 'Fix it today and I never called.', "Okay. I have to go tell somebody you're fine."],
}

/** Fired because the plan ran out (job/plan.ts): the ending's title and text. */
export const PLAN_ENDINGS = [
  { title: 'Improvement Not Observed', text: 'At five o\'clock Patrice read the number out loud. Then she read it again, in case it was better the second time.' },
  { title: 'Plan Concluded', text: 'The form had boxes on it for the things you would change. HR is keeping it as an example.' },
]
