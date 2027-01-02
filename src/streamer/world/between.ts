// What has still to be done while nothing moves: it has all the time between two pictures, and while the page waits for its card it goes on. With so many milliseconds in each picture, as somebody gets who plays, half of all the time had
// gone by with nothing to do: a picture that takes a little longer than one beat of the screen waits for the next (the rest of the alp after 9.3 s of which 4.7 were work, 2027-01-02).

/** Milliseconds at a time: a picture that is due waits no longer than that. */
export const AT_ONCE = 5
/** Lets the browser draw, and what waits have its turn: a timer would wait four milliseconds each time. */
export const rest = (): Promise<void> => new Promise((go) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => go()
  port2.postMessage(0)
})
/** `work` goes on until so late, and says whether there is more that can be done now. `goes` is said after each picture: it may have been waiting for that. */
export function between(work: (until: number) => boolean): { goes(): void; stops(): void } {
  let on = false, over = false
  return {
    goes(): void {
      if (on || over) return
      on = true
      void (async () => {
        try {
          for (let more = true; more; ) {
            await rest()
            more = !over && work(performance.now() + AT_ONCE)
          }
        } finally {
          on = false
        }
      })()
    },
    stops(): void { over = true },
  }
}
