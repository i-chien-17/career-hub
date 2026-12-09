import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Component } from 'react'
import Button from '../ui/Button.jsx'

/**
 * Catches errors while loading or rendering a page so the sidebar and top bar
 * stay usable. The usual cause is a page chunk that can no longer be fetched:
 * a tab opened before a new deployment, or a dropped connection. Reloading
 * fixes both, and no data is lost because everything is in LocalStorage.
 * `resetKey` (the pathname) clears the error when the user navigates away.
 */
export default class PageErrorBoundary extends Component {
  state = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps(props, state) {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  componentDidCatch(error) {
    console.error('Page failed to load:', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="data-error card" aria-labelledby="page-error-title">
        <AlertTriangle className="data-error-icon" size={28} aria-hidden="true" />
        <h1 id="page-error-title" className="data-error-title">
          This page could not be loaded
        </h1>
        <p>Career Hub may have been updated since you opened it, or the connection was interrupted.</p>
        <p className="text-muted">Reload to continue. Your data is safe — it is stored in this browser.</p>
        <div className="data-error-actions">
          <Button variant="primary" icon={RefreshCw} onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      </section>
    )
  }
}
