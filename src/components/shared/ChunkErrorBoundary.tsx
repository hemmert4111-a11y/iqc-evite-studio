import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ChunkErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  variant?: 'modal' | 'inline';
  onReset?: () => void;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ChunkErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unable to load this studio module.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ChunkErrorBoundary] Lazy module load failed:', error, info);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  private handleReloadPage = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.props.title ?? 'Studio Module Needs a Refresh';
    const card = (
      <div
        role="alert"
        data-chunk-error-boundary="true"
        className="flex w-full max-w-[380px] flex-col items-center gap-3 rounded-[20px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-6 py-7 text-center shadow-[var(--iqc-shadow-panel)]"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]">
          <AlertTriangle className="h-5 w-5 text-[var(--iqc-accent-text)]" />
        </div>
        <div className="space-y-1">
          <h2 className="text-[15px] font-semibold text-[var(--iqc-text)]">
            {title}
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[var(--iqc-text-muted)]">
            A newer version of the studio may have just deployed, or your connection briefly dropped.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 text-[13px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </button>
          <button
            type="button"
            onClick={this.handleReloadPage}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Page
          </button>
        </div>
      </div>
    );

    if (this.props.variant === 'modal') {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          {card}
        </div>
      );
    }

    return <div className="flex w-full items-center justify-center py-8">{card}</div>;
  }
}
