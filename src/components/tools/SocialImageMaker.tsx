import React, { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { useImage, useWork } from '@/hooks';
import { wrapLines } from '@/services/text';
import { downloadBlob } from '@/utils/download';
import { formatBytes, saveCanvas, type LoadedImage } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { BlobImage, ColorField, CopyButton, ErrorNote, Field, ToolPanel } from '../common/ToolParts';

const WIDTH = 1200;
const HEIGHT = 630;
const EDGE = 80;

const HTML = `<meta property="og:image" content="https://example.com/social-image.png">
<meta property="og:image:width" content="${WIDTH}">
<meta property="og:image:height" content="${HEIGHT}">
<meta name="twitter:card" content="summary_large_image">`;

interface Design {
  title: string;
  subtitle: string;
  site: string;
  from: string;
  to: string;
  color: string;
}

function draw({ title, subtitle, site, from, to, color }: Design, logo: LoadedImage | null): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d')!;
  const background = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  background.addColorStop(0, from);
  background.addColorStop(1, to);
  context.fillStyle = background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const family = getComputedStyle(document.body).fontFamily;
  const setFont = (weight: number, size: number) => (context.font = `${weight} ${size}px ${family}`);
  const wrap = (text: string) => wrapLines(text, WIDTH - EDGE * 2, (t) => context.measureText(t).width);
  context.fillStyle = color;
  context.textBaseline = 'top';

  // The logo and the name of the site, at the bottom
  const logoHeight = 72;
  let left = EDGE;
  if (logo) {
    const width = Math.min((logo.width / logo.height) * logoHeight, 400);
    const height = (width * logo.height) / logo.width;
    context.drawImage(logo.element, left, HEIGHT - EDGE - logoHeight + (logoHeight - height) / 2, width, height);
    left += width + 24;
  }
  setFont(500, 32);
  context.fillText(site, left, HEIGHT - EDGE - (logo ? logoHeight / 2 + 16 : 32), WIDTH - EDGE - left);

  // The largest title that leaves room for the rest
  const room = HEIGHT - EDGE * 2 - (logo ? logoHeight : site ? 32 : 0) - 32;
  setFont(400, 36);
  const subtitleLines = wrap(subtitle).slice(0, 3);
  const subtitleHeight = subtitleLines.length * 48 + (subtitleLines.length ? 24 : 0);
  let size = 92;
  let lines: string[];
  do {
    size -= 4;
    setFont(700, size);
    lines = wrap(title);
  } while (lines.length * size * 1.12 + subtitleHeight > room && size > 28);

  let top = EDGE;
  for (const line of lines) {
    context.fillText(line, EDGE, top);
    top += size * 1.12;
  }
  top += 24;
  setFont(400, 36);
  context.globalAlpha = 0.85;
  for (const line of subtitleLines) {
    context.fillText(line, EDGE, top);
    top += 48;
  }
  return canvas;
}

export const SocialImageMaker: React.FC = () => {
  const { image: logo, open } = useImage();
  const [design, setDesign] = useState<Design>({
    title: 'A title people want to click',
    subtitle: 'One or two lines that say what the page is about.',
    site: 'example.com',
    from: '#17171C',
    to: '#2F5FE0',
    color: '#FFFFFF',
  });
  const set = (key: keyof Design) => (value: string) => setDesign((old) => ({ ...old, [key]: value }));

  const work = useCallback(async () => {
    await document.fonts.ready;
    return saveCanvas(draw(design, logo));
  }, [design, logo]);
  const { value: picture, last: shown, error } = useWork(work);

  return (
    <ToolLayout
      toolId="social-image-maker"
      title="Social Image Maker"
      description="Make the 1200 × 630 picture that shows when someone shares your page."
      actions={
        <button className="btn btn-primary" disabled={!picture} onClick={() => downloadBlob('social-image.png', picture!)}>
          <Download size={16} />
          <span>Download PNG</span>
        </button>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Settings">
          <div className="tool-form">
            <Field label="Title">
              <textarea rows={2} value={design.title} onChange={(e) => set('title')(e.target.value)} />
            </Field>
            <Field label="Text below">
              <textarea rows={2} value={design.subtitle} onChange={(e) => set('subtitle')(e.target.value)} />
            </Field>
            <Field label="Site name">
              <input type="text" value={design.site} onChange={(e) => set('site')(e.target.value)} />
            </Field>
            <div className="field-pair">
              <ColorField label="Background" value={design.from} onChange={set('from')} />
              <ColorField label="Fades to" value={design.to} onChange={set('to')} />
            </div>
            <ColorField label="Text color" value={design.color} onChange={set('color')} />
            <FileDrop label={logo ? 'Choose another logo' : 'Add a logo'} onFile={open} />
            {error && <ErrorNote>{error}</ErrorNote>}
          </div>
        </ToolPanel>
        <ToolPanel
          title="Preview"
          actions={<CopyButton text={HTML} label="HTML" />}
          footer={
            <>
              <span>
                {WIDTH} × {HEIGHT} px
              </span>
              {shown && <span>{formatBytes(shown.size)}</span>}
            </>
          }
        >
          <div className="stage">{shown && <BlobImage blob={shown} alt={`Preview: ${design.title}`} />}</div>
          <pre className="code-block">{HTML}</pre>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
