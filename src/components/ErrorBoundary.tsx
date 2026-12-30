import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#040404] text-[#F1EFEA] flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-[#F1EFEA]/15 bg-[#0C0C0F] p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#E03131] mb-3">
              Playback Interrupted
            </p>
            <h1 className="font-title uppercase text-4xl text-[#F1EFEA] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#91908B] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] bg-[#F1EFEA] text-[#040404] hover:bg-[#C9C7C1] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
