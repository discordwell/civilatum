// Overlock, the free shooter xQc plays between prompts (stream.md section 11). This file is the pure side, with no DOM
// and no React: the simulation imports the report's types from here. The desk mounts the view from './OverlockView'.
export { createOverlock, step, timeLeft, rankOf, DT } from './engine'
export type { OverlockState, OverlockInput, OverlockEvent, OverlockMoment, MomentKind, Totals, Phase } from './engine'
export { makeReport, IDLE_SEC, WINDOW_SEC } from './report'
export type { OverlockReport, OverlockStatus, OverlockWindow, IdleWhy, AutopilotWhy } from './report'
export { createBot, BOT_KINDS } from './bot'
export type { BotKind, OverlockBot } from './bot'
