import React, { useState, useMemo } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks';
import { contrastRatio, parseColor, rgbToHex, rgbToHsl, rgbToHsv, rgbToOklch } from '@/services/color';
import { ColorField } from '../common/ToolParts';

// How much contrast the accessibility rules (WCAG 2) ask for
const CONTRAST_RULES: [string, number][] = [
  ['Large text', 3],
  ['Normal text', 4.5],
  ['Strict (AAA)', 7],
];

// Rounded down, so that 4.499 does not look like it passes
const showRatio = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);

export const ColorConverter: React.FC = () => {
  const { showToast } = useToast();
  const [colorText, setColorText] = useState<string>('#3B82F6');
  const [alpha, setAlpha] = useState<number>(1);
  const [other, setOther] = useState('#FFFFFF');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const rgb = parseColor(colorText);
    if (!rgb) return null;

    const hsl = rgbToHsl(rgb);
    const hsv = rgbToHsv(rgb);
    const oklch = rgbToOklch(rgb);
    const contrastWhite = contrastRatio(rgb, { r: 255, g: 255, b: 255 });
    const contrastBlack = contrastRatio(rgb, { r: 0, g: 0, b: 0 });

    return {
      hex: rgbToHex(rgb),
      rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      rgba: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
      hsla: `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${alpha})`,
      hsv: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`,
      oklch: `oklch(${oklch.l}% ${oklch.c} ${oklch.h}${alpha < 1 ? ` / ${alpha}` : ''})`,
      contrastOther: contrastRatio(rgb, parseColor(other)!),
      contrastWhite: showRatio(contrastWhite),
      contrastBlack: showRatio(contrastBlack),
      isDark: contrastWhite > contrastBlack,
    };
  }, [colorText, alpha, other]);

  const copyVal = (val: string, label: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(label);
    showToast(`Copied ${label}`, 'success', 1500);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleColorChange = (val: string) => {
    setColorText(val);
    const typedAlpha = parseColor(val)?.a;
    if (typedAlpha !== undefined) setAlpha(typedAlpha);
  };

  return (
    <ToolLayout
      toolId="color-converter"
      title="Color Converter"
      description="Convert HEX, RGB, HSL and OKLCH colors, and check the contrast of two colors."
    >
      <div className="split-panels" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 340px) 1fr', gap: 16 }}>
        {/* Color Picker & Preview Panel */}
        <div
          className="tool-panel"
          style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          {/* Swatch */}
          <div
            className="color-preview-large"
            style={{
              backgroundColor: parsed ? parsed.rgba : '#3B82F6',
              color: parsed?.isDark ? '#FFFFFF' : '#000000',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span>{parsed ? parsed.hex : 'Invalid Color'}</span>
          </div>

          {/* Color Picker Input & Controls */}
          <div>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Visual Color Picker:
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                aria-label="Pick a color"
                type="color"
                value={parsed ? parsed.hex : '#3B82F6'}
                onChange={(e) => handleColorChange(e.target.value.toUpperCase())}
                style={{
                  width: '50px',
                  height: '36px',
                  padding: 2,
                  cursor: 'pointer',
                  border: '1px solid var(--border-input)',
                  borderRadius: 'var(--radius-sm)',
                }}
              />
              <input
                type="text"
                value={colorText}
                onChange={(e) => handleColorChange(e.target.value)}
                aria-label="Color, as HEX, rgb(), hsl(), hsv() or oklch()"
                aria-invalid={!parsed}
                placeholder="#3B82F6 or rgb(59, 130, 246)"
                spellCheck={false}
                style={{
                  flex: 1,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* Alpha Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>Opacity (Alpha):</span>
              <strong style={{ color: 'var(--text-primary)' }}>{Math.round(alpha * 100)}%</strong>
            </div>
            <input
              aria-label="Opacity"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>

          {/* Contrast Indicators */}
          {parsed && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                backgroundColor: 'var(--bg-input)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                fontSize: 13,
              }}
            >
              <span>
                White text ratio: <strong>{parsed.contrastWhite}:1</strong>
              </span>
              <span>
                Black text ratio: <strong>{parsed.contrastBlack}:1</strong>
              </span>
            </div>
          )}

          <ColorField label="Compare with another color" value={other} onChange={setOther} />
          {parsed && (
            <div>
              <div className="contrast-sample" style={{ color: parsed.hex, backgroundColor: other }}>
                Text in the first color
              </div>
              <ul className="contrast-rules">
                <li>
                  <span>Contrast</span>
                  <strong>{showRatio(parsed.contrastOther)}:1</strong>
                </li>
                {CONTRAST_RULES.map(([name, needed]) => (
                  <li key={name}>
                    <span>
                      {name} needs {needed}
                    </span>
                    <span className={parsed.contrastOther >= needed ? 'good' : 'bad'}>{parsed.contrastOther >= needed ? 'Passes' : 'Too low'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Color Formats Table */}
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Color Formats</span>
          </div>

          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'HEX', val: parsed?.hex },
              { label: 'RGB', val: parsed?.rgb },
              { label: 'RGBA', val: parsed?.rgba },
              { label: 'HSL', val: parsed?.hsl },
              { label: 'HSLA', val: parsed?.hsla },
              { label: 'HSV', val: parsed?.hsv },
              { label: 'OKLCH', val: parsed?.oklch },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      width: 50,
                      fontWeight: 600,
                      fontSize: 13,
                      color: 'var(--text-muted)',
                    }}
                  >
                    {item.label}
                  </span>
                  <code style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                    {item.val || '—'}
                  </code>
                </div>

                <button
                  className={`btn btn-subtle btn-sm ${copiedKey === item.label ? 'btn-primary' : ''}`}
                  onClick={() => item.val && copyVal(item.val, item.label)}
                  disabled={!item.val}
                >
                  {copiedKey === item.label ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedKey === item.label ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};
