import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useImage, useToast } from '@/hooks';
import { readBase64Image } from '@/services/image/base64';
import { downloadBlob } from '@/utils/download';
import { formatBytes } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { BlobImage, CopyButton, ErrorNote, Field, Segmented, ToolPanel } from '../common/ToolParts';

const FORMATS = {
  uri: 'Data URI',
  base64: 'Only the Base64',
  css: 'CSS background',
  html: 'HTML image',
};
type Format = keyof typeof FORMATS;

const write = (uri: string, format: Format) =>
  ({
    uri,
    base64: uri.slice(uri.indexOf(',') + 1),
    css: `background-image: url("${uri}");`,
    html: `<img src="${uri}" alt="">`,
  })[format];

const readAsUri = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const ImageBase64: React.FC = () => {
  const { showToast } = useToast();
  const { image, open } = useImage();
  const [direction, setDirection] = useState<'write' | 'read'>('write');
  const [uri, setUri] = useState('');
  const [format, setFormat] = useState<Format>('uri');
  const [input, setInput] = useState('');

  const openFile = async (file: File) => {
    if (!(await open(file))) return;
    try {
      setUri(await readAsUri(file));
    } catch {
      showToast('This file could not be read', 'error', 3000);
    }
  };

  const decoded = useMemo(() => {
    const found = readBase64Image(input);
    return found && new Blob([found.data], { type: found.type });
  }, [input]);
  const kind = decoded?.type.replace('image/', '').replace(/\+xml|^x-/, '') ?? '';
  const output = uri && write(uri, format);

  return (
    <ToolLayout
      toolId="image-base64"
      title="Image ↔ Base64"
      description="Turn an image into Base64 for CSS or HTML, and turn Base64 back into an image."
      actions={<Segmented label="Direction" options={{ write: 'Image to Base64', read: 'Base64 to image' }} value={direction} onChange={setDirection} />}
    >
      {direction === 'write' ? (
        <div className="tool-side">
          <ToolPanel title="Settings">
            <div className="tool-form">
              <Field label="Write as">
                <select value={format} onChange={(e) => setFormat(e.target.value as Format)}>
                  {Object.entries(FORMATS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              {image && (
                <>
                  <img className="form-image checkerboard" src={image.url} alt="The image you opened" />
                  <FileDrop label="Choose another image" onFile={openFile} />
                </>
              )}
              <p className="hint">Base64 is about a third larger than the file, so use it for small images.</p>
            </div>
          </ToolPanel>
          <ToolPanel
            title={image?.file.name ?? 'Image'}
            actions={output && <CopyButton text={output} />}
            footer={
              image && (
                <>
                  <span>
                    {image.width} × {image.height} px
                  </span>
                  <span>
                    {formatBytes(image.file.size)} → {formatBytes(output.length)}
                  </span>
                </>
              )
            }
          >
            {image ? (
              <textarea className="tool-editor-area wrapped" aria-label={FORMATS[format]} readOnly value={output} />
            ) : (
              <div className="stage">
                <FileDrop look="big" label="Choose an image" onFile={openFile} />
              </div>
            )}
          </ToolPanel>
        </div>
      ) : (
        <div className="tool-split-container">
          <ToolPanel title="Base64">
            <textarea className="tool-editor-area wrapped" aria-label="Base64" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste Base64, a data URI, or the CSS or HTML around it..." spellCheck={false} />
          </ToolPanel>
          <ToolPanel
            title="Image"
            actions={
              decoded && (
                <button className="btn btn-subtle btn-sm" onClick={() => downloadBlob(`image.${kind === 'jpeg' ? 'jpg' : kind === 'icon' ? 'ico' : kind}`, decoded)}>
                  <Download size={16} />
                  <span>Download</span>
                </button>
              )
            }
            footer={decoded && <><span>{kind.toUpperCase()}</span><span>{formatBytes(decoded.size)}</span></>}
          >
            <div className="stage">
              {decoded && <BlobImage className="checkerboard" blob={decoded} alt="The image in the Base64" />}
              {!decoded && (input.trim() ? <ErrorNote>There is no image in this text.</ErrorNote> : <p className="hint">The image appears here.</p>)}
            </div>
          </ToolPanel>
        </div>
      )}
    </ToolLayout>
  );
};
