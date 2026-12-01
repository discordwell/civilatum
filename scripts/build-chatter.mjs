#!/usr/bin/env node
// Builds src/content/chatter.ts from the writers' agent-chatter draft.
//
//   node scripts/build-chatter.mjs [draft.json] [--out src/content/chatter.ts]
//
// With no path it reads writing/work/agent-chatter.final.json. At agentVisibility 0 a question on a pane's last line is how the
// player spots a stopped agent, so idle questions must end in "?" and nothing a busy agent streams may. The tables
// below drop or reword the draft lines that break that; any other line that breaks a rule fails the build.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ERAS = ['ancient', 'classical', 'medieval', 'renaissance', 'industrial', 'information']
const BANDS = ['mild', 'medium', 'severe']
const EFFECTS = ['slop', 'lostProgress', 'heat', 'money', 'usage', 'jobSecurity']
const TURN_EFFECTS = ['waste', 'slop']
const MIN_PROMPT_CHARS = 24 // BASE_MODS.minPromptChars: a corpus prompt alone must be sendable
const CLASSIC = 'Should I proceed?'

const DROP = new Set([
  "Write(src/ai/advisor.ts) in-game advisor asks 'Should I proceed?'", // a working line quoting the idle question
  'Waiting on your input. No rush. (There is some rush.)', // asks nothing
  'Options: (1) proceed (2) proceed later (3) discuss. Choose one.', // reads like a decision card
])
// Idle questions reworded to end in "?" without losing the joke.
const REWRITE = new Map([
  ['I found two approaches. Please select one. Or both. Or neither.', 'I found two approaches. Which one? Or both? Or neither?'],
  ['Should barbarians be able to swim? Feels like your call.', 'Feels like your call: should barbarians be able to swim?'],
  ["Is 'Civilatum' final? It's in 3,000 strings.", "It's in 3,000 strings, so: is 'Civilatum' final?"],
  ["Holding until you've read the diff. It's 2,400 lines.", "Holding until you've read the diff. It's 2,400 lines. Ready?"],
  ['Good stopping point? Asking for my context window.', 'Asking for my context window: good stopping point?'],
  ['Waiting on approval. The approver is you. Hello.', 'Waiting on approval. The approver is you. Hello?'],
  ['Is this a good time? You appear to be in a meeting.', 'You appear to be in a meeting. Is this a good time?'],
  ['Should I proceed? (Asked previously. Status: unanswered.)', '(Asked previously. Status: unanswered.) Should I proceed?'],
  ['Should I keep going? I could keep going. Say the word.', 'I could keep going. Say the word. Should I keep going?'],
])

function parseArgs(argv) {
  let draft = null
  let out = join(ROOT, 'src/content/chatter.ts')
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out = resolve(argv[++i] ?? '')
    else draft = resolve(argv[i])
  }
  return { draft: draft ?? defaultDraft(), out }
}

function defaultDraft() {
  const file = join(ROOT, 'writing', 'work', 'agent-chatter.final.json')
  return existsSync(file) ? file : null
}

/** Curate the draft into the chatter tables. Returns the tables and the rule breaks, as plain sentences. */
export function curate(d) {
  const problems = []
  const used = new Set()
  // One terminal style, the way Claude Code prints a tool call: "Tool(arg) result", no colon.
  const style = (line) => line.replace(/^(\w+\((?:[^()]|\([^()]*\))*\)):\s/, '$1 ')
  const lines = (list, where) => {
    if (!Array.isArray(list) || list.length === 0) {
      problems.push(`${where} is missing or empty`)
      return []
    }
    const out = []
    for (const raw of list) {
      if (typeof raw !== 'string') {
        problems.push(`${where} has a non-string line`)
        continue
      }
      if (DROP.has(raw) || REWRITE.has(raw)) used.add(raw)
      if (DROP.has(raw)) continue
      const line = style(REWRITE.get(raw) ?? raw).trim()
      if (line && !out.includes(line)) out.push(line)
    }
    return out
  }
  const byKey = (obj, keys, where) => Object.fromEntries(keys.map((k) => [k, lines(obj?.[k], `${where}.${k}`)]))

  const working = byKey(d.working, ERAS, 'working')
  const tasks = byKey(d.tasks, ERAS, 'tasks')
  const drift = byKey(d.drift, BANDS, 'drift')
  const idle = lines(d.idleQuestions, 'idleQuestions')
  const limits = lines(d.limitMessages, 'limitMessages')
  const prompts = lines(d.prompts, 'prompts')
  if (!idle.includes(CLASSIC)) problems.push(`idleQuestions lacks "${CLASSIC}"`)
  else idle.unshift(...idle.splice(idle.indexOf(CLASSIC), 1))

  const permissions = []
  for (const p of d.permissionPrompts ?? []) {
    if (typeof p?.command !== 'string' || typeof p.risky !== 'boolean') problems.push(`permission ${JSON.stringify(p)} needs a command and a risky flag`)
    else if (permissions.some((q) => q.command === p.command)) problems.push(`permission "${p.command}" repeats`)
    else permissions.push({ command: p.command, risky: p.risky })
  }
  const offRails = []
  for (const o of d.offRails ?? []) {
    const effect = o?.effect ?? o?.effectHint
    if (!o?.id || !o.title || !o.description) problems.push(`off-rails ${JSON.stringify(o?.id)} needs an id, title and description`)
    else if (![1, 2, 3].includes(o.severity) || !EFFECTS.includes(effect)) problems.push(`off-rails ${o.id} has severity ${o.severity}, effect ${effect}`)
    else if (offRails.some((x) => x.id === o.id)) problems.push(`off-rails id ${o.id} repeats`)
    else offRails.push({ id: o.id, title: o.title, description: o.description, severity: o.severity, effect })
  }

  const turns = []
  for (const w of d.wrongTurns ?? []) {
    const ok = w?.id && w.turn && Array.isArray(w.follow) && w.follow.length > 0 && w.steered && w.landed
    if (!ok) problems.push(`wrong turn ${JSON.stringify(w?.id)} needs an id, a turn, follow lines, steered and landed`)
    else if (!TURN_EFFECTS.includes(w.effect)) problems.push(`wrong turn ${w.id} has effect ${w.effect}`)
    else if (turns.some((x) => x.id === w.id)) problems.push(`wrong turn id ${w.id} repeats`)
    else turns.push({ id: w.id, turn: style(w.turn), follow: w.follow.map(style), steered: w.steered, landed: w.landed, effect: w.effect })
  }
  if (turns.length === 0) problems.push('wrongTurns is empty')
  const nudges = lines(d.nudges, 'nudges')
  const rereads = lines(d.rereads, 'rereads')
  const research = lines(d.research, 'research')
  for (const line of research) if (!line.includes('{name}')) problems.push(`a research line names no research ({name}): ${line}`)

  const streamed = [
    ...ERAS.flatMap((e) => working[e]),
    ...BANDS.flatMap((b) => drift[b]),
    ...offRails.map((o) => o.description),
    ...turns.flatMap((w) => [w.turn, ...w.follow, w.steered, w.landed]),
    ...nudges,
    ...rereads,
    ...research,
  ]
  for (const line of streamed) if (line.endsWith('?')) problems.push(`a busy agent's line ends in "?": ${line}`)
  for (const line of idle) if (!line.endsWith('?')) problems.push(`an idle question does not end in "?": ${line}`)
  for (const p of prompts) if (p.length < MIN_PROMPT_CHARS) problems.push(`prompt is shorter than ${MIN_PROMPT_CHARS} chars: ${p}`)
  if (permissions.length === 0 || !permissions.some((p) => p.risky) || permissions.every((p) => p.risky)) problems.push('permissions need both safe and risky commands')
  if (offRails.length === 0) problems.push('offRails is empty')

  const stale = [...DROP, ...REWRITE.keys()].filter((line) => !used.has(line))
  // A player reads a wrong turn off the stream, so no wrong-turn line may also be an ordinary working line.
  const ordinary = new Set(ERAS.flatMap((e) => working[e]))
  for (const w of turns) for (const line of [w.turn, ...w.follow]) if (ordinary.has(line)) problems.push(`wrong turn ${w.id} repeats a working line: ${line}`)

  return { tables: { working, tasks, idle, permissions, drift, offRails, limits, prompts, turns, nudges, rereads, research }, problems, stale }
}

const list = (items, indent = '') => `[\n${items.map((x) => `${indent}  ${JSON.stringify(x)},\n`).join('')}${indent}]`
const record = (obj) => `{\n${Object.entries(obj).map(([k, v]) => `  ${k}: ${list(v, '  ')},\n`).join('')}}`

function render(t, source) {
  const perm = t.permissions.map((p) => `  { command: ${JSON.stringify(p.command)}, risky: ${p.risky} },\n`).join('')
  const turns = t.turns
    .map((w) => `  {\n    id: ${JSON.stringify(w.id)},\n    effect: ${JSON.stringify(w.effect)},\n    turn: ${JSON.stringify(w.turn)},\n    follow: [${w.follow.map((x) => JSON.stringify(x)).join(', ')}],\n    steered: ${JSON.stringify(w.steered)},\n    landed: ${JSON.stringify(w.landed)},\n  },\n`)
    .join('')
  const off = t.offRails
    .map((o) => `  { id: ${JSON.stringify(o.id)}, title: ${JSON.stringify(o.title)}, description: ${JSON.stringify(o.description)}, severity: ${o.severity}, effect: ${JSON.stringify(o.effect)} },\n`)
    .join('')
  return `// GENERATED by scripts/build-chatter.mjs from ${source}.
// Do not edit by hand: fix the draft or the script's editorial tables and rerun it. Owner: agents.
// Working and drift lines never end in "?" and idle questions always do, because a question on the last line is how
// a player at agentVisibility 0 spots an agent that stopped.
import type { OffRailsDef, PermissionDef, WrongTurnDef } from './types'

/** What the agents are building, by era. At tier t the agents build tier t + 1, whose era is ERAS[t]. */
export const ERAS = ${JSON.stringify(ERAS).replaceAll('"', "'").replaceAll(',', ', ')} as const
export type Era = (typeof ERAS)[number]

/** Lines a working agent streams, by the era it is building. */
export const WORKING_LINES: Record<Era, string[]> = ${record(t.working)}

/** Short names of what an agent is building, by era. Shown when a run starts. */
export const TASKS: Record<Era, string[]> = ${record(t.tasks)}

/** The last line of an agent that finished its run and stopped. The first one is the classic. */
export const IDLE_QUESTIONS: string[] = ${list(t.idle)}

/** Commands a working agent asks permission to run. Risky ones should be denied. */
export const PERMISSIONS: PermissionDef[] = [
${perm}]

/** Lines an autonomous agent streams past its run, by how far off the rails it is. */
export const DRIFT_LINES: Record<'mild' | 'medium' | 'severe', string[]> = ${record(t.drift)}

/** Incidents a drifting agent (or an allowed risky command) can cause. Effects scale with severity. */
export const OFF_RAILS: OffRailsDef[] = [
${off}]

/** Flavor shown when an agent's account runs out, before the plain status line. */
export const LIMIT_MESSAGES: string[] = ${list(t.limits)}

/** The prompt corpus, read in order: each keystroke types the next few characters. */
export const PROMPTS: string[] = ${list(t.prompts)}

/** Wrong turns a working agent takes mid-run, shown in its stream: prompt it then and it steers back. */
export const WRONG_TURNS: WrongTurnDef[] = [
${turns}]

/** What a working agent on course says to a message mid-run. */
export const NUDGE_LINES: string[] = ${list(t.nudges)}

/** What an agent says as it re-reads its context after a message mid-run. */
export const REREAD_LINES: string[] = ${list(t.rereads)}

/** Lines a working agent aimed at research streams instead of the game's, {name} the research. */
export const RESEARCH_LINES: string[] = ${list(t.research)}
`
}

function main() {
  const { draft, out } = parseArgs(process.argv.slice(2))
  if (!draft || !existsSync(draft)) {
    console.error('No agent-chatter.final.json found. Pass a path.')
    process.exit(1)
  }
  const { tables, problems, stale } = curate(JSON.parse(readFileSync(draft, 'utf8')))
  for (const line of stale) console.warn(`editorial entry matches no draft line (stale?): ${line}`)
  if (problems.length > 0) {
    for (const p of problems) console.error(p)
    console.error(`${problems.length} problem(s); nothing written.`)
    process.exit(1)
  }
  const source = relative(ROOT, draft).replace(/^(\.\.\/)+/, '')
  writeFileSync(out, render(tables, source))
  const count = (o) => Object.values(o).reduce((n, v) => n + v.length, 0)
  console.log(
    `wrote ${relative(process.cwd(), out)}: ${count(tables.working)} working, ${count(tables.tasks)} tasks, ${tables.idle.length} idle, ` +
      `${tables.permissions.length} permissions (${tables.permissions.filter((p) => p.risky).length} risky), ${count(tables.drift)} drift, ` +
      `${tables.offRails.length} off-rails, ${tables.limits.length} limits, ${tables.prompts.length} prompts, ` +
      `${tables.turns.length} wrong turns, ${tables.nudges.length} nudges, ${tables.rereads.length} rereads, ${tables.research.length} research`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
