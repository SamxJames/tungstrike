import { Component, render } from 'preact'
import type { ComponentChildren } from 'preact'

// Plain-text fallback so a crash never leaves a blank page. It touches no stored data.
export function CrashScreen() {
  return (
    <div class="crash" data-testid="crash-screen" role="alert">
      <p>Something broke. Reload the page.</p>
      <button class="btn primary" data-testid="crash-reload" onClick={() => location.reload()}>Reload</button>
    </div>
  )
}

class Boundary extends Component<{ children?: ComponentChildren }, { failed: boolean }> {
  state = { failed: false }
  componentDidCatch(err: unknown) {
    console.error(err)
    this.setState({ failed: true })
  }
  render() {
    return this.state.failed ? <CrashScreen /> : this.props.children
  }
}

export function mountApp(app: ComponentChildren, root: HTMLElement) {
  let shown = false
  const showCrash = () => {
    if (shown) return
    shown = true
    render(<CrashScreen />, root)
  }
  // Only real Errors from our own code: ignore cross-origin "Script error." (no error object) and the harmless ResizeObserver notice.
  window.addEventListener('error', (e) => {
    if (!(e.error instanceof Error) || /ResizeObserver/.test(e.message)) return
    showCrash()
  })
  render(<Boundary>{app}</Boundary>, root)
}
