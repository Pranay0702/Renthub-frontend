import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() { return { hasError: true } }
  render() {
    if (this.state.hasError) return (
      <div className="d-flex flex-column align-items-center justify-content-center text-center py-5" style={{ minHeight: '70vh' }}>
        <i className="bi bi-exclamation-triangle-fill text-warning" style={{ fontSize: '4rem' }} />
        <h3 className="fw-bold mt-3" style={{ fontFamily: 'Outfit' }}>Something went wrong</h3>
        <p className="text-muted mb-4">Please refresh the page or try again later.</p>
        <button className="btn-rh btn-rh-primary rounded-pill px-4 py-2" onClick={() => window.location.reload()}>
          Refresh Page
        </button>
      </div>
    )
    return this.props.children
  }
}