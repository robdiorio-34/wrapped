import { toPng } from 'html-to-image';

/**
 * Capture a DOM element as a PNG data URL using html-to-image.
 */
async function captureElement(element: HTMLElement): Promise<string> {
  // Run toPng twice — the first pass lets the browser resolve any
  // lazy-loaded resources; the second produces a clean capture.
  await toPng(element, { quality: 1, pixelRatio: 1 });
  return toPng(element, { quality: 1, pixelRatio: 1 });
}

/**
 * Convert a data-URL string to a Blob.
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Trigger a file download in the browser.
 */
export async function downloadAsImage(
  element: HTMLElement,
  filename = 'music-journal-wrapped.png',
): Promise<void> {
  const dataUrl = await captureElement(element);
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

/**
 * Share the captured image via the Web Share API if available,
 * otherwise fall back to a regular download.
 */
export async function shareImage(
  element: HTMLElement,
  filename = 'music-journal-wrapped.png',
): Promise<void> {
  const dataUrl = await captureElement(element);

  if (navigator.share && navigator.canShare) {
    const blob = dataUrlToBlob(dataUrl);
    const file = new File([blob], filename, { type: 'image/png' });
    const shareData: ShareData = {
      title: 'My Music Journal Wrapped',
      files: [file],
    };

    if (navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // User cancelled or share failed — fall through to download
        if ((err as DOMException)?.name === 'AbortError') return;
      }
    }
  }

  // Fallback: plain download
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
