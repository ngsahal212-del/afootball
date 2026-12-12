export const UPLOADED_LOGO_PATH =
  '/assets/aistudio/Create_AFOOTBALL_triangle_logo_1d0e0c3a_2K_298ab0c1.png';

let cachedTriangleCanvas: HTMLCanvasElement | null = null;
let cachedTriangleDataUrl: string | null = null;
let inflightPromise: Promise<{ canvas: HTMLCanvasElement; dataUrl: string }> | null = null;

function processUploadedImage(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  dataUrl: string;
} {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  // Crop upper 63% containing the exact white triangle emblem above the wordmark
  const scanH = Math.floor(h * 0.63);
  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = w;
  scanCanvas.height = scanH;
  const sCtx = scanCanvas.getContext('2d')!;
  sCtx.drawImage(img, 0, 0, w, scanH, 0, 0, w, scanH);

  const imgData = sCtx.getImageData(0, 0, w, scanH);
  const data = imgData.data;

  let minX = w;
  let minY = scanH;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < scanH; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
      if (lum > 140) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      const alpha = Math.max(0, Math.min(255, ((lum - 70) / 115) * 255));
      if (alpha > 8) {
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = alpha;
      } else {
        data[idx + 3] = 0;
      }
    }
  }
  sCtx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = Math.floor(w * 0.14);
    maxX = Math.floor(w * 0.86);
    minY = Math.floor(h * 0.24);
    maxY = Math.floor(h * 0.62);
  }

  const outSize = 1024;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const oCtx = outCanvas.getContext('2d')!;
  oCtx.clearRect(0, 0, outSize, outSize);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const targetMax = outSize * 0.84;
  const scale = Math.min(targetMax / cropW, targetMax / cropH);
  const drawW = cropW * scale;
  const drawH = cropH * scale;
  const dx = (outSize - drawW) / 2;
  const dy = (outSize - drawH) / 2;

  oCtx.drawImage(scanCanvas, minX, minY, cropW, cropH, dx, dy, drawW, drawH);

  return {
    canvas: outCanvas,
    dataUrl: outCanvas.toDataURL('image/png'),
  };
}

export function loadProcessedTriangleLogo(): Promise<{
  canvas: HTMLCanvasElement;
  dataUrl: string;
}> {
  if (cachedTriangleCanvas && cachedTriangleDataUrl) {
    return Promise.resolve({
      canvas: cachedTriangleCanvas,
      dataUrl: cachedTriangleDataUrl,
    });
  }
  if (inflightPromise) return inflightPromise;

  inflightPromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const res = processUploadedImage(img);
        cachedTriangleCanvas = res.canvas;
        cachedTriangleDataUrl = res.dataUrl;
        resolve(res);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (err) => reject(err);
    img.src = UPLOADED_LOGO_PATH;
  });

  return inflightPromise;
}
