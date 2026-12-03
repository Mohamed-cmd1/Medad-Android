import React, { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Maximize2,
  PenTool,
  Share2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Language } from '../types';
import { TranslationStrings } from '../i18n/translations';
import {
  extractPdfPagesAsDataUrls,
  loadPdfDocumentProxy,
  renderPdfPageToCanvas,
  sharePdfBlob,
  triggerBlobDownload,
} from '../utils/pdfEngine';

interface PdfViewerScreenProps {
  t: TranslationStrings;
  lang: Language;
  pdfTitle: string;
  pdfBytes: ArrayBuffer | null;
  onOpenExternalPdf: () => void;
  onImportIntoEditor: (
    title: string,
    extractedPages: Array<{ dataUrl: string; width: number; height: number }>
  ) => void;
  onNotify: (msg: string) => void;
}

export const PdfViewerScreen: React.FC<PdfViewerScreenProps> = ({
  t,
  lang,
  pdfTitle,
  pdfBytes,
  onOpenExternalPdf,
  onImportIntoEditor,
  onNotify,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfProxy, setPdfProxy] = useState<PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1.1);
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!pdfBytes) {
      setPdfProxy(null);
      setNumPages(0);
      setPageNum(1);
      return;
    }

    setIsLoading(true);
    loadPdfDocumentProxy(pdfBytes)
      .then((doc) => {
        if (cancelled) return;
        setPdfProxy(doc);
        setNumPages(doc.numPages);
        setPageNum(1);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfBytes]);

  useEffect(() => {
    if (!pdfProxy || !canvasRef.current) return;
    let cancelled = false;
    setIsLoading(true);
    renderPdfPageToCanvas(pdfProxy, pageNum, canvasRef.current, zoom)
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pdfProxy, pageNum, zoom]);

  const handleDownload = async () => {
    if (!pdfBytes) return;
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    await triggerBlobDownload(blob, pdfTitle || 'document');
    onNotify(t.exportedToast);
  };

  const handleShare = async () => {
    if (!pdfBytes) return;
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const outcome = await sharePdfBlob(blob, pdfTitle || 'document');
    onNotify(outcome === 'shared' ? t.sharedToast : t.exportedToast);
  };

  const handleEditSign = async () => {
    if (!pdfBytes) return;
    setIsImporting(true);
    try {
      const pages = await extractPdfPagesAsDataUrls(pdfBytes);
      onImportIntoEditor(pdfTitle.replace(/\.pdf$/i, ''), pages);
    } finally {
      setIsImporting(false);
    }
  };

  const PrevIcon = lang === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = lang === 'ar' ? ChevronLeft : ChevronRight;

  if (!pdfBytes) {
    return (
      <div className="pb-24 lg:pb-10">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 sm:p-14 text-center max-w-2xl mx-auto mt-6 space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
            <FileText className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {t.noPdfLoadedTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
              {t.noPdfLoadedDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExternalPdf}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <FolderOpen className="w-5 h-5" />
            <span>{t.openPdfFile}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2.5">
          <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
          <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate max-w-[220px] sm:max-w-xs">
            {pdfTitle}
          </h1>
        </div>

        {/* Zoom & Page Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            disabled={pageNum <= 1}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-40 flex items-center justify-center cursor-pointer"
            title={t.prevPage}
            aria-label={t.prevPage}
          >
            <PrevIcon className="w-4 h-4" />
          </button>

          <span className="px-2 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {pageNum} {t.pageOf} {numPages || 1}
          </span>

          <button
            type="button"
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            disabled={pageNum >= numPages}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-40 flex items-center justify-center cursor-pointer"
            title={t.nextPage}
            aria-label={t.nextPage}
          >
            <NextIcon className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
            title={t.zoomOut}
            aria-label={t.zoomOut}
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="px-1.5 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200 min-w-[48px] text-center">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.25).toFixed(2))))}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
            title={t.zoomIn}
            aria-label={t.zoomIn}
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setZoom(1.1)}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
            title={t.fitWidth}
            aria-label={t.fitWidth}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleEditSign}
            disabled={isImporting}
            className="min-h-[40px] px-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>{isImporting ? t.importingPdf : t.importPdfToEditor}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            title={t.downloadCurrentPdf}
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            title={t.shareCurrentPdf}
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenExternalPdf}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4" />
            <span className="hidden sm:inline">{t.openAnotherPdf}</span>
          </button>
        </div>
      </div>

      {/* Scrollable/Pan-able PDF Canvas Viewport */}
      <div className="relative rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 min-h-[62vh] max-h-[76vh] overflow-auto flex justify-center items-start">
        <canvas
          ref={canvasRef}
          className="shadow-xl rounded bg-white block"
        />
        {isLoading && (
          <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center pointer-events-none">
            <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* Quick Page Jump Bar */}
      {numPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPageNum(p)}
              className={`min-h-[36px] min-w-[36px] px-2.5 rounded-lg text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                p === pageNum
                  ? 'bg-purple-600 text-white font-semibold'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
