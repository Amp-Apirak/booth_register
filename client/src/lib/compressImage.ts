/** Compresses and resizes an uploaded image file to a lightweight WebP data URL so settings stay fast. */
export async function compressImageFile(
  file: File,
  { maxDim = 1400, quality = 0.82 }: { maxDim?: number; quality?: number } = {},
): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined' || !raw.startsWith('data:image/')) return raw;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = raw;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return raw;
    ctx.drawImage(img, 0, 0, width, height);
    const compressed = canvas.toDataURL('image/webp', quality);
    return compressed.length < raw.length ? compressed : raw;
  } catch {
    return raw;
  }
}
