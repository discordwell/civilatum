// The work laptop's own chrome copy: window titles, status bars, notices and the small bureaucratic jokes.
// Game text (emails, pings, meetings, alerts) comes from the sim; this file is only the desktop around it.
import type { EmailAction } from '../../sim/types'

/** The rubber stamp on an email once it is dealt with, by what was done to it. */
export const DONE_STAMP: Record<EmailAction, string> = {
  respond: 'Sent',
  archive: 'Archived',
}

export const STAMP_SUB = {
  done: ['Entered into the record', 'Filed in triplicate', 'Nobody will read this', 'Retained for 75 years'],
  // (user, 2026-11-30) "Responding to something you should have archived costs little but time."
  unneeded: ['Nobody needed that', 'Filed with the other nods', 'They did not read it either'],
  deputy: ['On your behalf, sort of', 'Signed with your name', 'It cc\'d the whole bureau'],
  missed: ['Noted in your file', 'They have escalated', 'Auto-flagged: unresponsive'],
  phish: ['Security has been notified', 'You will be retrained', 'Mandatory training assigned'],
}

/** Toolbar buttons that exist because they always have. Clicking one puts a reply in the status bar. */
export const TOOLBAR_JOKES: Record<string, string> = {
  'New message': 'New messages require Form OCIO-12 (Request to Correspond). Form requested.',
  'Reply all': 'Reply all is disabled after the Incident of 2019.',
  Forward: 'Forwarding is a records event. A records officer will contact you.',
  'Records hold': 'This mailbox is already on 14 records holds.',
  Search: 'Search is FOIA-discoverable. So is this message.',
}

export const FOLDERS = [
  { name: 'Drafts', count: 4 },
  { name: 'Sent' },
  { name: 'Deleted', note: 'Nothing is ever deleted' },
]

/** The agency notice that never goes away. Each acknowledgment summons the next one. */
export interface AgencyNotice {
  text: string
  check?: string
  small: string
  yes: string
  no: string
}
export const NOTICES: AgencyNotice[] = [
  {
    text: 'Acknowledge the updated Rules of Behavior (v14.{v}) to keep using this system.',
    check: 'I have read and understood all 46 pages',
    small: 'Reminder 3 of 3. Reminder 4 of 3 follows.',
    yes: 'I acknowledge',
    no: 'Read all 46 pages',
  },
  {
    text: 'Your acknowledgment has been received. Please acknowledge receipt of your acknowledgment.',
    check: 'I acknowledge that I acknowledged',
    small: 'Acknowledgments are retained for 75 years.',
    yes: 'I acknowledge',
    no: 'Why',
  },
  {
    text: 'Mandatory: 2026 Insider Threat Awareness survey (est. 45 min). Question 1: are you an insider threat?',
    small: 'Answers are anonymous and attached to your name.',
    yes: 'No',
    no: 'Remind me in 1 hr',
  },
  {
    text: '31 updates are ready. Your device will restart in 41 days whether you like it or not.',
    small: 'Do not power off your device. Do not power on your device.',
    yes: 'Restart later',
    no: 'Restart much later',
  },
  {
    text: 'Thank you. A new version of the Rules of Behavior is now available.',
    small: 'This notice is a courtesy and cannot be dismissed.',
    yes: 'OK',
    no: 'What changed',
  },
]

/** Lines from the Rules of Behavior, for whoever clicks "Read all 46 pages". */
export const RULES_PAGES = [
  'Section 1.1. "System" means this system, any other system, and the concept of systems.',
  'Section 2.4. Users shall not use government equipment to develop video games, including strategy games, including hex-based ones.',
  'Section 3.2. Users shall lock their workstation when leaving it, and shall not leave it.',
  'Section 7.9. Personal use is monitored. Monitoring is personal use.',
  'Section 12.1. Acknowledging these rules constitutes having read them.',
]

/** People in Slacker's direct messages when nobody is pinging you. Fictional, every one. */
export const CONTACTS = [
  { name: 'Deputy Secretary (Office)', status: 'In a meeting', tone: 'busy' },
  { name: 'Your deputy', status: 'Answering your mail', tone: 'busy' },
  { name: 'IT Service Desk', status: 'Away since 2019', tone: 'away' },
  { name: 'Records Officer', status: 'Watching', tone: 'on' },
] as const

/**
 * (user, 2026-11-30) "Maybe like a second tab, 'Slacker' (slack reference) that you have to switch to." Slacker's
 * chrome: the workspace and the channels nobody reads. Its look nods to a well-known team chat app without its logo,
 * colours or name: the mark is a hammock.
 */
export const SLACKER = {
  workspace: 'Treasury OCIO',
  plan: 'FedRAMP Moderate (pending)',
  search: 'Search Treasury OCIO (discoverable)',
  channels: ['all-hands-mandatory-ish', 'incident-bridge', 'records-retention', 'cafeteria-feedback', 'random-but-approved'],
  composer: 'Replies are on 1, 2 and 3',
  caughtUp: 'You are all caught up.',
  caughtUpSub: 'Enjoy it. Someone is typing.',
  suggested: 'Suggested replies',
  toAnswer: 'to answer',
  bot: 'Slackerbot', // says the work laptop's one-line replies while Slacker is in front
  onlyYou: 'Only visible to you',
} as const

/** Mail from before the run that nobody will ever answer, under "Older". Not game items: no actions, no clock. */
export const OLD_MAIL = [
  { from: 'Records Management', when: 'Mon', subject: 'Your annual records training is 214 days overdue (module 3 of 14)', due: 'Overdue', share: 1, overdue: true },
  { from: 'Designated Agency Ethics Official', when: 'Tue', subject: 'Reminder: outside activities disclosure (Form OCIO-450). Hobbies that use agency hours count.', due: 'Due Friday', share: 0.3 },
  { from: 'Office of Legislative Affairs', when: 'Wed', subject: 'Staff question for hearing prep: "what is vibe coding, and does the CIO do it?"', due: 'Due Thursday', share: 0.4 },
  { from: 'Facilities, 4th Floor', when: 'Mon', subject: 'The fridge will be emptied Friday at 5:00 PM. This includes the yogurt.', due: 'Due Friday', share: 0.2 },
  { from: 'Parking Services', when: 'Last Thu', subject: 'Your parking permit has been reassigned to the space heater in B-12', due: 'No action possible', share: 0 },
]

/**
 * Said once, over the list. (user, 2026-11-28) "Too many words." (user, 2026-11-30) "Respond or archive": a few words,
 * since the keys mash a reply into every email and some do not want one.
 */
export const MAIL_TIP = 'Not every email wants a reply.'

/** The status bar under the inbox. */
export const INBOX_STATUS = ['All mail is a federal record.', 'Mailbox 97% full.', 'FIPS mode: on. Fun mode: off.']

/** Flavor under a healthy SOC tile, picked per system. */
export const NOMINAL = ['Nominal', 'Nominal', 'Nominal', 'Nominal since 1987', 'Nominal (allegedly)', 'Patched in 2014', 'Nominal, loud fan']

/** The SOC console before the hackers arrive. Smug. */
export const SOC_QUIET = {
  banner: 'All clear',
  line: 'Zero findings. Best-run network in government.',
  adversary: 'none (that we know of)',
  log: [
    'Weekly scan complete. 0 findings. Scanner last updated 2019.',
    'Firewall rule "allow all" reviewed and approved.',
    'Pen test postponed. Confidence remains high.',
  ],
}

/** What the meeting bar calls the room. */
export const CALL_APP = 'Conferral'
// (user, 2026-11-30) "Maybe like a second tab, 'Slacker' (slack reference)."
export const CHAT_APP = 'Slacker'
export const MAIL_APP = 'Correspondence Web Access - FIPS Mode'
export const SOC_APP = 'Watchfloor SOC Console 4.2'

/**
 * (user, 2026-11-27) "[the feed] has the advantage that you don't have to get up and get back in." (user,
 * 2026-11-28) "it locks and you have to sit down and unlock it or at least it could be until you get a code."
 * "Too many words." The lock screen says what to do with a padlock, four boxes and the phone: these few words are
 * the phone's text and what a screen reader hears.
 */
export const LOCK_SCREEN = {
  label: 'The work laptop is locked. Type the code texted to your phone.',
  sender: 'AgencyPass',
  waiting: 'Sending your code',
} as const
