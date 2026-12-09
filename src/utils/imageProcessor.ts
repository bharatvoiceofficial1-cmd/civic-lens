import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

/**
 * On native Android/iOS, uses Capacitor Camera/Gallery directly and returns a Data URL.
 * On Web/Desktop, returns null so the caller falls back to <input type="file">.
 */
export async function tryNativePhotoCapture(
  mode: 'camera' | 'gallery'
): Promise<{ dataUrl: string; mimeType: string } | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  const photo = await Camera.getPhoto({
    quality: 85,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: mode === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    width: 1280,
    correctOrientation: true,
  });

  if (!photo.dataUrl) {
    throw new Error('No image data returned from device.');
  }

  return {
    dataUrl: photo.dataUrl,
    mimeType: `image/${photo.format || 'jpeg'}`,
  };
}

/**
 * Web/Desktop fallback: reads a File via FileReader first, then optionally downscales
 * huge photos via Canvas so they display reliably and stay under API size limits.
 */
export async function processImageFile(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Image decode failed'));
      image.src = rawDataUrl;
    });

    const maxDim = 1280;
    let { width, height } = img;
    if (width <= maxDim && height <= maxDim) {
      return { dataUrl: rawDataUrl, mimeType: file.type || 'image/jpeg' };
    }

    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { dataUrl: rawDataUrl, mimeType: file.type || 'image/jpeg' };

    ctx.drawImage(img, 0, 0, width, height);
    const compressed = canvas.toDataURL('image/jpeg', 0.85);
    return {
      dataUrl: compressed.startsWith('data:image/') ? compressed : rawDataUrl,
      mimeType: 'image/jpeg',
    };
  } catch {
    return { dataUrl: rawDataUrl, mimeType: file.type || 'image/jpeg' };
  }
}
