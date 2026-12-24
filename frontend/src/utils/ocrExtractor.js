import { createWorker } from 'tesseract.js';

const PYTHON_OCR_URL = (
  import.meta.env.VITE_AI_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const STATUS_LABELS = {
  'loading tesseract core': 'Loading fallback browser OCR engine...',
  'initializing tesseract': 'Initializing OCR worker...',
  'loading language traineddata': 'Loading English text model...',
  'initializing api': 'Preparing text recognition...',
  'recognizing text': 'Extracting text from image...',
};

export function validateImageFile(file) {
  if (!file) {
    return 'No file was selected.';
  }

  const hasValidMime = file.type ? ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) : false;
  const hasValidExt = ALLOWED_EXTENSIONS.test(file.name || '');

  if (!hasValidMime && !hasValidExt) {
    return 'Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.';
  }

  if (file.size === 0) {
    return 'The selected image file is empty. Please choose a valid image.';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image is larger than 15 MB. Please upload a smaller screenshot or compressed image.';
  }

  return '';
}

export function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Guards the fake news classifier against garbage OCR artifacts such as
 * "a=i=", "x J RN", or symbol noise.
 */
export function isLikelyGarbageText(text) {
  const cleaned = (text || '').trim();
  if (!cleaned) return true;

  const letters = cleaned.match(/[A-Za-z]/g) || [];
  if (letters.length < 8) return true;

  const nonSpace = cleaned.replace(/\s+/g, '');
  const weirdSymbols = nonSpace.match(/[^A-Za-z0-9'".,?!:;()\-/%&+$’‘“”—–]/g) || [];
  if (nonSpace.length > 0 && weirdSymbols.length / nonSpace.length > 0.14) {
    return true;
  }

  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z0-9]/g, ''))
    .filter(Boolean);

  if (words.length < 2) return true;

  const realWords = words.filter(
    (w) => w.length >= 2 && /[aeiouyAEIOUY]/.test(w)
  );
  if (realWords.length < 2 || realWords.length / words.length < 0.4) {
    return true;
  }

  return false;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      resolve({ img, objectUrl });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This file could not be decoded as a readable image.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Browser canvas preprocessing (resize + contrast stretch + sharpen + dark-mode inversion)
 * used only when the Python EasyOCR fallback is explicitly invoked offline.
 */
function preprocessCanvasForBrowserOcr(img) {
  const { naturalWidth, naturalHeight } = img;
  if (!naturalWidth || !naturalHeight) {
    throw new Error('Image has invalid dimensions.');
  }

  let scale = 1;
  if (naturalWidth < 1000) {
    scale = Math.min(2.4, 1200 / naturalWidth);
  } else if (naturalWidth > 2400) {
    scale = 2400 / naturalWidth;
  }

  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  let totalLuminance = 0;
  let minLum = 255;
  let maxLum = 0;
  const gray = new Float32Array(width * height);

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    gray[p] = lum;
    totalLuminance += lum;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }

  const meanLum = totalLuminance / Math.max(1, gray.length);
  const invertDark = meanLum < 118;
  const span = Math.max(24, maxLum - minLum);

  for (let p = 0; p < gray.length; p += 1) {
    let val = ((gray[p] - minLum) / span) * 255;
    if (invertDark) val = 255 - val;
    // Soft S-curve contrast boost
    val = val < 128 ? val * 0.85 : Math.min(255, 128 + (val - 128) * 1.18);
    const clamped = Math.max(0, Math.min(255, Math.round(val)));
    const idx = p * 4;
    data[idx] = clamped;
    data[idx + 1] = clamped;
    data[idx + 2] = clamped;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export function parseExtractedText(rawText) {
  const normalized = (rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized) {
    return { headline: '', articleText: '', cleanText: '' };
  }

  const lines = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 1 && !isLineGarbage(line));

  if (lines.length === 0) {
    return { headline: '', articleText: '', cleanText: '' };
  }

  if (lines.length === 1) {
    const single = lines[0];
    if (single.length <= 160) {
      return { headline: single, articleText: single, cleanText: single };
    }
    return { headline: '', articleText: single, cleanText: single };
  }

  let headline = lines[0];
  let bodyStartIdx = 1;

  if (headline.length < 55 && lines.length > 2 && lines[1].length < 80 && !/[.!?]$/.test(headline)) {
    headline = `${headline} ${lines[1]}`;
    bodyStartIdx = 2;
  }

  const remaining = lines.slice(bodyStartIdx).join(' ').replace(/\s+/g, ' ').trim();

  if (!remaining) {
    return { headline, articleText: headline, cleanText: headline };
  }

  return {
    headline: headline.slice(0, 260),
    articleText: remaining,
    cleanText: `${headline}\n\n${remaining}`,
  };
}

function isLineGarbage(line) {
  const s = line.trim();
  if (!s) return true;
  if (s.includes('=') && s.length <= 8) return true;
  const nonSpace = s.replace(/\s+/g, '');
  const weird = nonSpace.match(/[^A-Za-z0-9'".,?!:;()\-/%&+$’‘“”—–]/g) || [];
  if (nonSpace.length > 0 && weird.length / nonSpace.length > 0.2) return true;
  const letters = s.match(/[A-Za-z]/g) || [];
  if (letters.length < 2) return true;
  return false;
}

/**
 * Primary OCR extractor: sends the uploaded image to the Python FastAPI + EasyOCR service
 * for full OpenCV preprocessing (orientation, resizing, CLAHE contrast, sharpening,
 * thresholding) and accurate text + confidence extraction.
 */
export async function extractTextFromImage(file, onProgress) {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  let objectUrl = '';
  let progressTimer = null;

  try {
    onProgress?.({ progress: 10, statusText: 'Validating image & checking dimensions...' });
    const loaded = await loadImageElement(file);
    objectUrl = loaded.objectUrl;
    const dimensions = {
      width: loaded.img.naturalWidth,
      height: loaded.img.naturalHeight,
    };
    URL.revokeObjectURL(objectUrl);
    objectUrl = '';

    let simulatedPct = 22;
    onProgress?.({
      progress: simulatedPct,
      statusText: 'Preprocessing & running Python EasyOCR...',
    });

    progressTimer = setInterval(() => {
      simulatedPct = Math.min(88, simulatedPct + 7);
      onProgress?.({
        progress: simulatedPct,
        statusText: 'Preprocessing & running Python EasyOCR...',
      });
    }, 350);

    const formData = new FormData();
    formData.append('file', file, file.name || 'uploaded-image.png');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);

    let response;
    try {
      response = await fetch(`${PYTHON_OCR_URL}/api/ocr/extract`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
    } catch (networkErr) {
      const err = new Error(
        `Python OCR service is unreachable at ${PYTHON_OCR_URL}. Start the Python FastAPI service (python-ai) and try again, or use offline browser OCR fallback.`
      );
      err.code = 'PYTHON_OCR_UNAVAILABLE';
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.detail || `OCR service returned error ${response.status}.`);
    }

    onProgress?.({ progress: 100, statusText: 'OCR extraction complete' });

    const headline = payload?.headline || '';
    const articleText = payload?.article_text || '';
    const rawText = payload?.raw_text || '';
    const ocrConfidence = Math.round(Number(payload?.ocr_confidence ?? 0));
    const combined = `${headline} ${articleText}`.trim();

    const isGarbage = Boolean(payload?.is_unreadable) || isLikelyGarbageText(combined);

    if (isGarbage) {
      return {
        headline: '',
        articleText: '',
        rawText: '',
        ocrConfidence,
        dimensions: payload?.dimensions || dimensions,
        engine: payload?.engine || 'EasyOCR (Python)',
        isLowConfidence: true,
        isUnreadable: true,
        qualityNote:
          payload?.quality_warning ||
          'No reliable news text could be extracted (image may be blurry, blank, or graphic noise). Upload a clearer screenshot or type the text manually.',
      };
    }

    return {
      headline,
      articleText,
      rawText,
      ocrConfidence,
      dimensions: payload?.dimensions || dimensions,
      engine: payload?.engine || 'EasyOCR (Python)',
      isLowConfidence: Boolean(payload?.is_low_confidence) || ocrConfidence < 65,
      isUnreadable: false,
      qualityNote: payload?.quality_warning || '',
    };
  } finally {
    if (progressTimer) clearInterval(progressTimer);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Offline fallback browser OCR using enhanced Canvas preprocessing + Tesseract.js.
 * Only called if the user explicitly triggers fallback when the Python service is offline.
 */
export async function extractTextWithBrowserFallback(file, onProgress) {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  let objectUrl = '';
  let worker = null;

  try {
    onProgress?.({ progress: 8, statusText: 'Applying browser contrast & sharpening...' });
    const loaded = await loadImageElement(file);
    objectUrl = loaded.objectUrl;
    const { img } = loaded;
    const dimensions = { width: img.naturalWidth, height: img.naturalHeight };

    const ocrSource = preprocessCanvasForBrowserOcr(img);

    worker = await createWorker('eng', 1, {
      logger: (message) => {
        if (!message) return;
        const label = STATUS_LABELS[message.status] || 'Processing image with browser OCR...';
        const rawPct = typeof message.progress === 'number' ? Math.round(message.progress * 100) : 0;
        const mappedPct =
          message.status === 'recognizing text'
            ? Math.min(98, Math.max(25, Math.round(25 + rawPct * 0.73)))
            : Math.min(24, Math.max(10, Math.round(rawPct * 0.24)));

        onProgress?.({
          progress: mappedPct,
          statusText:
            message.status === 'recognizing text' && rawPct > 0
              ? `${label} (${rawPct}%)`
              : label,
        });
      },
    });

    const result = await worker.recognize(ocrSource);
    const rawText = result?.data?.text || '';
    const ocrConfidence = Math.round(result?.data?.confidence || 0);
    const parsed = parseExtractedText(rawText);

    onProgress?.({ progress: 100, statusText: 'Browser OCR extraction complete' });

    const isUnreadable = isLikelyGarbageText(parsed.cleanText) || ocrConfidence < 38;
    if (isUnreadable) {
      return {
        headline: '',
        articleText: '',
        rawText: '',
        ocrConfidence,
        dimensions,
        engine: 'Tesseract.js (Browser Fallback)',
        isLowConfidence: true,
        isUnreadable: true,
        qualityNote:
          'No reliable text was extracted by browser fallback OCR. Start the Python EasyOCR service for higher accuracy on complex news screenshots, or type the text manually.',
      };
    }

    const isLowConfidence = ocrConfidence < 65;
    return {
      headline: parsed.headline,
      articleText: parsed.articleText,
      rawText: parsed.cleanText,
      ocrConfidence,
      dimensions,
      engine: 'Tesseract.js (Browser Fallback)',
      isLowConfidence,
      isUnreadable: false,
      qualityNote: isLowConfidence
        ? `Low browser OCR confidence (${ocrConfidence}%). Please review and edit the extracted text before analyzing.`
        : '',
    };
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Ignore worker cleanup errors
      }
    }
  }
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/**
 * Creates crisp local PNG sample screenshots via Canvas for instant OCR testing.
 */
export function createSampleNewsScreenshot(variant = 'fake') {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas is unavailable in this browser.'));
      return;
    }

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = variant === 'fake' ? '#991b1b' : '#0f172a';
    ctx.fillRect(0, 0, canvas.width, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(
      variant === 'fake' ? 'VIRAL ALERT POST' : 'DAILY SCIENCE DISPATCH',
      48,
      45
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText(
      variant === 'fake' ? 'Forwarded Screenshot' : 'Verified Print Edition',
      690,
      44
    );

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 31px Arial, sans-serif';
    const headline =
      variant === 'fake'
        ? 'SHOCKING TRUTH: Doctors Hate This Miracle Cure Overnight!!!'
        : 'University Researchers Report 38% Solar Battery Efficiency Gain';

    const nextY = wrapCanvasText(ctx, headline, 48, 134, 864, 42);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(48, nextY + 6, 864, 2);

    ctx.fillStyle = '#1e293b';
    ctx.font = '23px Arial, sans-serif';
    const body =
      variant === 'fake'
        ? 'BREAKING NEWS!!! A leaked insider says mainstream media refuses to share this 100% proof because it is a miracle cure guaranteed to work overnight. WAKE UP and share before deleted!!'
        : 'According to official data published in a peer-reviewed 2025 energy report, researchers at Stanford University confirmed grid storage costs fell by 18 percent; however, winter deployment remains gradual.';

    wrapCanvasText(ctx, body, 48, nextY + 46, 864, 34);

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to generate sample screenshot image.'));
        return;
      }
      const filename =
        variant === 'fake'
          ? 'sample-viral-post-screenshot.png'
          : 'sample-news-clipping.png';
      resolve(new File([blob], filename, { type: 'image/png' }));
    }, 'image/png');
  });
}
