import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FolderOpen,
  PenTool,
  Save,
  Share2,
} from 'lucide-react';
import {
  Folder,
  Language,
  PdfPaperSize,
  PdfQuality,
  ScannedPage,
} from '../types';
import { TranslationStrings } from '../i18n/translations';
import {
  buildPdfFromPages,
  sharePdfBlob,
  triggerBlobDownload,
} from '../utils/pdfEngine';

interface PreviewExportScreenProps {
  t: TranslationStrings;
  lang: Language;
  initialTitle: string;
  initialFolderId: string;
  pages: ScannedPage[];
  folders: Folder[];
  onBackToEditor: () => void;
  onGoToSignature: () => void;
  onSaveDocument: (params: {
    title: string;
    folderId: string;
    pdfBytes: ArrayBuffer;
    sizeBytes: number;
  }) => Promise<void>;
  onNotify: (msg: string) => void;
}

export const PreviewExportScreen: React.FC<PreviewExportScreenProps> = ({
  t,
  lang,
  initialTitle,
  initialFolderId,
  pages,
  folders,
  onBackToEditor,
  onGoToSignature,
  onSaveDocument,
  onNotify,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [folderId, setFolderId] = useState(initialFolderId || folders[0]?.id || 'work');
  const [paperSize, setPaperSize] = useState<PdfPaperSize>('a4');
  const [quality, setQuality] = useState<PdfQuality>('high');
  const [isBusy, setIsBusy] = useState(false);

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const generatePdf = async () => {
    const result = await buildPdfFromPages(pages, paperSize, quality);
    const bufferCopy = new Uint8Array(result.bytes).buffer;
    return { ...result, bufferCopy };
  };

  const handleSaveOnly = async () => {
    setIsBusy(true);
    try {
      const { bufferCopy, sizeBytes } = await generatePdf();
      await onSaveDocument({
        title: title.trim() || 'مستند ممسوح',
        folderId,
        pdfBytes: bufferCopy,
        sizeBytes,
      });
      onNotify(t.savedToast);
    } finally {
      setIsBusy(false);
    }
  };

  const handleExportDownload = async () => {
    setIsBusy(true);
    try {
      const { blob, bufferCopy, sizeBytes } = await generatePdf();
      const safeTitle = title.trim() || 'document';
      await onSaveDocument({
        title: safeTitle,
        folderId,
        pdfBytes: bufferCopy,
        sizeBytes,
      });
      await triggerBlobDownload(blob, safeTitle);
      onNotify(t.exportedToast);
    } finally {
      setIsBusy(false);
    }
  };

  const handleShare = async () => {
    setIsBusy(true);
    try {
      const { blob, bufferCopy, sizeBytes } = await generatePdf();
      const safeTitle = title.trim() || 'document';
      await onSaveDocument({
        title: safeTitle,
        folderId,
        pdfBytes: bufferCopy,
        sizeBytes,
      });
      const outcome = await sharePdfBlob(blob, safeTitle);
      onNotify(outcome === 'shared' ? t.sharedToast : t.exportedToast);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToEditor}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={t.back}
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {t.previewTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {t.estimatedPages}: {pages.length}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToSignature}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium flex items-center gap-2 cursor-pointer"
        >
          <PenTool className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span>{t.goToSignature}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Multi-page Preview Gallery */}
        <div className="lg:col-span-7 space-y-6 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 max-h-[72vh] overflow-y-auto">
          {pages.map((pg, idx) => (
            <div key={pg.id} className="space-y-2 flex flex-col items-center">
              <div className="relative inline-block bg-white rounded-lg shadow-lg overflow-hidden border border-slate-300 dark:border-slate-700">
                <img
                  src={pg.processedDataUrl}
                  alt={`${t.pageNumber} ${idx + 1}`}
                  className="max-h-[58vh] w-auto block"
                />
                {(pg.signatures || []).map((sig) => (
                  <img
                    key={sig.id}
                    src={sig.signatureDataUrl}
                    alt=""
                    style={{
                      left: `${sig.x * 100}%`,
                      top: `${sig.y * 100}%`,
                      width: `${sig.width * 100}%`,
                      height: `${sig.height * 100}%`,
                      opacity: sig.opacity,
                      transform: `translate(-50%, -50%) rotate(${sig.rotation}deg)`,
                    }}
                    className="absolute object-contain pointer-events-none"
                  />
                ))}
              </div>
              <span className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {t.pageNumber} {idx + 1} / {pages.length}
              </span>
            </div>
          ))}
        </div>

        {/* Save & Export Configuration */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.documentName}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.selectFolder}
            </label>
            <div className="relative">
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {lang === 'ar' ? f.nameAr || f.name : f.nameEn || f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.paperSize}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['a4', t.paperA4],
                  ['letter', t.paperLetter],
                  ['fit', t.paperFit],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPaperSize(val)}
                  className={`min-h-[42px] px-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    paperSize === val
                      ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.exportQuality}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['high', t.qualityHigh],
                  ['medium', t.qualityMedium],
                  ['compact', t.qualityCompact],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setQuality(val)}
                  className={`min-h-[42px] px-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    quality === val
                      ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleExportDownload}
              disabled={isBusy}
              className="w-full min-h-[48px] px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isBusy ? t.saving : t.exportPdf}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleSaveOnly}
                disabled={isBusy}
                className="min-h-[46px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>{t.saveToLibrary}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                disabled={isBusy}
                className="min-h-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" />
                <span>{t.sharePdf}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
