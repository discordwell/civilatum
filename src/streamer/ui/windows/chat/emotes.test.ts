import { expect, it } from 'vitest'
import * as chat from '../../../content/chat'
import { EMOTE_PICTURES, isEmoteWord } from './emotes'

it("has a picture for every word chat marks as an emote, including the channel's own", () => {
  expect(Object.keys(EMOTE_PICTURES).sort()).toEqual(Object.keys(chat.EMOTES).sort())
})

// Regression (check of `emotes`, 2026-12-28): {chemote}W was in two pools and in neither list, so after a won match chat
// typed "claudeusW" between the faces.
it("shows each of the channel's own emotes in chat's lines as a face", () => {
  const own = JSON.stringify(chat).match(/\{chemote\}\w*/g) ?? []
  expect(own).not.toEqual([])
  expect(own.filter((word) => !isEmoteWord(word))).toEqual([])
})
