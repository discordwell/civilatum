import { Component, useCallback, useState, type ReactNode } from 'react'

/** What breaks in here goes from the screen, and `then` says how it goes on. */
export class Breaks extends Component<{ then(): void; children?: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = (): { broken: boolean } => ({ broken: true })
  componentDidCatch(): void {
    this.props.then()
  }
  render(): ReactNode {
    return this.state.broken ? null : this.props.children
  }
}

/** Of what a picture's loop throws React hears nothing, and the picture stays black. With this it is as if it had been thrown while drawing. */
export function useThrows(): <A extends unknown[]>(work: (...a: A) => void) => (...a: A) => void {
  const [, set] = useState(null)
  return useCallback((work) => (...a) => {
    try {
      work(...a)
    } catch (e) {
      set(() => {
        throw e
      })
    }
  }, [])
}
