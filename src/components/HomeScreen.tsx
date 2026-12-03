import React from 'react';
import {
  Camera,
  FileText,
  FolderOpen,
  ImagePlus,
  ChevronLeft,
  ChevronRight,
  PenTool,
  Download,
} from 'lucide-react';
import { DocumentRecord, Folder, Language } from '../types';
import { formatBytes, formatDateShort, TranslationStrings } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  t: TranslationStrings;
  lang: Language;
  documents: DocumentRecord[];
  folders: Folder[];
  onStartCameraScan: () => void;
  onImportImages: () => void;
  onOpenPdfFile: () => void;
  onOpenDocumentEdit: (doc: DocumentRecord) => void;
  onOpenDocumentViewer: (doc: DocumentRecord) => void;
  onExportDocumentPdf: (doc: DocumentRecord) => void;
  onGoToLibrary: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  lang,
  documents,
  folders,
  onStartCameraScan,
  onImportImages,
  onOpenPdfFile,
  onOpenDocumentEdit,
  onOpenDocumentViewer,
  onExportDocumentPdf,
  onGoToLibrary,
}) => {
  const totalPages = documents.reduce((acc, d) => acc + d.pageCount, 0);
  const recentDocs = documents.slice(0, 6);
  const DirectionalChevron = lang === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      {/* Primary Hero Action Section */}
      <section className="rounded-3xl bg-white dark:bg-[#171224] border border-purple-200/70 dark:border-purple-900/50 p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug text-balance">
              {t.homeHeroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-purple-100/75 leading-relaxed max-w-2xl">
              {t.homeHeroDesc}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartCameraScan}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-purple-700 hover:bg-purple-800 active:scale-[0.99] text-white font-semibold text-sm flex items-center gap-2.5 shadow-sm shadow-purple-700/25 transition-all cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-5 h-5" />
                <span>{t.scanWithCamera}</span>
              </button>

              <button
                type="button"
                onClick={onImportImages}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-purple-900 dark:text-purple-100 font-medium text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="w-5 h-5 text-purple-700 dark:text-purple-300" />
                <span>{t.importImages}</span>
              </button>

              <button
                type="button"
                onClick={onOpenPdfFile}
                className="min-h-[48px] px-5 py-3 rounded-xl border border-purple-200 dark:border-purple-800/70 hover:bg-purple-50/70 dark:hover:bg-purple-950/40 text-slate-800 dark:text-purple-100 font-medium text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                <span>{t.openPdfFile}</span>
              </button>

              <PWAInstallButton t={t} />
            </div>
          </div>

          {/* Clean unboxed metrics strip */}
          <div className="lg:col-span-5 grid grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-s border-purple-100 dark:border-purple-900/50 pt-6 lg:pt-0 lg:ps-8">
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-purple-900 dark:text-purple-200 tabular-nums font-mono">
                {documents.length}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-purple-200/60">
                {t.statsTotalDocs}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-violet-800 dark:text-violet-200 tabular-nums font-mono">
                {totalPages}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-purple-200/60">
                {t.statsTotalPages}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-fuchsia-900 dark:text-fuchsia-200 tabular-nums font-mono">
                {folders.length}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-purple-200/60">
                {t.statsFolders}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Documents Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.recentDocs}
          </h2>
          {documents.length > 0 && (
            <button
              type="button"
              onClick={onGoToLibrary}
              className="min-h-[44px] px-3 text-sm font-medium text-purple-700 dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{t.viewAll}</span>
              <DirectionalChevron className="w-4 h-4" />
            </button>
          )}
        </div>

        {recentDocs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-purple-300 dark:border-purple-800 bg-white/60 dark:bg-[#171224]/60 p-10 text-center">
            <FileText className="w-10 h-10 mx-auto text-purple-400" />
            <p className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-200">
              {t.emptyRecent}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t.emptyRecentDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentDocs.map((doc) => {
              const thumb = doc.pages[0]?.processedDataUrl;
              const folder = folders.find((f) => f.id === doc.folderId);
              const folderName = folder
                ? lang === 'ar'
                  ? folder.nameAr || folder.name
                  : folder.nameEn || folder.name
                : '';

              return (
                <div
                  key={doc.id}
                  className="group rounded-2xl bg-white dark:bg-[#171224] border border-purple-200/70 dark:border-purple-900/50 p-4 flex gap-4 items-center hover:border-purple-500/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDocumentViewer(doc)}
                    className="w-16 h-20 rounded-xl bg-purple-50 dark:bg-purple-950/40 overflow-hidden shrink-0 border border-purple-200/80 dark:border-purple-800/60 cursor-pointer flex items-center justify-center"
                    aria-label={doc.title}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={doc.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileText className="w-7 h-7 text-purple-400" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenDocumentViewer(doc)}
                      className="text-start w-full cursor-pointer"
                    >
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white truncate group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors">
                        {doc.title}
                      </h3>
                    </button>

                    {/* Clean unboxed metadata with dot separators */}
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-purple-200/60 tabular-nums">
                      <span>
                        {doc.pageCount} {doc.pageCount === 1 ? t.pageUnit : t.pagesUnit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(doc.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateShort(doc.updatedAt, lang)}</span>
                      {folderName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[110px]">{folderName}</span>
                        </>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenDocumentEdit(doc)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-xs font-medium text-purple-800 dark:text-purple-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{t.editAndSign}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportDocumentPdf(doc)}
                        className="min-h-[36px] min-w-[36px] px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-xs font-medium text-purple-800 dark:text-purple-200 flex items-center justify-center cursor-pointer transition-colors"
                        title={t.exportAsPdf}
                        aria-label={t.exportAsPdf}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
