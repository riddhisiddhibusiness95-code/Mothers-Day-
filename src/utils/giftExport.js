import html2canvas from 'html2canvas';
import { sleep, withTimeout } from './async';

const IMAGE_LOAD_TIMEOUT_MS = 4000;
const EXPORT_TIMEOUT_MS = 20000;

const waitForImage = (img, idx) =>
  new Promise((resolve) => {
    if (img.complete && img.naturalWidth > 0) {
      console.log(`[Download] Image ${idx} already loaded`);
      resolve();
      return;
    }

    let timeoutId;
    const cleanup = () => {
      window.clearTimeout(timeoutId);
      img.onload = null;
      img.onerror = null;
    };

    timeoutId = window.setTimeout(() => {
      console.warn(`[Download] Image ${idx} load timeout`);
      img.dataset.exportBroken = 'true';
      cleanup();
      resolve();
    }, IMAGE_LOAD_TIMEOUT_MS);

    img.onload = () => {
      console.log(`[Download] Image ${idx} loaded successfully`);
      cleanup();
      resolve();
    };

    img.onerror = () => {
      console.warn(`[Download] Image ${idx} failed to load`);
      img.dataset.exportBroken = 'true';
      cleanup();
      resolve();
    };
  });

export const exportGiftPageAsPng = async (element, filename = 'mothers-day-gift.png') => {
  if (!element) throw new Error('Capture area not found');

  console.log('[Download] Waiting for images to load...');
  const images = Array.from(element.querySelectorAll('img'));
  console.log(`[Download] Found ${images.length} image(s) to load`);

  await withTimeout(
    Promise.all([...images.map(waitForImage), sleep(800)]),
    EXPORT_TIMEOUT_MS,
    'Image export preparation'
  );

  console.log('[Download] All export assets prepared, capturing canvas...');
  const canvas = await withTimeout(
    html2canvas(element, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#110216',
      scale: 2,
      width: element.scrollWidth,
      height: element.scrollHeight,
      logging: false,
      imageTimeout: 8000,
      ignoreElements: (el) =>
        el.dataset?.exportIgnore === 'true' ||
        el.tagName === 'AUDIO' ||
        el.tagName?.includes('audio') ||
        el.dataset?.exportBroken === 'true',
      onclone: (clonedDoc) => {
        clonedDoc.querySelectorAll('audio').forEach((el) => el.remove());
        clonedDoc.querySelectorAll('[data-audio]').forEach((el) => el.remove());
        clonedDoc.querySelectorAll('[data-export-broken="true"]').forEach((el) => el.remove());
        clonedDoc.querySelectorAll('.export-audio-visual').forEach((el) => {
          el.style.display = 'block';
        });
      },
    }),
    EXPORT_TIMEOUT_MS,
    'html2canvas export'
  );

  console.log('[Download] Canvas created, converting to PNG...');
  const dataUrl = canvas.toDataURL('image/png');
  console.log(`[Download] PNG data URL created (${(dataUrl.length / 1024 / 1024).toFixed(2)}MB)`);

  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  console.log('[Download] Triggering download...');
  link.click();

  window.requestAnimationFrame(() => {
    if (document.body.contains(link)) {
      document.body.removeChild(link);
    }
  });

  return dataUrl;
};

export const cleanupExportMarkers = () => {
  document.querySelectorAll('[data-export-broken="true"]').forEach((img) => {
    delete img.dataset.exportBroken;
  });
};
