import React, { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  t: TranslationStrings;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const steps = isIOS ? t.installStepsIOS : t.installStepsAndroid;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'min-h-[40px] px-3 rounded-xl bg-purple-100 dark:bg-purple-950/70 hover:bg-purple-200 dark:hover:bg-purple-900/70 text-purple-900 dark:text-purple-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap'
            : 'min-h-[48px] px-5 py-3 rounded-xl bg-purple-100 dark:bg-purple-950/70 hover:bg-purple-200 dark:hover:bg-purple-900/70 text-purple-900 dark:text-purple-100 text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap'
        }
      >
        <Smartphone className="w-4 h-4 text-purple-700 dark:text-purple-300 shrink-0" />
        <span>{t.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-white dark:bg-[#171224] rounded-t-3xl sm:rounded-2xl border border-purple-200 dark:border-purple-900/60 shadow-2xl p-6 space-y-4">
            <div className="sm:hidden w-10 h-1.5 bg-purple-200 dark:bg-purple-800 rounded-full mx-auto -mt-2" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/image_742f6e68.png"
                  alt={t.appName}
                  className="w-12 h-12 rounded-2xl shadow-sm shrink-0 object-cover bg-white"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t.installModalTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-purple-200/70">
                    {t.appSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-purple-50 dark:hover:bg-purple-950/60 cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-purple-100/80 leading-relaxed">
              {t.installModalDesc}
            </p>

            <ol className="space-y-2.5 border-t border-purple-100 dark:border-purple-900/50 pt-4">
              {steps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-purple-100"
                >
                  <span className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[46px] rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
