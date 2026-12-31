import { Component, type ErrorInfo, type ReactNode } from 'react'
import { WorldUnavailable } from './WorldUnavailable'

interface Props {
  onExit: () => void
  children: ReactNode
}

/** Catches failures of the lazy 3D chunk (network, WebGL init) and offers a way back. */
export class WorldErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('3D world failed to load', error, info.componentStack)
  }

  render() {
    return this.state.failed ? <WorldUnavailable onExit={this.props.onExit} /> : this.props.children
  }
}
