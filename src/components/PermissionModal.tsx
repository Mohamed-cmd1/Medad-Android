import React from 'react';
import { Camera, FolderOpen, ShieldCheck, X } from 'lucide-react';
import { PermissionType } from '../types';
import { TranslationStrings } from '../i18n/translations';

interface PermissionModalProps {
  type: PermissionType | null;
  t: TranslationStrings;
  onAllow: () => void;
  onDismiss: () => void;
}

export const PermissionModal: React.FC<PermissionModalProps> = ({
  type,
  t,
  onAllow,
  onDismiss,
}) => {
  if (!type) return null;

  const isCamera = type === 'camera';
  const title = isCamera ? t.permCameraTitle : t.permFilesTitle;
  const reason = isCamera ? t.permCameraReason : t.permFilesReason;
  const bullets = isCamera ? t.permCameraBullets : t.permFilesBullets;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permission-dialog-title"
    >
      <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />

        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
              {isCamera ? <Camera className="w-6 h-6" /> : <FolderOpen className="w-6 h-6" />}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={t.permNotNow}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2
            id="permission-dialog-title"
            className="mt-4 text-xl font-bold text-slate-900 dark:text-white"
          >
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {reason}
          </p>

          <ul className="mt-4 space-y-2.5 border-t border-slate-100 dark:border-slate-800 pt-4">
            {bullets.map((line, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
              >
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-purple-700 dark:bg-purple-400 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
            <span>{t.permPrivacyNote}</span>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onAllow}
              className="flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 active:scale-[0.99] text-white font-semibold text-sm transition-all cursor-pointer"
            >
              {t.permAllow}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-sm transition-colors cursor-pointer"
            >
              {t.permNotNow}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
