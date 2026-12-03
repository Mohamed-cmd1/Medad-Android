import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eraser,
  ImagePlus,
  MoveDiagonal2,
  PenTool,
  Plus,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  Language,
  SavedSignature,
  ScannedPage,
  SignaturePlacement,
} from '../types';
import { TranslationStrings } from '../i18n/translations';
import {
  loadImage,
  removeWhiteBackgroundFromSignature,
} from '../utils/imageProcessing';

interface SignatureScreenProps {
  t: TranslationStrings;
  lang: Language;
  pages: ScannedPage[];
  activePageIndex: number;
  onChangeActivePageIndex: (idx: number) => void;
  onUpdatePages: (pages: ScannedPage[]) => void;
  savedSignatures: SavedSignature[];
  onSaveNewSignature: (sig: SavedSignature) => void;
  onDeleteSavedSignature: (id: string) => void;
  onBack: () => void;
  onDone: () => void;
}

type StudioTab = 'draw' | 'upload' | 'saved';

interface Stroke {
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

const INK_COLORS = [
  { id: 'black', hex: '#0f172a' },
  { id: 'blue', hex: '#1d4ed8' },
  { id: 'red', hex: '#be123c' },
];

export const SignatureScreen: React.FC<SignatureScreenProps> = ({
  t,
  lang,
  pages,
  activePageIndex,
  onChangeActivePageIndex,
  onUpdatePages,
  savedSignatures,
  onSaveNewSignature,
  onDeleteSavedSignature,
  onBack,
  onDone,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTab>(
    savedSignatures.length > 0 ? 'saved' : 'draw'
  );
  const [inkColor, setInkColor] = useState('#0f172a');
  const [strokeSize, setStrokeSize] = useState(4);
  const [sigName, setSigName] = useState('');
  const [removeBg, setRemoveBg] = useState(true);

  // Drawing canvas state
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const isDrawingRef = useRef(false);

  // Page overlay dragging / resizing state
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);
  const interactionRef = useRef<{
    mode: 'move' | 'resize';
    placementId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const safeIdx = Math.min(activePageIndex, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIdx];

  // Redraw signature pad whenever strokes change
  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const renderStroke = (s: Stroke) => {
      if (s.points.length === 0) return;
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (s.points.length === 1) {
        ctx.beginPath();
        ctx.arc(s.points[0].x, s.points[0].y, s.width / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length - 1; i++) {
        const midX = (s.points[i].x + s.points[i + 1].x) / 2;
        const midY = (s.points[i].y + s.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, midX, midY);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    };

    strokes.forEach(renderStroke);
  }, [strokes, studioTab]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getCanvasPoint(e);
    const stroke: Stroke = { color: inkColor, width: strokeSize, points: [pt] };
    activeStrokeRef.current = stroke;
    setStrokes((prev) => [...prev, stroke]);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const pt = getCanvasPoint(e);
    activeStrokeRef.current.points.push(pt);
    // Trigger live redraw
    setStrokes((prev) => [...prev.slice(0, -1), { ...activeStrokeRef.current! }]);
  };

  const handlePadPointerUp = () => {
    isDrawingRef.current = false;
    activeStrokeRef.current = null;
  };

  const exportCroppedDrawing = (): string | null => {
    const canvas = drawCanvasRef.current;
    if (!canvas || strokes.length === 0) return null;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;

    let minX = canvas.width;
    let minY = canvas.height;
    let maxX = 0;
    let maxY = 0;
    let hasPixel = false;

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const alpha = d[(y * canvas.width + x) * 4 + 3];
        if (alpha > 10) {
          hasPixel = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!hasPixel) return null;

    const pad = 12;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(canvas.width, maxX + pad);
    maxY = Math.min(canvas.height, maxY + pad);

    const out = document.createElement('canvas');
    out.width = Math.max(20, maxX - minX);
    out.height = Math.max(20, maxY - minY);
    const oCtx = out.getContext('2d')!;
    oCtx.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  };

  const placeSignatureOnCurrentPage = async (sigId: string, dataUrl: string) => {
    if (!currentPage) return;
    const sigImg = await loadImage(dataUrl);
    const sigAspect = (sigImg.naturalWidth || 200) / Math.max(1, sigImg.naturalHeight || 80);
    const pageAspect = Math.max(1, currentPage.width) / Math.max(1, currentPage.height);

    const normW = 0.28;
    const normH = Math.min(0.28, (normW * pageAspect) / Math.max(0.2, sigAspect));

    const newPlacement: SignaturePlacement = {
      id: `sig_place_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      signatureId: sigId,
      signatureDataUrl: dataUrl,
      x: 0.5,
      y: 0.72,
      width: normW,
      height: normH,
      rotation: 0,
      opacity: 1,
    };

    const updatedPages = pages.map((p, idx) =>
      idx === safeIdx ? { ...p, signatures: [...(p.signatures || []), newPlacement] } : p
    );
    onUpdatePages(updatedPages);
    setSelectedPlacementId(newPlacement.id);
  };

  const handleSaveAndPlaceDrawn = async () => {
    const cropped = exportCroppedDrawing();
    if (!cropped) return;
    const newSig: SavedSignature = {
      id: `sig_${Date.now()}`,
      name: sigName.trim() || (lang === 'ar' ? `توقيع ${savedSignatures.length + 1}` : `Signature ${savedSignatures.length + 1}`),
      dataUrl: cropped,
      createdAt: Date.now(),
    };
    onSaveNewSignature(newSig);
    await placeSignatureOnCurrentPage(newSig.id, newSig.dataUrl);
    setStrokes([]);
    setSigName('');
    setStudioTab('saved');
  };

  const handleUploadSignatureImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      let dataUrl = reader.result as string;
      if (removeBg) {
        dataUrl = await removeWhiteBackgroundFromSignature(dataUrl);
      }
      const newSig: SavedSignature = {
        id: `sig_${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, '') || (lang === 'ar' ? 'توقيع مرفوع' : 'Uploaded Signature'),
        dataUrl,
        createdAt: Date.now(),
      };
      onSaveNewSignature(newSig);
      await placeSignatureOnCurrentPage(newSig.id, newSig.dataUrl);
      setStudioTab('saved');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const updatePlacement = (placementId: string, patch: Partial<SignaturePlacement>) => {
    const updated = pages.map((p, idx) =>
      idx === safeIdx
        ? {
            ...p,
            signatures: (p.signatures || []).map((s) =>
              s.id === placementId ? { ...s, ...patch } : s
            ),
          }
        : p
    );
    onUpdatePages(updated);
  };

  const removePlacement = (placementId: string) => {
    const updated = pages.map((p, idx) =>
      idx === safeIdx
        ? {
            ...p,
            signatures: (p.signatures || []).filter((s) => s.id !== placementId),
          }
        : p
    );
    onUpdatePages(updated);
    if (selectedPlacementId === placementId) {
      setSelectedPlacementId(null);
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const act = interactionRef.current;
    const container = pageContainerRef.current;
    if (!act || !container) return;
    const rect = container.getBoundingClientRect();
    const dx = (e.clientX - act.startX) / rect.width;
    const dy = (e.clientY - act.startY) / rect.height;

    if (act.mode === 'move') {
      updatePlacement(act.placementId, {
        x: Math.max(0.05, Math.min(0.95, act.origX + dx)),
        y: Math.max(0.05, Math.min(0.95, act.origY + dy)),
      });
    } else {
      const aspect = act.origH / Math.max(0.01, act.origW);
      const nextW = Math.max(0.08, Math.min(0.75, act.origW + dx * 1.4));
      const nextH = Math.max(0.04, Math.min(0.65, nextW * aspect));
      updatePlacement(act.placementId, { width: nextW, height: nextH });
    }
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const activePlacements = currentPage?.signatures || [];
  const selectedPlacement = activePlacements.find((s) => s.id === selectedPlacementId) || null;

  if (!currentPage) return null;

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={t.back}
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {t.signatureTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.signatureSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDone}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Check className="w-4 h-4" />
          <span>{t.doneSigning}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Document Placement Canvas */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col items-center">
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 text-center">
              {t.signatureHint}
            </p>

            <div
              ref={pageContainerRef}
              onPointerMove={handleOverlayPointerMove}
              onPointerUp={() => {
                interactionRef.current = null;
              }}
              onPointerLeave={() => {
                interactionRef.current = null;
              }}
              className="relative inline-block select-none touch-none shadow-xl rounded-lg overflow-hidden bg-white"
            >
              <img
                src={currentPage.processedDataUrl}
                alt={`${t.pageNumber} ${safeIdx + 1}`}
                draggable={false}
                className="max-h-[60vh] w-auto block pointer-events-none"
              />

              {activePlacements.map((sig) => {
                const isSelected = sig.id === selectedPlacementId;
                return (
                  <div
                    key={sig.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setSelectedPlacementId(sig.id);
                      interactionRef.current = {
                        mode: 'move',
                        placementId: sig.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: sig.x,
                        origY: sig.y,
                        origW: sig.width,
                        origH: sig.height,
                      };
                    }}
                    style={{
                      left: `${sig.x * 100}%`,
                      top: `${sig.y * 100}%`,
                      width: `${sig.width * 100}%`,
                      height: `${sig.height * 100}%`,
                      opacity: sig.opacity,
                      transform: `translate(-50%, -50%) rotate(${sig.rotation}deg)`,
                    }}
                    className={`absolute cursor-move touch-none group ${
                      isSelected
                        ? 'ring-2 ring-purple-500 bg-purple-500/5 rounded-md'
                        : 'hover:ring-1 hover:ring-purple-400/70 rounded-md'
                    }`}
                  >
                    <img
                      src={sig.signatureDataUrl}
                      alt="Signature"
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none"
                    />

                    {isSelected && (
                      <>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => removePlacement(sig.id)}
                          className="absolute -top-3 -end-3 w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                          title={t.deleteSignatureOverlay}
                          aria-label={t.deleteSignatureOverlay}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            e.currentTarget.setPointerCapture(e.pointerId);
                            interactionRef.current = {
                              mode: 'resize',
                              placementId: sig.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: sig.x,
                              origY: sig.y,
                              origW: sig.width,
                              origH: sig.height,
                            };
                          }}
                          className="absolute -bottom-3 -end-3 w-7 h-7 rounded-full bg-purple-600 text-white flex items-center justify-center shadow cursor-nwse-resize touch-none"
                          aria-label="Resize"
                        >
                          <MoveDiagonal2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Page switcher */}
          {pages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {pages.map((pg, idx) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => {
                    onChangeActivePageIndex(idx);
                    setSelectedPlacementId(null);
                  }}
                  className={`relative w-12 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === safeIdx ? 'border-purple-600' : 'border-slate-200 dark:border-slate-700 opacity-75'
                  }`}
                >
                  <img src={pg.processedDataUrl} alt="" className="w-full h-full object-cover" />
                  <span className="absolute bottom-0 inset-x-0 bg-slate-900/75 text-white text-[10px] font-mono text-center">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Selected placement adjustment controls */}
          {selectedPlacement && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  <span>{t.signatureOpacity}</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(selectedPlacement.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1}
                  step={0.05}
                  value={selectedPlacement.opacity}
                  onChange={(e) =>
                    updatePlacement(selectedPlacement.id, { opacity: Number(e.target.value) })
                  }
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  <span>{t.signatureRotation}</span>
                  <span className="font-mono tabular-nums">{selectedPlacement.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={selectedPlacement.rotation}
                  onChange={(e) =>
                    updatePlacement(selectedPlacement.id, { rotation: Number(e.target.value) })
                  }
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Draw / Upload / Saved Signatures */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setStudioTab('draw')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                studioTab === 'draw'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.drawSignature}
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('upload')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                studioTab === 'upload'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.uploadSignature}
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('saved')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                studioTab === 'saved'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.savedSignatures} ({savedSignatures.length})
            </button>
          </div>

          {studioTab === 'draw' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-white overflow-hidden">
                <canvas
                  ref={drawCanvasRef}
                  width={560}
                  height={240}
                  onPointerDown={handlePadPointerDown}
                  onPointerMove={handlePadPointerMove}
                  onPointerUp={handlePadPointerUp}
                  onPointerCancel={handlePadPointerUp}
                  className="w-full h-44 touch-none cursor-crosshair block"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">{t.inkColor}:</span>
                  {INK_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setInkColor(c.hex)}
                      style={{ backgroundColor: c.hex }}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                        inkColor === c.hex
                          ? 'border-purple-500 scale-110'
                          : 'border-white dark:border-slate-800'
                      }`}
                      aria-label={c.id}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                    disabled={strokes.length === 0}
                    className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>{t.undoStroke}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStrokes([])}
                    disabled={strokes.length === 0}
                    className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{t.clearPad}</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>{t.strokeWidth}</span>
                  <span className="font-mono tabular-nums">{strokeSize}px</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={8}
                  step={1}
                  value={strokeSize}
                  onChange={(e) => setStrokeSize(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <input
                type="text"
                value={sigName}
                onChange={(e) => setSigName(e.target.value)}
                placeholder={t.signatureNamePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />

              <button
                type="button"
                onClick={handleSaveAndPlaceDrawn}
                disabled={strokes.length === 0}
                className="w-full min-h-[46px] px-4 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <PenTool className="w-4 h-4" />
                <span>
                  {t.saveSignature} & {t.placeOnPage}
                </span>
              </button>
            </div>
          )}

          {studioTab === 'upload' && (
            <div className="space-y-4">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={removeBg}
                  onChange={(e) => setRemoveBg(e.target.checked)}
                  className="w-4 h-4 accent-purple-600 rounded"
                />
                <span>{t.removeWhiteBg}</span>
              </label>

              <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-purple-500 transition-colors cursor-pointer">
                <ImagePlus className="w-9 h-9 mx-auto text-purple-600 dark:text-purple-400" />
                <div className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {t.uploadSignature}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  PNG / JPG
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadSignatureImage}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {studioTab === 'saved' && (
            <div className="space-y-3">
              {savedSignatures.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center space-y-3">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t.noSavedSignatures}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStudioTab('draw')}
                    className="min-h-[42px] px-4 rounded-xl bg-purple-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.drawSignature}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto">
                  {savedSignatures.map((sig) => (
                    <div
                      key={sig.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-slate-50 dark:bg-slate-800/50 space-y-2"
                    >
                      <div className="h-16 bg-white rounded-lg border border-slate-200 flex items-center justify-center p-2">
                        <img
                          src={sig.dataUrl}
                          alt={sig.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                          {sig.name}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => placeSignatureOnCurrentPage(sig.id, sig.dataUrl)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium cursor-pointer"
                          >
                            {t.placeOnPage}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSavedSignature(sig.id)}
                            className="min-h-[32px] min-w-[32px] rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                            aria-label={t.deletePage}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
