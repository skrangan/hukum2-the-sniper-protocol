import React from 'react';
import { GameErrorFallback } from './GameErrorFallback';
import { isWebGLError } from '../utils/webglSupport';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  resetKey: number;
  retryCount: number;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    resetKey: 0,
    retryCount: 0
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error
    };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[HUKUM 2] Caught React error boundary failure:', error, errorInfo.componentStack);
  }

  private handleRetry = (): void => {
    this.setState((prev) => ({
      hasError: false,
      error: null,
      resetKey: prev.resetKey + 1,
      retryCount: prev.retryCount + 1
    }));
  };

  public render(): React.ReactNode {
    if (this.state.hasError) {
      const err = this.state.error;
      const detail = err
        ? `${err.name ? `${err.name}: ` : ''}${err.message || 'Unknown rendering error'}`
        : 'An unknown error occurred while rendering HUKUM 2.';

      return (
        <GameErrorFallback
          kind={isWebGLError(err) ? 'webgl' : 'runtime'}
          detail={detail}
          retryCount={this.state.retryCount}
          onRetry={this.handleRetry}
        />
      );
    }

    return <React.Fragment key={this.state.resetKey}>{this.props.children}</React.Fragment>;
  }
}
