import type { Photo } from './types';

/** Reduce la foto en el móvil. Al volver a dibujarla se pierden los metadatos, incluida la ubicación. */
export async function preparePhoto(file: File): Promise<Photo> {
  const preview = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = preview;
    await image.decode();
    const full = await toJpeg(image, 1600, 0.82);
    return { full, thumb: await toJpeg(image, 480, 0.75), preview: URL.createObjectURL(full) };
  } catch {
    throw new Error('No se puede abrir esa imagen. Prueba con otra foto.');
  } finally {
    URL.revokeObjectURL(preview);
  }
}

function toJpeg(image: HTMLImageElement, maxSide: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('jpeg'))), 'image/jpeg', quality));
}
