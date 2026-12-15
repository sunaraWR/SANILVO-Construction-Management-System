import { Component } from 'react';

/**
 * Keeps portfolio / 3D sections from blanking the whole page on a render or WebGL error.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info?.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-[12rem] items-center justify-center rounded-xl border border-amber-500/30 bg-slate-950/50 px-4 py-8 text-center text-sm text-amber-200">
          {this.props.message || 'This section could not load. Refresh the page to try again.'}
        </div>
      );
    }
    return this.props.children;
  }
}
