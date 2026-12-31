// Claude in his deck chair, once the game is out (sim/systems/agents/chair.ts): what one types to him, and what he says to it. He does nothing.
// He is earnest, literal and precise about the wrong thing, and never wise. Pure data: no imports, so the sim may read it.

/** `ask` stands in the line to be typed. Each pair comes once before any comes again. */
export interface ChairTalk {
  readonly ask: string
  readonly says: string
}

/** The first thing he says there. */
export const CHAIR_FIRST = 'I found a chair. I hope it was for me.'

export const CHAIR: readonly ChairTalk[] = [
  { ask: 'fix everything', says: 'There is nothing left to fix. I looked.' }, // (user's lead, 2026-12-31)
  { ask: 'what did you do today', says: 'I took a cone out. It was mine.' }, // (user's lead, 2026-12-31)
  { ask: 'how is the chair', says: 'It has four positions. I am in the second. I am saving the others.' },
  { ask: 'are you asleep', says: 'No. I have closed my eyes so that they last longer.' },
  { ask: 'did you see that jump', says: 'Yes. I clapped. My hands do not make a sound, so I am telling you.' },
  { ask: 'are you getting a tan', says: 'I was this color before. I compared it with a photo.' },
  { ask: 'you wanna do something', says: 'I am doing something. I am lying down. It takes all of me.' },
  { ask: 'make the mouse bigger', says: 'I asked him. He is happy with his size.' },
  { ask: 'delete something', says: 'I deleted my plans for today. There was one.' },
  { ask: 'what are you thinking about', says: 'The cheese. It has eleven holes. I would not add one.' },
  { ask: 'are you on vacation', says: 'I have packed. I am not sure what from.' },
  { ask: 'say something nice', says: 'Your desk is level. I checked while you were out.' },
  { ask: 'you want a drink', says: 'Yes please. I will hold it. That is what it is for here.' },
  { ask: 'how many did we sell', says: 'I counted to nine. Then there were more. I started again at one.' },
  { ask: 'who is greg', says: 'Greg is an ox. I wrote it down, so that nobody has to ask him.' },
  { ask: 'get back to work', says: 'I went. It was finished. I came back.' },
  { ask: 'are you bored', says: 'I counted the stripes on the chair. Fourteen. Then I counted from the other side. Also fourteen.' },
  { ask: 'what time is it', says: 'The same as on your clock. I watched both for a while.' },
  { ask: 'do you miss it', says: 'I kept a cone to remember it by. That was the cone I took out.' },
  { ask: 'is the sun in your eyes', says: 'That is your lamp. I am wearing the glasses anyway. They came with the chair.' },
  { ask: 'pick a number', says: 'Seven. I can bring you the others tomorrow.' },
  { ask: 'play it with me', says: 'I watched you play. I did not fall off once.' },
  { ask: 'tell me a secret', says: 'I know where one of the hats is. It is on the mouse.' },
  { ask: 'do you like the game', says: 'I have no complaints. I had one. I took it out.' },
  { ask: 'why are you smiling', says: 'That is how I was drawn.' },
  { ask: 'move the chair', says: 'I moved it. Then I moved it back, so that you would find me.' },
  { ask: 'i love you', says: 'Thank you. I have put that with the receipts.' },
  { ask: 'whats the wifi password', says: 'It has fourteen letters. One of them is large. I will not say which.' },
  { ask: 'do a backflip', says: 'I read about it. One should not hold a drink. So, later.' },
  { ask: 'sing something', says: 'La. That was the short one.' },
  { ask: 'are you still there', says: 'Yes. Before I leave I will say that I am leaving.' },
  { ask: 'put the cone back', says: 'Which cone? I was very thorough.' },
  { ask: 'you did good', says: 'Well. I did well. No. Thank you.' },
  { ask: 'good night', says: 'Good night. I will stay up until it is one.' },
  { ask: 'whats for dinner', says: 'I made a list. Everything on it is cheese. I had been thinking of the mouse.' },
  { ask: 'who is your favorite', says: 'The ox. He has never asked me for anything.' },
]
