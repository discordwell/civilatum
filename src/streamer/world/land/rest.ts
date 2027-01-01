/** Lets the browser draw, and whatever else waits has its turn. Not with a timer: each of those waits four milliseconds (a second where the page is in the background), and of the time in which the alp was built in 450
 * steps that had been the half (2027-01-01). */
export const rest = (): Promise<void> => new Promise((go) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => {
    port1.close()
    go()
  }
  port2.postMessage(0)
})
