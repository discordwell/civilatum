// What the SOC panel and the toasts say. Picks lines from content/incident.ts and fills their slots.
import { ALERT_LINES, BUREAU_NAME, HACKER_GROUPS, INCIDENT_TOASTS, SOC_SYSTEMS, STAGE_NAMES } from '../../../content/incident'
import type { AlertKind } from '../../../content/incident'
import type { GameState, SystemNode, Toast } from '../../types'
import { clamp, newId, toast } from '../../util'
import { pick } from '../../rng'
import { INCIDENT_TUNING as T } from './tuning'

export function stageName(stage: number): string {
  return STAGE_NAMES[clamp(Math.floor(stage), 0, STAGE_NAMES.length - 1)]!
}

/** Replace each {slot} with its value; unknown slots stay as written. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole))
}

function slots(s: GameState, node?: SystemNode): Record<string, string> {
  return { group: s.incident.attacker, bureau: BUREAU_NAME, stage: stageName(s.incident.stage), node: node?.name ?? 'a system' }
}

/**
 * The kind's lines, with a system's or a group's own lines first where it has them. A system that falls gets
 * its own joke unless that joke is still on screen.
 */
function candidates(s: GameState, kind: AlertKind, node?: SystemNode): string[][] {
  if (kind === 'compromised' && node) return [SOC_SYSTEMS.find((d) => d.id === node.id)?.fallLines ?? [], ALERT_LINES.compromised]
  if (kind === 'ambient') return [[...(HACKER_GROUPS.find((g) => g.name === s.incident.attacker)?.lines ?? []), ...ALERT_LINES.ambient]]
  return [ALERT_LINES[kind]]
}

/** Add a SOC line of `kind`, avoiding any line already on the panel. */
export function addAlert(s: GameState, kind: AlertKind, node?: SystemNode): void {
  const vars = slots(s, node)
  const shown = new Set(s.incident.alerts.map((a) => a.text))
  const pools = candidates(s, kind, node).map((lines) => lines.map((l) => fill(l, vars)))
  const fresh = pools.map((pool) => pool.filter((t) => !shown.has(t))).find((pool) => pool.length > 0)
  const text = pick(s, fresh ?? pools.find((pool) => pool.length > 0)!)
  const inc = s.incident
  inc.alerts.unshift({ id: newId(s, 'alert'), text, minute: s.clock.minute })
  if (inc.alerts.length > T.alertCap) inc.alerts.length = T.alertCap
}

export function incidentToast(s: GameState, key: keyof typeof INCIDENT_TOASTS, tone: Toast['tone'], node?: SystemNode): void {
  toast(s, fill(INCIDENT_TOASTS[key], slots(s, node)), tone, 'work')
}
