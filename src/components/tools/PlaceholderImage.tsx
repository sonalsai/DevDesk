import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks';
import { placeholderSvg, svgToDataUri } from '@/services/image/svg';
import { downloadBlob } from '@/utils/download';
import { drawSvg, saveCanvas } from '@/utils/image';
import { ToolLayout } from '../common/ToolLayout';
import { ColorField, CopyButton, Field, NumberField, ToolPanel } from '../common/ToolParts';

export const PlaceholderImage: React.FC = () => {
  const { showToast } = useToast();
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(800);
  const [background, setBackground] = useState('#D9DCE6');
  const [color, setColor] = useState('#5B6172');
  const [text, setText] = useState('');

  const svg = placeholderSvg({ width, height, background, color, text });
  const uri = svgToDataUri(svg);
  const name = `placeholder-${width}x${height}`;

  const downloadPng = async () => {
    try {
      downloadBlob(`${name}.png`, await saveCanvas(await drawSvg(svg, width, height)));
    } catch (err) {
      showToast((err as Error).message, 'error', 4000);
    }
  };

  return (
    <ToolLayout
      toolId="placeholder-image"
      title="Placeholder Image"
      description="Make a plain image of any size to fill a layout."
      actions={
        <>
          <button className="btn btn-primary" onClick={downloadPng}>
            <Download size={16} />
            <span>PNG</span>
          </button>
          <button className="btn btn-secondary" onClick={() => downloadBlob(`${name}.svg`, new Blob([svg], { type: 'image/svg+xml' }))}>
            <Download size={16} />
            <span>SVG</span>
          </button>
        </>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Settings">
          <div className="tool-form">
            <div className="field-pair">
              <NumberField label="Width" max={8000} value={width} onChange={setWidth} />
              <NumberField label="Height" max={8000} value={height} onChange={setHeight} />
            </div>
            <Field label="Text">
              <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={`${width} × ${height}`} />
            </Field>
            <div className="field-pair">
              <ColorField label="Background" value={background} onChange={setBackground} />
              <ColorField label="Text color" value={color} onChange={setColor} />
            </div>
          </div>
        </ToolPanel>
        <ToolPanel
          title="Preview"
          actions={
            <>
              <CopyButton text={svg} label="SVG" />
              <CopyButton text={uri} label="data URI" />
            </>
          }
          footer={
            <span>
              {width} × {height} px
            </span>
          }
        >
          <div className="stage">
            <img src={uri} alt="Preview of the placeholder" />
          </div>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
