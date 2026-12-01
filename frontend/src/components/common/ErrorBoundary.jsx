import { Component } from 'react'
import Button from './Button'
import StatusScreen from './StatusScreen'

// Shows "Something broke" instead of a blank page when anything inside fails to
// render. Reloading and following a plain link both start the app afresh.
class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <StatusScreen
        role="alert"
        inFrame={this.props.inFrame}
        title="Something broke on our side"
        text="Your data is safe. Try again."
      >
        <Button type="button" onClick={() => window.location.reload()}>Try again</Button>
        <Button as="a" href="/home" variant="outline">Go to Home</Button>
      </StatusScreen>
    )
  }
}

export default ErrorBoundary
