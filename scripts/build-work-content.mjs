#!/usr/bin/env node
// Builds src/content/work.ts from the writers' final work-laptop drafts.
//
//   node scripts/build-work-content.mjs [emails.final.json] [pings-meetings.final.json] [--out src/content/work.ts]
//
// With no paths it reads both finals from writing/work/. Every item is checked against content/types.ts (enums, one right action per
// email, three ping replies with one or two good, sane lengths, ids unique across the shared seen list). The tables
// below hold the few editorial changes the drafts need; a table entry that matches nothing is reported as stale, and
// any rule an item breaks fails the build with nothing written.
//
// It also reads two other units' files: a colleague may not share a full name with a neighbour
// (src/content/neighbors.ts), and the chat app may not share a name with the public feed site (src/content/feed.ts).
//
// Bureau names differ across the drafts on purpose and are left as written: different names for the bureau are
// funnier (user, 2026-11-27).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DRAFTS = ['emails.final.json', 'pings-meetings.final.json']

// The drafts' kinds and the one right action each was written for.
const RIGHT_ACTIONS = { reply: ['reply'], approval: ['approve', 'deny'], fyi: ['archive'], phish: ['report'] }
// (user, 2026-11-30) "Approve/deny/reply/archive/phish = confusing. Respond or archive." The game's kinds (sim/types.ts
// EmailKind): mail that wanted a reply, an approval or a denial is an `ask` and wants a response; FYIs and phish want
// Archive.
const GAME_KIND = { reply: 'ask', approval: 'ask', fyi: 'fyi', phish: 'phish' }
const TAGS = ['it', 'incident', 'hr', 'budget', 'congress', 'press', 'legal', 'vendor', 'facilities']
const URGENCIES = [1, 2, 3]
const PING_CONTEXTS = ['any', 'incident', 'heat', 'away', 'meeting']
const MEETING_CONTEXTS = ['any', 'incident', 'heat']
const DURATIONS = [30, 60]
const HEAT_STAGES = 4 // job.heatStage runs 0..4 (stages at heat 20/40/60/80)
const TOKENS = ['{attacker}', '{attackerSlug}'] // filled by sim/systems/work/shared.ts fillText
const MEETINGS_PER_DAY = 3 // WORK.meeting.perDay[1]: day 1 must have at least this many meetings to draw from

// [min, max] characters. Sized to the work laptop's rows and buttons, with room above the longest draft line.
const LEN = {
  id: [2, 48],
  personName: [3, 40],
  role: [3, 60],
  chatApp: [3, 40],
  fromName: [2, 60],
  address: [6, 80],
  subject: [8, 64],
  body: [20, 240],
  replyText: [1, 80],
  tell: [10, 80],
  pingText: [20, 120],
  pingReply: [1, 40],
  title: [10, 60],
  question: [10, 90],
  bluff: [10, 70],
}

// ---- Editorial tables ----------------------------------------------------------------------------------------

// The drafts' "Squawk for Government" shares its name with the feed site, Squawk; the chat app is Slacker.
// (user, 2026-11-30) "Maybe like a second tab, 'Slacker' (slack reference) that you have to switch to."
const CHAT_APP_RENAME = new Map([['Squawk for Government', 'Slacker']])

// Colleagues renamed because a neighbour already has the name.
const PERSON_RENAME = new Map([['Dana Whitcombe', 'Marcia Fendle']])

// Text edits: `from` must occur in that item's field. The incident picks the attacker at runtime and the SOC panel
// names it, so mail that means "the people in our network right now" names whoever that is. The Midnight Auditors
// rebrand (back-through-a-different-door, phish-hackers-pull-request) and the intel codename GRIEVOUS OTTER are
// jokes about other names and stay.
const TEXT_EDITS = [
  { id: 'attackers-left-a-readme', field: 'body', from: 'Velvet Ransom', to: '{attacker}' },
  { id: 'phish-rate-your-breach', field: 'from.name', from: 'Velvet Ransom', to: '{attacker}' },
  { id: 'phish-rate-your-breach', field: 'from.address', from: 'velvet-ransom', to: '{attackerSlug}' },
  { id: 'phish-rate-your-breach', field: 'body', from: 'Velvet Ransom', to: '{attacker}' },
]

// (user, 2026-11-30) An approval is now answered by responding, so each carries the reply that makes the drafts' call:
// the approve or the deny is in its words. Every approval needs one; an entry for anything else is a problem.
const APPROVAL_REPLIES = new Map([
  ['renew-antivirus-no-change', 'Approved. Renew it as is. Boring is the dream.'],
  ['leave-request-two-days', 'Approved. Enjoy the two days. Do not check email.'],
  ['travel-blockchain-synergy-maui', 'Denied. Synergize from your desks, please.'],
  ['gaming-gpus-for-spreadsheets', 'No. The spreadsheets will lag with dignity.'],
  ['require-mfa-admin-accounts', 'Yes. Today. Retire admin/admin with full honors.'],
  ['domain-admin-for-new-intern', 'No. The intern gets a stapler and our trust.'],
  ['take-bfc-payments-offline', 'GO. Take them offline now. I will brief upstairs.'],
  ['vendor-breach-notice-72h', 'Approved. Send it now, well before hour 71.'],
  ['vendor-disable-logging', 'Absolutely not. Logging stays on. Note who asked.'],
  ['hacker-proof-usb-stick', 'Denied. We have skull stickers at home.'],
  ['activate-forensics-retainer', 'Approved. Let them do forensics. That is the deal.'],
  ['soc-overtime-and-pizza', 'Approved. Make it two pizzas. Morale is a control.'],
  ['claude-autoreply-all-cio-email', 'No. Delete the reply-all. Then delete the draft of it.'],
  ['expense-claude-credits-civilatum', 'Withdrawn. I will cover that one myself. Quietly.'],
  ['reset-every-admin-password', 'Approved. Reset them all tonight. Kick them out.'],
  ['delete-civilatum-repo', 'No. Litigation hold. Nobody touches the repo.'],
  ['civilatum-poster-at-hearing', 'No. The poster stays home, laminated or not.'],
  ['bring-bfc-back-online', 'Approved. Flip the switch, and watch it closely.'],
])

// Tags removed. Mail tagged `incident` waits until the breach is live; this one is the day-1 "probably nothing" that
// comes before it.
const TAG_DROPS = [{ id: 'fridge-logins-probably-nothing', tag: 'incident' }]

// Meetings' first day: incident meetings from day 2 (the breach starts on day 2), heat meetings from day 3.
const MEETING_FIRST_DAY = { any: 1, incident: 2, heat: 3 }
// Meetings that fit no context but presume you have been at this a while.
const MEETING_LATER = new Map([
  ['mtg-soc-shift-handoff', 2], // the night shift has already watched you commit
  ['mtg-performance-calibration', 2], // "your 'Away' time is up 340%"
  ['mtg-coffee-chat-hr', 2], // colleagues already find you distracted
  ['mtg-chief-of-staff-1on1', 2], // "how are you spending your time these days?"
  ['mtg-budget-formulation', 2], // "neighbor reimbursement", and the hackers' budget
  ['mtg-all-hands-resilience', 2], // "coming back online, as a bureau"
])

// ---- Paths -----------------------------------------------------------------------------------------------------

function parseArgs(argv) {
  const drafts = []
  let out = join(ROOT, 'src/content/work.ts')
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out = resolve(argv[++i] ?? '')
    else drafts.push(resolve(argv[i]))
  }
  return { emails: drafts[0] ?? defaultDraft(DRAFTS[0]), pings: drafts[1] ?? defaultDraft(DRAFTS[1]), out }
}

function defaultDraft(name) {
  const file = join(ROOT, 'writing', 'work', name)
  return existsSync(file) ? file : null
}

/** The names other units own: the nine neighbours and the feed site. */
export function readCast(root = ROOT) {
  const neighbors = readFileSync(join(root, 'src/content/neighbors.ts'), 'utf8')
  const feed = readFileSync(join(root, 'src/content/feed.ts'), 'utf8')
  return {
    neighborNames: [...neighbors.matchAll(/^\s*name:\s*(['"])(.*)\1,?\s*$/gm)].map((m) => m[2]),
    feedSiteName: feed.match(/FEED_SITE_NAME\s*=\s*(['"])(.*?)\1/)?.[2] ?? null,
  }
}

// ---- Curation ----------------------------------------------------------------------------------------------------

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
function setPath(obj, path, value) {
  const keys = path.split('.')
  const last = keys.pop()
  keys.reduce((o, k) => o[k], obj)[last] = value
}
const strings = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : [])
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Check the drafts and apply the editorial tables. `cast` is readCast()'s result.
 * Returns the tables for work.ts, the rule breaks and the stale editorial entries, as plain sentences.
 */
export function curate(emailDraft, pingDraft, cast) {
  const problems = []
  const stale = []
  const bad = (where, msg) => problems.push(`${where}: ${msg}`)
  const only = (obj, where, allowed) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return bad(where, 'is not an object'), false
    for (const k of Object.keys(obj)) if (!allowed.includes(k)) bad(where, `unknown field "${k}"`)
    return true
  }
  const text = (v, where, field, [lo, hi]) => {
    if (typeof v !== 'string') return bad(where, `${field} is not a string`)
    if (v.trim() !== v || /\s{2}|\n/.test(v)) bad(where, `${field} has stray whitespace: ${JSON.stringify(v)}`)
    if (v.length < lo || v.length > hi) bad(where, `${field} is ${v.length} chars (want ${lo}-${hi}): ${v}`)
  }
  const oneOf = (v, where, field, allowed) => {
    if (!allowed.includes(v)) bad(where, `${field} is ${JSON.stringify(v)}, not one of ${allowed.join(', ')}`)
  }
  const ident = (v, where) => {
    text(v, where, 'id', LEN.id)
    if (typeof v === 'string' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) bad(where, `id "${v}" is not kebab-case`)
  }
  const tokens = (item, where) => {
    for (const s of strings(item)) for (const t of s.match(/\{[^}]*\}/g) ?? []) if (!TOKENS.includes(t)) bad(where, `unknown token ${t}`)
    return strings(item).some((s) => TOKENS.some((t) => s.includes(t)))
  }

  only(emailDraft, 'emails file', ['emails'])
  only(pingDraft, 'pings-meetings file', ['chatAppName', 'people', 'pings', 'meetings'])
  const list = (v, where) => (Array.isArray(v) && v.length > 0 ? structuredClone(v) : (bad(where, 'is missing or empty'), []))
  const emails = list(emailDraft?.emails, 'emails')
  const people = list(pingDraft?.people, 'people')
  const pings = list(pingDraft?.pings, 'pings')
  const meetings = list(pingDraft?.meetings, 'meetings')

  // Editorial tables first, so the checks see the text that ships.
  let chatAppName = pingDraft?.chatAppName
  if (CHAT_APP_RENAME.has(chatAppName)) chatAppName = CHAT_APP_RENAME.get(chatAppName)
  else for (const name of CHAT_APP_RENAME.keys()) stale.push(`chat app rename: the drafts' app is not called "${name}"`)
  for (const [from, to] of PERSON_RENAME) {
    const p = people.find((x) => x?.name === from)
    if (p) p.name = to
    else stale.push(`person rename: nobody is called "${from}"`)
  }
  for (const e of TEXT_EDITS) {
    const item = [...emails, ...pings, ...meetings].find((x) => x?.id === e.id)
    const v = getPath(item, e.field)
    if (typeof v === 'string' && v.includes(e.from)) setPath(item, e.field, v.replaceAll(e.from, e.to))
    else stale.push(`text edit: ${e.id} ${e.field} has no "${e.from}"`)
  }
  for (const d of TAG_DROPS) {
    const item = emails.find((x) => x?.id === d.id)
    if (Array.isArray(item?.tags) && item.tags.includes(d.tag)) item.tags = item.tags.filter((t) => t !== d.tag)
    else stale.push(`tag drop: ${d.id} has no tag "${d.tag}"`)
  }
  for (const id of MEETING_LATER.keys()) if (!meetings.some((m) => m?.id === id)) stale.push(`meeting day: no meeting "${id}"`)
  for (const id of APPROVAL_REPLIES.keys()) {
    const e = emails.find((x) => x?.id === id)
    if (e?.kind !== 'approval') bad(`approval reply "${id}"`, e ? `is for a ${e.kind} email` : 'matches no email')
  }

  // The cast.
  text(chatAppName, 'chatAppName', 'name', LEN.chatApp)
  if (!cast.feedSiteName) bad('src/content/feed.ts', 'FEED_SITE_NAME not found')
  else if (typeof chatAppName === 'string' && new RegExp(`\\b${escapeRe(cast.feedSiteName)}\\b`, 'i').test(chatAppName))
    bad('chatAppName', `"${chatAppName}" shares a name with the feed site "${cast.feedSiteName}"`)
  if (cast.neighborNames.length === 0) bad('src/content/neighbors.ts', 'no neighbour names found')
  for (const [i, p] of people.entries()) {
    const where = `people[${i}] ${p?.id}`
    if (!only(p, where, ['id', 'name', 'role'])) continue
    ident(p.id, where)
    text(p.name, where, 'name', LEN.personName)
    text(p.role, where, 'role', LEN.role)
  }
  const castIds = new Set(people.map((p) => p?.id))
  if (castIds.size !== people.length) bad('people', 'ids repeat')
  if (new Set(people.map((p) => p?.name)).size !== people.length) bad('people', 'names repeat')
  const colleagues = [...people.map((p) => p?.name), ...emails.map((e) => String(e?.from?.name ?? '').split(',')[0])]
  for (const name of new Set(colleagues.filter(Boolean))) {
    const twin = cast.neighborNames.find((n) => sameName(n, name))
    if (twin) bad('cast', `colleague "${name}" shares a full name with the neighbour "${twin}"; add them to PERSON_RENAME or rename the sender`)
  }
  for (const from of PERSON_RENAME.keys()) {
    const first = from.split(' ')[0]
    const hit = strings([emails, pings, meetings]).find((s) => new RegExp(`\\b${escapeRe(first)}\\b`).test(s))
    if (hit) bad('cast', `"${first}" was renamed but is still named in: ${hit}`)
  }

  for (const [i, e] of emails.entries()) {
    const where = `emails[${i}] ${e?.id}`
    if (!only(e, where, ['id', 'from', 'subject', 'body', 'kind', 'correct', 'replyText', 'urgency', 'minDay', 'tags', 'heatMin', 'tell', 'opening'])) continue
    ident(e.id, where)
    if (only(e.from, `${where} from`, ['name', 'address'])) {
      text(e.from.name, where, 'from.name', LEN.fromName)
      text(e.from.address, where, 'from.address', LEN.address)
      if (typeof e.from.address === 'string' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.from.address)) bad(where, `from.address "${e.from.address}" is not an address`)
    }
    text(e.subject, where, 'subject', LEN.subject)
    text(e.body, where, 'body', LEN.body)
    oneOf(e.kind, where, 'kind', Object.keys(RIGHT_ACTIONS))
    oneOf(e.correct, where, 'correct', RIGHT_ACTIONS[e.kind] ?? [])
    if (e.kind === 'reply') text(e.replyText, where, 'replyText', LEN.replyText)
    else if (e.replyText !== undefined) bad(where, `a ${e.kind} email has replyText`)
    if (e.kind === 'approval') {
      if (APPROVAL_REPLIES.has(e.id)) text(APPROVAL_REPLIES.get(e.id), where, 'approval reply', LEN.replyText)
      else bad(where, 'is an approval with no entry in APPROVAL_REPLIES')
    }
    oneOf(e.urgency, where, 'urgency', URGENCIES)
    if (!Number.isInteger(e.minDay) || e.minDay < 1) bad(where, `minDay is ${e.minDay}`)
    if (!Array.isArray(e.tags) || e.tags.length === 0) bad(where, 'has no tags')
    else {
      for (const t of e.tags) oneOf(t, where, 'tag', TAGS)
      if (new Set(e.tags).size !== e.tags.length) bad(where, 'tags repeat')
    }
    if (e.heatMin !== undefined && !(Number.isInteger(e.heatMin) && e.heatMin >= 1 && e.heatMin <= HEAT_STAGES)) bad(where, `heatMin is ${e.heatMin} (want 1-${HEAT_STAGES})`)
    if (e.kind === 'phish') text(e.tell, where, 'tell', LEN.tell)
    else if (e.tell !== undefined) bad(where, `a ${e.kind} email has a tell (phish only)`)
    if (tokens(e, where) && !e.tags?.includes('incident')) bad(where, 'names the attacker but is not tagged incident (it could arrive before the breach)')
  }

  // The run's first email (sim work/emails deliver) says who you are, so it has to be able to arrive on day 1.
  const opening = emails.filter((e) => e?.opening !== undefined)
  if (opening.length !== 1 || opening[0].opening !== true) bad('emails', `${opening.length} are marked opening (want one, set to true)`)
  else if (opening[0].minDay !== 1 || opening[0].heatMin !== undefined || opening[0].tags?.includes('incident')) bad(opening[0].id, 'is the opening email but cannot arrive on day 1')

  for (const [i, p] of pings.entries()) {
    const where = `pings[${i}] ${p?.id}`
    if (!only(p, where, ['id', 'from', 'text', 'replies', 'urgency', 'context'])) continue
    ident(p.id, where)
    if (!castIds.has(p.from)) bad(where, `from "${p.from}" is not in the cast`)
    text(p.text, where, 'text', LEN.pingText)
    oneOf(p.urgency, where, 'urgency', URGENCIES)
    oneOf(p.context, where, 'context', PING_CONTEXTS)
    if (!Array.isArray(p.replies) || p.replies.length !== 3) {
      bad(where, 'needs exactly 3 replies')
      continue
    }
    for (const [j, r] of p.replies.entries()) {
      const at = `${where} reply ${j}`
      if (!only(r, at, ['text', 'good', 'leak'])) continue
      text(r.text, at, 'text', LEN.pingReply)
      if (typeof r.good !== 'boolean') bad(at, 'good is not a boolean')
      if (r.leak !== undefined && r.leak !== true) bad(at, `leak is ${JSON.stringify(r.leak)} (omit it or set true)`)
      if (r.leak === true && r.good) bad(at, 'a good reply cannot leak')
    }
    const good = p.replies.filter((r) => r?.good === true).length
    if (good < 1 || good > 2) bad(where, `has ${good} good replies (want 1-2)`)
    if (new Set(p.replies.map((r) => r?.text)).size !== 3) bad(where, 'replies repeat')
    if (tokens(p, where) && p.context !== 'incident') bad(where, 'names the attacker outside the incident context')
  }

  for (const [i, m] of meetings.entries()) {
    const where = `meetings[${i}] ${m?.id}`
    if (!only(m, where, ['id', 'title', 'organizer', 'durationMin', 'minDay', 'context', 'callouts'])) continue
    ident(m.id, where)
    text(m.title, where, 'title', LEN.title)
    if (!castIds.has(m.organizer)) bad(where, `organizer "${m.organizer}" is not in the cast`)
    oneOf(m.durationMin, where, 'durationMin', DURATIONS)
    m.context ??= 'any'
    oneOf(m.context, where, 'context', MEETING_CONTEXTS)
    if (m.minDay !== undefined && !(Number.isInteger(m.minDay) && m.minDay >= 1)) bad(where, `minDay is ${m.minDay}`)
    if (!Array.isArray(m.callouts) || m.callouts.length < 2) {
      bad(where, 'needs at least 2 callouts')
      continue
    }
    for (const [j, c] of m.callouts.entries()) {
      const at = `${where} callout ${j}`
      if (!only(c, at, ['question', 'bluff'])) continue
      text(c.question, at, 'question', LEN.question)
      text(c.bluff, at, 'bluff', LEN.bluff)
    }
    if (new Set(m.callouts.map((c) => c?.question)).size !== m.callouts.length) bad(where, 'callout questions repeat')
    const named = tokens(m, where)
    if (named && m.context !== 'incident') bad(where, 'names the attacker outside the incident context')
    // A named attacker needs the breach under way when the day is planned at 9:00; it starts at 10:00 on day 2.
    m.minDay = Math.max(m.minDay ?? 1, MEETING_FIRST_DAY[m.context] ?? 1, MEETING_LATER.get(m.id) ?? 1, named ? 3 : 1)
  }
  if (meetings.filter((m) => m?.minDay === 1).length < MEETINGS_PER_DAY) bad('meetings', `fewer than ${MEETINGS_PER_DAY} can be booked on day 1`)

  // Emails, pings and meetings share one seen list (work.seenContent), so their ids must not collide.
  const ids = [...emails, ...pings, ...meetings].map((x) => x?.id)
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) bad('ids', `"${id}" is used more than once`)

  // The game's kinds: an approval becomes an ask with its reply from APPROVAL_REPLIES; the drafts' `correct` goes.
  const shipped = emails.map(({ correct: _correct, ...e }) => ({
    ...e,
    kind: GAME_KIND[e.kind],
    ...(e.kind === 'approval' ? { replyText: APPROVAL_REPLIES.get(e.id) } : {}),
  }))

  return { tables: { chatAppName, people, emails: shipped, pings, meetings }, problems, stale }
}

// ---- Rendering ---------------------------------------------------------------------------------------------------

const q = JSON.stringify
const fields = (pairs) => `{ ${pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`).join(', ')} }`

const renderPerson = (p) => fields([['id', q(p.id)], ['name', q(p.name)], ['role', q(p.role)]])
const renderEmail = (e) =>
  fields([
    ['id', q(e.id)],
    ['from', fields([['name', q(e.from.name)], ['address', q(e.from.address)]])],
    ['subject', q(e.subject)],
    ['body', q(e.body)],
    ['kind', q(e.kind)],
    ['replyText', e.replyText === undefined ? undefined : q(e.replyText)],
    ['urgency', e.urgency],
    ['minDay', e.minDay],
    ['tags', `[${e.tags.map(q).join(', ')}]`],
    ['heatMin', e.heatMin],
    ['tell', e.tell === undefined ? undefined : q(e.tell)],
    ['opening', e.opening],
  ])
const renderPing = (p) =>
  fields([
    ['id', q(p.id)],
    ['from', q(p.from)],
    ['text', q(p.text)],
    ['replies', `[${p.replies.map((r) => fields([['text', q(r.text)], ['good', r.good], ['leak', r.leak ? true : undefined]])).join(', ')}]`],
    ['urgency', p.urgency],
    ['context', q(p.context)],
  ])
const renderMeeting = (m) =>
  fields([
    ['id', q(m.id)],
    ['title', q(m.title)],
    ['organizer', q(m.organizer)],
    ['durationMin', m.durationMin],
    ['minDay', m.minDay],
    ['context', q(m.context)],
    ['callouts', `[${m.callouts.map((c) => fields([['question', q(c.question)], ['bluff', q(c.bluff)]])).join(', ')}]`],
  ])
const rows = (items, render) => items.map((x) => `  ${render(x)},\n`).join('')

function render(t, sources) {
  return `// GENERATED by scripts/build-work-content.mjs from ${sources.join(' and ')}.
// Do not edit by hand: fix the drafts or the script's editorial tables and rerun it. Owner: work.
// The job's text: mail, the chat cast and their pings, and the meetings on the calendar. \`{attacker}\` and
// \`{attackerSlug}\` are filled at runtime from state.incident.attacker. Bureau names differ across the content on
// purpose (user, 2026-11-27). Everyone here is fictional.
import type { EmailDef, MeetingDef, PersonDef, PingDef } from './types'

export const CHAT_APP_NAME = ${q(t.chatAppName)}

export const PEOPLE: PersonDef[] = [
${rows(t.people, renderPerson)}]

export const EMAILS: EmailDef[] = [
${rows(t.emails, renderEmail)}]

export const PINGS: PingDef[] = [
${rows(t.pings, renderPing)}]

export const MEETINGS: MeetingDef[] = [
${rows(t.meetings, renderMeeting)}]
`
}

function main() {
  const { emails, pings, out } = parseArgs(process.argv.slice(2))
  for (const [path, name] of [[emails, DRAFTS[0]], [pings, DRAFTS[1]]]) {
    if (!path || !existsSync(path)) {
      console.error(`No ${name} found. Pass its path.`)
      process.exit(1)
    }
  }
  const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
  const { tables, problems, stale } = curate(read(emails), read(pings), readCast())
  for (const line of stale) console.warn(`editorial entry matches nothing (stale?): ${line}`)
  if (problems.length > 0) {
    for (const p of problems) console.error(p)
    console.error(`${problems.length} problem(s); nothing written.`)
    process.exit(1)
  }
  const source = (path) => relative(ROOT, path).replace(/^(\.\.\/)+/, '')
  writeFileSync(out, render(tables, [emails, pings].map(source)))
  const byDay = (items) => Object.entries(Object.groupBy(items, (x) => x.minDay)).map(([d, xs]) => `d${d}:${xs.length}`).join(' ')
  console.log(
    `wrote ${relative(process.cwd(), out)}: chat app "${tables.chatAppName}", ${tables.people.length} people, ` +
      `${tables.emails.length} emails (${byDay(tables.emails)}), ${tables.pings.length} pings, ` +
      `${tables.meetings.length} meetings (${byDay(tables.meetings)})`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
