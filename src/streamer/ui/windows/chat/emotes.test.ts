import { expect, it } from 'vitest'
import { EMOTES } from '../../../content/chat'
import { EMOTE_PICTURES } from './emotes'

it('has a picture for every word chat marks as an emote, including both channel tokens', () => {
  expect(Object.keys(EMOTE_PICTURES).sort()).toEqual(Object.keys(EMOTES).sort())
})
