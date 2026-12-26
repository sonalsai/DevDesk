import React, { useCallback, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useToast, useWork } from '@/hooks';
import { svgSize, svgToDataUri, svgToJsx, withNamespace } from '@/services/image/svg';
import { downloadBlob } from '@/utils/download';
import { drawSvg, formatBytes, saveCanvas } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { BlobImage, CopyButton, ErrorNote, NumberField, Segmented, ToolPanel } from '../common/ToolParts';

const EXAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <!-- A small example. Paste your own SVG here. -->
  <rect width="64" height="64" rx="15" fill="#2f5fe0"/>
  <path d="M18 22 30 32 18 42M34 43H47" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const MODES = { png: 'PNG', jsx: 'JSX', uri: 'Data URI', shrink: 'Shrink' };
type Mode = keyof typeof MODES;
const TITLES = { jsx: 'React component', uri: 'Data URI', shrink: 'Smaller SVG' };

function findProblem(svg: string): string {
  if (!svg.trim()) return '';
  const page = new DOMParser().parseFromString(withNamespace(svg.trim()), 'image/svg+xml');
  const error = page.querySelector('parsererror');
  if (error) return `This SVG is not complete: ${(error.querySelector('div') ?? error).textContent!.trim().split('\n')[0].replace(/\{[^}]*\}/g, '')}`;
  return page.documentElement.localName === 'svg' ? '' : 'This is not an SVG. It should start with <svg>.';
}

export const SvgToolkit: React.FC = () => {
  const { showToast } = useToast();
  const [svg, setSvg] = useState(EXAMPLE);
  const [name, setName] = useState('icon');
  const [mode, setMode] = useState<Mode>('png');
  const [width, setWidth] = useState(512);

  const problem = useMemo(() => findProblem(svg), [svg]);
  const isReady = !problem && svg.trim() !== '';
  const uri = isReady ? svgToDataUri(svg) : '';
  const shape = svgSize(svg);
  const height = Math.min(Math.max(Math.round((width * shape.height) / shape.width), 1), 8192);

  const openFile = async (file: File) => {
    if (!/svg/i.test(file.type) && !/\.svg$/i.test(file.name)) {
      showToast('Choose an SVG file', 'error', 3000);
      return;
    }
    setSvg(await file.text());
    setName(file.name.replace(/\.svg$/i, ''));
  };

  const drawPng = useCallback(
    async () => (mode === 'png' && isReady ? saveCanvas(await drawSvg(withNamespace(svg.trim()), width, height)) : null),
    [mode, isReady, svg, width, height]
  );
  const png = useWork(drawPng);

  const makeText = useCallback(async () => {
    if (!isReady || mode === 'png') return null;
    if (mode === 'jsx') return svgToJsx(svg);
    if (mode === 'uri') return svgToDataUri(svg);
    const { optimize } = await import('svgo/browser');
    return optimize(svg, { multipass: true }).data;
  }, [isReady, mode, svg]);
  const text = useWork(makeText);
  const output = isReady ? (text.value ?? '') : '';
  const shownText = isReady ? (text.last ?? '') : '';
  const sizes = [svg, shownText].map((t) => new Blob([t]).size);
  const saved = Math.round((1 - sizes[1] / sizes[0]) * 100);

  return (
    <ToolLayout
      toolId="svg-toolkit"
      title="SVG Toolkit"
      description="Turn an SVG into a PNG, a React component or a data URI, or make it smaller."
      actions={<Segmented label="Turn into" options={MODES} value={mode} onChange={setMode} />}
    >
      <div className="tool-split-container">
        <ToolPanel title="SVG" actions={<FileDrop look="button" label="Open" accept=".svg,image/svg+xml" onFile={openFile} />}>
          <textarea className="tool-editor-area wrapped" aria-label="SVG" value={svg} onChange={(e) => setSvg(e.target.value)} placeholder="Paste SVG, or drop a file..." spellCheck={false} />
          {problem && <ErrorNote>{problem}</ErrorNote>}
          <div className="svg-preview checkerboard">{uri && <img src={uri} alt="Preview of the SVG" />}</div>
        </ToolPanel>

        {mode === 'png' ? (
          <ToolPanel
            title="PNG"
            actions={
              <button className="btn btn-subtle btn-sm" disabled={!png.value || !isReady} onClick={() => downloadBlob(`${name}.png`, png.value!)}>
                <Download size={16} />
                <span>Download</span>
              </button>
            }
            footer={
              <>
                <span>
                  {width} × {height} px
                </span>
                {png.last && isReady && <span>{formatBytes(png.last.size)}</span>}
              </>
            }
          >
            <div className="tool-form">
              <NumberField label="Width in pixels" max={8192} value={width} onChange={setWidth} />
              {png.error && <ErrorNote>{png.error}</ErrorNote>}
            </div>
            <div className="stage">{png.last && isReady && <BlobImage className="checkerboard" blob={png.last} alt="The SVG as a PNG" />}</div>
          </ToolPanel>
        ) : (
          <ToolPanel
            title={TITLES[mode]}
            actions={
              <>
                <button
                  className="btn btn-subtle btn-sm"
                  disabled={!output}
                  onClick={() => downloadBlob(mode === 'jsx' ? 'Icon.jsx' : mode === 'uri' ? `${name}.txt` : `${name}.min.svg`, new Blob([output]))}
                >
                  <Download size={16} />
                  <span>Download</span>
                </button>
                <CopyButton text={output} />
              </>
            }
            footer={
              shownText && (
                <>
                  <span>
                    {formatBytes(sizes[0])} → {formatBytes(sizes[1])}
                  </span>
                  {mode === 'shrink' && saved > 0 && <span className="good">{saved}% smaller</span>}
                </>
              )
            }
          >
            {text.error && isReady && <ErrorNote>{text.error}</ErrorNote>}
            <textarea className="tool-editor-area wrapped" aria-label={TITLES[mode]} readOnly value={shownText} />
          </ToolPanel>
        )}
      </div>
    </ToolLayout>
  );
};
