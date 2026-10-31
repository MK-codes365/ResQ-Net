import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Furrow Landing Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, color: '#fff', background: '#000', fontFamily: 'monospace' }}>
          <h2>Something went wrong rendering the landing page.</h2>
          <pre>{this.state.error?.toString()}</pre>
          <pre>{this.state.error?.stack}</pre>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: '10px 20px', background: '#EA281E', color: '#fff', border: 'none', cursor: 'pointer', marginTop: 20 }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

