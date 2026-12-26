import React, { useState } from 'react';
import { Download, MapPin } from 'lucide-react';
import { useImage, useToast } from '@/hooks';
import { readMetadata, removeMetadata, type ImageMetadata } from '@/services/image/metadata';
import { downloadBlob } from '@/utils/download';
import { baseName } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { ErrorNote, ToolPanel } from '../common/ToolParts';

export const PhotoInfoRemover: React.FC = () => {
  const { showToast } = useToast();
  const { image, open } = useImage();
  const [info, setInfo] = useState<ImageMetadata | null>(null);

  const openFile = async (file: File) => {
    const opened = await open(file);
    if (opened) setInfo(readMetadata(new Uint8Array(await file.arrayBuffer())));
  };

  const download = async () => {
    if (!image || !info) return;
    try {
      const clean = removeMetadata(new Uint8Array(await image.file.arrayBuffer()));
      downloadBlob(`${baseName(image.file.name)}-clean.${info.type === 'jpeg' ? 'jpg' : info.type}`, new Blob([clean], { type: `image/${info.type}` }));
      showToast('Downloaded a copy without the information', 'success', 2500);
    } catch (err) {
      showToast((err as Error).message, 'error', 4000);
    }
  };
  const count = info?.details.length ?? 0;

  return (
    <ToolLayout
      toolId="photo-info-remover"
      title="Photo Info Remover"
      description="See the place, time and camera stored in a photo, and remove them."
      actions={
        <button className="btn btn-primary" onClick={download} disabled={count === 0}>
          <Download size={16} />
          <span>Download clean photo</span>
        </button>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Photo">
          <div className="tool-form">
            {image ? (
              <>
                <img className="form-image checkerboard" src={image.url} alt="The photo you opened" />
                {info?.location && (
                  <p className="note note-warning">
                    <MapPin size={18} aria-hidden="true" />
                    <span>This photo shows where it was taken.</span>
                  </p>
                )}
                <FileDrop label="Choose another photo" onFile={openFile} />
              </>
            ) : (
              <p className="hint">Phones store the place, time and camera inside each photo. Anyone who gets the file can read them. The photo stays on your computer.</p>
            )}
          </div>
        </ToolPanel>
        <ToolPanel
          title="Hidden information"
          footer={
            count > 0 && (
              <>
                <span>
                  {count} {count === 1 ? 'detail' : 'details'} found
                </span>
                <span>{info!.orientation > 1 ? 'All are removed. Only which way is up is kept.' : 'All are removed. The picture does not change.'}</span>
              </>
            )
          }
        >
          {!image ? (
            <div className="stage">
              <FileDrop look="big" label="Choose a photo" onFile={openFile} />
            </div>
          ) : count > 0 ? (
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Hidden information">
              <table className="data-table">
                <tbody>
                  {info!.details.map(({ label, value }, i) => (
                    <tr key={i}>
                      <th scope="row">{label}</th>
                      <td>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="stage">
              {info ? <p className="hint">No hidden information was found in this photo.</p> : <ErrorNote>Only JPEG, PNG and WebP files can be checked.</ErrorNote>}
            </div>
          )}
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
