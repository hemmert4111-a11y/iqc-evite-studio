import { ArrowRight } from 'lucide-react';

interface LandingPageProps {
  onEnterStudio: () => void;
}

export function LandingPage({ onEnterStudio }: LandingPageProps) {
  return (
    <div
      data-iqc-theme="night"
      className="flex min-h-screen flex-col justify-between bg-[#081220] text-[var(--iqc-text)]"
    >
      {/* Main Full-Bleed Cinematic Hero Showcase */}
      <main className="flex flex-1 flex-col items-center justify-center px-3 py-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-[1280px]">
          <div className="relative overflow-hidden rounded-[24px] border border-[var(--iqc-divider)] bg-[#081220] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)]">
            <img
              src="/iqc-hero.jpg"
              alt="IQC Digital E-Vite Studio — Every celebration deserves a grand entrance. Beautiful digital invitations. Unforgettable first impressions. Weddings, Birthdays, Celebrations."
              className="block h-auto w-full object-contain"
              draggable={false}
            />
          </div>

          {/* Live Accessible Primary Action Bar */}
          <div className="mt-6 flex flex-col items-center justify-center gap-3 text-center sm:flex-row sm:gap-5">
            <button
              type="button"
              onClick={onEnterStudio}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[10px] bg-[var(--iqc-accent)] px-8 py-3.5 text-[16px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] sm:w-auto"
            >
              Start Designing Your E-Vite
              <ArrowRight className="h-5 w-5" />
            </button>
            <p className="text-[14px] text-[var(--iqc-text-muted)]">
              20 curated e-vite fonts, instant live preview, and 3x high-res PNG download.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
