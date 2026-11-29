#!/usr/bin/env node
// Builds src/content/cards.ts from the writers' decision-card drafts.
//
//   node scripts/build-cards.mjs [path ...] [--out src/content/cards.ts] [--strict]
//
// Each path is a directory (every *.final.json in it is read) or a single .json file. With no path, the script
// uses writing/cards/ in this repository.
// Every card is checked against DecisionCard (src/content/types.ts). Invalid cards are reported and left out;
// --strict makes any invalid card fail the build instead.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MAX_TIER = 6

// Bounds on text the decision panel has to fit. A card outside them reads badly or not at all.
const LIMITS = {
  id: [3, 80],
  topic: [3, 80],
  agent: [80, 1200],
  question: [8, 160],
  explanation: [20, 600],
  optionText: [3, 200],
  outcome: [3, 260],
}

function parseArgs(argv) {
  const paths = []
  let out = join(ROOT, 'src/content/cards.ts')
  let strict = false
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--out') out = resolve(argv[++i] ?? '')
    else if (arg === '--strict') strict = true
    else paths.push(resolve(arg))
  }
  return { paths, out, strict }
}

function defaultCardsDir() {
  const dir = join(ROOT, 'writing', 'cards')
  return existsSync(dir) ? dir : null
}

function draftFiles(paths) {
  const files = []
  for (const p of paths) {
    if (!existsSync(p)) {
      console.warn(`skip: ${p} does not exist`)
      continue
    }
    if (statSync(p).isDirectory()) {
      for (const name of readdirSync(p).sort()) if (name.endsWith('.final.json')) files.push(join(p, name))
    } else files.push(p)
  }
  return files
}

function checkText(problems, label, value, [lo, hi]) {
  if (typeof value !== 'string') problems.push(`${label} is not a string`)
  else if (value.trim().length < lo || value.length > hi) problems.push(`${label} is ${value.length} chars (want ${lo}..${hi})`)
}

/** Problems with one card, as plain sentences. Empty when the card is a valid DecisionCard. */
export function validateCard(card) {
  const problems = []
  if (card === null || typeof card !== 'object') return ['card is not an object']
  checkText(problems, 'id', card.id, LIMITS.id)
  checkText(problems, 'topic', card.topic, LIMITS.topic)
  checkText(problems, 'agent', card.agent, LIMITS.agent)
  checkText(problems, 'question', card.question, LIMITS.question)
  checkText(problems, 'explanation', card.explanation, LIMITS.explanation)
  if (![1, 2, 3].includes(card.difficulty)) problems.push(`difficulty ${JSON.stringify(card.difficulty)} is not 1, 2 or 3`)
  if (!Number.isInteger(card.tier) || card.tier < 0 || card.tier > MAX_TIER) problems.push(`tier ${JSON.stringify(card.tier)} is not 0..${MAX_TIER}`)
  if (!Array.isArray(card.options)) return [...problems, 'options is not a list']
  if (card.options.length < 2 || card.options.length > 3) problems.push(`has ${card.options.length} options (want 2 or 3)`)
  const correct = card.options.filter((o) => o && o.correct === true).length
  if (correct !== 1) problems.push(`has ${correct} correct options (want exactly 1)`)
  const optionIds = new Set()
  card.options.forEach((o, i) => {
    if (o === null || typeof o !== 'object') return problems.push(`option ${i + 1} is not an object`)
    checkText(problems, `option ${i + 1} id`, o.id, [1, 20])
    checkText(problems, `option ${i + 1} text`, o.text, LIMITS.optionText)
    checkText(problems, `option ${i + 1} outcome`, o.outcome, LIMITS.outcome)
    if (typeof o.correct !== 'boolean') problems.push(`option ${i + 1} correct is not a boolean`)
    if (optionIds.has(o.id)) problems.push(`option id ${JSON.stringify(o.id)} repeats`)
    optionIds.add(o.id)
  })
  return problems
}

/**
 * Card topics read as lowercase labels, like the rest of the home laptop's chrome ("reading the stack trace"). A
 * plain capitalised first word is lowered; a first word that is a name or code (A*, BFS, CI, Date.now) is kept.
 */
export function topicCase(topic) {
  return topic.replace(/^(A|An|[A-Z][a-z]+(?:-[a-z]+)*)(?=\s|$)/, (word) => word.toLowerCase())
}

/** Only the DecisionCard fields, in a fixed order, so drafts with extra notes still build a clean table. */
function normalize(card) {
  return {
    id: card.id,
    topic: topicCase(card.topic),
    difficulty: card.difficulty,
    tier: card.tier,
    agent: card.agent,
    question: card.question,
    options: card.options.map((o) => ({ id: o.id, text: o.text, correct: o.correct, outcome: o.outcome })),
    explanation: card.explanation,
  }
}

export function buildCards(files) {
  const cards = []
  const rejected = []
  const ids = new Set()
  for (const file of files) {
    let parsed
    try {
      parsed = JSON.parse(readFileSync(file, 'utf8'))
    } catch (err) {
      rejected.push({ file, id: '(file)', problems: [`not valid JSON: ${err.message}`] })
      continue
    }
    const list = Array.isArray(parsed) ? parsed : parsed?.cards
    if (!Array.isArray(list)) {
      rejected.push({ file, id: '(file)', problems: ['has no "cards" list'] })
      continue
    }
    for (const card of list) {
      const problems = validateCard(card)
      if (problems.length === 0 && ids.has(card.id)) problems.push('id repeats a card from an earlier file')
      if (problems.length > 0) {
        rejected.push({ file, id: card?.id ?? '(no id)', problems })
        continue
      }
      ids.add(card.id)
      cards.push(normalize(card))
    }
  }
  return { cards, rejected }
}

function render(cards, files) {
  const sources = files.map((f) => `//   ${relative(ROOT, f).replace(/^(\.\.\/)+/, '')}`).join('\n')
  return `// GENERATED by scripts/build-cards.mjs. Do not edit by hand: fix the draft and rerun the script.
// Owner: agents. Sources:
${sources || '//   (none)'}
import type { DecisionCard } from './types'

export const CARDS: DecisionCard[] = ${JSON.stringify(cards, null, 2)}
`
}

function main() {
  const { paths, out, strict } = parseArgs(process.argv.slice(2))
  if (paths.length === 0) {
    const dir = defaultCardsDir()
    if (!dir) {
      console.error('No writing/cards directory found. Pass a path.')
      process.exit(1)
    }
    paths.push(dir)
  }
  const files = draftFiles(paths)
  const { cards, rejected } = buildCards(files)
  for (const r of rejected) console.error(`rejected ${r.id} (${relative(process.cwd(), r.file)}): ${r.problems.join('; ')}`)
  if (strict && rejected.length > 0) {
    console.error(`${rejected.length} invalid card(s); nothing written.`)
    process.exit(1)
  }
  writeFileSync(out, render(cards, files))
  console.log(`wrote ${cards.length} cards from ${files.length} file(s) to ${relative(process.cwd(), out)}${rejected.length ? `, ${rejected.length} rejected` : ''}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
