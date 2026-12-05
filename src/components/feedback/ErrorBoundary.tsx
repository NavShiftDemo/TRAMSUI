import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { errorLogger } from '@/services/errorLogger.service';
import { extractErrorMessage } from '@/utils';
import { Button } from '../ui/Button';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: extractErrorMessage(error, 'An unexpected interface error occurred. Please reload the page.'),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    void errorLogger.logClientError({
      errorMessage: error.message,
      exceptionType: error.name || 'ReactRenderError',
      stackTrace: `${error.stack || ''}\n${info.componentStack || ''}`,
      requestPath: window.location.pathname,
      source: 'UI-ErrorBoundary',
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border border-line rounded-2xl p-6 shadow-lg text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-ink">Something went wrong</h2>
          <p className="text-sm text-secondary mt-1.5">{this.state.message}</p>
          <p className="text-xs text-muted mt-2">
            Error details were automatically cached and logged for your administrator.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button onClick={this.handleReset}>
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
