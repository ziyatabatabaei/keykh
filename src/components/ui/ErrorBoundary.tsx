import { Component, ErrorInfo, Fragment, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { logAppError } from '@/src/lib/logger';

export type ErrorBoundaryVariant = 'fullscreen' | 'inline';

export interface ErrorBoundaryProps {
  children: ReactNode;
  variant?: ErrorBoundaryVariant;
  boundaryName?: string;
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  onError?: (error: Error, info: ErrorInfo) => void;
  fallback?: ReactNode | ((ctx: { error: Error; retry: () => void }) => ReactNode);
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorMessage: string;
  retryCount: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorMessage: '',
    retryCount: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorMessage: error.message || 'خطای غیرمنتظره در نمایش صفحه رخ داد.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const boundaryName = this.props.boundaryName ?? 'ErrorBoundary';
    logAppError(boundaryName, error, {
      variant: this.props.variant ?? 'fullscreen',
      componentStack: info.componentStack,
    });
    this.props.onError?.(error, info);
  }

  handleRetry = () => {
    const variant = this.props.variant ?? 'fullscreen';
    const hasCustomRetry = typeof this.props.onRetry === 'function';

    this.setState((prev) => ({
      hasError: false,
      error: null,
      errorMessage: '',
      retryCount: prev.retryCount + 1,
    }));

    if (hasCustomRetry) {
      this.props.onRetry?.();
      return;
    }

    if (variant === 'fullscreen' && typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        if (typeof this.props.fallback === 'function') {
          return this.props.fallback({
            error: this.state.error ?? new Error(this.state.errorMessage || 'Unknown error'),
            retry: this.handleRetry,
          });
        }
        return this.props.fallback;
      }

      const variant = this.props.variant ?? 'fullscreen';

      if (variant === 'inline') {
        const inlineTitle =
          this.props.title ?? 'این بخش با خطای موقت مواجه شد';
        const inlineDescription =
          this.props.description ??
          'بخش‌های دیگر صفحه بدون مشکل فعال هستند. می‌توانید همین بخش را مجدداً بارگذاری کنید.';
        const inlineRetryLabel = this.props.retryLabel ?? 'تلاش مجدد';

        return (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 my-4">
            <div
              dir="rtl"
              role="alert"
              className="kk-surface rounded-2xl p-5 sm:p-6 text-center space-y-3.5"
            >
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
                {inlineTitle}
              </h2>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                {inlineDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{inlineRetryLabel}</span>
            </button>
            </div>
          </div>
        );
      }

      const fullTitle =
        this.props.title ?? 'مشکلی در بارگذاری این بخش پیش آمد';
      const fullDescription =
        this.props.description ??
        'لطفاً صفحه را بازنشانی کنید. در صورت تکرار خطا، با پشتیبانی کی خالیه در تماس باشید.';
      const fullRetryLabel = this.props.retryLabel ?? 'بارگذاری مجدد صفحه';

      return (
        <div
          dir="rtl"
          role="alert"
          className="min-h-screen flex items-center justify-center bg-[#F4F6F9] dark:bg-[#080C16] px-4 text-slate-900 dark:text-slate-100"
        >
          <div className="max-w-md w-full rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-base font-extrabold">{fullTitle}</h1>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
                {fullDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{fullRetryLabel}</span>
            </button>
          </div>
        </div>
      );
    }

    return <Fragment key={this.state.retryCount}>{this.props.children}</Fragment>;
  }
}
