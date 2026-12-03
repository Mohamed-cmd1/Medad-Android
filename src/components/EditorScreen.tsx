import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  Crop,
  FileCheck2,
  ImagePlus,
  Layers,
  Maximize2,
  PenTool,
  RotateCcw,
  RotateCw,
  ScanLine,
  Sliders,
  Trash2,
} from 'lucide-react';
import { CornerPoints, FilterPreset, Language, ScannedPage } from '../types';
import { getFilterLabel, TranslationStrings } from '../i18n/translations';
import {
  detectDocumentCornersFromCanvas,
  imageToCanvas,
  loadImage,
  processScannedPage,
} from '../utils/imageProcessing';

interface EditorScreenProps {
  t: TranslationStrings;
  lang: Language;
  pages: ScannedPage[];
  activePageIndex: number;
  onChangeActivePageIndex: (idx: number) => void;
  onUpdatePages: (pages: ScannedPage[]) => void;
  onBack: () => void;
  onAddPagesFromCamera: () => void;
  onAddPagesFromGallery: () => void;
  onGoToSignature: () => void;
  onGoToPreview: () => void;
}

type EditorTab = 'crop' | 'enhance' | 'pages';

const FILTER_PRESETS: FilterPreset[] = [
  'original',
  'natural',
  'shadow_remove',
  'grayscale',
  'bw',
];

export const EditorScreen: React.FC<EditorScreenProps> = ({
  t,
  lang,
  pages,
  activePageIndex,
  onChangeActivePageIndex,
  onUpdatePages,
  onBack,
  onAddPagesFromCamera,
  onAddPagesFromGallery,
  onGoToSignature,
  onGoToPreview,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('enhance');
  const [isProcessing, setIsProcessing] = useState(false);
  const [draggingCorner, setDraggingCorner] = useState<number | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);

  const safeIndex = Math.min(activePageIndex, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIndex];
  const [draftCorners, setDraftCorners] = useState<CornerPoints | null>(
    currentPage ? currentPage.corners : null
  );

  useEffect(() => {
    if (currentPage) {
      setDraftCorners(currentPage.corners);
    }
  }, [currentPage?.id, currentPage?.corners]);

  const reprocessPage = useCallback(
    async (
      index: number,
      patch: Partial<
        Pick<ScannedPage, 'corners' | 'rotation' | 'filter' | 'brightness' | 'contrast' | 'shadowRemoval'>
      >
    ) => {
      const target = pages[index];
      if (!target) return;
      setIsProcessing(true);
      try {
        const nextCorners = patch.corners ?? target.corners;
        const nextRotation = patch.rotation ?? target.rotation;
        const nextFilter = patch.filter ?? target.filter;
        const nextBrightness = patch.brightness ?? target.brightness;
        const nextContrast = patch.contrast ?? target.contrast;
        const nextShadow = patch.shadowRemoval ?? target.shadowRemoval;

        const result = await processScannedPage(
          target.originalDataUrl,
          nextCorners,
          nextRotation,
          nextFilter,
          nextBrightness,
          nextContrast,
          nextShadow,
          1400
        );

        const updated = pages.map((p, idx) =>
          idx === index
            ? {
                ...p,
                corners: nextCorners,
                rotation: nextRotation,
                filter: nextFilter,
                brightness: nextBrightness,
                contrast: nextContrast,
                shadowRemoval: nextShadow,
                processedDataUrl: result.dataUrl,
                width: result.width,
                height: result.height,
              }
            : p
        );
        onUpdatePages(updated);
      } finally {
        setIsProcessing(false);
      }
    },
    [pages, onUpdatePages]
  );

  const handleAutoDetect = async () => {
    if (!currentPage) return;
    setIsProcessing(true);
    try {
      const img = await loadImage(currentPage.originalDataUrl);
      const canvas = imageToCanvas(img, 500);
      const detected = detectDocumentCornersFromCanvas(canvas);
      setDraftCorners(detected);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetFullFrame = () => {
    setDraftCorners([
      { x: 0.02, y: 0.02 },
      { x: 0.98, y: 0.02 },
      { x: 0.98, y: 0.98 },
      { x: 0.02, y: 0.98 },
    ]);
  };

  const handleApplyCrop = async () => {
    if (!draftCorners) return;
    await reprocessPage(safeIndex, { corners: draftCorners });
    setActiveTab('enhance');
  };

  const handleRotate = async (dir: 'left' | 'right') => {
    if (!currentPage) return;
    const delta = dir === 'right' ? 90 : 270;
    const nextRot = ((currentPage.rotation + delta) % 360) as 0 | 90 | 180 | 270;
    await reprocessPage(safeIndex, { rotation: nextRot });
  };

  const handleApplyFilterToAll = async () => {
    if (!currentPage) return;
    setIsProcessing(true);
    try {
      const updated = await Promise.all(
        pages.map(async (p) => {
          const res = await processScannedPage(
            p.originalDataUrl,
            p.corners,
            p.rotation,
            currentPage.filter,
            currentPage.brightness,
            currentPage.contrast,
            currentPage.shadowRemoval,
            1400
          );
          return {
            ...p,
            filter: currentPage.filter,
            brightness: currentPage.brightness,
            contrast: currentPage.contrast,
            shadowRemoval: currentPage.shadowRemoval,
            processedDataUrl: res.dataUrl,
            width: res.width,
            height: res.height,
          };
        })
      );
      onUpdatePages(updated);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMovePage = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= pages.length) return;
    const next = [...pages];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    onUpdatePages(next);
    onChangeActivePageIndex(targetIdx);
  };

  const handleDeletePage = (idx: number) => {
    if (pages.length <= 1) return;
    const next = pages.filter((_, i) => i !== idx);
    onUpdatePages(next);
    onChangeActivePageIndex(Math.min(idx, next.length - 1));
  };

  // Dragging corners in Crop tab
  const handlePointerMoveCorner = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingCorner === null || !cropBoxRef.current || !draftCorners) return;
    const rect = cropBoxRef.current.getBoundingClientRect();
    const nx = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    const updated = [...draftCorners] as CornerPoints;
    updated[draggingCorner] = { x: nx, y: ny };
    setDraftCorners(updated);
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (!currentPage) {
    return null;
  }

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Contextual Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={t.back}
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {t.editorTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {t.pageNumber} {safeIndex + 1} / {pages.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToSignature}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <PenTool className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>{t.goToSignature}</span>
          </button>
          <button
            type="button"
            onClick={onGoToPreview}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>{t.goToPreview}</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl max-w-lg mx-auto">
        <button
          type="button"
          onClick={() => setActiveTab('crop')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'crop'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Crop className="w-4 h-4" />
          <span>{t.tabCrop}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('enhance')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'enhance'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{t.tabEnhance}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pages')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'pages'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>
            {t.tabPages} ({pages.length})
          </span>
        </button>
      </div>

      {/* Main Editor Workspace */}
      {activeTab === 'crop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col items-center justify-center">
            <p className="text-xs text-slate-300 mb-3 text-center">{t.dragCornersHint}</p>
            <div
              ref={cropBoxRef}
              onPointerMove={handlePointerMoveCorner}
              onPointerUp={() => setDraggingCorner(null)}
              onPointerLeave={() => setDraggingCorner(null)}
              className="relative inline-block max-h-[60vh] select-none touch-none overflow-hidden rounded-lg"
            >
              <img
                src={currentPage.originalDataUrl}
                alt="Crop preview"
                draggable={false}
                className="max-h-[58vh] w-auto block pointer-events-none"
              />

              {draftCorners && (
                <>
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <polygon
                      points={draftCorners.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                      fill="rgba(147, 51, 234, 0.16)"
                      stroke="#a855f7"
                      strokeWidth="0.8"
                    />
                  </svg>

                  {draftCorners.map((pt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDraggingCorner(idx);
                      }}
                      style={{
                        left: `${pt.x * 100}%`,
                        top: `${pt.y * 100}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
                      aria-label={`Corner ${idx + 1}`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full border-2 border-white shadow-md transition-transform ${
                          draggingCorner === idx ? 'bg-purple-400 scale-125' : 'bg-purple-600'
                        }`}
                      />
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <button
              type="button"
              onClick={handleAutoDetect}
              disabled={isProcessing}
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <ScanLine className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>{t.autoDetectEdges}</span>
            </button>

            <button
              type="button"
              onClick={handleResetFullFrame}
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>{t.resetFullFrame}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleRotate('left')}
                disabled={isProcessing}
                className="min-h-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.rotateLeft}</span>
              </button>
              <button
                type="button"
                onClick={() => handleRotate('right')}
                disabled={isProcessing}
                className="min-h-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>{t.rotateRight}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleApplyCrop}
              disabled={isProcessing}
              className="w-full min-h-[48px] mt-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{isProcessing ? t.saving : t.applyCrop}</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'enhance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Document Page Preview */}
          <div className="lg:col-span-7 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 flex items-center justify-center min-h-[380px] relative">
            <img
              src={currentPage.processedDataUrl}
              alt={`${t.pageNumber} ${safeIndex + 1}`}
              className="max-h-[60vh] w-auto rounded-lg shadow-lg border border-slate-300 dark:border-slate-700 bg-white"
            />
            {isProcessing && (
              <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-[1px] rounded-2xl flex items-center justify-center">
                <div className="w-9 h-9 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Filters & Adjustment Controls */}
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
              {FILTER_PRESETS.map((preset) => {
                const active = currentPage.filter === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => reprocessPage(safeIndex, { filter: preset })}
                    className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium border text-start flex items-center justify-between transition-all cursor-pointer ${
                      active
                        ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span>{getFilterLabel(preset, lang)}</span>
                    {active && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Sliders */}
            <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-4">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>{t.shadowStrength}</span>
                  <span className="font-mono tabular-nums">{currentPage.shadowRemoval}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={currentPage.shadowRemoval}
                  onChange={(e) =>
                    reprocessPage(safeIndex, { shadowRemoval: Number(e.target.value) })
                  }
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>{t.brightness}</span>
                  <span className="font-mono tabular-nums">{currentPage.brightness}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={5}
                  value={currentPage.brightness}
                  onChange={(e) =>
                    reprocessPage(safeIndex, { brightness: Number(e.target.value) })
                  }
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>{t.contrast}</span>
                  <span className="font-mono tabular-nums">{currentPage.contrast}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={5}
                  value={currentPage.contrast}
                  onChange={(e) =>
                    reprocessPage(safeIndex, { contrast: Number(e.target.value) })
                  }
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleRotate('left')}
                disabled={isProcessing}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.rotateLeft}</span>
              </button>
              <button
                type="button"
                onClick={() => handleRotate('right')}
                disabled={isProcessing}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>{t.rotateRight}</span>
              </button>

              {pages.length > 1 && (
                <button
                  type="button"
                  onClick={handleApplyFilterToAll}
                  disabled={isProcessing}
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
                >
                  {t.applyToAllPages}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'pages' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAddPagesFromCamera}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{t.addPageCamera}</span>
            </button>
            <button
              type="button"
              onClick={onAddPagesFromGallery}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium flex items-center gap-2 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>{t.addPageGallery}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pages.map((pg, idx) => (
              <div
                key={pg.id}
                className={`rounded-2xl bg-white dark:bg-slate-900 border p-3 flex gap-3 items-center ${
                  idx === safeIndex
                    ? 'border-purple-600 ring-1 ring-purple-600/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onChangeActivePageIndex(idx);
                    setActiveTab('enhance');
                  }}
                  className="w-20 h-26 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer"
                >
                  <img
                    src={pg.processedDataUrl}
                    alt={`${t.pageNumber} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white tabular-nums">
                    {t.pageNumber} {idx + 1}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {getFilterLabel(pg.filter, lang)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMovePage(idx, -1)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                      title={t.moveUp}
                      aria-label={t.moveUp}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={() => handleMovePage(idx, 1)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                      title={t.moveDown}
                      aria-label={t.moveDown}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={pages.length <= 1}
                      onClick={() => handleDeletePage(idx)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                      title={t.deletePage}
                      aria-label={t.deletePage}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Page Quick Strip */}
      {pages.length > 1 && activeTab !== 'pages' && (
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-1">
          {pages.map((pg, idx) => (
            <button
              key={pg.id}
              type="button"
              onClick={() => onChangeActivePageIndex(idx)}
              className={`relative w-14 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                idx === safeIndex
                  ? 'border-purple-600 shadow-md scale-[1.03]'
                  : 'border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
              }`}
            >
              <img
                src={pg.processedDataUrl}
                alt={`${t.pageNumber} ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 inset-x-0 bg-slate-900/75 text-white text-[10px] font-mono text-center py-0.5 tabular-nums">
                {idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
