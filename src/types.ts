export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export type ScreenId =
  | 'home'
  | 'scanner'
  | 'editor'
  | 'signature'
  | 'preview'
  | 'viewer'
  | 'library';

export type FilterPreset =
  | 'original'
  | 'natural'
  | 'shadow_remove'
  | 'grayscale'
  | 'bw';

export interface Point {
  x: number; // Normalized 0..1
  y: number; // Normalized 0..1
}

// Ordered: Top-Left, Top-Right, Bottom-Right, Bottom-Left
export type CornerPoints = [Point, Point, Point, Point];

export interface SignaturePlacement {
  id: string;
  signatureId: string;
  signatureDataUrl: string;
  x: number; // Normalized center X (0..1)
  y: number; // Normalized center Y (0..1)
  width: number; // Normalized width (0..1)
  height: number; // Normalized height relative to page height (0..1)
  rotation: number; // Degrees
  opacity: number; // 0.2..1
}

export interface ScannedPage {
  id: string;
  originalDataUrl: string;
  processedDataUrl: string;
  corners: CornerPoints;
  rotation: 0 | 90 | 180 | 270;
  filter: FilterPreset;
  brightness: number; // -40..40
  contrast: number; // -40..40
  shadowRemoval: number; // 0..100
  signatures: SignaturePlacement[];
  width: number;
  height: number;
}

export interface Folder {
  id: string;
  name: string;
  nameAr?: string;
  nameEn?: string;
  isDefault?: boolean;
  createdAt: number;
}

export interface DocumentRecord {
  id: string;
  title: string;
  folderId: string;
  fileType: 'scan' | 'pdf';
  pages: ScannedPage[];
  pdfBytes?: ArrayBuffer;
  pageCount: number;
  sizeBytes: number;
  createdAt: number;
  updatedAt: number;
}

export interface SavedSignature {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

export type PdfPaperSize = 'a4' | 'letter' | 'fit';
export type PdfQuality = 'high' | 'medium' | 'compact';

export type PermissionType = 'camera' | 'files';

export interface PermissionRequestState {
  type: PermissionType;
  onConfirm: () => void;
}
