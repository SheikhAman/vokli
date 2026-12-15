import { IMAGE_MIME_TYPES, LIMITS } from '../config/constants';
import { UserError } from '../utils/errors';
import { imageDataUrlSize } from '../utils/validation';

/** Reads a user-selected image as a base64 data URL after checking type and size. */
export async function readImageFile(file: File): Promise<string> {
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new UserError('Choose a PNG, JPEG, WebP or GIF image.');
  }
  if (file.size > LIMITS.maxImageBytes) {
    throw new UserError(
      `Images must be ${Math.round(LIMITS.maxImageBytes / 1024).toLocaleString()} KB or smaller.`,
    );
  }
  const dataUrl = await readAsDataUrl(file);
  if (imageDataUrlSize(dataUrl) === null) {
    throw new UserError('This image could not be read. Try a different file.');
  }
  return dataUrl;
}

/** Copies must be PNG on the clipboard, so non-PNG images are re-encoded through a canvas. */
export async function dataUrlToPngBlob(dataUrl: string): Promise<Blob> {
  const source = await (await fetch(dataUrl)).blob();
  if (source.type === 'image/png') {
    return source;
  }
  const bitmap = await createImageBitmap(source);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new UserError('Could not prepare the image for copying.');
    }
    context.drawImage(bitmap, 0, 0);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) {
      throw new UserError('Could not prepare the image for copying.');
    }
    return png;
  } finally {
    bitmap.close();
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new UserError('This image could not be read. Try a different file.'));
      }
    };
    reader.onerror = () => {
      reject(new UserError('This image could not be read. Try a different file.'));
    };
    reader.readAsDataURL(file);
  });
}
