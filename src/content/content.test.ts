// The writers' tables (this folder) against the code that uses them: both are typed as plain strings.
import { expect, it } from 'vitest'
import { BUILD_ORDERS } from '../bot/policies'
import { createGame } from '../sim/core'
import { fill } from '../sim/systems/feed/content'
import { addAlert, incidentToast } from '../sim/systems/incident/alerts'
import { repliesOf } from '../sim/systems/work/pings'
import { fillText } from '../sim/systems/work/shared'
import { pressKey } from '../ui/typing/model'
import { PROMPTS, RESEARCH_LINES } from './chatter'
import { CONGRESS_LETTERS, HEADLINES, ISSUES, POSTS, RADAR_POSTS, REACTION_POSTS } from './feed'
import { ALERT_LINES, INCIDENT_TOASTS } from './incident'
import type { AlertKind } from './incident'
import { UPGRADES } from './upgrades'
import { EMAILS, MEETINGS, PINGS } from './work'
import { DECOY_REPLIES } from './work-decoys'

const reply = (e: (typeof EMAILS)[number]): string => e.replyText ?? DECOY_REPLIES[e.id] ?? ''

it('every blank a text carries is one the game fills', () => {
  const s = createGame(1)
  const meeting = { title: 'Sync', time: '9:30 AM', organizer: 'Priya' } // what a ringing meeting gives its post
  const filled = (t: string) => fillText(s, t)
  const said = [
    ...POSTS.flatMap((p) => [p.handle, p.name, p.text]).map((t) => fill(s, t)),
    ...REACTION_POSTS.map((p) => fill(s, p.text, p.on === 'offRails' ? { title: 'Rewrote it in Rust' } : {})),
    ...RADAR_POSTS.map((p) => fill(s, p.text, p.signal === 'meeting' ? meeting : {})),
    ...ISSUES.flatMap((i) => [i.title, i.body, i.closingComment]).map((t) => fill(s, t)),
    ...[...HEADLINES, ...CONGRESS_LETTERS].map((h) => fill(s, h.text)),
    ...EMAILS.flatMap((e) => [e.from.name, e.from.address, e.subject, e.body, reply(e), e.tell ?? '']).map(filled),
    ...PINGS.flatMap((p) => [p.text, ...repliesOf(p).map((r) => r.text)]).map(filled),
    ...MEETINGS.flatMap((m) => [m.title, ...m.callouts.flatMap((c) => [c.question, c.bluff])]).map(filled),
    ...RESEARCH_LINES.map((l) => l.replaceAll('{name}', '')),
  ]
  for (const key of Object.keys(INCIDENT_TOASTS) as (keyof typeof INCIDENT_TOASTS)[]) {
    incidentToast(s, key, 'info', s.incident.nodes[0])
    said.push(s.toasts.at(-1)!.text)
  }
  // A line already on the panel is not said again, so this many go through every line of a kind.
  for (const kind of Object.keys(ALERT_LINES) as AlertKind[]) {
    for (let i = 0; i < 150; i++) {
      addAlert(s, kind, s.incident.nodes[i % s.incident.nodes.length])
      said.push(s.incident.alerts[0]!.text)
    }
  }
  expect([...new Set(said.filter((t) => /\{\w*\}/.test(t)))]).toEqual([])
})

// Without one, its reply is empty: nothing to type, and Enter at once sends a wrong answer.
it('every email has a reply to type, its own or a decoy', () => {
  expect(EMAILS.filter((e) => reply(e) === '').map((e) => e.id)).toEqual([])
})

it('every text you type word for word can be typed to its end on a plain keyboard', () => {
  const s = createGame(1)
  const stuck = [...PROMPTS, ...EMAILS.map((e) => fillText(s, reply(e)))].filter((text) => {
    let at = 0
    while (at < text.length) {
      const next = [...'abcdefghijklmnopqrstuvwxyz '].map((k) => pressKey(text, at, k)).find((r) => r.kind === 'right')
      if (next?.kind !== 'right') return true
      at = next.to
    }
    return false
  })
  expect(stuck).toEqual([])
})

it('research and the bots\' build orders name research that exists', () => {
  const ids = new Set(UPGRADES.map((u) => u.id))
  for (const u of UPGRADES) expect(u.requires.filter((id) => !ids.has(id)), u.id).toEqual([])
  for (const [name, order] of Object.entries(BUILD_ORDERS)) {
    expect(order.filter((id) => !ids.has(id)), name).toEqual([])
  }
})
