import React, { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { useImage, useWork } from '@/hooks';
import { downloadBlob } from '@/utils/download';
import { baseName, drawImage, formatBytes, saveCanvas } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { BlobImage, CheckField, ErrorNote, NumberField, Segmented, Slider, ToolPanel } from '../common/ToolParts';

const FORMATS = { webp: 'WebP', jpeg: 'JPEG', png: 'PNG' };
const MAX_SIDE = 16384; // The most a browser can draw

export const ImageConverter: React.FC = () => {
  const { image, open } = useImage();
  const [format, setFormat] = useState<keyof typeof FORMATS>('webp');
  const [quality, setQuality] = useState(80);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [keepShape, setKeepShape] = useState(true);
  const [view, setView] = useState<'before' | 'after'>('after');

  const openFile = async (file: File) => {
    const opened = await open(file);
    if (opened) setSize({ width: opened.width, height: opened.height });
  };
  const ratio = image ? image.width / image.height : 1;
  const fit = (n: number) => Math.min(Math.max(Math.round(n), 1), MAX_SIDE);

  const work = useCallback(async () => {
    if (!image || !size.width) return null;
    // JPEG has no see-through parts; without this they turn black
    const canvas = drawImage(image.element, size.width, size.height, format === 'jpeg' ? '#fff' : undefined);
    return saveCanvas(canvas, `image/${format}`, quality / 100);
  }, [image, size, format, quality]);
  const { value: result, last: shown, error } = useWork(work);

  const saved = image && shown ? Math.round((1 - shown.size / image.file.size) * 100) : 0;
  const name = FORMATS[format];

  return (
    <ToolLayout
      toolId="image-converter"
      title="Image Converter"
      description="Change an image to WebP, JPEG or PNG, and make it smaller."
      actions={
        <button
          className="btn btn-primary"
          disabled={!result || !image}
          onClick={() => downloadBlob(`${baseName(image!.file.name)}.${format === 'jpeg' ? 'jpg' : format}`, result!)}
        >
          <Download size={16} />
          <span>Download {name}</span>
        </button>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Settings">
          <div className="tool-form">
            <Segmented showLabel label="Format" options={FORMATS} value={format} onChange={setFormat} />
            {format !== 'png' && <Slider label="Quality" min={1} max={100} unit="%" value={quality} onChange={setQuality} />}
            {image && (
              <>
                <div className="field-pair">
                  <NumberField label="Width" max={MAX_SIDE} value={size.width} onChange={(width) => setSize({ width, height: keepShape ? fit(width / ratio) : size.height })} />
                  <NumberField label="Height" max={MAX_SIDE} value={size.height} onChange={(height) => setSize({ height, width: keepShape ? fit(height * ratio) : size.width })} />
                </div>
                <CheckField
                  label="Keep the proportions"
                  checked={keepShape}
                  onChange={(checked) => {
                    setKeepShape(checked);
                    if (checked) setSize({ width: size.width, height: fit(size.width / ratio) });
                  }}
                />
                <FileDrop label="Choose another image" onFile={openFile} />
              </>
            )}
            {format === 'jpeg' && <p className="hint">JPEG can&apos;t be see-through, so those parts become white.</p>}
            {image?.file.type === 'image/gif' && <p className="hint">Only the first picture of a moving GIF is kept.</p>}
            {error && <ErrorNote>{error}</ErrorNote>}
          </div>
        </ToolPanel>
        <ToolPanel
          title={image?.file.name ?? 'Image'}
          actions={image && <Segmented label="Show" options={{ before: 'Before', after: 'After' }} value={view} onChange={setView} />}
          footer={
            image && (
              <>
                <span>
                  {view === 'before' ? `${image.width} × ${image.height}` : `${size.width} × ${size.height}`} px
                </span>
                {shown && (
                  <span>
                    {formatBytes(image.file.size)} → {formatBytes(shown.size)}{' '}
                    {saved !== 0 && <span className={saved > 0 ? 'good' : 'bad'}>{Math.abs(saved)}% {saved > 0 ? 'smaller' : 'larger'}</span>}
                  </span>
                )}
              </>
            )
          }
        >
          <div className="stage">
            {!image && <FileDrop look="big" label="Choose an image" onFile={openFile} />}
            {image && view === 'after' && shown && <BlobImage className="checkerboard" blob={shown} alt={`The image as ${name}`} />}
            {image && (view === 'before' || !shown) && <img className="checkerboard" src={image.url} alt="The image you opened" />}
          </div>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
