export interface LoadedImage {
  file: File;
  /** Works in <img> until the image is closed */
  url: string;
  element: HTMLImageElement;
  width: number;
  height: number;
}

/** Opens an image file. Throws with a readable message when the browser can't show it. */
export async function openImage(file: File): Promise<LoadedImage> {
  const url = URL.createObjectURL(file);
  const element = new Image();
  element.src = url;
  try {
    await element.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(/\.hei[cf]$/i.test(file.name) ? 'This browser can’t open HEIC photos. Save it as JPEG first.' : `“${file.name}” is not an image this browser can open.`);
  }
  // An SVG without a size has none in some browsers
  return { file, url, element, width: element.naturalWidth || 300, height: element.naturalHeight || 150 };
}

export function drawImage(source: CanvasImageSource, width: number, height: number, background?: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

export const readPixels = (canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);

/** `quality` is from 0 to 1. Throws when the browser can't save this type, instead of giving a PNG. */
export async function saveCanvas(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error('This image is too large for the browser to save. Try a smaller size.');
  if (blob.type !== type) throw new Error(`This browser can’t save ${type.replace('image/', '').toUpperCase()} files. Choose another format.`);
  return blob;
}

/** Draws SVG text at a size. The SVG can't run scripts or load anything, because it is shown as an image. */
export async function drawSvg(svg: string, width: number, height: number): Promise<HTMLCanvasElement> {
  const image = await openImage(new File([svg], 'image.svg', { type: 'image/svg+xml' }));
  try {
    return drawImage(image.element, width, height);
  } finally {
    URL.revokeObjectURL(image.url);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** "photos/sunset.old.png" → "sunset.old" */
export const baseName = (name: string) => name.replace(/^.*\//, '').replace(/\.[^.]+$/, '') || 'image';
