import React, { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { useImage, useWork } from '@/hooks';
import { makeIco, makeZip } from '@/services/image/files';
import { downloadBlob } from '@/utils/download';
import { drawImage, saveCanvas, type LoadedImage } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { BlobImage, ColorField, CopyButton, ErrorNote, Field, Segmented, Slider, ToolPanel } from '../common/ToolParts';

const HTML = `<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;

/** The image in the middle of a square, with nothing cut off. */
function drawSquare({ element, width, height }: LoadedImage, background: string | null, corners: number): HTMLCanvasElement {
  const side = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const context = canvas.getContext('2d')!;
  context.beginPath();
  context.roundRect(0, 0, side, side, (side * corners) / 100);
  context.clip();
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, side, side);
  }
  const scale = side / Math.max(width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(element, (side - width * scale) / 2, (side - height * scale) / 2, width * scale, height * scale);
  return canvas;
}

/** Halves the picture step by step, because one big step makes small icons rough in some browsers. */
async function toPng(canvas: HTMLCanvasElement, size: number): Promise<Blob> {
  while (canvas.width >= size * 2) canvas = drawImage(canvas, canvas.width / 2, canvas.width / 2);
  return saveCanvas(drawImage(canvas, size, size));
}

const toBytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

const Preview: React.FC<{ blob: Blob; size: number; label: string }> = ({ blob, size, label }) => (
  <figure>
    <BlobImage blob={blob} width={size} height={size} alt="" />
    <figcaption>{label}</figcaption>
  </figure>
);

export const FaviconGenerator: React.FC = () => {
  const { image, open } = useImage();
  const [fill, setFill] = useState<'none' | 'color'>('none');
  const [color, setColor] = useState('#2F5FE0');
  const [name, setName] = useState('My app');
  const [corners, setCorners] = useState(0);

  const work = useCallback(async () => {
    if (!image) return null;
    const background = fill === 'color' ? color : null;
    const icon = drawSquare(image, background, corners);
    // iPhones round the corners themselves, and show see-through parts as black
    const appleIcon = drawSquare(image, background ?? '#fff', 0);
    const [apple, tab, sharp, large, android, androidLarge] = await Promise.all([toPng(appleIcon, 180), ...[16, 32, 48, 192, 512].map((size) => toPng(icon, size))]);
    return { tab, sharp, large, apple, android, androidLarge };
  }, [image, fill, color, corners]);
  const { value: icons, last: shown, error } = useWork(work);

  const download = async () => {
    if (!icons) return;
    const text = (value: string) => new TextEncoder().encode(value);
    const pngs = await Promise.all([icons.tab, icons.sharp, icons.large].map(toBytes));
    const manifest = {
      name,
      icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
    };
    const zip = makeZip([
      { name: 'favicon.ico', data: makeIco([16, 32, 48].map((size, i) => ({ size, png: pngs[i] }))) },
      { name: 'apple-touch-icon.png', data: await toBytes(icons.apple) },
      { name: 'icon-192.png', data: await toBytes(icons.android) },
      { name: 'icon-512.png', data: await toBytes(icons.androidLarge) },
      { name: 'site.webmanifest', data: text(JSON.stringify(manifest, null, 2)) },
      { name: 'add-to-head.html', data: text(HTML) },
    ]);
    downloadBlob('favicons.zip', new Blob([zip], { type: 'application/zip' }));
  };

  return (
    <ToolLayout
      toolId="favicon-generator"
      title="Favicon Generator"
      description="Make every icon a website needs from one image."
      actions={
        <button className="btn btn-primary" onClick={download} disabled={!icons}>
          <Download size={16} />
          <span>Download all (.zip)</span>
        </button>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Settings">
          <div className="tool-form">
            {image && <FileDrop label="Choose another image" onFile={open} />}
            <Segmented showLabel label="Background" options={{ none: 'None', color: 'Color' }} value={fill} onChange={setFill} />
            {fill === 'color' && <ColorField label="Background color" value={color} onChange={setColor} />}
            <Field label="App name">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Slider label="Rounded corners" max={50} unit="%" value={corners} onChange={setCorners} />
            <p className="hint">Use a square image of at least 512 px, or an SVG. The Apple icon stays square and filled, because iPhones round it themselves.</p>
            {error && <ErrorNote>{error}</ErrorNote>}
          </div>
        </ToolPanel>
        <ToolPanel title="Icons" actions={shown && <CopyButton text={HTML} label="HTML" />}>
          {shown ? (
            <>
              <div className="stage checkerboard icon-row">
                <Preview blob={shown.tab} size={16} label="Tab" />
                <Preview blob={shown.sharp} size={32} label="Tab, sharp" />
                <Preview blob={shown.apple} size={64} label="Apple 180" />
                <Preview blob={shown.android} size={84} label="Android 192" />
                <Preview blob={shown.androidLarge} size={112} label="Android 512" />
              </div>
              <pre className="code-block">{HTML}</pre>
            </>
          ) : (
            <div className="stage">{image ? !error && <p className="hint">Making the icons…</p> : <FileDrop look="big" label="Choose an image" onFile={open} />}</div>
          )}
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
