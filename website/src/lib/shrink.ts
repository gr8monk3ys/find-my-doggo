const LONG_EDGE = 1600;

export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
export const PHOTO_TOO_BIG = 'That photo is too big. Choose one under 4 MB.';

/**
 * Shrinks a phone photo in the browser. Phones take 5 to 12 MB pictures and
 * Vercel refuses a request over 4.5 MB. If the browser cannot open the file,
 * it goes as it is and the server explains what is wrong with it.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'dog.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}
