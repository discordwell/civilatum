// Deadwatch, the free shooter xQc plays between prompts (stream.md section 11). This file is the pure side, with no DOM
// and no React: the simulation imports the report's types from here. The desk mounts the view from './DeadwatchView'.
// The name is the owner's (user, 2026-12-21): "go ahead and rename it as Deadwatch!"
export { createDeadwatch, step, timeLeft, rankOf, DT } from './engine'
export type { DeadwatchState, DeadwatchInput, DeadwatchEvent, DeadwatchMoment, MomentKind, Totals, Phase } from './engine'
export { makeReport, IDLE_SEC, WINDOW_SEC } from './report'
export type { DeadwatchReport, DeadwatchStatus, DeadwatchWindow, IdleWhy, AutopilotWhy } from './report'
export { createBot, BOT_KINDS } from './bot'
export type { BotKind, DeadwatchBot } from './bot'
