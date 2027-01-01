// What chat says about his face while the lights are on (sim/systems/lights): the right face, the opposite one, or none.
// Lines that only make sense for what happened are under its cue.
import type { Cue, Feeling, Light } from '../sim/systems/lights/types'

type Lines = Record<Light['face'], readonly string[]>

const ANY: Record<Feeling, Lines> = {
  happy: {
    right: ['LOOK AT HIS FACE', 'he is SO happy', 'clip that', 'W face', 'the TEETH', 'LMAO HIS FACE', 'best face on the site', 'im happy because hes happy'],
    wrong: ['WHY IS HE MAD', 'who hurt you', 'smile challenge impossible', 'therapy stream', 'hello??'],
    none: ['say something with your face', 'is he alive', 'not even a smile', 'he does not care LOL'],
  },
  angry: {
    right: ['HES FUMING', '10/10 rage', 'the VEIN', 'clip it clip it', 'MALDING', 'desk check', 'somebody hide the keyboard', 'LMAO HE IS SO MAD', 'protect the monitor'],
    wrong: ['why is he SMILING', 'psycho behavior', 'bro is happy about it??', 'smiling through it LOL'],
    none: ['where is the rage', 'no reaction??', 'be mad about it', 'he does not even care', 'BREAK SOMETHING', 'i am angrier than he is'],
  },
}

/** He has held it long enough. */
export const HELD: Readonly<Record<Feeling, readonly string[]>> = {
  happy: ['ok you can stop now', 'his cheeks hurt', 'is it stuck like that', 'frame that face', 'he forgot how to stop'],
  angry: ['ok breathe now', 'somebody give him water', 'the vein has a name now', 'do you feel better', 'and now apologize to the desk'],
}

const WON: Partial<Lines> = {
  wrong: ['bro WON and hes furious', 'he won?? hello??', 'sir you won'],
  none: ['bro won and blinked', 'hello?? you WON'],
}

const FOR: Partial<Record<Cue, Partial<Lines>>> = {
  bigWin: WON,
  victory: WON,
  defeat: { wrong: ['he WANTED to lose', 'threw on purpose', 'he bet against himself'] },
  crash: { right: ['he is going to throw it', 'the laptop is next'], wrong: ['he LIKES it??', 'bro is happy it broke', 'he never wanted to code'] },
  oneshot: { wrong: ['it WORKED. why is he mad', 'claude did nothing wrong'], none: ['clap for the little guy', 'he is trying SO hard for you'] },
  launch: {
    right: ['that face has not stopped since', 'those are ALL the teeth', 'YOU did that', 'somebody get a tissue', 'let them have this'],
    wrong: ['its OUT and that face is MAD', 'its OUT. why are you mad', 'angriest launch in history'],
    none: ['hello?? ITS OUT', 'you published a game and blinked', 'its ok you can smile now'],
  },
  finish: {
    right: ['he beat his OWN game', 'proud dad', 'look how proud he is'],
    wrong: ['he finished his own game and hes MAD', 'you MADE it. why are you mad', 'worst review of the day and its his'],
    none: ['you beat your own game. smile', 'hello?? you finished it'],
  },
}

export const lightLines = (l: Light, face: Light['face']): readonly string[] => [...ANY[l.feeling][face], ...(FOR[l.cue]?.[face] ?? [])]
