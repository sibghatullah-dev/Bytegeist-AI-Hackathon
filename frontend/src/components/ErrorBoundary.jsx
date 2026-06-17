import { Component } from 'react';

export class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ui crash]', error, info);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="liquid-glass rounded-5xl p-8 max-w-xl w-full shadow-glass-lg">
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-error" style={{ fontSize: 32 }}>error</span>
              <h2 className="text-headline-md font-display">Something went wrong</h2>
            </div>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant mb-4">
              An unexpected error happened rendering this page. The team has been notified in the console.
            </p>
            {this.state.error?.message && (
              <pre className="text-body-sm bg-error/10 border border-error/30 text-error p-3 rounded-2xl overflow-auto max-h-40 mb-4 whitespace-pre-wrap">
                {String(this.state.error.message)}
              </pre>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => window.location.reload()}
                className="vibrant-btn text-white px-5 py-2.5 rounded-2xl font-bold text-body-sm shadow-glass"
              >
                Reload page
              </button>
              <button
                onClick={this.reset}
                className="bg-white/40 dark:bg-white/10 px-5 py-2.5 rounded-2xl font-semibold text-body-sm border border-white/60 dark:border-white/15"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
