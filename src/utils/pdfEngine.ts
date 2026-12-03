import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { PdfPaperSize, PdfQuality, ScannedPage } from '../types';
import { compositePageWithSignatures } from './imageProcessing';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function buildPdfFromPages(
  pages: ScannedPage[],
  paperSize: PdfPaperSize = 'a4',
  quality: PdfQuality = 'high'
): Promise<{ bytes: Uint8Array; blob: Blob; sizeBytes: number }> {
  const pdfDoc = await PDFDocument.create();
  const jpegQuality = quality === 'high' ? 0.92 : quality === 'medium' ? 0.76 : 0.56;

  // Standard PDF points (72 dpi)
  const A4_W = 595.28;
  const A4_H = 841.89;
  const LETTER_W = 612;
  const LETTER_H = 792;

  for (const page of pages) {
    const composited = await compositePageWithSignatures(
      page.processedDataUrl,
      page.signatures || [],
      jpegQuality
    );
    const imgBytes = dataUrlToUint8Array(composited.dataUrl);
    const embeddedImg = await pdfDoc.embedJpg(imgBytes);
    const imgW = embeddedImg.width;
    const imgH = embeddedImg.height;

    let pageW = imgW;
    let pageH = imgH;
    const isLandscape = imgW > imgH;

    if (paperSize === 'a4') {
      pageW = isLandscape ? A4_H : A4_W;
      pageH = isLandscape ? A4_W : A4_H;
    } else if (paperSize === 'letter') {
      pageW = isLandscape ? LETTER_H : LETTER_W;
      pageH = isLandscape ? LETTER_W : LETTER_H;
    }

    const pdfPage = pdfDoc.addPage([pageW, pageH]);
    if (paperSize === 'fit') {
      pdfPage.drawImage(embeddedImg, { x: 0, y: 0, width: pageW, height: pageH });
    } else {
      const margin = 16;
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      pdfPage.drawImage(embeddedImg, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }

  const bytes = await pdfDoc.save();
  const copyBuffer = new Uint8Array(bytes).buffer;
  const blob = new Blob([copyBuffer], { type: 'application/pdf' });
  return {
    bytes,
    blob,
    sizeBytes: blob.size,
  };
}

export async function loadPdfDocumentProxy(data: ArrayBuffer | Uint8Array) {
  // Pass a copy so pdfjs worker transfer never detaches caller buffer
  const copy = new Uint8Array(data).slice();
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  return await loadingTask.promise;
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 1.4
): Promise<{ width: number; height: number }> {
  const page = await pdfDoc.getPage(pageNumber);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const viewport = page.getViewport({ scale });

  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  return { width: viewport.width, height: viewport.height };
}

export async function extractPdfPagesAsDataUrls(
  data: ArrayBuffer | Uint8Array,
  maxPages = 25
): Promise<Array<{ dataUrl: string; width: number; height: number }>> {
  const pdfDoc = await loadPdfDocumentProxy(data);
  const total = Math.min(pdfDoc.numPages, maxPages);
  const results: Array<{ dataUrl: string; width: number; height: number }> = [];

  for (let p = 1; p <= total; p++) {
    const page = await pdfDoc.getPage(p);
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    results.push({
      dataUrl: canvas.toDataURL('image/jpeg', 0.92),
      width: canvas.width,
      height: canvas.height,
    });
  }

  return results;
}

function safePdfName(filename: string): string {
  const base = filename.replace(/[\\/:*?"<>|]/g, '_').trim() || 'document';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

async function writePdfToCache(blob: Blob, filename: string): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('Could not read PDF'));
    reader.readAsDataURL(blob);
  });
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const { uri } = await Filesystem.writeFile({
    path: filename,
    directory: Directory.Cache,
    data: base64,
  });
  return uri;
}

export async function triggerBlobDownload(blob: Blob, filename: string): Promise<void> {
  const safeName = safePdfName(filename);
  if (Capacitor.isNativePlatform()) {
    const uri = await writePdfToCache(blob, safeName);
    await Share.share({ title: safeName, files: [uri], dialogTitle: safeName });
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function sharePdfBlob(blob: Blob, filename: string): Promise<'shared' | 'downloaded'> {
  const safeName = safePdfName(filename);
  if (Capacitor.isNativePlatform()) {
    const uri = await writePdfToCache(blob, safeName);
    await Share.share({ title: safeName, files: [uri], dialogTitle: safeName });
    return 'shared';
  }
  const file = new File([blob], safeName, { type: 'application/pdf' });
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: safeName,
        files: [file],
      });
      return 'shared';
    } catch {
      // User cancelled or platform blocked share; fall back to download if not AbortError
    }
  }
  await triggerBlobDownload(blob, safeName);
  return 'downloaded';
}
