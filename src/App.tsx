import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Download,
  FlaskConical,
  Loader2,
  Lock,
  Moon,
  Sun,
  Unlock,
} from 'lucide-react';
import type { EviteDesign, EviteTemplate, TextBackdropMode } from './types/evite';
import {
  createDefaultDesign,
  EVITE_TEMPLATES,
  getFontStyleOption,
  getTemplateById,
} from './data/templates';
import { loadFontOnDemand } from './services/fontLoader';
import {
  eviteService,
  generateEviteId,
  getEviteIdFromUrl,
} from './services/eviteService';
import {
  EVITE_PRICE_DISPLAY,
  startStripeCheckout,
} from './services/checkoutService';
import { CustomizationForm } from './components/CustomizationForm';
import { EvitePreviewCard } from './components/EvitePreviewCard';
import { LandingPage } from './components/LandingPage';

type IqcThemePreset = 'night' | 'paper';
type AppView = 'landing' | 'studio';

function getInitialDesign(): EviteDesign {
  const urlId = getEviteIdFromUrl();
  return createDefaultDesign(urlId ?? generateEviteId());
}

function getInitialView(): AppView {
  return getEviteIdFromUrl() ? 'studio' : 'landing';
}

function isRunningOnLocalhost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export default function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [theme, setTheme] = useState<IqcThemePreset>('night');
  const [design, setDesign] = useState<EviteDesign>(getInitialDesign);
  const [customTemplates, setCustomTemplates] = useState<EviteTemplate[]>([]);
  const [backdropMode, setBackdropMode] = useState<TextBackdropMode>('auto');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('id')) && params.get('payment') === 'success';
  });
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isLocalhost = isRunningOnLocalhost();
  const cardRef = useRef<HTMLDivElement>(null);

  // Sync data-iqc-theme on the document root
  useEffect(() => {
    document.documentElement.dataset.iqcTheme = theme;
  }, [theme]);

  const allTemplates = useMemo(
    () => [...EVITE_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const activeTemplate = useMemo(
    () => getTemplateById(design.templateId, allTemplates),
    [design.templateId, allTemplates]
  );

  // Hydrate latest record from Supabase when opening by ?id=.
  // NEVER set isPaid = true from URL params (?payment=success) or localStorage —
  // only when `data.is_paid === true` is returned directly from Supabase.
  // When ?payment=success is present, poll `select('is_paid').eq('id', id).single()`
  // every 1.5 seconds for up to 15 seconds.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlId = params.get('id')?.trim();
    const returnedFromPayment = params.get('payment') === 'success';
    if (!urlId) {
      setIsVerifyingPayment(false);
      return;
    }

    let cancelled = false;

    const removePaymentParamFromUrl = () => {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('payment');
      const cleaned = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
      window.history.replaceState({}, '', cleaned);
    };

    const syncFromDatabase = async () => {
      const initialRow = await eviteService.getById(urlId);
      if (!cancelled && initialRow) {
        setDesign(initialRow);
      }

      if (!returnedFromPayment) {
        return;
      }

      // If Supabase already returned is_paid === true on initial load, unlock and clean URL
      if (initialRow?.isPaid === true) {
        if (!cancelled) {
          setIsVerifyingPayment(false);
          setCheckoutNotice(null);
          removePaymentParamFromUrl();
        }
        return;
      }

      setIsVerifyingPayment(true);
      setCheckoutNotice(null);

      const pollIntervalMs = 1500;
      const maxDurationMs = 15000;
      const maxAttempts = Math.floor(maxDurationMs / pollIntervalMs);

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (cancelled) return;

        // Strictly check Supabase evites table: select('is_paid').eq('id', id).single()
        const isPaidInSupabase = await eviteService.checkIsPaid(urlId);
        if (cancelled) return;

        if (isPaidInSupabase === true) {
          setDesign((prev) => ({ ...prev, isPaid: true }));
          setIsVerifyingPayment(false);
          setCheckoutNotice(null);
          removePaymentParamFromUrl();
          return;
        }

        if (attempt < maxAttempts - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, pollIntervalMs));
        }
      }

      if (!cancelled) {
        setDesign((prev) => ({ ...prev, isPaid: false }));
        setIsVerifyingPayment(false);
        setCheckoutNotice(
          'Payment has not been confirmed yet. If you just completed checkout, please wait a moment and refresh.'
        );
      }
    };

    void syncFromDatabase();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced persist to localStorage + Supabase (paused during payment verification
  // and never overwrites is_paid: true back to false)
  useEffect(() => {
    if (isVerifyingPayment) return;
    const timer = window.setTimeout(() => {
      void eviteService.save(design);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [design, isVerifyingPayment]);

  const handleUpdateField = useCallback(
    <K extends keyof EviteDesign>(field: K, value: EviteDesign[K]) => {
      setDesign((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleSelectTemplate = useCallback(
    (templateId: string) => {
      const tpl = getTemplateById(templateId, allTemplates);
      setDesign((prev) => ({
        ...prev,
        templateId: tpl.id,
        textColor: tpl.defaultTextColor,
      }));
    },
    [allTemplates]
  );

  const handleUploadTemplate = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      const newTemplate: EviteTemplate = {
        id: `custom-${Date.now().toString(36)}`,
        name: baseName || 'Custom Upload',
        imageUrl: reader.result,
        defaultTextColor: '#FFFDF8',
        recommendedBackdrop: 'soft',
        isCustom: true,
      };
      setCustomTemplates((prev) => [...prev, newTemplate]);
      setDesign((prev) => ({
        ...prev,
        templateId: newTemplate.id,
        textColor: newTemplate.defaultTextColor,
      }));
    };
    reader.readAsDataURL(file);
  }, []);

  const handleRemoveCustomTemplate = useCallback((templateId: string) => {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== templateId));
    setDesign((prev) => {
      if (prev.templateId !== templateId) return prev;
      const fallback = EVITE_TEMPLATES[0];
      return {
        ...prev,
        templateId: fallback.id,
        textColor: fallback.defaultTextColor,
      };
    });
  }, []);

  const handleReset = useCallback(() => {
    setDesign((prev) => ({
      ...createDefaultDesign(prev.id),
      templateId: prev.templateId,
      textColor: getTemplateById(prev.templateId, allTemplates).defaultTextColor,
      isPaid: prev.isPaid,
    }));
    setBackdropMode('auto');
  }, [allTemplates]);

  const handleStripeCheckout = async () => {
    setIsCheckingOut(true);
    setCheckoutNotice(null);
    try {
      // Save current draft to Supabase first so the webhook has a valid eviteId row to unlock
      const saved = await eviteService.save(design);
      const result = await startStripeCheckout(saved.id);
      if (result.mode === 'stripe' && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      setCheckoutNotice(result.message ?? null);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleToggleSandboxPayment = () => {
    setCheckoutNotice(null);
    setDownloadError(null);
    setDesign((prev) => ({ ...prev, isPaid: !prev.isPaid }));
  };

  const handleDownloadPng = async () => {
    if (!cardRef.current || !design.isPaid) return;
    setIsDownloading(true);
    setDownloadError(null);

    try {
      await loadFontOnDemand(getFontStyleOption(design.fontStyle));
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 3,
        cacheBust: true,
      });

      const slug = (design.title || 'evite')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);

      const link = document.createElement('a');
      link.download = `${slug || 'evite'}-high-res.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setDownloadError(
        'Could not export the image. Please try again once the background finishes loading.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  if (view === 'landing') {
    return <LandingPage onEnterStudio={() => setView('studio')} />;
  }

  return (
    <div
      data-iqc-theme={theme}
      className="min-h-screen bg-[var(--iqc-bg)] text-[var(--iqc-text)] transition-[background-color,color] duration-200"
    >
      {/* Compact Branded Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--iqc-divider)] bg-[var(--iqc-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-[60px] max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setView('landing')}
              aria-label="Return to IQC landing page"
              className="inline-flex min-h-[44px] items-center rounded-[10px] px-1 transition-opacity duration-150 hover:opacity-85"
            >
              <img
                src={theme === 'night' ? '/iqc-logo-gold.png' : '/iqc-logo-navy.png'}
                alt="IQC Digital E-Vite Studio"
                className="h-8 w-auto object-contain"
                draggable={false}
              />
            </button>
            <span className="hidden border-l border-[var(--iqc-divider)] pl-3 text-[13px] font-medium tracking-[0.04em] text-[var(--iqc-text-muted)] sm:inline">
              Digital E-Vite Studio
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Written Status Indicator */}
            <div className="hidden items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[13px] font-medium md:inline-flex"
              style={
                design.isPaid
                  ? {
                      backgroundColor: 'var(--iqc-teal-bg)',
                      borderColor: 'var(--iqc-teal-border)',
                      color: 'var(--iqc-teal-text)',
                    }
                  : {
                      backgroundColor: 'var(--iqc-gold-bg)',
                      borderColor: 'var(--iqc-gold-border)',
                      color: 'var(--iqc-accent-text)',
                    }
              }
            >
              {design.isPaid ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  Unlocked for download
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Watermarked preview
                </>
              )}
            </div>

            {/* Night / Paper Workspace Preset Toggle */}
            <div
              role="radiogroup"
              aria-label="Workspace theme preset"
              className="inline-flex rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-0.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'night'}
                onClick={() => setTheme('night')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-[background-color,color] duration-150 ${
                  theme === 'night'
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Night
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'paper'}
                onClick={() => setTheme('paper')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-[background-color,color] duration-150 ${
                  theme === 'paper'
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Paper
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Single-Page Two-Column Studio Workspace */}
      <main className="mx-auto max-w-[1360px] px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Customization Form */}
          <div className="rounded-[24px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 shadow-[var(--iqc-shadow-panel)] sm:p-6 lg:col-span-6">
            <div className="mb-4">
              <h1 className="font-iqc-display text-[26px] font-semibold leading-tight tracking-[-0.015em] text-[var(--iqc-text)]">
                Customize your invitation
              </h1>
              <p className="mt-1 text-[14px] text-[var(--iqc-text-muted)]">
                Choose a background, personalize your event details, and preview updates live.
              </p>
            </div>

            <CustomizationForm
              design={design}
              templates={allTemplates}
              backdropMode={backdropMode}
              onUpdateField={handleUpdateField}
              onSelectTemplate={handleSelectTemplate}
              onUploadTemplate={handleUploadTemplate}
              onRemoveCustomTemplate={handleRemoveCustomTemplate}
              onChangeBackdropMode={setBackdropMode}
              onReset={handleReset}
            />
          </div>

          {/* Right Column: Live E-Vite Preview & Actions */}
          <div className="lg:col-span-6">
            <div className="iqc-stage-bg flex h-full flex-col items-center justify-center rounded-[24px] border border-[var(--iqc-border)] px-5 py-5 sm:px-6 sm:py-6">
              {/* Live 5:7 Portrait E-Vite Canvas (Customer artwork stays independent of app palette) */}
              <EvitePreviewCard
                ref={cardRef}
                design={design}
                template={activeTemplate}
                backdropMode={backdropMode}
              />

              {/* Checkout, Verification Loader, or Download Action Area */}
              <div className="mt-5 flex w-full max-w-[356px] flex-col gap-2.5">
                {isVerifyingPayment ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-4 py-3.5 text-[14px] font-medium text-[var(--iqc-text)]"
                  >
                    <Loader2 className="h-4.5 w-4.5 animate-spin text-[var(--iqc-accent-text)]" />
                    Verifying payment...
                  </div>
                ) : !design.isPaid ? (
                  <>
                    <button
                      type="button"
                      onClick={handleStripeCheckout}
                      disabled={isCheckingOut}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:opacity-70"
                    >
                      {isCheckingOut ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                      <span className="tabular-nums">
                        Unlock &amp; Download E-Vite ({EVITE_PRICE_DISPLAY})
                      </span>
                    </button>

                    <p className="text-center text-[13px] text-[var(--iqc-text-muted)]">
                      Secured by Stripe Checkout. Removes watermark and unlocks 3x PNG export.
                    </p>

                    {checkoutNotice && (
                      <div
                        role="status"
                        className="rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--iqc-text)]"
                      >
                        {checkoutNotice}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      disabled={isDownloading}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:opacity-70"
                    >
                      {isDownloading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      {isDownloading ? 'Exporting 3x PNG...' : 'Download High-Res PNG'}
                    </button>

                    {downloadError && (
                      <div
                        role="alert"
                        className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-center text-[13px] text-[var(--iqc-oxblood-text)]"
                      >
                        {downloadError}
                      </div>
                    )}
                  </>
                )}

                {/* Temporary Local Sandbox Payment Toggle (localhost only) */}
                {isLocalhost && (
                  <div className="border-t border-[var(--iqc-divider)] pt-2.5">
                    <button
                      type="button"
                      onClick={handleToggleSandboxPayment}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)]/80 px-3.5 py-2 text-[13px] font-medium text-[var(--iqc-text-muted)] transition-[background-color,border-color,color] duration-200 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                    >
                      <FlaskConical className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                      {design.isPaid
                        ? 'Sandbox Test: Reset to Locked Preview'
                        : 'Sandbox Test: Simulate Payment'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
