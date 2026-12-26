import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useImage, useToast } from '@/hooks';
import { rgbToHex } from '@/services/color';
import { extractPalette } from '@/services/image/pixels';
import { drawImage, readPixels } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { CopyButton, ToolPanel } from '../common/ToolParts';

const ColorRow: React.FC<{ hex: string; note: string }> = ({ hex, note }) => (
  <li>
    <span className="swatch" style={{ backgroundColor: hex }} />
    <code>{hex}</code>
    <span className="muted">{note}</span>
    <CopyButton size="icon" text={hex} label={hex} />
  </li>
);

/** Makes a picture small enough to work with quickly. */
const scaled = (width: number, height: number, max: number) => {
  const scale = Math.min(1, max / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))] as const;
};

export const ImagePalette: React.FC = () => {
  const { showToast } = useToast();
  const { image, open } = useImage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState('');
  const [pointer, setPointer] = useState<{ x: number; y: number; hex: string } | null>(null);

  const colors = useMemo(() => {
    if (!image) return [];
    const pixels = readPixels(drawImage(image.element, ...scaled(image.width, image.height, 240)));
    return extractPalette(pixels.data, 6).map((color) => ({ hex: rgbToHex(color), share: color.share }));
  }, [image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas) return;
    [canvas.width, canvas.height] = scaled(image.width, image.height, 2000);
    canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image.element, 0, 0, canvas.width, canvas.height);
  }, [image]);

  const colorAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    const at = (n: number, size: number, pixels: number) => Math.min(Math.max(Math.floor((n / size) * pixels), 0), pixels - 1);
    const [r, g, b, a] = canvas.getContext('2d')!.getImageData(at(x, box.width, canvas.width), at(y, box.height, canvas.height), 1, 1).data;
    return { x: x + canvas.offsetLeft, y: y + canvas.offsetTop, hex: a ? rgbToHex({ r, g, b }) : '' };
  };

  const pick = async (hex: string) => {
    if (!hex) return;
    setPicked(hex);
    try {
      await navigator.clipboard.writeText(hex);
      showToast(`Copied ${hex}`, 'success', 1500);
    } catch {
      // It is still listed, with its own copy button
    }
  };

  const openFile = async (file: File) => {
    if (await open(file)) setPicked('');
  };

  return (
    <ToolLayout
      toolId="image-palette"
      title="Palette from Image"
      description="Get the main colors of an image, or pick one from it."
      actions={
        <CopyButton className="btn-secondary" label="as CSS" text={colors.length ? `:root {\n${colors.map(({ hex }, i) => `  --color-${i + 1}: ${hex};`).join('\n')}\n}` : ''} />
      }
    >
      <div className="tool-side">
        <ToolPanel title="Colors">
          <div className="tool-form">
            {image ? (
              <ul className="color-list">
                {colors.map(({ hex, share }) => (
                  <ColorRow key={hex} hex={hex} note={share < 0.01 ? 'under 1%' : `${Math.round(share * 100)}%`} />
                ))}
                {picked && <ColorRow hex={picked} note="Picked" />}
              </ul>
            ) : (
              <p className="hint">The six main colors appear here, with how much of the image they fill.</p>
            )}
          </div>
        </ToolPanel>
        <ToolPanel
          title={image?.file.name ?? 'Image'}
          actions={image && <FileDrop look="button" label="Change image" onFile={openFile} />}
          footer={image && <span>Click the image to pick a color</span>}
        >
          <div className="stage">
            {image ? (
              <>
                <canvas
                  ref={canvasRef}
                  className="checkerboard pick-area"
                  role="img"
                  aria-label="The image you opened"
                  onPointerMove={(e) => setPointer(colorAt(e))}
                  onPointerLeave={() => setPointer(null)}
                  onPointerDown={(e) => pick(colorAt(e).hex)}
                />
                {pointer?.hex && (
                  <span className="pick-label" style={{ left: pointer.x, top: pointer.y }}>
                    <span className="swatch" style={{ backgroundColor: pointer.hex }} />
                    {pointer.hex}
                  </span>
                )}
              </>
            ) : (
              <FileDrop look="big" label="Choose an image" onFile={openFile} />
            )}
          </div>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
