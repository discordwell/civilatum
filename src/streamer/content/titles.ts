// Stream titles, pinned at the top of chat (look.md section 9), curated from the writers' draft
// (.drafts/streamer/content/screens.ts, write-mail, 2026-12-14). His real titles are emoji-separated shouts, often
// over 120 characters, so the pinned row scrolls a long one. A real title of his carries its source in a comment;
// the rest are ours, in his style.

import { AFTER_TITLES } from './after'
import { DAY_ONE_TITLE } from './chat'

/** The owner's three stages, by the build's tier: up to the first car the novelty, then the long middle, then Big Cheese. */
export type TitleStage = 'novelty' | 'middle' | 'playtest'
export type TitleEvent = 'afterDeadStream' | 'broke'

interface Title {
  text: string
  day?: number
  stage?: TitleStage
  event?: TitleEvent
}

const DAY_TITLES: Title[] = [
  // Nobody mentions code on day 1 (user, 2026-12-22).
  { day: 1, text: DAY_ONE_TITLE },
  { day: 2, stage: 'novelty', text: '🧃LIVE🧃ALERT🧃VIBE CODING🧃DAY 2🧃NEW MODEL🧃MAKE NO MISTAKES🧃PULL UP🧃' },
  // His Dec 11 title, verbatim (research/prompts.md 3.7).
  {
    day: 3,
    stage: 'middle',
    text:
      '🦺LIVE🦺ALERT🦺DRAMA🦺NEWS🦺VIDEOS🦺REACTS🦺VIBE CODE IDEAS🦺COOKING🦺NEW PROJECTS HAPPENING🦺DISCOVERING🦺' +
      'NEW POWERS🦺NO ANTI-CLANKERS🦺',
  },
  { day: 4, stage: 'middle', text: '🎰LIVE🎰ALERT🎰GACHA🎰CODING🎰NEW GAME🎰COOKING🎰LOCK IN🎰PULL UP🎰' },
  { day: 5, stage: 'middle', text: '🏭LIVE🏭ALERT🏭THE SWEATSHOP IS OPEN🏭EVERY TERMINAL FULL🏭REPOPULATING🏭PULL UP🏭' },
  // His Dec 13 title, verbatim (research/prompts.md 3.7).
  {
    day: 6,
    text:
      '🛜LIVE🛜ALERT🛜LOCKIN🛜BIG🛜DAY🛜DRAMA🛜NEWS🛜VIDEOS🛜HYPERCODING🛜REAL VIDEO GAMES🛜FOR EVERYONE🛜' +
      'ASTRA MEGACOOKING TODAY🛜PULL UP🛜',
  },
  { day: 7, stage: 'playtest', text: '🕹️LIVE🕹️PLAYTEST🕹️QA DEPARTMENT OF ONE🕹️FIND BUGS🕹️IS IT FUN??🕹️' },
  { day: 8, text: '🔥LIVE🔥ALERT🔥CRISIS MODE🔥RING ALL ALARMS🔥AURA CHECK🔥MEGA COOKING🔥LOCK IN🔥' },
  { day: 9, text: '🧾LIVE🧾ALERT🧾ITS A WRITE-OFF🧾TOKENS🧾COOKING🧾SHIPPING SOON🧾TRUST🧾' },
  { day: 10, text: '🐌LIVE🐌DAY 10🐌STILL COOKING🐌OVERCOOKING🐌UNDERCOOKING🐌JUST COOKING🐌' },
  { day: 11, stage: 'playtest', text: '🧀LIVE🧀PLAYTEST🧀MOUSE GAME🧀IS IT FUN??🧀YES🧀PULL UP🧀' },
  // "one of these 3 games will be a nominee for some form of award next year" (research/prompts.md 4.51).
  { day: 12, text: '🏆LIVE🏆ALERT🏆FUTURE AWARD NOMINEE🏆STILL BUILDING🏆PULL UP🏆' },
  // After "hardcore lock in on the police cars... One car only" (xqcstack, research/prompts.md 9.43).
  { day: 13, text: '🪦LIVE🪦LOCK IN🪦FOR REAL🪦THIS TIME🪦NO MORE IDEAS🪦ONE MOUSE ONLY🪦' },
  // "now I'm getting prompt insecurity" and "prompt godhood" (research/prompts.md 4.36, 4.37).
  { day: 14, text: '📉LIVE📉PROMPT INSECURITY📉BUT ALSO PROMPT GODHOOD📉COOKING📉PULL UP📉' },
  { day: 15, text: '⏳LIVE⏳ALERT⏳SHIPPING THIS WEEK⏳TRUST⏳DONT ASK⏳PULL UP⏳' },
  { day: 16, text: '🧯LIVE🧯ALERT🧯EVERYTHING IS FINE🧯THE GUYS ARE COOKING🧯DONT LOOK AT THE BILL🧯' },
  { day: 17, text: '🚨LIVE🚨ALERT🚨GO GO GO🚨EVERY TERMINAL🚨NO SLEEP🚨IT WILL BE OUT🚨PLEASE🚨' },
  // "and remember, don't use your brain. use AI. bye." (research/prompts.md 4.41).
  { day: 18, text: '🫠LIVE🫠ALMOST🫠SO CLOSE🫠DONT USE YOUR BRAIN🫠USE AI🫠PULL UP🫠' },
  // No day is the last (user, 2026-12-19: "let's not have a time limit or fail state"): days 19 and 20 said one was.
  { day: 19, text: '🧨LIVE🧨ALERT🧨NO PRESSURE🧨ALL THE PRESSURE🧨COOKING🧨PULL UP🧨' },
  // "once i'm done with this game, everybody's fired", verbatim as quoted by @RezAIT00 (research/twitter.md 4).
  { day: 20, text: '🏁LIVE🏁DAY 20🏁STILL COOKING🏁EVERYBODY IS FIRED AFTER🏁PULL UP🏁' },
]

const STAGE_TITLES: Title[] = [
  // "Zero knowledge, Zero lines of code" (his post, research/prompts.md 3.2).
  { stage: 'novelty', text: '💡LIVE💡ALERT💡NEW PROJECT💡VIBE CODE💡ROBLOX GAME💡ZERO LINES OF CODE💡PULL UP💡' },
  { stage: 'novelty', text: '🧠LIVE🧠ALERT🧠DONT USE YOUR BRAIN🧠USE AI🧠ROBLOX🧠COOKING🧠' },
  // His Dec 9 title, verbatim (research/prompts.md 3.7): "MAYBE VIBECODE" in the first days he does.
  {
    stage: 'novelty',
    text:
      '🍥LIVE🍥ALERT🍥DRAMA🍥NEWS🍥VIDEOS🍥REACTS🍥LOCK IN🍥GAMES🍥MAYBE VIBECODE🍥NEW IDEAS🍥PULL UP🍥QUICKLY🍥' +
      'BEFORE TOO LATE🍥',
  },
  { stage: 'novelty', text: '📦LIVE📦IT IS A BOX📦GOTY📦MAKE NO MISTAKES📦LOOK AT THE BOX📦' },
  { stage: 'middle', text: '🎰LIVE🎰GAMBA🎰WHILE THEY COOK🎰DONT WATCH THE CODE🎰PULL UP🎰' },
  // "I want to know who's failing and who needs to be fired" (research/prompts.md 2.25).
  { stage: 'middle', text: '🏢LIVE🏢ALERT🏢BOARD MEETING🏢WHO IS FAILING🏢WHO IS FIRED🏢' },
  { stage: 'middle', text: '🔫LIVE🔫DEADWATCH🔫GACHA🔫CODE OFF STREAM🔫CHAT IS HERE🔫FOR NOW🔫' },
  { stage: 'playtest', text: '🐭LIVE🐭PLAYTEST🐭THE GAME IS A GAME NOW🐭DONT LOOK DOWN🐭BUGS ARE CONTENT🐭' },
  { stage: 'playtest', text: '🐞LIVE🐞BUG HUNT🐞IF IT FLIES WE FIX IT🐞PULL UP🐞' },
  { stage: 'playtest', text: '🎬LIVE🎬ABSOLUTE CINEMA🎬PLAYTEST🎬NOBODY TOUCH ANYTHING🎬' },
]

const EVENT_TITLES: Title[] = [
  { event: 'afterDeadStream', text: '🔁LIVE🔁WE ARE BACK🔁CHAT CAME BACK🔁RIGHT??🔁HELLO??🔁' },
  { event: 'broke', text: '🪙LIVE🪙ALERT🪙NO MONEY🪙DEADWATCH ARC🪙FREE CONTENT🪙PULL UP🪙' },
]

export const stageOfTier = (tier: number): TitleStage => (tier <= 2 ? 'novelty' : tier <= 6 ? 'middle' : 'playtest')

/** His game is out, and this is the so-manyth day after that (0 is the first): one after the other, whatever else is so. */
export const titleAfter = (nth: number, day: number): string => AFTER_TITLES[nth % AFTER_TITLES.length]!.replace('{day}', String(day))

/**
 * Today's title, picked as the stream goes live: an event's title if one applies (the day after a dead stream, a day
 * that opens broke); else the day's own title if it has no stage or the run is in its stage; else a title of the
 * run's stage, by day.
 */
export function pickTitle(day: number, stage: TitleStage, event: TitleEvent | null): string {
  const ev = event && EVENT_TITLES.find((t) => t.event === event)
  if (ev) return ev.text
  const own = DAY_TITLES.find((t) => t.day === day)
  if (own && (!own.stage || own.stage === stage)) return own.text
  const pool = STAGE_TITLES.filter((t) => t.stage === stage)
  return pool[(day - 1) % pool.length]!.text
}
