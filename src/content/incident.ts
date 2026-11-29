// The breach: the bureau, the hackers, the sixteen systems and everything the SOC panel says.
// Owner: incident. Curated from the writers' draft system-copy.voice1.json (no final cut existed), with a few
// voice2 lines where voice1 had none of a kind. All fiction.
//
// Text templates fill these slots: {node} system name, {group} the attacker, {stage} stage name,
// {bureau} the bureau, plus the numbers named in each template.

export interface SocSystemDef {
  id: string
  name: string
  fallLines: string[] // what the SOC says when this one is compromised
}
export interface HackerGroupDef {
  name: string
  lines: string[] // ambient chatter only this group produces
}
export type AlertKind =
  | 'started'
  | 'probed'
  | 'compromised'
  | 'blocked' // a probe contained before it landed
  | 'isolated' // a compromised system contained
  | 'restored'
  | 'stageUp'
  | 'stageDown'
  | 'public'
  | 'phish'
  | 'away'
  | 'afterHours'
  | 'ambient'
  | 'catastrophe'

export const BUREAU_NAME = 'Bureau of Fiscal Continuity'

// The SOC panel lays these out four to a row; the hackers move between neighbours on that grid.
export const SOC_SYSTEMS: SocSystemDef[] = [
  { id: 'disburse', name: 'DISBURSE-NG', fallLines: ['DISBURSE-NG has scheduled a payment to an account named "definitely_not_us".'] },
  { id: 'ledgermax', name: 'LEDGERMAX 2000', fallLines: ['LEDGERMAX 2000 clock now reads 1970-01-01. Interest has been recalculated.'] },
  { id: 'paymaster', name: 'PAYMASTER (COBOL)', fallLines: ['PAYMASTER is running COBOL nobody here can read, including the attacker.'] },
  { id: 'safevault', name: 'SAFEVAULT ID Portal', fallLines: ['SAFEVAULT now asks for your password, your dog\'s name and a selfie.'] },
  { id: 'ifre', name: 'iFRE Reporting', fallLines: ['iFRE Reporting has filed a report on the breach. It is the first report anyone has read.'] },
  { id: 'bondomatic', name: 'BOND-O-MATIC', fallLines: ['BOND-O-MATIC has sold a savings bond to itself. Yield: concerning.'] },
  { id: 'gerald', name: 'Mainframe GERALD', fallLines: ['Mainframe GERALD reports that he is "fine." GERALD has never said that before.'] },
  { id: 'coins', name: 'Coin Inventory (CIT)', fallLines: ['Coin Inventory reports 3 billion pennies unaccounted for. Recount set for Q3.'] },
  { id: 'sdrive', name: 'S-Drive/FINAL_final_v3', fallLines: ['Lateral movement into S-Drive/FINAL_final_v3. Condolences to the attacker.'] },
  { id: 'tinsel', name: 'TINSEL Intranet', fallLines: ['TINSEL homepage defaced with a hex map and the caption "nice game."'] },
  { id: 'taxon', name: 'TAXON Refund Router', fallLines: ['TAXON is issuing $1 refunds to every taxpayer. Public approval up 4 points.'] },
  { id: 'badges', name: 'Badge Doors, Floor 3', fallLines: ['Floor 3 badge doors are unlocking in Morse code. It spells P-A-Y U-P.'] },
  { id: 'gdq', name: 'Grant Queue (GDQ)', fallLines: ['GDQ has approved 600 grants to a single applicant named "test".'] },
  { id: 'printer', name: 'Printer TRSY-PRN-04', fallLines: ['Printer TRSY-PRN-04 is printing the entire general ledger. Tray 2 is low.'] },
  { id: 'seigniorage', name: 'Seigniorage Calculator', fallLines: ['Seigniorage Calculator now returns "lol". Economists are divided on accuracy.'] },
  { id: 'payroll', name: 'Payroll Batch (Fridays)', fallLines: ['Payroll Batch moved from Friday to Tuesday by someone who is not payroll.'] },
]

export const HACKER_GROUPS: HackerGroupDef[] = [
  { name: 'APT-404', lines: ['APT-404 left a calling card: "Page not found." The page was the payroll database.'] },
  { name: 'Cozy Ledger', lines: ['Cozy Ledger has achieved persistence and set an out-of-office message.'] },
  { name: 'Spreadsheet Spider', lines: ['Spreadsheet Spider added a pivot table to the payroll DB. It\'s honestly good.'] },
  { name: 'Group Policy Objection', lines: ['Group Policy Objection has pushed a group policy. It is objectionable.'] },
  { name: 'Velvet Ransom', lines: ['A Velvet Ransom countdown is now on every lobby TV. In HD.'] },
  { name: 'Midnight Auditors', lines: ['Intel: Midnight Auditors only operate during business hours. Unlike some.'] },
  { name: 'Lukewarm Ferret', lines: ['Lukewarm Ferret pivoted to Mainframe GERALD. GERALD did not consent.'] },
  { name: 'IGNORE_PREVIOUS_INSTRUCTIONS', lines: ['IGNORE_PREVIOUS_INSTRUCTIONS prompt-injected the help desk bot. It agreed.'] },
  { name: 'Ctrl+Alt+Defeat', lines: ['Ctrl+Alt+Defeat is livestreaming the breach. 12k viewers. Chat is spamming W.'] },
]

// Stage = breach / 20. Stage 2 is the one where the press gets it.
export const STAGE_NAMES = [
  'Anomaly Noted',
  'Incident Declared (Internally)',
  'Incident Declared (Externally)',
  'Congress Has Been Notified',
  'Full Compromise / Lessons Learned',
] as const

export const ALERT_LINES: Record<AlertKind, string[]> = {
  started: [
    '{group} is in the network. The SOC has opened a ticket.',
    'Anomaly noted. {group} has signed the guestbook.',
    'The {bureau} SOC reports activity. Severity: yes.',
  ],
  probed: [
    'Unusual login to {node} from a smart refrigerator. Severity: Medium.',
    '{node}: 47,000 failed logins in 3 seconds. Somebody discovered for-loops.',
    'svc_backup, decommissioned in 2019, just logged in to {node} from a cruise ship.',
    'Password "Treasury2026!" found in use on {node}. Also "Treasury2025!". A pattern is noted.',
    'MFA push for {node} approved 61 times by one very sleepy contractor.',
    'Port scan on {node}. The scanner is more thorough than our last audit.',
  ],
  compromised: [
    'Root shell on {node}. First command typed: "gm".',
    'Outbound transfer from {node}: 40 GB to an IP address geolocated to "a boat."',
    'Admin account "admin2" was created on {node} by "admin". Neither is on the org chart.',
    'Encryption detected on {node}. Not ours. Ours would need a procurement.',
    '{node} is down. {group} is up.',
  ],
  blocked: [
    'Probe on {node} blocked. {group} left a one-star review.',
    'Tokens revoked on {node}. The firewall did something, for once.',
    '{node} held. The SOC would like this on the record.',
  ],
  isolated: [
    '{node} isolated. Three people noticed.',
    '{node} unplugged. A working group will convene to discuss plugging it back in.',
    '{node} is offline out of caution. Mostly the caution.',
    '{node} air-gapped. It is now the most secure system in the building.',
  ],
  restored: [
    '{node} restored from backup. The backup was thorough.',
    '{node} is back online. It asks that you never do that again.',
    '{node} restored. A ticket to restore it was opened anyway.',
  ],
  stageUp: [
    'Status changed to "{stage}". A memo is being drafted.',
    'Escalated: {stage}. The working group has been upgraded to a task force.',
    '{stage}. Incident bridge: 140 participants, 0 speaking, 1 eating chips unmuted.',
  ],
  stageDown: [
    'Downgraded to "{stage}". The task force takes full credit.',
    'De-escalated: {stage}. Someone said "phew" on the bridge. They have been asked to stop.',
  ],
  public: [
    'Breach severity: FRONT PAGE. Press inbox has 214 unread.',
    'A reporter is asking which systems are down. The list is on a shared drive. The shared drive is down.',
  ],
  phish: [
    'A phishing link was clicked from the CIO\'s laptop. The CIO\'s laptop is yours.',
    'Credentials harvested from the CIO\'s inbox. {group} says thanks.',
    'You clicked "URGENT: Your Pension". So did 211 others, but you are the CIO.',
  ],
  away: [
    'Your work laptop has been idle during an active incident. Logged.',
    'CIO laptop idle. The attackers noticed first.',
  ],
  afterHours: [
    '{group} has switched to the night shift. Half the staff, same enthusiasm.',
    'Business hours are over. {group} works flexible hours.',
    '5:00 PM. The SOC goes home. {group} does not.',
  ],
  ambient: [
    'Firewall rule "ALLOW ALL (TEMP)" is entering its ninth year.',
    'Ransom note received as a PDF. It is better formatted than our policies.',
    'The attacker has requested a meeting. Your calendar shows you as free.',
    'The SIEM generated 14,000 alerts this hour. This is alert 14,001.',
    'Attacker logged in during the all-hands. No one noticed. No one notices all-hands.',
    'Malware paused to ask "Should I proceed?" The attackers are vibe-coding too.',
    'The exploited vulnerability was patched in 2021. Patch status: "In Review."',
    'Vendor support hold time: 47 minutes. The hold music is the attacker\'s playlist.',
    'Attackers exfiltrated the incident response plan. It was a blank template.',
    'AWS billing alert for the bureau. The bureau does not have an AWS account.',
    'Attackers opened an issue on your GitHub repo. They applied a severity label.',
    'Honeypot triggered. Attackers ate the honey and took the pot.',
    'Attackers rotated our keys before we did. Rude, but best practice.',
  ],
  catastrophe: [
    'Breach 100. {group} owns everything, including the incident response plan.',
    'Full compromise. The {bureau} now belongs to {group}. They have scheduled an all-hands.',
  ],
}

// One label per system, picked from its state's list so a tile keeps its button text.
export const CONTAIN_LABELS = {
  probed: ['Revoke Tokens', 'Block IP Range', 'Rotate Keys', 'Force MFA Reset', 'Reset Passwords', 'Kill The Cron'],
  compromised: ['Isolate Host', 'Unplug It', 'Air-Gap It', 'Turn It Off And On', 'Freeze Wires'],
  restore: ['Restore Backup', 'Restore Backup (Pray)', 'Plug It Back In'],
  // shown on the progress bar while you hold a containment
  working: ['Opening a ticket...', 'Convening a working group...', 'Issuing a memo...', 'Escalating to the deputy...'],
}

export const INCIDENT_TOASTS = {
  started: '{group} is in the {bureau} network. Watch the SOC.',
  probed: 'Probe on {node}',
  compromised: '{node} compromised',
  blocked: '{node}: probe blocked',
  isolated: '{node} isolated',
  restored: '{node} back online',
  cancelled: 'Containment dropped. You have to stay on the work laptop.',
  public: 'The breach is public.',
  stageUp: 'Breach escalated: {stage}',
  afterHours: '{group} slows down after hours. It does not stop.',
}

// Why job security moved, as the job's toasts and summary show it.
export const INCIDENT_REASONS = {
  compromised: 'Compromised systems',
  offline: 'Systems offline',
  public: 'The breach went public',
}

export const INCIDENT_SUMMARY = {
  quiet: 'SOC: quiet. Suspiciously quiet.',
  active: 'Breach {breach}/100, {stage}. {compromised} compromised, {isolated} offline.',
  public: ' The press has the story.',
  danger: ' At 100 the run is over, and tomorrow starts where this left off.',
}
