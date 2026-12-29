import type { Shop, Wear } from '../wear'
import { hands, sticker } from './back'
import { shades } from './shades'
import { sweat } from './sweat'
import { wipe } from './wipe'
import { moustache } from './moustache'
import { wig } from './wig'
import { bag } from './bag'
import { shutter } from './shutter'
import { banner } from './banner'

export const wear: Wear = { sticker, hands, shades, sweat, wipe, moustache, wig, bag }
export const shop: Shop = { shutter, banner }
