import { FilterPreset, Language } from '../types';

export interface TranslationStrings {
  appName: string;
  appSubtitle: string;
  navHome: string;
  navScan: string;
  navLibrary: string;
  navViewer: string;
  toggleLang: string;
  toggleThemeLight: string;
  toggleThemeDark: string;

  // Home
  homeHeroTitle: string;
  homeHeroDesc: string;
  scanWithCamera: string;
  importImages: string;
  openPdfFile: string;
  quickActions: string;
  recentDocs: string;
  viewAll: string;
  statsTotalDocs: string;
  statsTotalPages: string;
  statsFolders: string;
  emptyRecent: string;
  emptyRecentDesc: string;

  // Scanner
  scannerTitle: string;
  scannerSubtitle: string;
  cameraStarting: string;
  cameraUnavailableTitle: string;
  cameraUnavailableDesc: string;
  capturePage: string;
  autoEdgeOn: string;
  autoEdgeOff: string;
  gridOn: string;
  gridOff: string;
  switchCamera: string;
  sampleCapture: string;
  pickFromGallery: string;
  capturedPagesCount: string;
  proceedToEdit: string;
  retakeLast: string;
  back: string;

  // Editor
  editorTitle: string;
  tabCrop: string;
  tabEnhance: string;
  tabPages: string;
  autoDetectEdges: string;
  resetFullFrame: string;
  rotateLeft: string;
  rotateRight: string;
  applyCrop: string;
  dragCornersHint: string;
  filterOriginal: string;
  filterNatural: string;
  filterShadowRemove: string;
  filterGrayscale: string;
  filterBw: string;
  brightness: string;
  contrast: string;
  shadowStrength: string;
  applyToAllPages: string;
  pageNumber: string;
  addPageCamera: string;
  addPageGallery: string;
  moveUp: string;
  moveDown: string;
  deletePage: string;
  goToSignature: string;
  goToPreview: string;

  // Signature
  signatureTitle: string;
  signatureSubtitle: string;
  drawSignature: string;
  uploadSignature: string;
  savedSignatures: string;
  clearPad: string;
  undoStroke: string;
  saveSignature: string;
  signatureNamePlaceholder: string;
  inkColor: string;
  strokeWidth: string;
  removeWhiteBg: string;
  placeOnPage: string;
  activePageSignatures: string;
  deleteSignatureOverlay: string;
  signatureOpacity: string;
  signatureRotation: string;
  signatureHint: string;
  noSavedSignatures: string;
  doneSigning: string;

  // Preview & Export
  previewTitle: string;
  documentName: string;
  selectFolder: string;
  paperSize: string;
  paperA4: string;
  paperLetter: string;
  paperFit: string;
  exportQuality: string;
  qualityHigh: string;
  qualityMedium: string;
  qualityCompact: string;
  saveToLibrary: string;
  exportPdf: string;
  sharePdf: string;
  saving: string;
  savedToast: string;
  exportedToast: string;
  sharedToast: string;
  estimatedPages: string;

  // PDF Viewer
  viewerTitle: string;
  openAnotherPdf: string;
  noPdfLoadedTitle: string;
  noPdfLoadedDesc: string;
  zoomIn: string;
  zoomOut: string;
  fitWidth: string;
  prevPage: string;
  nextPage: string;
  pageOf: string;
  importPdfToEditor: string;
  importingPdf: string;
  downloadCurrentPdf: string;
  shareCurrentPdf: string;

  // Library
  libraryTitle: string;
  searchPlaceholder: string;
  allFolders: string;
  newFolder: string;
  folderNamePlaceholder: string;
  create: string;
  cancel: string;
  rename: string;
  moveToFolder: string;
  deleteDoc: string;
  confirmDeleteDoc: string;
  openInViewer: string;
  editAndSign: string;
  exportAsPdf: string;
  shareDoc: string;
  sortNewest: string;
  sortName: string;
  sortSize: string;
  noDocsInFolder: string;
  pagesUnit: string;
  pageUnit: string;
  today: string;
  yesterday: string;

  // Permissions
  permCameraTitle: string;
  permCameraReason: string;
  permCameraBullets: string[];
  permFilesTitle: string;
  permFilesReason: string;
  permFilesBullets: string[];
  permAllow: string;
  permNotNow: string;
  permPrivacyNote: string;

  // Android / PWA Install & Offline
  installApp: string;
  installModalTitle: string;
  installModalDesc: string;
  installStepsAndroid: string[];
  installStepsIOS: string[];
  close: string;
  offlineBanner: string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  ar: {
    appName: 'مِداد',
    appSubtitle: 'ماسح المستندات وملفات PDF',
    navHome: 'الرئيسية',
    navScan: 'مسح مستند',
    navLibrary: 'المكتبة',
    navViewer: 'عارض PDF',
    toggleLang: 'English',
    toggleThemeLight: 'الوضع الفاتح',
    toggleThemeDark: 'الوضع الداكن',

    homeHeroTitle: 'امسح مستنداتك، حسّنها، ووقّعها في ثوانٍ',
    homeHeroDesc: 'التقط صور الأوراق بالكاميرا أو استورد الصور وملفات PDF، أزل الظلال تلقائيًا، وصدّر مستندات جاهزة للمشاركة.',
    scanWithCamera: 'تصوير مستند بالكاميرا',
    importImages: 'اختيار صور من الجهاز',
    openPdfFile: 'فتح ملف PDF',
    quickActions: 'بدء سريع',
    recentDocs: 'أحدث المستندات',
    viewAll: 'عرض الكل',
    statsTotalDocs: 'المستندات',
    statsTotalPages: 'إجمالي الصفحات',
    statsFolders: 'المجلدات',
    emptyRecent: 'لا توجد مستندات بعد',
    emptyRecentDesc: 'ابدأ بتصوير مستند أو استيراد صور لإنشاء أول ملف PDF.',

    scannerTitle: 'مسح المستند',
    scannerSubtitle: 'وجّه الكاميرا نحو الورقة ليتم تحديد الحواف تلقائيًا',
    cameraStarting: 'جارٍ تشغيل الكاميرا...',
    cameraUnavailableTitle: 'الكاميرا غير متاحة حاليًا',
    cameraUnavailableDesc: 'يمكنك اختيار صور من جهازك مباشرة أو استخدام الالتقاط التجريبي لاختبار اكتشاف الحواف.',
    capturePage: 'التقاط الصفحة',
    autoEdgeOn: 'تحديد الحواف: تلقائي',
    autoEdgeOff: 'تحديد الحواف: يدوي',
    gridOn: 'الشبكة: مفعلة',
    gridOff: 'الشبكة: مخفية',
    switchCamera: 'تبديل الكاميرا',
    sampleCapture: 'التقاط مستند تجريبي',
    pickFromGallery: 'من الجهاز',
    capturedPagesCount: 'صفحات ملتقطة',
    proceedToEdit: 'متابعة للتعديل',
    retakeLast: 'حذف الأخيرة',
    back: 'رجوع',

    editorTitle: 'تعديل المستند',
    tabCrop: 'القص والزوايا',
    tabEnhance: 'الفلاتر والظلال',
    tabPages: 'إدارة الصفحات',
    autoDetectEdges: 'اكتشاف الحواف تلقائيًا',
    resetFullFrame: 'كامل الصورة',
    rotateLeft: 'تدوير يسار',
    rotateRight: 'تدوير يمين',
    applyCrop: 'تطبيق القص',
    dragCornersHint: 'اسحب الزوايا الأربع لضبط حدود الورقة بدقة',
    filterOriginal: 'الأصلية',
    filterNatural: 'ألوان طبيعية',
    filterShadowRemove: 'إزالة الظلال',
    filterGrayscale: 'رمادي',
    filterBw: 'أبيض وأسود',
    brightness: 'السطوع',
    contrast: 'التباين',
    shadowStrength: 'قوة إزالة الظلال',
    applyToAllPages: 'تطبيق الفلتر على كل الصفحات',
    pageNumber: 'صفحة',
    addPageCamera: 'تصوير صفحة',
    addPageGallery: 'إضافة صور',
    moveUp: 'تقديم',
    moveDown: 'تأخير',
    deletePage: 'حذف',
    goToSignature: 'إضافة توقيع',
    goToPreview: 'معاينة وحفظ PDF',

    signatureTitle: 'التوقيع الإلكتروني',
    signatureSubtitle: 'ارسم توقيعك بالإصبع أو أدرج صورة ثم ضعه على المستند',
    drawSignature: 'رسم التوقيع',
    uploadSignature: 'إدراج صورة توقيع',
    savedSignatures: 'التوقيعات المحفوظة',
    clearPad: 'مسح',
    undoStroke: 'تراجع',
    saveSignature: 'حفظ التوقيع',
    signatureNamePlaceholder: 'اسم التوقيع (مثال: توقيعي الرسمي)',
    inkColor: 'لون الحبر',
    strokeWidth: 'سُمك الخط',
    removeWhiteBg: 'إزالة الخلفية البيضاء تلقائيًا',
    placeOnPage: 'إدراج في الصفحة',
    activePageSignatures: 'التوقيعات على هذه الصفحة',
    deleteSignatureOverlay: 'إزالة من الصفحة',
    signatureOpacity: 'الشفافية',
    signatureRotation: 'الدوران',
    signatureHint: 'اسحب التوقيع لتحريكه أو اسحب الزاوية السفلية لتغيير حجمه',
    noSavedSignatures: 'لا توجد توقيعات محفوظة. ارسم توقيعًا أو ارفع صورة للبدء.',
    doneSigning: 'معاينة وحفظ',

    previewTitle: 'معاينة المستند وتصدير PDF',
    documentName: 'اسم المستند',
    selectFolder: 'المجلد',
    paperSize: 'حجم الورق',
    paperA4: 'A4 قياسي',
    paperLetter: 'Letter',
    paperFit: 'ملاءمة الصورة',
    exportQuality: 'جودة الملف',
    qualityHigh: 'عالية',
    qualityMedium: 'متوسطة',
    qualityCompact: 'مضغوطة',
    saveToLibrary: 'حفظ في المكتبة',
    exportPdf: 'تصدير وحفظ PDF',
    sharePdf: 'مشاركة PDF',
    saving: 'جارٍ المعالجة...',
    savedToast: 'تم حفظ المستند في المكتبة بنجاح',
    exportedToast: 'تم تصدير ملف PDF وتنزيله',
    sharedToast: 'تم تجهيز الملف للمشاركة',
    estimatedPages: 'إجمالي الصفحات',

    viewerTitle: 'عارض ملفات PDF',
    openAnotherPdf: 'فتح ملف PDF آخر',
    noPdfLoadedTitle: 'افتح أي ملف PDF من جهازك',
    noPdfLoadedDesc: 'تصفح الصفحات، كبّر وصغّر التفاصيل بدقة عالية، أو استورد الصفحات للتوقيع عليها.',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    fitWidth: 'ملاءمة العرض',
    prevPage: 'السابق',
    nextPage: 'التالي',
    pageOf: 'من',
    importPdfToEditor: 'تعديل أو توقيع هذا الملف',
    importingPdf: 'جارٍ تحويل الصفحات...',
    downloadCurrentPdf: 'تنزيل PDF',
    shareCurrentPdf: 'مشاركة',

    libraryTitle: 'مكتبة الملفات',
    searchPlaceholder: 'ابحث باسم المستند...',
    allFolders: 'كل الملفات',
    newFolder: 'مجلد جديد',
    folderNamePlaceholder: 'اسم المجلد الجديد',
    create: 'إنشاء',
    cancel: 'إلغاء',
    rename: 'إعادة تسمية',
    moveToFolder: 'نقل إلى مجلد',
    deleteDoc: 'حذف المستند',
    confirmDeleteDoc: 'هل أنت متأكد من حذف هذا المستند؟',
    openInViewer: 'عرض PDF',
    editAndSign: 'تعديل وتوقيع',
    exportAsPdf: 'تنزيل PDF',
    shareDoc: 'مشاركة',
    sortNewest: 'الأحدث',
    sortName: 'الاسم',
    sortSize: 'الحجم',
    noDocsInFolder: 'لا توجد مستندات في هذا المجلد',
    pagesUnit: 'صفحات',
    pageUnit: 'صفحة',
    today: 'اليوم',
    yesterday: 'أمس',

    permCameraTitle: 'إذن استخدام الكاميرا',
    permCameraReason: 'يحتاج التطبيق إلى الوصول إلى الكاميرا لتتمكن من تصوير المستندات الورقية واكتشاف حدودها تلقائيًا.',
    permCameraBullets: [
      'يُستخدم التصوير فقط عند فتح شاشة مسح المستند.',
      'تتم معالجة الصور واكتشاف الحواف محليًا بالكامل على جهازك.',
      'لا يتم إرسال أي صور أو بيانات إلى خوادم خارجية.',
    ],
    permFilesTitle: 'إذن الوصول إلى الملفات والصور',
    permFilesReason: 'يحتاج التطبيق إلى الوصول إلى ملفات جهازك لتتمكن من استيراد الصور وفتح ملفات PDF الحالية وتوقيعها.',
    permFilesBullets: [
      'يُطلب الوصول فقط للملفات التي تختارها بنفسك.',
      'تُحفظ مستنداتك محليًا في مساحة التخزين الخاصة بالتطبيق.',
      'يمكنك تصدير ملفات PDF ومشاركتها في أي وقت.',
    ],
    permAllow: 'السماح والمتابعة',
    permNotNow: 'ليس الآن',
    permPrivacyNote: 'معالجة محلية 100% على جهازك',

    installApp: 'تثبيت كتطبيق أندرويد',
    installModalTitle: 'تثبيت مِداد على هاتفك الأندرويد',
    installModalDesc: 'احصل على نسخة تطبيق كاملة على شاشة هاتفك تعمل أوفلاين بدون متصفح وبنفس التصميم الموف:',
    installStepsAndroid: [
      'افتح رابط التطبيق في متصفح Chrome على هاتفك الأندرويد.',
      'اضغط على قائمة الثلاث نقاط (⋮) في أعلى المتصفح.',
      'اختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية» لتثبيته فورًا.',
    ],
    installStepsIOS: [
      'اضغط على زر المشاركة (Share) في متصفح Safari.',
      'اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
    ],
    close: 'إغلاق',
    offlineBanner: 'وضع عدم الاتصال — يتم حفظ المستندات محليًا على جهازك.',
  },
  en: {
    appName: 'Medad',
    appSubtitle: 'Smart Document & PDF Studio',
    navHome: 'Home',
    navScan: 'Scan',
    navLibrary: 'Library',
    navViewer: 'PDF Viewer',
    toggleLang: 'العربية',
    toggleThemeLight: 'Light Mode',
    toggleThemeDark: 'Dark Mode',

    homeHeroTitle: 'Scan, enhance, and sign documents in seconds',
    homeHeroDesc: 'Capture paper documents or import photos and PDFs, remove shadows automatically, and export clean shareable PDFs.',
    scanWithCamera: 'Scan with Camera',
    importImages: 'Pick Images from Device',
    openPdfFile: 'Open PDF File',
    quickActions: 'Quick Start',
    recentDocs: 'Recent Documents',
    viewAll: 'View All',
    statsTotalDocs: 'Documents',
    statsTotalPages: 'Total Pages',
    statsFolders: 'Folders',
    emptyRecent: 'No documents yet',
    emptyRecentDesc: 'Start by scanning a document or importing images to build your first PDF.',

    scannerTitle: 'Scan Document',
    scannerSubtitle: 'Point your camera at a page for automatic edge detection',
    cameraStarting: 'Starting camera...',
    cameraUnavailableTitle: 'Camera unavailable',
    cameraUnavailableDesc: 'You can pick images directly from your device or try a sample document capture to test edge detection.',
    capturePage: 'Capture Page',
    autoEdgeOn: 'Auto Edges: On',
    autoEdgeOff: 'Auto Edges: Off',
    gridOn: 'Grid: On',
    gridOff: 'Grid: Off',
    switchCamera: 'Switch Camera',
    sampleCapture: 'Try Sample Capture',
    pickFromGallery: 'Gallery',
    capturedPagesCount: 'pages captured',
    proceedToEdit: 'Edit Pages',
    retakeLast: 'Remove Last',
    back: 'Back',

    editorTitle: 'Edit Document',
    tabCrop: 'Crop & Corners',
    tabEnhance: 'Filters & Shadows',
    tabPages: 'Pages',
    autoDetectEdges: 'Auto-Detect Edges',
    resetFullFrame: 'Full Frame',
    rotateLeft: 'Rotate Left',
    rotateRight: 'Rotate Right',
    applyCrop: 'Apply Crop',
    dragCornersHint: 'Drag the four corner handles to align paper edges precisely',
    filterOriginal: 'Original',
    filterNatural: 'Natural Color',
    filterShadowRemove: 'Remove Shadows',
    filterGrayscale: 'Grayscale',
    filterBw: 'B&W Scan',
    brightness: 'Brightness',
    contrast: 'Contrast',
    shadowStrength: 'Shadow Removal',
    applyToAllPages: 'Apply Filter to All Pages',
    pageNumber: 'Page',
    addPageCamera: 'Scan Page',
    addPageGallery: 'Add Images',
    moveUp: 'Move Earlier',
    moveDown: 'Move Later',
    deletePage: 'Delete',
    goToSignature: 'Add Signature',
    goToPreview: 'Preview & Save PDF',

    signatureTitle: 'Signature Studio',
    signatureSubtitle: 'Draw a signature with your finger or upload an image, then place it on the page',
    drawSignature: 'Draw Signature',
    uploadSignature: 'Upload Image',
    savedSignatures: 'Saved Signatures',
    clearPad: 'Clear',
    undoStroke: 'Undo',
    saveSignature: 'Save Signature',
    signatureNamePlaceholder: 'Signature label (e.g. Official)',
    inkColor: 'Ink Color',
    strokeWidth: 'Stroke Size',
    removeWhiteBg: 'Remove white background automatically',
    placeOnPage: 'Place on Page',
    activePageSignatures: 'Signatures on this page',
    deleteSignatureOverlay: 'Remove',
    signatureOpacity: 'Opacity',
    signatureRotation: 'Rotation',
    signatureHint: 'Drag signature to reposition or drag bottom corner handle to resize',
    noSavedSignatures: 'No saved signatures yet. Draw one or upload an image to begin.',
    doneSigning: 'Preview & Save',

    previewTitle: 'Preview & Export PDF',
    documentName: 'Document Name',
    selectFolder: 'Folder',
    paperSize: 'Page Size',
    paperA4: 'Standard A4',
    paperLetter: 'US Letter',
    paperFit: 'Fit Image',
    exportQuality: 'PDF Quality',
    qualityHigh: 'High',
    qualityMedium: 'Medium',
    qualityCompact: 'Compact',
    saveToLibrary: 'Save to Library',
    exportPdf: 'Export & Download PDF',
    sharePdf: 'Share PDF',
    saving: 'Processing...',
    savedToast: 'Document saved to your library',
    exportedToast: 'PDF exported and downloaded',
    sharedToast: 'PDF prepared for sharing',
    estimatedPages: 'Total Pages',

    viewerTitle: 'PDF Viewer',
    openAnotherPdf: 'Open PDF File',
    noPdfLoadedTitle: 'Open any PDF from your device',
    noPdfLoadedDesc: 'Navigate pages, zoom in and out smoothly, or import pages into the editor to sign them.',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    fitWidth: 'Fit Width',
    prevPage: 'Prev',
    nextPage: 'Next',
    pageOf: 'of',
    importPdfToEditor: 'Edit or Sign This PDF',
    importingPdf: 'Converting PDF pages...',
    downloadCurrentPdf: 'Download PDF',
    shareCurrentPdf: 'Share',

    libraryTitle: 'File Library',
    searchPlaceholder: 'Search documents by name...',
    allFolders: 'All Files',
    newFolder: 'New Folder',
    folderNamePlaceholder: 'Folder name',
    create: 'Create',
    cancel: 'Cancel',
    rename: 'Rename',
    moveToFolder: 'Move to Folder',
    deleteDoc: 'Delete Document',
    confirmDeleteDoc: 'Are you sure you want to delete this document?',
    openInViewer: 'View PDF',
    editAndSign: 'Edit & Sign',
    exportAsPdf: 'Download PDF',
    shareDoc: 'Share',
    sortNewest: 'Newest',
    sortName: 'Name',
    sortSize: 'Size',
    noDocsInFolder: 'No documents in this folder',
    pagesUnit: 'pages',
    pageUnit: 'page',
    today: 'Today',
    yesterday: 'Yesterday',

    permCameraTitle: 'Camera Permission Needed',
    permCameraReason: 'Camera access is requested only when scanning so you can photograph paper documents and detect page borders.',
    permCameraBullets: [
      'Camera stays inactive until you open the document scanner.',
      'Edge detection and enhancements run 100% locally on your device.',
      'No photos or documents are uploaded to any external server.',
    ],
    permFilesTitle: 'File & Photo Access Needed',
    permFilesReason: 'Storage access is requested so you can pick photos from your gallery or open existing PDF files on your device.',
    permFilesBullets: [
      'Only the specific files you select are read by the app.',
      'Your scanned documents stay stored locally on your device.',
      'You can export and share PDF files whenever you choose.',
    ],
    permAllow: 'Allow & Continue',
    permNotNow: 'Not Now',
    permPrivacyNote: '100% local on-device processing',

    installApp: 'Install Android App',
    installModalTitle: 'Install Medad on Android',
    installModalDesc: 'Install Medad directly to your Android home screen for standalone, offline-ready scanning:',
    installStepsAndroid: [
      'Open this app link in Google Chrome on your Android phone.',
      'Tap the 3-dot menu (⋮) in the top corner of Chrome.',
      'Tap "Install app" or "Add to Home screen" to install.',
    ],
    installStepsIOS: [
      'Tap the Share button in Safari.',
      'Select "Add to Home Screen".',
    ],
    close: 'Close',
    offlineBanner: 'Offline mode — Your documents stay saved locally.',
  },
};

export function getFilterLabel(filter: FilterPreset, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (filter) {
    case 'original':
      return t.filterOriginal;
    case 'natural':
      return t.filterNatural;
    case 'shadow_remove':
      return t.filterShadowRemove;
    case 'grayscale':
      return t.filterGrayscale;
    case 'bw':
      return t.filterBw;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateShort(ts: number, lang: Language): string {
  const t = TRANSLATIONS[lang];
  const now = new Date();
  const date = new Date(ts);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return t.today;
  if (diffDays === 1) return t.yesterday;
  return date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}
