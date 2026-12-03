import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State { return { error }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // No sensitive user content is logged — only a component stack for diagnostics.
    console.error('PathPilot render error', error.message, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="grid min-h-screen place-items-center p-6">
          <div className="glass max-w-lg p-8 text-center">
            <h1 className="display text-2xl text-white">Something interrupted your journey</h1>
            <p className="mt-3 text-sm text-slate-400">Your saved data is intact. Reload the app to continue.</p>
            <button className="btn-primary mt-6" onClick={() => window.location.reload()}>Reload PathPilot</button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
