import React, { useState } from 'react';
import { clampCss, gradientCss, shadowCss } from '@/services/css';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField, ColorField, CopyButton, ErrorNote, NumberField, Segmented, Slider, ToolPanel } from '../common/ToolParts';

const KINDS = { gradient: 'Gradient', shadow: 'Shadow', clamp: 'Clamp' };

export const CssGenerator: React.FC = () => {
  const [kind, setKind] = useState<keyof typeof KINDS>('gradient');
  const [gradient, setGradient] = useState({ type: 'linear' as 'linear' | 'radial', angle: 135, from: '#2F5FE0', to: '#B02A6B' });
  const [shadow, setShadow] = useState({ x: 0, y: 12, blur: 32, spread: -4, color: '#17171C', opacity: 25, inset: false });
  const [clamp, setClamp] = useState({ minSize: 18, maxSize: 40, minWidth: 360, maxWidth: 1280 });
  const [screen, setScreen] = useState(800);

  const css = { gradient: gradientCss(gradient), shadow: shadowCss(shadow), clamp: clampCss(clamp) }[kind];
  const [property, value] = (css ?? '').replace(/;$/, '').split(/: (.*)/);
  const grown = clamp.minSize + ((screen - clamp.minWidth) / (clamp.maxWidth - clamp.minWidth)) * (clamp.maxSize - clamp.minSize);
  const sizeOnScreen = Math.min(Math.max(grown, clamp.minSize), clamp.maxSize);

  const shadowSlider = (key: 'x' | 'y' | 'blur' | 'spread', label: string, min: number, max: number) => (
    <Slider label={label} min={min} max={max} unit="px" value={shadow[key]} onChange={(n) => setShadow({ ...shadow, [key]: n })} />
  );
  const clampNumber = (key: keyof typeof clamp, label: string) => (
    <NumberField label={label} max={10000} value={clamp[key]} onChange={(n) => setClamp({ ...clamp, [key]: n })} />
  );

  return (
    <ToolLayout
      toolId="css-generator"
      title="CSS Generator"
      description="Make gradients, shadows and text that grows with the screen."
      actions={<Segmented label="Kind" options={KINDS} value={kind} onChange={setKind} />}
    >
      <div className="tool-side">
        <ToolPanel title="Settings">
          <div className="tool-form">
            {kind === 'gradient' && (
              <>
                {gradient.type === 'linear' && <Slider label="Angle" max={360} unit="°" value={gradient.angle} onChange={(angle) => setGradient({ ...gradient, angle })} />}
                <div className="field-pair">
                  <ColorField label="From" value={gradient.from} onChange={(from) => setGradient({ ...gradient, from })} />
                  <ColorField label="To" value={gradient.to} onChange={(to) => setGradient({ ...gradient, to })} />
                </div>
                <Segmented showLabel label="Type" options={{ linear: 'Linear', radial: 'Radial' }} value={gradient.type} onChange={(type) => setGradient({ ...gradient, type })} />
              </>
            )}
            {kind === 'shadow' && (
              <>
                {shadowSlider('x', 'Sideways', -60, 60)}
                {shadowSlider('y', 'Down', -60, 60)}
                {shadowSlider('blur', 'Blur', 0, 120)}
                {shadowSlider('spread', 'Grow', -40, 40)}
                <Slider label="Strength" max={100} unit="%" value={shadow.opacity} onChange={(opacity) => setShadow({ ...shadow, opacity })} />
                <ColorField label="Color" value={shadow.color} onChange={(color) => setShadow({ ...shadow, color })} />
                <CheckField label="Inside the box" checked={shadow.inset} onChange={(inset) => setShadow({ ...shadow, inset })} />
              </>
            )}
            {kind === 'clamp' && (
              <>
                <div className="field-pair">
                  {clampNumber('minSize', 'Smallest text, px')}
                  {clampNumber('maxSize', 'Largest text, px')}
                </div>
                <div className="field-pair">
                  {clampNumber('minWidth', 'Small screen, px')}
                  {clampNumber('maxWidth', 'Large screen, px')}
                </div>
                <Slider label="Try a screen width" min={240} max={2000} step={10} unit="px" value={screen} onChange={setScreen} />
                <p className="hint">The sizes are written in rem, so the text still follows the text size a reader has set.</p>
              </>
            )}
          </div>
        </ToolPanel>
        <ToolPanel title="Preview" actions={<CopyButton text={css ?? ''} label="CSS" />} footer={kind === 'clamp' && css && <span>{Number(sizeOnScreen.toFixed(1))}px on a screen of {screen}px</span>}>
          {css === null ? (
            <div className="stage">
              <ErrorNote>The large screen must be wider than the small one, and the largest text at least as large as the smallest.</ErrorNote>
            </div>
          ) : (
            <>
              {kind === 'gradient' && <div className="gradient-preview" style={{ background: value }} />}
              {kind === 'shadow' && (
                <div className="stage shadow-stage">
                  <div className="shadow-preview" style={{ boxShadow: value }} />
                </div>
              )}
              {kind === 'clamp' && (
                <div className="stage">
                  <span style={{ fontSize: sizeOnScreen, textAlign: 'center' }}>Text that grows with the screen</span>
                </div>
              )}
              <pre className="code-block">
                <span className="code-key">{property}</span>: {value};
              </pre>
            </>
          )}
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
