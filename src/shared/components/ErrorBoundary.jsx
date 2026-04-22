import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  static getDerivedStateFromError(error) { return { hasError: true, error } }
  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }
  render() {
    if (this.state.hasError) return (
      <div className="d-flex flex-column align-items-center justify-content-center text-center py-5" style={{ minHeight: '70vh' }}>
        <i className="bi bi-exclamation-triangle-fill text-warning" style={{ fontSize: '4rem' }} />
        <h3 className="fw-bold mt-3" style={{ fontFamily: 'Outfit' }}>Something went wrong</h3>
        <p className="text-muted mb-2">Please refresh the page or try again later.</p>
        {this.state.error && (
          <pre className="text-danger small bg-light p-3 rounded-3 text-start" style={{ maxWidth: 600, overflowX: 'auto' }}>
            {this.state.error.toString()}
          </pre>
        )}
        <button className="btn-rh btn-rh-primary rounded-pill px-4 py-2 mt-3" onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload() }}>
          Refresh Page
        </button>
      </div>
    )
    return this.props.children
  }
}