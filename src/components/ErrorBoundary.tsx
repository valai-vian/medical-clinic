import { Component, type ErrorInfo, type ReactNode } from 'react';
import { en } from '../i18n/en';
import { ta } from '../i18n/ta';
import { getStoredLanguage } from '../services/storage';
import { LeafEmblem } from './Leaf';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application error caught by ErrorBoundary:', error, info);
  }

  handleReload = (): void => {
    window.location.hash = '#/';
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = getStoredLanguage();
    const copy = lang === 'ta' ? ta.errors : en.errors;

    return (
      <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-cream dark:bg-[#16120e] text-ink dark:text-cream">
        <div className="glass-panel rounded-3xl max-w-md w-full p-8 text-center">
          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-green-deep/10 dark:bg-tan/10 text-green-deep dark:text-tan flex items-center justify-center">
            <LeafEmblem className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold mb-2">{copy.boundaryTitle}</h1>
          <p className="text-sm text-ink/75 dark:text-cream/75 leading-relaxed mb-6">
            {copy.boundaryBody}
          </p>
          <button type="button" onClick={this.handleReload} className="tan-pill-btn text-sm">
            {copy.reloadPage}
          </button>
        </div>
      </div>
    );
  }
}
