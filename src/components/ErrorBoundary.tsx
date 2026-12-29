import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected editorial interruption occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let readable = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) readable = String(parsed.error);
      } catch {
        // plain error message
      }
      return (
        <div className="min-h-screen flex items-center justify-center px-6 py-16 bg-[var(--color-cream)] text-[var(--color-ink)]">
          <div className="max-w-lg w-full paper-sheet p-8 text-center">
            <p className="font-label text-xs tracking-[0.2em] uppercase text-[var(--color-rust)] mb-3">
              Press Interruption
            </p>
            <h1 className="font-headline text-3xl font-bold mb-4 text-balance">
              Something stopped the press.
            </h1>
            <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)] mb-6 break-words">
              {readable}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="font-label text-xs uppercase tracking-[0.14em] px-6 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors whitespace-nowrap"
            >
              Reload Edition
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
