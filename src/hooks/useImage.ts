import { useEffect, useState } from 'react';
import { openImage, type LoadedImage } from '@/utils/image';
import { useToast } from './useToast';

/** The image a tool works on, and a function that opens another one. */
export function useImage() {
  const { showToast } = useToast();
  const [image, setImage] = useState<LoadedImage | null>(null);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url);
  }, [image]);

  const open = async (file: File): Promise<LoadedImage | null> => {
    try {
      const opened = await openImage(file);
      setImage(opened);
      return opened;
    } catch (err) {
      showToast((err as Error).message, 'error', 4000);
      return null;
    }
  };
  return { image, open };
}
