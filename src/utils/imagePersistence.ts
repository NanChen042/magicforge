/**
 * Persist remote generated image URLs (e.g. SiliconFlow URLs that expire after 1 hour)
 * into compact local WebP/JPEG data URLs for IndexedDB & canvas storage.
 * Falls back gracefully to the original URL if fetching or encoding fails (e.g. CORS).
 */
export async function persistGeneratedImageUrl(
  remoteUrl: string,
  options?: { maxDimension?: number; quality?: number },
): Promise<string> {
  const url = (remoteUrl || '').trim();
  if (!url || url.startsWith('data:') || typeof window === 'undefined') {
    return url;
  }

  const maxDimension = options?.maxDimension ?? 1280;
  const quality = options?.quality ?? 0.84;

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 12000);

  let blob: Blob;
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return url;
    blob = await res.blob();
    if (!blob.type.startsWith('image/')) return url;
  } catch {
    return url;
  } finally {
    window.clearTimeout(timer);
  }

  try {
    const encodeBlob = async (maxDim: number, q: number): Promise<string> => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';

      let width = 0;
      let height = 0;
      let drawSource: CanvasImageSource | null = null;
      let cleanup: (() => void) | null = null;

      try {
        if (typeof createImageBitmap === 'function') {
          const bitmap = await createImageBitmap(blob);
          width = bitmap.width;
          height = bitmap.height;
          drawSource = bitmap;
          cleanup = () => bitmap.close();
        } else {
          const objUrl = URL.createObjectURL(blob);
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Image decode failed'));
            el.src = objUrl;
          });
          width = img.naturalWidth || img.width;
          height = img.naturalHeight || img.height;
          drawSource = img;
          cleanup = () => URL.revokeObjectURL(objUrl);
        }

        if (!width || !height || !drawSource) return '';

        const scale = Math.min(1, maxDim / Math.max(width, height));
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        ctx.drawImage(drawSource, 0, 0, canvas.width, canvas.height);

        const webpUrl = canvas.toDataURL('image/webp', q);
        if (webpUrl.startsWith('data:image/webp')) {
          return webpUrl;
        }
        return canvas.toDataURL('image/jpeg', q);
      } finally {
        cleanup?.();
      }
    };

    let dataUrl = await encodeBlob(maxDimension, quality);
    if (!dataUrl) return url;

    if (dataUrl.length > 950_000) {
      const smaller = await encodeBlob(960, 0.72);
      if (smaller) dataUrl = smaller;
    }

    return dataUrl;
  } catch {
    return url;
  }
}
