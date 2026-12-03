import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Grid,
  ImagePlus,
  RefreshCw,
  ScanLine,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CornerPoints, Language, ScannedPage } from '../types';
import { TranslationStrings } from '../i18n/translations';
import {
  detectDocumentCornersFromCanvas,
  generateSampleDocumentPhoto,
  imageToCanvas,
  loadImage,
  processScannedPage,
} from '../utils/imageProcessing';

interface ScannerScreenProps {
  t: TranslationStrings;
  lang: Language;
  initialPages?: ScannedPage[];
  onCancel: () => void;
  onComplete: (pages: ScannedPage[]) => void;
  onRequestGalleryFiles: () => void;
}

export const ScannerScreen: React.FC<ScannerScreenProps> = ({
  t,
  initialPages = [],
  onCancel,
  onComplete,
  onRequestGalleryFiles,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'ready' | 'unavailable'>('starting');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [autoEdge, setAutoEdge] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [liveCorners, setLiveCorners] = useState<CornerPoints | null>(null);
  const [capturedPages, setCapturedPages] = useState<ScannedPage[]>(initialPages);
  const [isCapturing, setIsCapturing] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraStatus('starting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('unavailable');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStatus('ready');
    } catch {
      setCameraStatus('unavailable');
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  // Real-time periodic edge detection preview overlay when camera is active
  useEffect(() => {
    if (cameraStatus !== 'ready' || !autoEdge) {
      setLiveCorners(null);
      return;
    }

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;

      const tmp = document.createElement('canvas');
      tmp.width = 220;
      tmp.height = Math.round((video.videoHeight / video.videoWidth) * 220);
      const ctx = tmp.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, tmp.width, tmp.height);
      const corners = detectDocumentCornersFromCanvas(tmp);
      setLiveCorners(corners);
    }, 450);

    return () => clearInterval(timer);
  }, [cameraStatus, autoEdge]);

  const addCapturedDataUrl = async (dataUrl: string) => {
    setIsCapturing(true);
    try {
      const img = await loadImage(dataUrl);
      const canvas = imageToCanvas(img, 1600);
      const corners = autoEdge
        ? detectDocumentCornersFromCanvas(canvas)
        : ([
            { x: 0.04, y: 0.04 },
            { x: 0.96, y: 0.04 },
            { x: 0.96, y: 0.96 },
            { x: 0.04, y: 0.96 },
          ] as CornerPoints);

      const processed = await processScannedPage(
        dataUrl,
        corners,
        0,
        'shadow_remove',
        0,
        0,
        80,
        1400
      );

      const newPage: ScannedPage = {
        id: `page_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        originalDataUrl: dataUrl,
        processedDataUrl: processed.dataUrl,
        corners,
        rotation: 0,
        filter: 'shadow_remove',
        brightness: 0,
        contrast: 0,
        shadowRemoval: 80,
        signatures: [],
        width: processed.width,
        height: processed.height,
      };
      setCapturedPages((prev) => [...prev, newPage]);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCaptureFromVideo = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.93);
    await addCapturedDataUrl(dataUrl);
  };

  const handleSampleCapture = async () => {
    const variant = capturedPages.length % 2 === 0 ? 'invoice' : 'contract';
    const dataUrl = generateSampleDocumentPhoto(variant);
    await addCapturedDataUrl(dataUrl);
  };

  const handleRemoveLast = () => {
    setCapturedPages((prev) => prev.slice(0, -1));
  };

  const handleDone = () => {
    stopCamera();
    onComplete(capturedPages);
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 text-white flex flex-col">
      {/* Top Control Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950/90 border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onCancel();
          }}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl hover:bg-slate-800 flex items-center gap-2 text-sm font-medium cursor-pointer"
        >
          <X className="w-5 h-5" />
          <span className="hidden sm:inline">{t.back}</span>
        </button>

        <div className="text-center min-w-0 px-2">
          <div className="text-sm font-semibold truncate">{t.scannerTitle}</div>
          <div className="text-xs text-slate-400 truncate hidden sm:block">
            {t.scannerSubtitle}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoEdge((v) => !v)}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              autoEdge
                ? 'bg-purple-700 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ScanLine className="w-4 h-4" />
            <span className="hidden md:inline">{autoEdge ? t.autoEdgeOn : t.autoEdgeOff}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl text-xs font-medium flex items-center justify-center transition-colors cursor-pointer ${
              showGrid ? 'bg-slate-700 text-white' : 'bg-slate-900 text-slate-400'
            }`}
            title={showGrid ? t.gridOn : t.gridOff}
            aria-label={showGrid ? t.gridOn : t.gridOff}
          >
            <Grid className="w-4 h-4" />
          </button>

          {cameraStatus === 'ready' && (
            <button
              type="button"
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
              title={t.switchCamera}
              aria-label={t.switchCamera}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Viewfinder Area */}
      <div className="relative flex-1 overflow-hidden flex items-center justify-center bg-black">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-contain ${
            cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0 pointer-events-none absolute'
          }`}
        />

        {/* Alignment Grid */}
        {cameraStatus === 'ready' && showGrid && (
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            <div className="border-e border-b border-white/15" />
            <div className="border-e border-b border-white/15" />
            <div className="border-b border-white/15" />
            <div className="border-e border-b border-white/15" />
            <div className="border-e border-b border-white/15" />
            <div className="border-b border-white/15" />
            <div className="border-e border-white/15" />
            <div className="border-e border-white/15" />
            <div />
          </div>
        )}

        {/* Live Auto Edge Overlay */}
        {cameraStatus === 'ready' && liveCorners && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <polygon
              points={liveCorners.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
              fill="rgba(168, 85, 247, 0.16)"
              stroke="#a855f7"
              strokeWidth="0.6"
            />
          </svg>
        )}

        {cameraStatus === 'starting' && (
          <div className="text-center space-y-3 p-6">
            <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-slate-300">{t.cameraStarting}</p>
          </div>
        )}

        {cameraStatus === 'unavailable' && (
          <div className="max-w-md mx-auto p-6 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-[#171224] border border-purple-900/50 flex items-center justify-center mx-auto text-purple-400">
              <Camera className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white">{t.cameraUnavailableTitle}</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                {t.cameraUnavailableDesc}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={onRequestGalleryFiles}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{t.importImages}</span>
              </button>
              <button
                type="button"
                onClick={handleSampleCapture}
                disabled={isCapturing}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>{t.sampleCapture}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Captured Pages Strip + Capture Controls */}
      <div className="bg-slate-950/95 border-t border-slate-800 px-4 py-4 pb-safe space-y-4 shrink-0">
        {capturedPages.length > 0 && (
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
            {capturedPages.map((pg, idx) => (
              <div
                key={pg.id}
                className="relative w-12 h-16 rounded-lg overflow-hidden border border-slate-700 shrink-0 bg-slate-900"
              >
                <img
                  src={pg.processedDataUrl}
                  alt={`${t.pageNumber} ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-0.5 inset-x-0 text-center text-[10px] font-mono bg-black/70 text-white">
                  {idx + 1}
                </span>
              </div>
            ))}
            <button
              type="button"
              onClick={handleRemoveLast}
              className="min-h-[44px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>{t.retakeLast}</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 max-w-xl mx-auto">
          {/* Gallery Picker */}
          <button
            type="button"
            onClick={onRequestGalleryFiles}
            className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-5 h-5 text-purple-400" />
            <span>{t.pickFromGallery}</span>
          </button>

          {/* Main Shutter / Sample Button */}
          {cameraStatus === 'ready' ? (
            <button
              type="button"
              onClick={handleCaptureFromVideo}
              disabled={isCapturing}
              aria-label={t.capturePage}
              className="w-16 h-16 rounded-full border-4 border-white bg-purple-500 hover:bg-purple-400 active:scale-95 transition-transform flex items-center justify-center shadow-lg cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Camera className="w-7 h-7 text-white" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSampleCapture}
              disabled={isCapturing}
              className="min-h-[48px] px-5 rounded-full bg-purple-700 hover:bg-purple-600 active:scale-95 transition-all text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t.sampleCapture}</span>
            </button>
          )}

          {/* Done / Edit Button */}
          <button
            type="button"
            onClick={handleDone}
            disabled={capturedPages.length === 0 || isCapturing}
            className="min-h-[48px] px-4 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>
              {t.proceedToEdit}
              {capturedPages.length > 0 ? ` (${capturedPages.length})` : ''}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
