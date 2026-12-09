/**
 * Converts any uploaded/captured image File into a display-safe, resized JPEG Data URL
 * so huge mobile camera photos (12MP-50MP) render reliably in Android WebView & Desktop
 * without hitting memory or API payload limits.
 */
export async function processImageFile(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Image decode failed'));
      image.src = objectUrl;
    });

    const maxDim = 1280;
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      throw new Error('Canvas export failed');
    }
    return { dataUrl, mimeType: 'image/jpeg' };
  } catch {
    // Fallback to FileReader if canvas fails (e.g. unusual format)
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Could not read image file'));
      };
      reader.onerror = () => reject(new Error('Could not read image file'));
      reader.readAsDataURL(file);
    });
    return { dataUrl, mimeType: file.type || 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
