// A window body that throws takes down its own window's insides, not the desk: the stream goes on around it.
import { Component } from 'react'
import type { ReactNode } from 'react'

export class BodyBoundary extends Component<{ label: string; children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null }

  static getDerivedStateFromError(e: unknown): { error: string } {
    return { error: e instanceof Error ? e.message : String(e) }
  }

  componentDidCatch(e: unknown): void {
    console.error(`The ${this.props.label} window crashed`, e)
  }

  render() {
    if (this.state.error === null) return this.props.children
    return (
      <div className="sm-placeholder broken">
        <b>{this.props.label} crashed</b>
        <span>{this.state.error}</span>
      </div>
    )
  }
}
