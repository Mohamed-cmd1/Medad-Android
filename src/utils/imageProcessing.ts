import { CornerPoints, FilterPreset, Point, SignaturePlacement } from '../types';

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Downsample an image element into a canvas capped at maxDim on its longest side.
 */
export function imageToCanvas(img: HTMLImageElement, maxDim = 1800): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

/**
 * Lightweight automatic paper boundary detection using luminance segmentation + Sobel edge projection.
 * Returns normalized 4 corners [TL, TR, BR, BL].
 */
export function detectDocumentCornersFromCanvas(sourceCanvas: HTMLCanvasElement): CornerPoints {
  const targetMax = 220;
  const scale = Math.min(1, targetMax / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(32, Math.round(sourceCanvas.width * scale));
  const h = Math.max(32, Math.round(sourceCanvas.height * scale));

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const gray = new Float32Array(w * h);
  let borderSum = 0;
  let borderCount = 0;
  let centerSum = 0;
  let centerCount = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      gray[y * w + x] = lum;

      const isBorder = x < w * 0.06 || x > w * 0.94 || y < h * 0.06 || y > h * 0.94;
      const isCenter = x > w * 0.25 && x < w * 0.75 && y > h * 0.25 && y < h * 0.75;
      if (isBorder) {
        borderSum += lum;
        borderCount++;
      } else if (isCenter) {
        centerSum += lum;
        centerCount++;
      }
    }
  }

  const borderMean = borderSum / Math.max(1, borderCount);
  const centerMean = centerSum / Math.max(1, centerCount);

  // Sobel gradient magnitude
  const grad = new Float32Array(w * h);
  let maxGrad = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] + gray[i - w + 1] +
        -2 * gray[i - 1] + 2 * gray[i + 1] +
        -gray[i + w - 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] +
        gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      const g = Math.hypot(gx, gy);
      grad[i] = g;
      if (g > maxGrad) maxGrad = g;
    }
  }

  // Case 1: Paper is noticeably brighter than the desk/background
  const hasBrightPaper = centerMean - borderMean > 22;
  const candidatePoints: Array<{ x: number; y: number }> = [];

  if (hasBrightPaper) {
    const thresh = borderMean + (centerMean - borderMean) * 0.42;
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      mask[i] = gray[i] >= thresh ? 1 : 0;
    }

    // Collect boundary pixels of the bright paper region
    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const i = y * w + x;
        if (mask[i] === 1) {
          const neighbors = mask[i - 1] + mask[i + 1] + mask[i - w] + mask[i + w];
          if (neighbors < 4 && neighbors >= 1) {
            candidatePoints.push({ x, y });
          }
        }
      }
    }
  } else {
    // Case 2: Rely on strong outer edges
    const edgeThresh = Math.max(45, maxGrad * 0.28);
    for (let y = 3; y < h - 3; y++) {
      for (let x = 3; x < w - 3; x++) {
        if (grad[y * w + x] >= edgeThresh) {
          candidatePoints.push({ x, y });
        }
      }
    }
  }

  const fallback: CornerPoints = [
    { x: 0.04, y: 0.04 },
    { x: 0.96, y: 0.04 },
    { x: 0.96, y: 0.96 },
    { x: 0.04, y: 0.96 },
  ];

  if (candidatePoints.length < 24) {
    return fallback;
  }

  // Project candidate points onto the 4 diagonal extrema:
  // TL minimizes (x + y), TR maximizes (x - y), BR maximizes (x + y), BL minimizes (x - y)
  let tl = candidatePoints[0];
  let tr = candidatePoints[0];
  let br = candidatePoints[0];
  let bl = candidatePoints[0];

  let minSum = Infinity;
  let maxSum = -Infinity;
  let maxDiff = -Infinity;
  let minDiff = Infinity;

  for (const p of candidatePoints) {
    const sum = p.x + p.y;
    const diff = p.x - p.y;
    if (sum < minSum) {
      minSum = sum;
      tl = p;
    }
    if (sum > maxSum) {
      maxSum = sum;
      br = p;
    }
    if (diff > maxDiff) {
      maxDiff = diff;
      tr = p;
    }
    if (diff < minDiff) {
      minDiff = diff;
      bl = p;
    }
  }

  const corners: CornerPoints = [
    { x: clamp01(tl.x / w), y: clamp01(tl.y / h) },
    { x: clamp01(tr.x / w), y: clamp01(tr.y / h) },
    { x: clamp01(br.x / w), y: clamp01(br.y / h) },
    { x: clamp01(bl.x / w), y: clamp01(bl.y / h) },
  ];

  // Validate quadrilateral area using Shoelace formula (must be >= 18% of image and convex-ish)
  const area = quadArea(corners);
  if (area < 0.18 || !isQuadValid(corners)) {
    return fallback;
  }

  return corners;
}

function clamp01(v: number): number {
  return Math.max(0.01, Math.min(0.99, v));
}

function quadArea(c: CornerPoints): number {
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const p1 = c[i];
    const p2 = c[(i + 1) % 4];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) / 2;
}

function isQuadValid(c: CornerPoints): boolean {
  const topW = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y);
  const botW = Math.hypot(c[2].x - c[3].x, c[2].y - c[3].y);
  const leftH = Math.hypot(c[3].x - c[0].x, c[3].y - c[0].y);
  const rightH = Math.hypot(c[2].x - c[1].x, c[2].y - c[1].y);
  return topW > 0.18 && botW > 0.18 && leftH > 0.18 && rightH > 0.18;
}

/**
 * Solve 8x8 linear system Ax = b via Gaussian elimination with partial pivoting.
 */
function solve8x8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    const tmp = M[col];
    M[col] = M[pivot];
    M[pivot] = tmp;

    const div = M[col][col] || 1e-12;
    for (let j = col; j <= n; j++) M[col][j] /= div;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }
  return M.map((row) => row[n]);
}

/**
 * Compute projective homography mapping destination rectangle -> source quadrilateral.
 */
function computeHomography(
  dstPts: [Point, Point, Point, Point],
  srcPts: [Point, Point, Point, Point]
): number[] {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const x = dstPts[i].x;
    const y = dstPts[i].y;
    const u = srcPts[i].x;
    const v = srcPts[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solve8x8(A, b);
  return [...h, 1];
}

/**
 * Perspective crop + rotation producing a crisp upright rectangular page canvas.
 */
export function warpAndRotateCanvas(
  sourceCanvas: HTMLCanvasElement,
  corners: CornerPoints,
  rotation: 0 | 90 | 180 | 270,
  maxOutDim = 1500
): HTMLCanvasElement {
  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;

  const srcPts: [Point, Point, Point, Point] = [
    { x: corners[0].x * sw, y: corners[0].y * sh },
    { x: corners[1].x * sw, y: corners[1].y * sh },
    { x: corners[2].x * sw, y: corners[2].y * sh },
    { x: corners[3].x * sw, y: corners[3].y * sh },
  ];

  const widthTop = Math.hypot(srcPts[1].x - srcPts[0].x, srcPts[1].y - srcPts[0].y);
  const widthBottom = Math.hypot(srcPts[2].x - srcPts[3].x, srcPts[2].y - srcPts[3].y);
  const heightLeft = Math.hypot(srcPts[3].x - srcPts[0].x, srcPts[3].y - srcPts[0].y);
  const heightRight = Math.hypot(srcPts[2].x - srcPts[1].x, srcPts[2].y - srcPts[1].y);

  let outW = Math.max(64, Math.round((widthTop + widthBottom) / 2));
  let outH = Math.max(64, Math.round((heightLeft + heightRight) / 2));

  const scale = Math.min(1, maxOutDim / Math.max(outW, outH));
  outW = Math.max(64, Math.round(outW * scale));
  outH = Math.max(64, Math.round(outH * scale));

  // Fast path if corners are essentially full frame (within 0.5%)
  const isFullFrame =
    corners[0].x <= 0.015 &&
    corners[0].y <= 0.015 &&
    corners[1].x >= 0.985 &&
    corners[1].y <= 0.015 &&
    corners[2].x >= 0.985 &&
    corners[2].y >= 0.985 &&
    corners[3].x <= 0.015 &&
    corners[3].y >= 0.985;

  const warped = document.createElement('canvas');
  warped.width = outW;
  warped.height = outH;
  const wCtx = warped.getContext('2d')!;

  if (isFullFrame) {
    wCtx.drawImage(sourceCanvas, 0, 0, outW, outH);
  } else {
    const srcCtx = sourceCanvas.getContext('2d')!;
    const srcImg = srcCtx.getImageData(0, 0, sw, sh);
    const sData = srcImg.data;

    const dstImg = wCtx.createImageData(outW, outH);
    const dData = dstImg.data;

    const dstPts: [Point, Point, Point, Point] = [
      { x: 0, y: 0 },
      { x: outW - 1, y: 0 },
      { x: outW - 1, y: outH - 1 },
      { x: 0, y: outH - 1 },
    ];

    const H = computeHomography(dstPts, srcPts);

    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const denom = H[6] * x + H[7] * y + 1;
        const sx = (H[0] * x + H[1] * y + H[2]) / denom;
        const sy = (H[3] * x + H[4] * y + H[5]) / denom;

        const dstIdx = (y * outW + x) * 4;
        if (sx < 0 || sx >= sw - 1 || sy < 0 || sy >= sh - 1) {
          const cx = Math.max(0, Math.min(sw - 1, Math.round(sx)));
          const cy = Math.max(0, Math.min(sh - 1, Math.round(sy)));
          const si = (cy * sw + cx) * 4;
          dData[dstIdx] = sData[si];
          dData[dstIdx + 1] = sData[si + 1];
          dData[dstIdx + 2] = sData[si + 2];
          dData[dstIdx + 3] = 255;
          continue;
        }

        // Bilinear interpolation
        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const fx = sx - x0;
        const fy = sy - y0;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        const i00 = (y0 * sw + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + sw * 4;
        const i11 = i01 + 4;

        dData[dstIdx] = sData[i00] * w00 + sData[i10] * w10 + sData[i01] * w01 + sData[i11] * w11;
        dData[dstIdx + 1] = sData[i00 + 1] * w00 + sData[i10 + 1] * w10 + sData[i01 + 1] * w01 + sData[i11 + 1] * w11;
        dData[dstIdx + 2] = sData[i00 + 2] * w00 + sData[i10 + 2] * w10 + sData[i01 + 2] * w01 + sData[i11 + 2] * w11;
        dData[dstIdx + 3] = 255;
      }
    }

    wCtx.putImageData(dstImg, 0, 0);
  }

  if (rotation === 0) return warped;

  const rotCanvas = document.createElement('canvas');
  const swap = rotation === 90 || rotation === 270;
  rotCanvas.width = swap ? outH : outW;
  rotCanvas.height = swap ? outW : outH;
  const rCtx = rotCanvas.getContext('2d')!;
  rCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
  rCtx.rotate((rotation * Math.PI) / 180);
  rCtx.drawImage(warped, -outW / 2, -outH / 2);
  return rotCanvas;
}

/**
 * Estimates smooth paper background illumination by downsampling & morphological max-dilation.
 * Removes uneven shadows while preserving dark ink text.
 */
function estimateBackgroundSurface(
  data: Uint8ClampedArray,
  w: number,
  h: number
): Float32Array {
  const ds = 8;
  const bw = Math.max(4, Math.ceil(w / ds));
  const bh = Math.max(4, Math.ceil(h / ds));
  const gridR = new Float32Array(bw * bh);
  const gridG = new Float32Array(bw * bh);
  const gridB = new Float32Array(bw * bh);

  // Local block max per 8x8 block (captures paper color, ignores thin dark text)
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let maxR = 40;
      let maxG = 40;
      let maxB = 40;
      const yEnd = Math.min(h, (by + 1) * ds);
      const xEnd = Math.min(w, (bx + 1) * ds);
      for (let y = by * ds; y < yEnd; y += 2) {
        for (let x = bx * ds; x < xEnd; x += 2) {
          const i = (y * w + x) * 4;
          if (data[i] > maxR) maxR = data[i];
          if (data[i + 1] > maxG) maxG = data[i + 1];
          if (data[i + 2] > maxB) maxB = data[i + 2];
        }
      }
      const bi = by * bw + bx;
      gridR[bi] = maxR;
      gridG[bi] = maxG;
      gridB[bi] = maxB;
    }
  }

  // Smooth + dilate twice across grid to bridge thicker headers/graphics
  const smooth = (src: Float32Array): Float32Array => {
    const out = new Float32Array(src.length);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let maxVal = 0;
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.max(0, Math.min(bw - 1, x + dx));
            const ny = Math.max(0, Math.min(bh - 1, y + dy));
            const val = src[ny * bw + nx];
            if (val > maxVal) maxVal = val;
            sum += val;
            cnt++;
          }
        }
        out[y * bw + x] = maxVal * 0.65 + (sum / cnt) * 0.35;
      }
    }
    return out;
  };

  const sR = smooth(smooth(gridR));
  const sG = smooth(smooth(gridG));
  const sB = smooth(smooth(gridB));

  // Upsample bilinearly back to full pixel array (3 floats per pixel)
  const bg = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(bh - 1.001, Math.max(0, (y + 0.5) / ds - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(bh - 1, y0 + 1);
    const wy = fy - y0;

    for (let x = 0; x < w; x++) {
      const fx = Math.min(bw - 1.001, Math.max(0, (x + 0.5) / ds - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(bw - 1, x0 + 1);
      const wx = fx - x0;

      const w00 = (1 - wx) * (1 - wy);
      const w10 = wx * (1 - wy);
      const w01 = (1 - wx) * wy;
      const w11 = wx * wy;

      const i00 = y0 * bw + x0;
      const i10 = y0 * bw + x1;
      const i01 = y1 * bw + x0;
      const i11 = y1 * bw + x1;

      const outIdx = (y * w + x) * 3;
      bg[outIdx] = sR[i00] * w00 + sR[i10] * w10 + sR[i01] * w01 + sR[i11] * w11;
      bg[outIdx + 1] = sG[i00] * w00 + sG[i10] * w10 + sG[i01] * w01 + sG[i11] * w11;
      bg[outIdx + 2] = sB[i00] * w00 + sB[i10] * w10 + sB[i01] * w01 + sB[i11] * w11;
    }
  }
  return bg;
}

/**
 * Apply document enhancement filters (shadow removal, natural color, grayscale, adaptive B&W)
 * plus brightness/contrast fine-tuning.
 */
export function applyDocumentFilterToCanvas(
  canvas: HTMLCanvasElement,
  filter: FilterPreset,
  brightness = 0,
  contrast = 0,
  shadowStrength = 80
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);

  if (filter === 'original' && brightness === 0 && contrast === 0) {
    return out;
  }

  const w = out.width;
  const h = out.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const needsBg = filter === 'shadow_remove' || filter === 'bw' || filter === 'natural' || filter === 'grayscale';
  const bg = needsBg ? estimateBackgroundSurface(d, w, h) : null;

  const strength = Math.max(0, Math.min(1, shadowStrength / 100));
  const brightOffset = brightness * 2.2;
  const contrastFactor = (259 * (contrast * 2 + 255)) / (255 * (259 - contrast * 2));

  // Integral image for adaptive B&W thresholding
  let integral: Float64Array | null = null;
  if (filter === 'bw') {
    integral = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let rowSum = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const bIdx = (y * w + x) * 3;
        const nr = bg ? Math.min(255, (d[i] / Math.max(40, bg[bIdx])) * 252) : d[i];
        const ng = bg ? Math.min(255, (d[i + 1] / Math.max(40, bg[bIdx + 1])) * 252) : d[i + 1];
        const nb = bg ? Math.min(255, (d[i + 2] / Math.max(40, bg[bIdx + 2])) * 252) : d[i + 2];
        const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
        rowSum += lum;
        integral[(y + 1) * (w + 1) + (x + 1)] = integral[y * (w + 1) + (x + 1)] + rowSum;
      }
    }
  }

  const bwRadius = Math.max(10, Math.round(Math.min(w, h) * 0.035));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const bIdx = (y * w + x) * 3;
      let r = d[idx];
      let g = d[idx + 1];
      let b = d[idx + 2];

      if (filter === 'shadow_remove' && bg) {
        const divR = Math.min(255, (r / Math.max(45, bg[bIdx])) * 252);
        const divG = Math.min(255, (g / Math.max(45, bg[bIdx + 1])) * 252);
        const divB = Math.min(255, (b / Math.max(45, bg[bIdx + 2])) * 252);
        const mix = 0.35 + 0.65 * strength;
        r = r * (1 - mix) + divR * mix;
        g = g * (1 - mix) + divG * mix;
        b = b * (1 - mix) + divB * mix;
        // Slight crisp S-curve boost on text vs paper
        r = clamp255((r - 128) * 1.15 + 134);
        g = clamp255((g - 128) * 1.15 + 134);
        b = clamp255((b - 128) * 1.15 + 134);
      } else if (filter === 'natural' && bg) {
        const divR = Math.min(255, (r / Math.max(55, bg[bIdx])) * 250);
        const divG = Math.min(255, (g / Math.max(55, bg[bIdx + 1])) * 250);
        const divB = Math.min(255, (b / Math.max(55, bg[bIdx + 2])) * 250);
        const mix = 0.4 * strength;
        r = clamp255((r * (1 - mix) + divR * mix - 128) * 1.08 + 130);
        g = clamp255((g * (1 - mix) + divG * mix - 128) * 1.08 + 130);
        b = clamp255((b * (1 - mix) + divB * mix - 128) * 1.08 + 130);
      } else if (filter === 'grayscale' && bg) {
        const divR = Math.min(255, (r / Math.max(45, bg[bIdx])) * 250);
        const divG = Math.min(255, (g / Math.max(45, bg[bIdx + 1])) * 250);
        const divB = Math.min(255, (b / Math.max(45, bg[bIdx + 2])) * 250);
        const mix = 0.25 + 0.6 * strength;
        const nr = r * (1 - mix) + divR * mix;
        const ng = g * (1 - mix) + divG * mix;
        const nb = b * (1 - mix) + divB * mix;
        const lum = clamp255((0.299 * nr + 0.587 * ng + 0.114 * nb - 128) * 1.18 + 132);
        r = g = b = lum;
      } else if (filter === 'bw' && bg && integral) {
        const divR = Math.min(255, (r / Math.max(45, bg[bIdx])) * 252);
        const divG = Math.min(255, (g / Math.max(45, bg[bIdx + 1])) * 252);
        const divB = Math.min(255, (b / Math.max(45, bg[bIdx + 2])) * 252);
        const lum = 0.299 * divR + 0.587 * divG + 0.114 * divB;

        const x1 = Math.max(0, x - bwRadius);
        const y1 = Math.max(0, y - bwRadius);
        const x2 = Math.min(w - 1, x + bwRadius);
        const y2 = Math.min(h - 1, y + bwRadius);
        const area = (x2 - x1 + 1) * (y2 - y1 + 1);
        const sum =
          integral[(y2 + 1) * (w + 1) + (x2 + 1)] -
          integral[y1 * (w + 1) + (x2 + 1)] -
          integral[(y2 + 1) * (w + 1) + x1] +
          integral[y1 * (w + 1) + x1];
        const localMean = sum / area;
        // Adjust threshold slightly via brightness slider
        const threshOffset = 0.12 - brightness * 0.0018;
        const val = lum < localMean * (1 - threshOffset) && lum < 218 ? 18 : 255;
        r = g = b = val;
      }

      if (filter !== 'bw' && (brightness !== 0 || contrast !== 0)) {
        r = clamp255(contrastFactor * (r + brightOffset - 128) + 128);
        g = clamp255(contrastFactor * (g + brightOffset - 128) + 128);
        b = clamp255(contrastFactor * (b + brightOffset - 128) + 128);
      }

      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Full pipeline: take originalDataUrl + corners + rotation + filter -> processedDataUrl.
 */
export async function processScannedPage(
  originalDataUrl: string,
  corners: CornerPoints,
  rotation: 0 | 90 | 180 | 270,
  filter: FilterPreset,
  brightness = 0,
  contrast = 0,
  shadowRemoval = 80,
  maxDim = 1500
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImage(originalDataUrl);
  const srcCanvas = imageToCanvas(img, maxDim);
  const warped = warpAndRotateCanvas(srcCanvas, corners, rotation, maxDim);
  const filtered = applyDocumentFilterToCanvas(warped, filter, brightness, contrast, shadowRemoval);
  return {
    dataUrl: filtered.toDataURL('image/jpeg', 0.92),
    width: filtered.width,
    height: filtered.height,
  };
}

/**
 * Render processed page image together with all placed signatures into a single flattened image.
 */
export async function compositePageWithSignatures(
  processedDataUrl: string,
  signatures: SignaturePlacement[],
  quality = 0.92
): Promise<{ dataUrl: string; width: number; height: number }> {
  const baseImg = await loadImage(processedDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = baseImg.naturalWidth || baseImg.width;
  canvas.height = baseImg.naturalHeight || baseImg.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

  for (const sig of signatures) {
    const sigImg = await loadImage(sig.signatureDataUrl);
    const sigW = sig.width * canvas.width;
    const sigH = sig.height * canvas.height;
    const cx = sig.x * canvas.width;
    const cy = sig.y * canvas.height;

    ctx.save();
    ctx.globalAlpha = sig.opacity ?? 1;
    ctx.translate(cx, cy);
    ctx.rotate(((sig.rotation || 0) * Math.PI) / 180);
    ctx.drawImage(sigImg, -sigW / 2, -sigH / 2, sigW, sigH);
    ctx.restore();
  }

  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Remove white/light background from an uploaded signature photo so ink stays crisp & transparent.
 */
export async function removeWhiteBackgroundFromSignature(dataUrl: string): Promise<string> {
  const img = await loadImage(dataUrl);
  const canvas = imageToCanvas(img, 800);
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 215) {
      d[i + 3] = 0;
    } else if (lum > 175) {
      d[i + 3] = Math.round(((215 - lum) / 40) * 255);
    } else {
      // Darken ink slightly for crispness
      d[i] = Math.max(0, r - 20);
      d[i + 1] = Math.max(0, g - 20);
      d[i + 2] = Math.max(0, b - 20);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Generates a realistic tilted paper document photo on a desk with a soft diagonal shadow
 * so users without a camera can immediately test edge detection, cropping, and shadow removal.
 */
export function generateSampleDocumentPhoto(variant: 'invoice' | 'contract' = 'invoice'): string {
  const w = 1000;
  const h = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark slate/wood desk backdrop
  const deskGrad = ctx.createLinearGradient(0, 0, w, h);
  deskGrad.addColorStop(0, '#332924');
  deskGrad.addColorStop(1, '#1e1916');
  ctx.fillStyle = deskGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle desk grain lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + 10);
    ctx.stroke();
  }

  // Tilted paper quad
  const pts =
    variant === 'invoice'
      ? [
          { x: 135, y: 115 },
          { x: 895, y: 155 },
          { x: 865, y: 1195 },
          { x: 95, y: 1145 },
        ]
      : [
          { x: 110, y: 145 },
          { x: 880, y: 110 },
          { x: 905, y: 1170 },
          { x: 125, y: 1205 },
        ];

  // Drop shadow behind paper
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 18;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fillStyle = '#f3f1eb';
  ctx.fill();
  ctx.restore();

  // Clip inside paper and draw document content
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.clip();

  ctx.translate(w / 2, h / 2);
  ctx.rotate(variant === 'invoice' ? 0.025 : -0.022);
  ctx.translate(-w / 2, -h / 2);

  ctx.fillStyle = '#f5f3ec';
  ctx.fillRect(60, 60, w - 120, h - 120);

  // Header band
  ctx.fillStyle = variant === 'invoice' ? '#6b21a8' : '#311b47';
  ctx.fillRect(150, 180, 700, 92);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(variant === 'invoice' ? 'فاتورة ضريبية مبسطة' : 'عقد اتفاق وتقديم خدمات', 820, 232);
  ctx.font = '18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(variant === 'invoice' ? 'INV #2026-0842' : 'CONTRACT #AG-910', 180, 232);

  // Document body text & table lines
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    variant === 'invoice' ? 'العميل: شركة النخبة للتجارة' : 'الطرف الأول: مؤسسة الأفق التقنية',
    820,
    340
  );
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText(
    variant === 'invoice' ? 'التاريخ: 03 / 12 / 2026' : 'حرّر هذا الاتفاق في تاريخ 03 / 12 / 2026',
    820,
    380
  );

  // Table header
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(160, 430, 680, 48);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('البند / الوصف', 820, 460);
  ctx.textAlign = 'left';
  ctx.fillText('المبلغ', 185, 460);

  const rows =
    variant === 'invoice'
      ? [
          ['تجهيز الأنظمة السحابية وأرشفة الملفات', '1,450.00 SAR'],
          ['تراخيص برمجية سنوية - الباقة المتقدمة', '890.00 SAR'],
          ['تدريب الفريق والدعم الفني الميداني', '450.00 SAR'],
          ['ضريبة القيمة المضافة (15%)', '418.50 SAR'],
        ]
      : [
          ['البند الأول: نطاق العمل والتسليمات المعتمدة', '100%'],
          ['البند الثاني: مدة التنفيذ والجدول الزمني', '60 يوم'],
          ['البند الثالث: سرية المعلومات وحقوق الملكية', 'ملزم'],
          ['البند الرابع: الدفعات المالية والمستحقات', 'شهريًا'],
        ];

  rows.forEach(([label, val], idx) => {
    const ry = 515 + idx * 72;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(160, ry + 26);
    ctx.lineTo(840, ry + 26);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(label, 820, ry);
    ctx.font = 'bold 19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(val, 185, ry);
  });

  // Total box
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(160, 820, 680, 72);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(variant === 'invoice' ? 'الإجمالي المستحق' : 'توقيع الطرفين والاعتماد', 820, 864);
  ctx.textAlign = 'left';
  ctx.fillText(variant === 'invoice' ? '3,208.50 SAR' : '_____________', 185, 864);

  // Diagonal realistic lamp/hand shadow across bottom-right half of paper
  const shadowOverlay = ctx.createLinearGradient(250, 420, 880, 1080);
  shadowOverlay.addColorStop(0, 'rgba(15, 23, 42, 0)');
  shadowOverlay.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  shadowOverlay.addColorStop(1, 'rgba(15, 23, 42, 0.36)');
  ctx.fillStyle = shadowOverlay;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
  return canvas.toDataURL('image/jpeg', 0.9);
}
