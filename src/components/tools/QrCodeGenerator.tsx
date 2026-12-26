import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks';
import { contrastRatio, parseColor } from '@/services/color';
import { svgToDataUri } from '@/services/image/svg';
import { qrMatrix, qrSvg, wifiText, type QrLevel } from '@/services/qr';
import { downloadBlob } from '@/utils/download';
import { drawSvg, saveCanvas } from '@/utils/image';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField, ColorField, ErrorNote, Field, Segmented, ToolPanel } from '../common/ToolParts';

const KINDS = { link: 'Link', text: 'Text', wifi: 'Wi-Fi' };
const LEVELS: Record<QrLevel, string> = { L: 'Up to 7%', M: 'Up to 15%', Q: 'Up to 25%', H: 'Up to 30%' };
type Security = 'WPA' | 'WEP' | 'nopass';

export const QrCodeGenerator: React.FC = () => {
  const { showToast } = useToast();
  const [kind, setKind] = useState<keyof typeof KINDS>('link');
  const [link, setLink] = useState('https://example.com');
  const [note, setNote] = useState('');
  const [wifi, setWifi] = useState({ name: '', password: '', security: 'WPA' as Security, hidden: false });
  const [color, setColor] = useState('#17171C');
  const [background, setBackground] = useState('#FFFFFF');
  const [level, setLevel] = useState<QrLevel>('M');

  const content = { link: link.trim(), text: note, wifi: wifi.name && wifiText(wifi) }[kind];
  const matrix = useMemo(() => (content ? qrMatrix(content, level) : null), [content, level]);
  const svg = matrix && qrSvg(matrix, color, background);

  const [dark, light] = [parseColor(color)!, parseColor(background)!];
  const black = { r: 0, g: 0, b: 0 };
  const isInverted = contrastRatio(dark, black) > contrastRatio(light, black);
  const isHardToScan = isInverted || contrastRatio(dark, light) < 3;

  const downloadPng = async () => {
    // Whole pixels for each square, so that the edges stay sharp
    const squares = matrix!.length + 8;
    const size = squares * Math.ceil(1024 / squares);
    try {
      downloadBlob('qr-code.png', await saveCanvas(await drawSvg(svg!, size, size)));
    } catch (err) {
      showToast((err as Error).message, 'error', 4000);
    }
  };

  return (
    <ToolLayout
      toolId="qr-code-generator"
      title="QR Code Generator"
      description="Make a QR code for a link, some text or your Wi-Fi."
      actions={
        <>
          <button className="btn btn-primary" disabled={!svg} onClick={downloadPng}>
            <Download size={16} />
            <span>PNG</span>
          </button>
          <button className="btn btn-secondary" disabled={!svg} onClick={() => downloadBlob('qr-code.svg', new Blob([svg!], { type: 'image/svg+xml' }))}>
            <Download size={16} />
            <span>SVG</span>
          </button>
        </>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Content">
          <div className="tool-form">
            <div className="field">
              <Segmented label="Kind" options={KINDS} value={kind} onChange={setKind} />
            </div>
            {kind === 'link' && (
              <Field label="Link">
                <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.com" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              </Field>
            )}
            {kind === 'text' && (
              <Field label="Text">
                <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any text, such as a note or an address" />
              </Field>
            )}
            {kind === 'wifi' && (
              <>
                <Field label="Network name">
                  <input type="text" value={wifi.name} onChange={(e) => setWifi({ ...wifi, name: e.target.value })} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
                </Field>
                <Field label="Security">
                  <select value={wifi.security} onChange={(e) => setWifi({ ...wifi, security: e.target.value as Security })}>
                    <option value="WPA">WPA, WPA2 or WPA3</option>
                    <option value="WEP">WEP (old)</option>
                    <option value="nopass">No password</option>
                  </select>
                </Field>
                {wifi.security !== 'nopass' && (
                  <Field label="Password">
                    {/* Shown, so that you can check it: the code makes it readable for anyone who scans it */}
                    <input type="text" value={wifi.password} onChange={(e) => setWifi({ ...wifi, password: e.target.value })} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
                  </Field>
                )}
                <CheckField label="The network is hidden" checked={wifi.hidden} onChange={(hidden) => setWifi({ ...wifi, hidden })} />
              </>
            )}
            <div className="field-pair">
              <ColorField label="Color" value={color} onChange={setColor} />
              <ColorField label="Background" value={background} onChange={setBackground} />
            </div>
            <Field label="Still works when damaged">
              <select value={level} onChange={(e) => setLevel(e.target.value as QrLevel)}>
                {Object.entries(LEVELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            {isHardToScan && <p className="note note-warning">Some phones can&apos;t read these colors. Use a dark color on a light background.</p>}
          </div>
        </ToolPanel>
        <ToolPanel
          title="QR code"
          footer={
            matrix && (
              <>
                <span>
                  {matrix.length} × {matrix.length} squares
                </span>
                <span>{[...content].length} characters</span>
              </>
            )
          }
        >
          <div className="stage">
            {svg && <img className="qr-code" src={svgToDataUri(svg)} alt="The QR code" />}
            {!content && <p className="hint">Fill in the content to see the code.</p>}
            {content && !matrix && <ErrorNote>This is too long for a QR code. Shorten it, or choose a lower number under “Still works when damaged”.</ErrorNote>}
          </div>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
