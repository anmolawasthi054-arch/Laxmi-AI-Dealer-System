import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let display = 'An unexpected error occurred. Please reload the page.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string; path?: string };
        if (parsed.error) {
          display = `Database access issue${parsed.path ? ` (${parsed.path})` : ''}: ${parsed.error}`;
        }
      } catch {
        display = error.message;
      }
    }
    return { hasError: true, message: display };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-obsidian flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-navy-950 border border-slate-800 rounded-xl p-8">
            <h1 className="text-xl font-semibold text-slate-100">Something interrupted the dashboard</h1>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 text-sm font-semibold bg-gold-500 text-navy-950 rounded-lg hover:bg-gold-400 transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
