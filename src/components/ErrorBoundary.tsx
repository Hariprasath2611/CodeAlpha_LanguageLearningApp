import React, { Component, type ErrorInfo, type ReactNode } from 'react';

import { getUserFriendlyErrorMessage, logger } from '../utils';
import { ErrorStateView } from './StateViews';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: getUserFriendlyErrorMessage(error),
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    logger.error('Unhandled UI error caught by ErrorBoundary', {
      message: error.message,
      componentStack: errorInfo.componentStack,
    });
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorStateView
          title="Unexpected Application Error"
          message={this.state.errorMessage || 'Please restart the screen and try again.'}
          retryLabel="Reload"
          onRetry={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}
