// What chat says about his face while the lights are on (sim/systems/lights): the right face, the opposite one, or none.
import type { Feeling } from '../sim/systems/lights/types'

export const LIGHT_CHAT: Record<Feeling, Record<'right' | 'wrong' | 'none', readonly string[]>> = {
  happy: {
    right: ['LOOK AT HIS FACE', 'he is SO happy', 'clip that', 'W face', 'the TEETH', 'this is why i pay rent late', 'LMAO HIS FACE', 'best face on the site', 'im happy because hes happy'],
    wrong: ['WHY IS HE MAD', 'bro WON and hes furious', 'who hurt you', 'he won?? hello??', 'smile challenge impossible', 'therapy stream', 'sir you won'],
    none: ['say something with your face', 'is he alive', 'bro won and blinked', 'hello?? you WON', 'not even a smile', 'he does not care LOL'],
  },
  angry: {
    right: ['HES FUMING', '10/10 rage', 'the VEIN', 'clip it clip it', 'MALDING', 'desk check', 'somebody hide the keyboard', 'LMAO HE IS SO MAD', 'protect the monitor'],
    wrong: ['why is he SMILING', 'he WANTED to lose', 'threw on purpose', 'psycho behavior', 'bro is happy about it??', 'smiling through it LOL', 'he bet against himself'],
    none: ['where is the rage', 'no reaction??', 'be mad about it', 'he does not even care', 'BREAK SOMETHING', 'i am angrier than he is'],
  },
}
