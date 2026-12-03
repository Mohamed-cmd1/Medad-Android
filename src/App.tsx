import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  FileText,
  FolderOpen,
  Home,
  Languages,
  Moon,
  Sun,
} from 'lucide-react';
import {
  DocumentRecord,
  Folder,
  Language,
  PermissionRequestState,
  SavedSignature,
  ScannedPage,
  ScreenId,
  ThemeMode,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import {
  detectDocumentCornersFromCanvas,
  fileToDataUrl,
  imageToCanvas,
  loadImage,
  processScannedPage,
} from './utils/imageProcessing';
import {
  buildPdfFromPages,
  sharePdfBlob,
  triggerBlobDownload,
} from './utils/pdfEngine';
import {
  deleteDocumentRecord,
  deleteSignatureRecord,
  initializeStorageIfNeeded,
  saveDocumentRecord,
  saveFolderRecord,
  saveSignatureRecord,
} from './utils/storage';
import { PermissionModal } from './components/PermissionModal';
import { HomeScreen } from './components/HomeScreen';
import { ScannerScreen } from './components/ScannerScreen';
import { EditorScreen } from './components/EditorScreen';
import { SignatureScreen } from './components/SignatureScreen';
import { PreviewExportScreen } from './components/PreviewExportScreen';
import { PdfViewerScreen } from './components/PdfViewerScreen';
import { LibraryScreen } from './components/LibraryScreen';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('waraqa_lang');
    return saved === 'en' ? 'en' : 'ar';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('waraqa_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [screen, setScreen] = useState<ScreenId>('home');
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [savedSignatures, setSavedSignatures] = useState<SavedSignature[]>([]);
  const [isReady, setIsReady] = useState(false);

  // Active document drafting/editing state
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftFolderId, setDraftFolderId] = useState<string>('work');
  const [draftPages, setDraftPages] = useState<ScannedPage[]>([]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [appendMode, setAppendMode] = useState<boolean>(false);

  // PDF Viewer active state
  const [viewerTitle, setViewerTitle] = useState<string>('');
  const [viewerPdfBytes, setViewerPdfBytes] = useState<ArrayBuffer | null>(null);

  // Permission rationale state (requested only on demand)
  const [permissionPrompt, setPermissionPrompt] = useState<PermissionRequestState | null>(null);
  const [cameraPermAck, setCameraPermAck] = useState(false);
  const [filesPermAck, setFilesPermAck] = useState(false);

  // Toast notification
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Hidden file inputs
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const t = TRANSLATIONS[lang];

  // Apply RTL/LTR & lang attribute to <html>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('waraqa_lang', lang);
  }, [lang]);

  // Apply Light/Dark mode class to <html>
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('waraqa_theme', theme);
  }, [theme]);

  // Load persistent IndexedDB library on mount
  useEffect(() => {
    initializeStorageIfNeeded()
      .then((data) => {
        setDocuments(data.documents);
        setFolders(data.folders);
        setSavedSignatures(data.signatures);
      })
      .finally(() => setIsReady(true));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  // On-demand Permission Wrappers
  const requestCameraFlow = (shouldAppend: boolean) => {
    setAppendMode(shouldAppend);
    const launch = () => {
      setCameraPermAck(true);
      setScreen('scanner');
    };
    if (cameraPermAck) {
      launch();
    } else {
      setPermissionPrompt({ type: 'camera', onConfirm: launch });
    }
  };

  const requestFilesFlow = (kind: 'images' | 'pdf', shouldAppend = false) => {
    setAppendMode(shouldAppend);
    const triggerPicker = () => {
      setFilesPermAck(true);
      if (kind === 'images') {
        imageInputRef.current?.click();
      } else {
        pdfInputRef.current?.click();
      }
    };
    if (filesPermAck) {
      triggerPicker();
    } else {
      setPermissionPrompt({ type: 'files', onConfirm: triggerPicker });
    }
  };

  // Handle selected image files -> auto-detect corners & enhance
  const handleImagesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const newPages: ScannedPage[] = [];
    for (const file of files) {
      const dataUrl = await fileToDataUrl(file);
      const img = await loadImage(dataUrl);
      const canvas = imageToCanvas(img, 1400);
      const corners = detectDocumentCornersFromCanvas(canvas);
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
      newPages.push({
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
      });
    }

    if (appendMode && draftPages.length > 0) {
      setDraftPages((prev) => [...prev, ...newPages]);
      setActivePageIndex(draftPages.length);
      setScreen('editor');
    } else {
      setEditingDocId(null);
      setDraftTitle(
        lang === 'ar'
          ? `مستند ${new Date().toLocaleDateString('ar-EG')}`
          : `Scan ${new Date().toLocaleDateString('en-US')}`
      );
      setDraftFolderId(folders[0]?.id || 'work');
      setDraftPages(newPages);
      setActivePageIndex(0);
      setScreen('editor');
    }
  };

  // Handle selected PDF file -> open in PDF Viewer
  const handlePdfSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const buffer = await file.arrayBuffer();
    setViewerTitle(file.name);
    setViewerPdfBytes(buffer);
    setScreen('viewer');
  };

  const handleScannerComplete = (captured: ScannedPage[]) => {
    if (captured.length === 0) {
      setScreen('home');
      return;
    }
    if (appendMode && draftPages.length > 0) {
      setDraftPages((prev) => [...prev, ...captured]);
      setActivePageIndex(draftPages.length);
    } else {
      setEditingDocId(null);
      setDraftTitle(
        lang === 'ar'
          ? `مسح ضوئي ${new Date().toLocaleDateString('ar-EG')}`
          : `Scan ${new Date().toLocaleDateString('en-US')}`
      );
      setDraftFolderId(folders[0]?.id || 'work');
      setDraftPages(captured);
      setActivePageIndex(0);
    }
    setScreen('editor');
  };

  const handleOpenDocumentEditor = (doc: DocumentRecord) => {
    if (doc.pages.length > 0) {
      setEditingDocId(doc.id);
      setDraftTitle(doc.title);
      setDraftFolderId(doc.folderId);
      setDraftPages(doc.pages);
      setActivePageIndex(0);
      setScreen('editor');
    } else if (doc.pdfBytes) {
      setViewerTitle(doc.title);
      setViewerPdfBytes(doc.pdfBytes);
      setScreen('viewer');
    }
  };

  const handleOpenDocumentViewer = async (doc: DocumentRecord) => {
    if (doc.pdfBytes) {
      setViewerTitle(doc.title);
      setViewerPdfBytes(doc.pdfBytes);
      setScreen('viewer');
      return;
    }
    const { bytes } = await buildPdfFromPages(doc.pages, 'a4', 'high');
    const copyBuf = new Uint8Array(bytes).buffer;
    setViewerTitle(doc.title);
    setViewerPdfBytes(copyBuf);
    setScreen('viewer');
  };

  const handleDownloadDocumentPdf = async (doc: DocumentRecord) => {
    if (doc.pdfBytes) {
      const blob = new Blob([doc.pdfBytes], { type: 'application/pdf' });
      await triggerBlobDownload(blob, doc.title);
      showToast(t.exportedToast);
      return;
    }
    const { blob } = await buildPdfFromPages(doc.pages, 'a4', 'high');
    await triggerBlobDownload(blob, doc.title);
    showToast(t.exportedToast);
  };

  const handleShareDocumentPdf = async (doc: DocumentRecord) => {
    const blob = doc.pdfBytes
      ? new Blob([doc.pdfBytes], { type: 'application/pdf' })
      : (await buildPdfFromPages(doc.pages, 'a4', 'high')).blob;
    const outcome = await sharePdfBlob(blob, doc.title);
    showToast(outcome === 'shared' ? t.sharedToast : t.exportedToast);
  };

  const handleSaveDraftDocument = async ({
    title,
    folderId,
    pdfBytes,
    sizeBytes,
  }: {
    title: string;
    folderId: string;
    pdfBytes: ArrayBuffer;
    sizeBytes: number;
  }) => {
    const now = Date.now();
    const existing = editingDocId ? documents.find((d) => d.id === editingDocId) : null;
    const docId = existing ? existing.id : `doc_${now}`;

    const record: DocumentRecord = {
      id: docId,
      title,
      folderId,
      fileType: 'scan',
      pages: draftPages,
      pdfBytes,
      pageCount: draftPages.length,
      sizeBytes,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    await saveDocumentRecord(record);
    setEditingDocId(docId);
    setDocuments((prev) => {
      const filtered = prev.filter((d) => d.id !== docId);
      return [record, ...filtered];
    });
  };

  const handleCreateFolder = async (name: string) => {
    const folder: Folder = {
      id: `folder_${Date.now()}`,
      name,
      nameAr: name,
      nameEn: name,
      createdAt: Date.now(),
    };
    await saveFolderRecord(folder);
    setFolders((prev) => [...prev, folder]);
  };

  const handleRenameDocument = async (docId: string, newTitle: string) => {
    const target = documents.find((d) => d.id === docId);
    if (!target) return;
    const updated: DocumentRecord = { ...target, title: newTitle, updatedAt: Date.now() };
    await saveDocumentRecord(updated);
    setDocuments((prev) => prev.map((d) => (d.id === docId ? updated : d)));
  };

  const handleMoveDocument = async (docId: string, folderId: string) => {
    const target = documents.find((d) => d.id === docId);
    if (!target) return;
    const updated: DocumentRecord = { ...target, folderId, updatedAt: Date.now() };
    await saveDocumentRecord(updated);
    setDocuments((prev) => prev.map((d) => (d.id === docId ? updated : d)));
  };

  const handleDeleteDocument = async (docId: string) => {
    await deleteDocumentRecord(docId);
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
  };

  const handleSaveNewSignature = async (sig: SavedSignature) => {
    await saveSignatureRecord(sig);
    setSavedSignatures((prev) => [sig, ...prev]);
  };

  const handleDeleteSavedSignature = async (id: string) => {
    await deleteSignatureRecord(id);
    setSavedSignatures((prev) => prev.filter((s) => s.id !== id));
  };

  const handleImportPdfPagesIntoEditor = (
    title: string,
    extracted: Array<{ dataUrl: string; width: number; height: number }>
  ) => {
    const pages: ScannedPage[] = extracted.map((item, i) => ({
      id: `pdf_pg_${Date.now()}_${i}`,
      originalDataUrl: item.dataUrl,
      processedDataUrl: item.dataUrl,
      corners: [
        { x: 0.01, y: 0.01 },
        { x: 0.99, y: 0.01 },
        { x: 0.99, y: 0.99 },
        { x: 0.01, y: 0.99 },
      ],
      rotation: 0,
      filter: 'original',
      brightness: 0,
      contrast: 0,
      shadowRemoval: 0,
      signatures: [],
      width: item.width,
      height: item.height,
    }));

    setEditingDocId(null);
    setDraftTitle(title || (lang === 'ar' ? 'مستند PDF' : 'PDF Document'));
    setDraftFolderId(folders[0]?.id || 'work');
    setDraftPages(pages);
    setActivePageIndex(0);
    setScreen('signature');
  };

  const isFullscreenScanner = screen === 'scanner';

  return (
    <div className="min-h-screen bg-[#FAF8FC] dark:bg-[#0F0B18] text-slate-900 dark:text-slate-100">
      {/* Hidden native device file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleImagesSelected}
        className="sr-only"
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handlePdfSelected}
        className="sr-only"
      />

      {/* Top Navigation Bar (Compact on Mobile, 3-Zone Contract on Desktop) */}
      {!isFullscreenScanner && (
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-[#171224]/90 backdrop-blur-md border-b border-purple-200/70 dark:border-purple-900/50">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => setScreen('home')}
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
            >
              <img
                src="/assets/aistudio/image_742f6e68.png"
                alt={t.appName}
                className="w-8 h-8 rounded-lg object-cover shrink-0 bg-white"
              />
              <span>{t.appName}</span>
            </button>

            {/* Zone 2: Desktop Single-Line Navigation Links */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-purple-100/75">
              <button
                type="button"
                onClick={() => setScreen('home')}
                className={`whitespace-nowrap shrink-0 hover:text-purple-700 dark:hover:text-purple-300 transition-colors cursor-pointer ${
                  screen === 'home' ? 'text-purple-700 dark:text-purple-300 font-semibold' : ''
                }`}
              >
                {t.navHome}
              </button>
              <button
                type="button"
                onClick={() => requestCameraFlow(false)}
                className="whitespace-nowrap shrink-0 hover:text-purple-700 dark:hover:text-purple-300 transition-colors cursor-pointer"
              >
                {t.navScan}
              </button>
              <button
                type="button"
                onClick={() => setScreen('viewer')}
                className={`whitespace-nowrap shrink-0 hover:text-purple-700 dark:hover:text-purple-300 transition-colors cursor-pointer ${
                  screen === 'viewer' ? 'text-purple-700 dark:text-purple-300 font-semibold' : ''
                }`}
              >
                {t.navViewer}
              </button>
              <button
                type="button"
                onClick={() => setScreen('library')}
                className={`whitespace-nowrap shrink-0 hover:text-purple-700 dark:hover:text-purple-300 transition-colors cursor-pointer ${
                  screen === 'library' ? 'text-purple-700 dark:text-purple-300 font-semibold' : ''
                }`}
              >
                {t.navLibrary}
              </button>
            </nav>

            {/* Zone 3: Language & Theme + Primary Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
                className="min-h-[40px] px-3 rounded-xl border border-purple-200 dark:border-purple-800/70 hover:bg-purple-50 dark:hover:bg-purple-950/60 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Languages className="w-4 h-4 text-purple-700 dark:text-purple-300" />
                <span>{t.toggleLang}</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme((m) => (m === 'light' ? 'dark' : 'light'))}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-purple-200 dark:border-purple-800/70 hover:bg-purple-50 dark:hover:bg-purple-950/60 flex items-center justify-center cursor-pointer"
                title={theme === 'light' ? t.toggleThemeDark : t.toggleThemeLight}
                aria-label={theme === 'light' ? t.toggleThemeDark : t.toggleThemeLight}
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => requestCameraFlow(false)}
                className="hidden sm:flex min-h-[40px] px-4 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-4 h-4" />
                <span>{t.navScan}</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {!isReady ? (
          <div className="py-24 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-purple-700 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {screen === 'home' && (
              <HomeScreen
                t={t}
                lang={lang}
                documents={documents}
                folders={folders}
                onStartCameraScan={() => requestCameraFlow(false)}
                onImportImages={() => requestFilesFlow('images', false)}
                onOpenPdfFile={() => requestFilesFlow('pdf', false)}
                onOpenDocumentEdit={handleOpenDocumentEditor}
                onOpenDocumentViewer={handleOpenDocumentViewer}
                onExportDocumentPdf={handleDownloadDocumentPdf}
                onGoToLibrary={() => setScreen('library')}
              />
            )}

            {screen === 'scanner' && (
              <ScannerScreen
                t={t}
                lang={lang}
                initialPages={appendMode ? [] : draftPages}
                onCancel={() => setScreen(appendMode ? 'editor' : 'home')}
                onComplete={handleScannerComplete}
                onRequestGalleryFiles={() => requestFilesFlow('images', appendMode)}
              />
            )}

            {screen === 'editor' && (
              <EditorScreen
                t={t}
                lang={lang}
                pages={draftPages}
                activePageIndex={activePageIndex}
                onChangeActivePageIndex={setActivePageIndex}
                onUpdatePages={setDraftPages}
                onBack={() => setScreen('home')}
                onAddPagesFromCamera={() => requestCameraFlow(true)}
                onAddPagesFromGallery={() => requestFilesFlow('images', true)}
                onGoToSignature={() => setScreen('signature')}
                onGoToPreview={() => setScreen('preview')}
              />
            )}

            {screen === 'signature' && (
              <SignatureScreen
                t={t}
                lang={lang}
                pages={draftPages}
                activePageIndex={activePageIndex}
                onChangeActivePageIndex={setActivePageIndex}
                onUpdatePages={setDraftPages}
                savedSignatures={savedSignatures}
                onSaveNewSignature={handleSaveNewSignature}
                onDeleteSavedSignature={handleDeleteSavedSignature}
                onBack={() => setScreen('editor')}
                onDone={() => setScreen('preview')}
              />
            )}

            {screen === 'preview' && (
              <PreviewExportScreen
                t={t}
                lang={lang}
                initialTitle={draftTitle}
                initialFolderId={draftFolderId}
                pages={draftPages}
                folders={folders}
                onBackToEditor={() => setScreen('editor')}
                onGoToSignature={() => setScreen('signature')}
                onSaveDocument={handleSaveDraftDocument}
                onNotify={showToast}
              />
            )}

            {screen === 'viewer' && (
              <PdfViewerScreen
                t={t}
                lang={lang}
                pdfTitle={viewerTitle}
                pdfBytes={viewerPdfBytes}
                onOpenExternalPdf={() => requestFilesFlow('pdf', false)}
                onImportIntoEditor={handleImportPdfPagesIntoEditor}
                onNotify={showToast}
              />
            )}

            {screen === 'library' && (
              <LibraryScreen
                t={t}
                lang={lang}
                documents={documents}
                folders={folders}
                onCreateFolder={handleCreateFolder}
                onRenameDocument={handleRenameDocument}
                onMoveDocument={handleMoveDocument}
                onDeleteDocument={handleDeleteDocument}
                onOpenViewer={handleOpenDocumentViewer}
                onOpenEditor={handleOpenDocumentEditor}
                onDownloadPdf={handleDownloadDocumentPdf}
                onSharePdf={handleShareDocumentPdf}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (< lg, <= 15% sticky height cap) */}
      {!isFullscreenScanner && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#171224]/95 backdrop-blur-md border-t border-purple-200/70 dark:border-purple-900/50 pb-safe">
          <div className="grid grid-cols-4 h-15 items-center">
            <button
              type="button"
              onClick={() => setScreen('home')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                screen === 'home'
                  ? 'text-purple-700 dark:text-purple-300'
                  : 'text-slate-500 dark:text-purple-200/60'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">{t.navHome}</span>
            </button>

            <button
              type="button"
              onClick={() => requestCameraFlow(false)}
              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-purple-700 dark:text-purple-300 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">{t.navScan}</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('viewer')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                screen === 'viewer'
                  ? 'text-purple-700 dark:text-purple-300'
                  : 'text-slate-500 dark:text-purple-200/60'
              }`}
            >
              <FileText className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">{t.navViewer}</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('library')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                screen === 'library'
                  ? 'text-purple-700 dark:text-purple-300'
                  : 'text-slate-500 dark:text-purple-200/60'
              }`}
            >
              <FolderOpen className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">{t.navLibrary}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Contextual Permission Rationale Modal */}
      <PermissionModal
        type={permissionPrompt?.type || null}
        t={t}
        onAllow={() => {
          const cb = permissionPrompt?.onConfirm;
          setPermissionPrompt(null);
          cb?.();
        }}
        onDismiss={() => setPermissionPrompt(null)}
      />

      <OfflineIndicator t={t} />

      {/* Feedback Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 inset-x-4 sm:inset-x-auto sm:end-6 z-50 flex justify-center pointer-events-none">
          <div className="px-4 py-3 rounded-xl bg-purple-950 dark:bg-purple-900 text-white text-sm font-medium shadow-xl border border-purple-700/60">
            {toastMsg}
          </div>
        </div>
      )}
    </div>
  );
}
