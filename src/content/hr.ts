// What HR and your boss say: the improvement plan's video calls with HR's slides, your boss ringing your phone, and
// HR's texts.
// (user, 2026-12-22) "how do you translate gameplay mechanics into something that sounds like it could actually come out
// of an HR person's mouth, where it has to be instructive without saying, 'Ah, use this interface'?" And, of the first
// try: "most of these lines are a bit too gameplay mechanic direct. ... You have a chart. You don't say the numbers, 80
// and 20. ... the HR person isn't using in-game terms." So:
// - She never says a score, points, or what one thing is worth against another. The game's own meter does that. She has a
//   bar chart with no numbers, a pie with no numbers, and percentages of ordinary things: "email answered: 41%".
// - She says what people saw and did: the gray dot, the empty square, the one who called to ask if you were all right.
// - Each cause still leaves you with one true thing you can use, in ordinary words: "most of an hour" is the grace before
//   you show as Away and a chat message's clock, "a few hours" is an email's.
// - Two sentences a line, about thirty words at most. Dry, tired, never cruel. She is not trying to be funny.
import { cap } from './words'
import type { EndingText } from './endings'
import type { GoalKind, JobCause } from '../sim/types'

/** HR's side of the call: the HR partner the bureau's chat already names (content/work.ts). */
export const HR = { name: 'Patrice Ommundsen', first: 'Patrice', title: 'HR Business Partner', initials: 'PO' }

/** What the calendar calls each of her meetings. */
export const HR_MEETING = {
  plan: 'Performance discussion (mandatory)',
  review: 'Performance discussion, part two (mandatory)',
  third: 'Quick chat',
}

// ---------- the slides ----------

/**
 * (user, 2026-12-22) "I genuinely think that forcing the player to see some PowerPoint presentation about how much they
 * suck is genuinely kind of hilarious." A template somebody else made, filled in as far as she got.
 */
export const DECK = {
  file: 'PIP_template_FINAL_v7 (2)',
  employee: '[EMPLOYEE NAME]', // you have no name in this game, and HR never filled it in
  titles: {
    title: 'Your Performance',
    chart: 'Your Journey With Us',
    pie: 'Areas of Opportunity',
    goals: 'What Good Looks Like',
    next: 'Next Steps',
    results: 'How It Went',
    thanks: 'Thank You for Your Service',
  },
  subtitle: 'A supportive conversation',
  // (user, 2026-12-22) "I want to say, 'You were here' and then it's green and then it says, 'Now you're here.' ... but we
  // need you to get here & points to a yellow bar that's at 2/5 high."
  bars: { then: 'You were here', now: "Now you're here", ask: 'We need you to get here', before: 'You were here', asked: 'We needed you here', today: 'You, today' },
  other: 'Other', // (user, 2026-12-22) "basically three main things and then other"
  you: 'You',
  need: 'What we need',
}

// ---------- the causes ----------

/** What HR and your boss can quote. */
export interface CauseFacts {
  count: number // how many things it was (away: in-game minutes)
  when: string // "today", "yesterday", "since Monday"
  example?: string // one of them by name: who wrote, which meeting, what went down, or the phish you answered
}
type Quote = (f: CauseFacts) => string

export interface CauseWords {
  label: string // the game's own name for it: the night's biggest cost
  slice: string // HR's name for it, on the pie
  // (user, 2026-12-22) "The pie chart is when they can get to be a little bit more specific. So the pie chart does need to
  // be dynamically generated. But it can be simple.": how many it was, since when, and one of them by name, from her record.
  /** The biggest slice: what people saw, and the one thing to know about it. */
  main: [saw: Quote, know: string]
  /** The second or third slice: one line. */
  also: Quote
  /** Your boss on the phone: what she has seen, and what she wants. */
  boss: [seen: Quote, wants: string]
  /** The game's morning tip the day after it cost the most: nine words at most. */
  tip: string
}

const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
/** A count as people say it, digits past nineteen. */
export function spoken(n: number): string {
  const r = Math.max(0, Math.round(n))
  return ONES[r] ?? String(r)
}
/** In-game minutes as people say them: "an hour", "two and a half hours". */
function spokenSpan(min: number): string {
  const halves = Math.max(1, Math.round(min / 30))
  if (halves === 1) return 'half an hour'
  if (halves === 2) return 'an hour'
  if (halves === 3) return 'an hour and a half'
  return `${spoken(Math.floor(halves / 2))}${halves % 2 ? ' and a half' : ''} hours`
}
const N = (n: number): string => cap(spoken(n))
const many = (n: number, one: string, more: string): string => (Math.round(n) === 1 ? one : more)

export const CAUSES: Record<JobCause, CauseWords> = {
  away: {
    label: 'Showing as Away',
    slice: 'Availability',
    main: [
      (f) => `Mostly, it's that you weren't there. About ${spokenSpan(f.count)} of it ${f.when}. People go to find you, and there's a little gray dot.`,
      "Nobody's saying don't get a coffee. But when you're gone most of an hour it turns gray, and then it's the only thing anybody can see.",
    ],
    also: (f) => `Then there's the gray dot. About ${spokenSpan(f.count)} of it ${f.when}. If you're gone most of an hour it comes on, and I hear about it from people I've never met.`,
    boss: [
      (f) => `You've been gone for ${spokenSpan(f.count)}. I can explain slow. I can't explain gone.`,
      "Get back to your desk. And look in more than once an hour, because that's when it tells on you.",
    ],
    tip: 'Away cost you most yesterday. Check in more often.',
  },
  mail: {
    label: 'Missed mail',
    slice: 'Email',
    main: [
      (f) => `Mostly, it's email. ${N(f.count)} that nobody answered ${f.when}. ${f.example ? `${f.example} wrote to me, to ask if you were all right.` : "People write to you, and then they write to me, to ask if you're all right."}`,
      "They will wait a few hours. It's the urgent ones that won't, so I'd do those first. That's why they put 'urgent.'",
    ],
    also: (f) => `Then email. ${N(f.count)} that nobody answered ${f.when}. People will wait a few hours for an answer. They won't wait for no answer.`,
    boss: [
      (f) => `People are writing to me because you're not writing to them. ${N(f.count)} so far today.`,
      "Start with whatever's been sitting there longest. If it isn't asking for anything, just file it.",
    ],
    tip: 'Missed mail cost you most. Urgent ones first.',
  },
  chat: {
    label: 'Missed chat',
    slice: 'Chat',
    main: [
      (f) => `Mostly, it's chat. ${N(f.count)} that just sat there ${f.when}. ${f.example ?? 'Somebody'} asked you a quick question, and then sat and watched the screen.`,
      "On chat you've got most of an hour. After that they stop waiting, and they go and ask somebody who doesn't know.",
    ],
    also: (f) => `Then chat. ${N(f.count)} that just sat there ${f.when}. People give it most of an hour, and then they stop asking you things. It feels nice, but it isn't good.`,
    boss: [
      () => 'Somebody asked you a simple question on chat and it just sat there. I know, because then they asked me.',
      'Look at chat more. They give you most of an hour, and then they give up on you.',
    ],
    tip: 'Missed chat cost you most. Look in often.',
  },
  meetings: {
    label: 'Missed meetings',
    slice: 'Attendance',
    main: [
      (f) => `Mostly, it's meetings. ${N(f.count)} that you weren't really in ${f.when}${f.example ? `, and one was '${f.example}.'` : '.'} People have started saying good morning to the empty square.`,
      "You don't have to contribute. Just join when it rings, and be somewhere nearby when they say your name.",
    ],
    also: (f) => `Then meetings. ${N(f.count)} that you weren't really in ${f.when}${f.example ? `, and one was '${f.example}.'` : '.'} You don't have to talk in them. You do have to be in them.`,
    boss: [
      (f) => (Math.round(f.count) === 1 ? 'You and I had a meeting today. I was in it.' : `You and I had ${spoken(f.count)} meetings today. I was in them.`),
      "You don't have to say anything smart. Be there when it rings, and be there when they say your name.",
    ],
    tip: 'Missed meetings cost you most. Join when they ring.',
  },
  mistakes: {
    label: 'Wrong calls',
    slice: 'Judgment',
    main: [
      (f) =>
        f.example
          ? `Mostly, it's what you do send. You wrote back to '${f.example}.' I looked into it, and that isn't who it was.`
          : `Mostly, it's what you do send. ${N(f.count)} that came back to me ${f.when}. I have a folder. I'm not going to read to you from the folder.`,
      "Look at who it's from before you answer. Some of it only wants filing, and some of it isn't from who it says it's from.",
    ],
    also: (f) =>
      f.example
        ? `Then there's what you do send. You wrote back to '${f.example}.' That isn't who it was.`
        : `Then there's what you do send. ${N(f.count)} that came back to me ${f.when}. Read it again first. Some of it doesn't want an answer, it wants filing.`,
    boss: [
      (f) => `What are you sending people? I've had ${many(f.count, 'one', spoken(f.count))} forwarded to me.`,
      "Read it before you answer it. If it isn't asking for anything, file it. If it's asking for gift cards, it isn't me.",
    ],
    tip: 'Wrong calls cost you most. No question? Archive it.',
  },
  systems: {
    label: 'Systems down',
    slice: 'Security',
    main: [
      (f) => `Mostly, it's the systems. ${N(f.count)} went down ${f.when}${f.example ? `, and one was ${f.example}` : ''}. Security flags something, nobody goes, and then a thing that was working isn't.`,
      "They tell me that if you go when it's flagged, it's a minute's work. If you go later, that's your afternoon.",
    ],
    also: (f) => `Then security. ${N(f.count)} went down ${f.when}. If you go when they flag it, it's a minute. They'd like you to know they do flag it.`,
    boss: [
      (f) => `Doug says we've lost ${spoken(f.count)} ${many(f.count, 'system', 'systems')} and nobody picked up. You're who picks up.`,
      "When he flags one, drop what you're doing and stay on it. It's quick then. It's a lot slower after.",
    ],
    tip: 'Downed systems cost you most. Contain them early.',
  },
  public: {
    label: 'Public attention',
    slice: 'Visibility',
    main: [
      () => "Mostly, it's the internet. People keep sending me a picture of everything you publish. It's very green, and it's very daytime.",
      "What you do after five is yours. I'd just like more of it to be after five.",
    ],
    also: () => "Then the internet has noticed you. There's no box for that, so I drew one. I'd publish things after five.",
    boss: [
      () => "My nephew sent me a chart of your commits. There's a mountain on it, and it's at two in the afternoon.",
      'Whatever that is, do it after five.',
    ],
    tip: 'The internet noticed you. Code after five.',
  },
  // Never a slice (sim job/record.ts): a bad night is what the day's misses did, over again.
  review: {
    label: 'Bad reviews',
    slice: 'Reviews',
    main: [() => "Mostly, it's how the days end.", 'That one fixes itself when the rest does.'],
    also: () => 'And the days have been ending badly. That fixes itself when the rest does.',
    boss: [() => 'Your name keeps coming up today, and never in a good sentence.', "Go to your desk and start answering things. Anything. I'd feel better."],
    tip: 'Bad grades cost you. Answer what comes in.',
  },
  agents: {
    label: 'Automated assistant',
    slice: 'Automation',
    main: [
      () => "Mostly, it's something called 'automated assistant.' It wrote to people. It signed your name.",
      "I don't know what it is, and I'd rather not. But I'd keep an eye on it.",
    ],
    also: () => "Then there's a line that only says 'automated assistant.' I'd keep an eye on it.",
    boss: [() => 'Something with your name on it did something today, and it had better manners than you do.', 'Whatever it is, watch it. And answer your mail yourself.'],
    tip: 'Your agents cost you most. Watch them more closely.',
  },
}

/** The last slice. */
const OTHER = [
  "And this is Other. It's small things. I could read them out, but we'd be here all day, and I know you have somewhere to be.",
  "And that's Other. Everybody has some Other.",
]

// ---------- the goals ----------

export interface GoalWords {
  /** On her slide and the plan's sheet. */
  ask: string
  /** The row's name where there is little room. */
  short: string
  /** How she names it in a sentence. */
  topic: string
  /** HR's texts: the first time it is where she wants it, and the first time it falls off. */
  on: string
  off: string
}

// (user, 2026-12-22) "be on time to 75% of your meetings. respond to 75% of your emails within 3 business hours. Be
// available at least 75% of the workday (this is the 50 minute away issue)." JOB_TUNING.plan.need and mailHours.
export const GOALS: Record<GoalKind, GoalWords> = {
  away: {
    ask: 'Be available at least 75% of the workday',
    short: 'Available',
    topic: 'availability',
    on: "You've been green for a while now. People are remarking on it. Keep it up.",
    off: "You've gone gray again. People can see it from here.",
  },
  mail: {
    ask: 'Respond to 75% of your emails within 3 business hours',
    short: 'Email in time',
    topic: 'email',
    on: 'People are getting answers. One of them called to ask why. Keep going.',
    off: "Email's slipping again. They're writing to me.",
  },
  chat: {
    ask: 'Respond to 75% of your chat messages within the hour',
    short: 'Chat in time',
    topic: 'chat',
    on: "You're answering chat, and nobody's upset by it. Keep going.",
    off: 'Somebody on chat has given up on you again.',
  },
  meetings: {
    ask: 'Be on time to 75% of your meetings',
    short: 'On time',
    topic: 'attendance',
    on: 'You were in a meeting. There are witnesses. More of that.',
    off: "There's an empty square in the meeting again. It's yours.",
  },
  mistakes: {
    ask: 'Get 75% of your email and chat decisions right',
    short: 'Right calls',
    topic: 'judgment',
    on: 'Nothing you sent lately has been forwarded to me. Lovely.',
    off: "I'm getting your emails forwarded to me again.",
  },
  systems: {
    ask: 'Deal with 75% of security alerts before anything goes down',
    short: 'Alerts handled',
    topic: 'security',
    on: 'Security says thank you. They have never said that before.',
    off: "Security's calling me now. Please go and see what they want.",
  },
}

/** Before her second meeting: nobody has seen you at work for JOB_TUNING.plan.goneSec, and from now on it costs. */
export const PLAN_GONE = [
  "Nobody's seen you for three hours. That one I do write down. Go and sit at your desk.",
  "Gone for three hours. I can overlook lunch. I can't overlook this. Go back.",
]

/** Before her second meeting, on the way to being fired without it. */
export const PLAN_LOW = [
  "This is going the wrong way, and I don't have to wait. Go and answer somebody.",
  "It's nearly at the bottom. There's no meeting for the bottom. Go to your desk.",
]

/** Probation, at the line, while there is still some day left. */
export const PROBATION_LOW = [
  "You're back down there. I look at it when the day ends, so you have until then.",
  "It's low again. I don't call when you're on probation. I just look, at the end of the day.",
]

// ---------- the calls ----------

/** What the lines can quote. */
export interface CallFacts {
  ago: string // when her chart starts: "on Monday", "nine days ago"
  review: string // "Friday at nine"
  reviewDay: string // "Friday"
  between: string // the day before it: "Thursday"
  goals: number // how many she asks for
  days: number // to the second meeting
  probation: number // days of it
  met: string | null // the topic of a goal that is where she wanted it, and of one that is not
  unmet: string | null
}
type Say = (f: CallFacts) => string
type OneOf = readonly string[]

/** Her first meeting: the slides. */
export interface PlanCallWords {
  open: OneOf
  title: string
  then: Say
  now: string
  normally: string | null
  ask: Say
  // the slices come here (CAUSES)
  other: OneOf | null
  goals: Say
  enough: string
  whileYouDo: string
  next: Say
  question: Say
  boss: (f: CallFacts) => OneOf
  questions: string
  close: string
}

export const PLAN_CALL: [first: PlanCallWords, second: PlanCallWords] = [
  {
    open: [
      "Hi. There you are. You're on mute, which is fine. I'll do most of the talking.",
      "Hi, thanks for calling in. You're on mute. That's all right, it usually goes faster.",
      "Good, you found the link. You're on mute. Also, is that a bed? Don't answer. If you answer I have to write it down.",
    ],
    title: "This shouldn't come as a surprise. I say that at the start of all of these, and it always does. I made some slides.",
    // (user, 2026-12-22) "If I had to draw a chart, your performance X time ago, when you started the game, so however many
    // days ago, was roughly like this."
    then: (f) => `If I had to draw a chart, and they do make me draw a chart, your performance ${f.ago} was roughly like this.`,
    now: "And now you're here.",
    // (user, 2026-12-22) "Then when you get here you get fired but we're actually going to... I kind of want a reference to
    // like [it did not come through] but we need you to get here & points to a yellow bar"
    normally: 'When you get here, you get fired. That\'s normally the whole meeting.',
    ask: (f) => `But we're actually going to go ahead and give you ${spoken(f.days)} days, and we're going to need you to get here. So if you could do that, that'd be great.`,
    other: OTHER,
    goals: (f) => `So, ${spoken(f.goals)} things. This column is you. This column is what we need.`,
    enough: "You'll notice none of them is a hundred. Nobody here is at a hundred. Three out of four, and I don't write down the fourth.",
    // (user, 2026-12-22) "After your first day it assesses if you're on track or off track."
    whileYouDo: "I'll give you today. At five I start looking, and then while you're doing it, you look good. When you stop, you stop looking good, and it's pretty much immediate.",
    next: (f) => `Then we talk again, ${f.review}. I can't move it up. So if it's going well by ${f.between}, that's lovely, just let it keep going well.`,
    question: (f) => `And on ${f.reviewDay} there's only one question, which is whether you're up here. If you are, good. If you're not, it's a shorter call.`,
    boss: (f) => [
      "I don't want to hire again. It took eleven months and we got you.",
      'For the record, I argued for you. Briefly.',
      `You don't have to wait for ${f.reviewDay}, by the way. I can do it before that. I checked.`,
    ],
    questions: "Any questions? You're still on mute, so put it in the chat.",
    close: "All right. I'll put you down as 'acknowledged.' Go answer somebody.",
  },
  // (user, 2026-12-22) "After that you can go on another pip. Which is exactly the same thing. They will say 7 days again.
  // ... they also slightly lie to you about the third pip."
  {
    open: ['Hi again. I kept your file out. I had a feeling.', "Hello again. You're on mute again. I find that comforting."],
    title: "It's the same as last time, so I'm using the same slides. I changed the date.",
    then: () => 'So you\'d got all the way back up to here. I told people about it.',
    now: "And now you're here. Again.",
    normally: null,
    ask: () => "So it's the same thing. If you could go ahead and get back up to here, that'd be great.",
    other: null,
    goals: (f) => `Same idea, ${spoken(f.goals)} things. This is you, and this is what we need.`,
    enough: 'Three out of four. It was three out of four last time, too.',
    whileYouDo: "And you know how it goes. I start looking at five. You do it, you look good. You stop, you don't.",
    next: (f) => `${cap(spoken(f.days))} days again. ${cap(f.review)}. And after that it's the ${spoken(f.probation)} days again.`,
    question: () => "And if it ever happens again, we just do this again. That's what it's for.", // it is not
    boss: () => ["I told people you'd turned it around. They remember that I said that."],
    questions: 'Any questions this time? Chat is fine.',
    close: 'Acknowledged, again. I mean this kindly: go answer somebody.',
  },
]

/**
 * Her second meeting. (user, 2026-12-22) "At the meeting it literally is just: Are you at that 40% mark? ... if you meet
 * all of them, they will comment on it. If you don't meet all of them, they will comment on it. But whether or not you
 * do, the question of whether you're fired is entirely dependent on whether you're at 40%."
 */
export type Met = 'all' | 'some' | 'none'
export const REVIEW_CALL = {
  open: (f: CallFacts): OneOf => [`Hi. It's ${f.reviewDay}. I said it would be.`, 'Hi again. Same link. You found it faster this time.'],
  before: 'So last time, you were here.',
  ask: 'And we said we needed you to get here.',
  today: 'And this is you, today.',
  passed: {
    all: () => "And you did all of it. I want you to know that doesn't happen. I had to go and find the other form.",
    some: (f) => `You didn't do all of it. ${cap(f.unmet ?? 'email')} is still ${f.unmet ?? 'email'}. But that's not the question today, and you're up here.`,
    // (user, 2026-12-22) "they'll just say that they were sufficiently impressed by your overall performance"
    none: () => "Now, you didn't do any of the things. I looked twice. But we were sufficiently impressed by your overall performance.",
  } satisfies Record<Met, Say>,
  failed: {
    all: () => "And you did do all of it, which is what makes this awkward. You did the whole list, and you're still not up here.",
    some: (f) => `You did get ${f.met ?? 'attendance'} where we needed it. I'll put that in your file, in case anybody ever opens it.`,
    none: () => "And none of the things happened. I'm not upset. I'm going to stop sharing now.",
  } satisfies Record<Met, Say>,
  // (user, 2026-12-22) "once you pass, by the way, you are on probation for another week. If you get down to 20 again at the
  // end of any day, they will fire you."
  staying: (f: CallFacts) => `So you're staying. You're on probation for ${spoken(f.probation)} days. There's no list this time. It's just your job, and I'm writing down the fourth one again.`,
  line: "And if you're ever back down here when the day ends, that's it. I won't need slides for that.",
  bossPassed: ["Good. I'd just learned your name.", "I told them you'd turn it around. I said 'probably.'"],
  closePassed: "All right. I hope I never see you again. I mean that nicely.",
  fired: "So we're going to go ahead and let you go. It's effective now. Somebody will come by for the laptop. The work one.",
  bossFailed: ["I'd say we'll miss you, but we've had some practice.", "I'd like it noted that I argued for you. Briefly. Twice."],
  closeFailed: 'Take care of yourself. You can leave the call now. You know how.',
}

/** (user, 2026-12-22) "If somehow you get on a third one, they just fire you." */
export const THIRD_CALL = {
  open: 'Hi. So.',
  slides: "I went to open the slides, and there's only the one.",
  lie: "I know I said we'd just do this again. I say that to everybody. The second one goes better if I say it.",
  truth: "There isn't a third one. There's never been a third one. The form only has two lines on it.",
  boss: ["For what it's worth, nobody's ever got this far. People quit."],
  close: 'Take care of yourself. You can leave the call now. You know how.',
}

/** What you can put in the chat at the end of her first meeting: about a slice, or what anybody would ask. */
export interface QuestionWords { about: GoalKind | null; ask: string; answer: Say }
export const QUESTIONS: QuestionWords[] = [
  { about: 'away', ask: 'How long can I be gone?', answer: () => "Most of an hour, and then you're gray. Come back, do one thing, and you're green again. I've seen people do it with a mug in their hand." },
  { about: 'mail', ask: "What if I can't answer it all?", answer: () => "Nobody can. Do what's been waiting longest, and anything urgent. If it isn't asking you a question, file it and move on." },
  { about: 'chat', ask: 'Is chat really that important?', answer: () => "People mind it more than email. I think it's because they can see you're there." },
  { about: 'meetings', ask: 'Do I have to talk in meetings?', answer: () => "Only when they say your name. They'll wait about a quarter of an hour. I've timed it." },
  { about: 'mistakes', ask: 'How do I spot a fake one?', answer: () => 'Look at the address, not the name. And Harriet has never asked anybody for a gift card.' },
  { about: 'systems', ask: 'What do I do when an alarm goes off?', answer: () => "Go to it, and stay with it until it's done. If you walk off halfway, it isn't contained. They were very firm about that." },
  { about: null, ask: 'Can I still work on my game?', answer: () => "I don't know what you mean, and I'd like to keep it that way. Your evenings are yours." },
  { about: null, ask: 'What if I finish early?', answer: () => "There's no early. I've had people do all of it by lunch and then stop, and that isn't finishing." },
  { about: null, ask: "What if I don't make it?", answer: () => 'Somebody comes for the laptop. The work one.' },
]
/** (user, 2026-12-22) "they also slightly lie to you about the third pip" */
export const THIRD_TIME_QUESTION: QuestionWords = { about: null, ask: 'What if there is a third time?', answer: () => "Then we do it again. I'll bring the slides." }
export const NO_QUESTIONS = 'No questions'

/** Your boss on the phone. (user, 2026-12-22) "they're like, 'Hey what's going on?'" */
export const BOSS_CALL = {
  open: "Hey. What's going on?",
  close: ["That's it. I'm hanging up before this turns into a meeting.", 'Fix it today and I never called.', "Okay. I have to go tell somebody you're fine."],
}

// ---------- the firings ----------

/** How a file ends a run (sim job/index.ts): at her second meeting, at the end of a day on probation, or the third time. */
export const PLAN_ENDINGS: Record<'review' | 'probation' | 'third', EndingText[]> = {
  review: [
    { title: 'Improvement Not Observed', text: 'Patrice uses your slides as the example now. She took the name off. It was never on.' },
    { title: 'Plan Concluded', text: 'Somebody came for the laptop at 9:20. They took the wrong one, opened it, and brought it back without a word.' },
  ],
  probation: [
    { title: 'Probation Concluded', text: "Patrice didn't call. She said she wouldn't." },
  ],
  third: [
    {
      title: 'There Is No Third One',
      text: 'The slide stayed up for a while after she left. Thank you for your service, [EMPLOYEE NAME].',
      // (user, 2026-12-22) "Maybe there's even an achievement for it."
      achievement: { id: 'third-plan', title: "Third Time's the Charm", text: "Get called in for a third improvement plan. There isn't one." },
    },
  ],
}
