import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CARDS } from './cards'

const SCRIPT = resolve(__dirname, '../../scripts/build-cards.mjs')

function card(id: string, correct: boolean[]) {
  return {
    id,
    topic: 'a topic',
    difficulty: 1,
    tier: 0,
    agent: 'Fixed the crash by wrapping the loader in a try/catch that returns an empty config. All green. Shall I move on to the map?',
    question: 'What do you tell the agent?',
    options: correct.map((c, i) => ({ id: 'abc'[i]!, text: `option ${i}`, correct: c, outcome: `outcome ${i}` })),
    explanation: 'An empty catch hides the real failure.',
  }
}

function build(cards: unknown[], ...flags: string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'cards-'))
  writeFileSync(join(dir, 'sample.final.json'), JSON.stringify({ cards }))
  writeFileSync(join(dir, 'ignored.json'), JSON.stringify({ cards: [card('not-final', [true, false])] }))
  const out = join(dir, 'cards.ts')
  const run = spawnSync(process.execPath, [SCRIPT, dir, '--out', out, ...flags], { encoding: 'utf8' })
  let text = ''
  try {
    text = readFileSync(out, 'utf8')
  } catch {
    // nothing written
  }
  return { status: run.status, stderr: run.stderr, text }
}

describe('decision cards', () => {
  it('each have one correct option out of two or three, and a unique id', () => {
    expect(CARDS.length).toBeGreaterThan(0)
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length)
    for (const c of CARDS) {
      expect(c.options.length === 2 || c.options.length === 3, c.id).toBe(true)
      expect(c.options.filter((o) => o.correct), c.id).toHaveLength(1)
      expect(new Set(c.options.map((o) => o.id)).size, c.id).toBe(c.options.length)
    }
  })

  it('build from the final drafts only, leaving out invalid cards and naming why', () => {
    const { status, stderr, text } = build([card('good', [false, true]), card('two-right', [true, true]), card('one-option', [true]), card('good', [true, false])])
    expect(status).toBe(0)
    expect(text).toContain('"id": "good"')
    expect(text).not.toContain('two-right')
    expect(text).not.toContain('one-option')
    expect(text).not.toContain('not-final')
    expect(stderr).toMatch(/two-right.*2 correct options/)
    expect(stderr).toMatch(/one-option.*1 options/)
    expect(stderr).toMatch(/good.*repeats/)
  })

  // Regression (staff-cards playtest): card headers mixed "curl piped to sudo sh" with "Benchmarks that measure the
  // wrong thing". The builder writes every topic as a lowercase label, and the table holds what it writes.
  it('label their topics in one style, lowercase unless the first word is a name or code', () => {
    const { text } = build([{ ...card('cased', [false, true]), topic: 'Benchmarks that measure the wrong thing' }, { ...card('kept', [true, false]), topic: 'BFS vs Dijkstra' }])
    expect(text).toContain('"topic": "benchmarks that measure the wrong thing"')
    expect(text).toContain('"topic": "BFS vs Dijkstra"')
    for (const c of CARDS) expect(c.topic, c.id).not.toMatch(/^(A|An|[A-Z][a-z]+(-[a-z]+)*)(\s|$)/)
  })

  it('refuse to build with --strict when any card is invalid', () => {
    const { status, text } = build([card('good', [false, true]), card('bad', [false, false])], '--strict')
    expect(status).toBe(1)
    expect(text).toBe('')
  })
})
