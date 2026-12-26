import React, { useCallback, useState } from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import { useImage, useWork } from '@/hooks';
import { diffPixels } from '@/services/image/pixels';
import { drawImage, readPixels, saveCanvas } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { BlobImage, ErrorNote, Segmented, ToolPanel } from '../common/ToolParts';

const VIEWS = { slider: 'Slider', side: 'Side by side', changes: 'Changes' };

export const ImageCompare: React.FC = () => {
  const before = useImage();
  const after = useImage();
  const [view, setView] = useState<keyof typeof VIEWS>('slider');
  const [position, setPosition] = useState(50);

  const one = before.image;
  const two = after.image;
  const isSameSize = one && two && one.width === two.width && one.height === two.height;

  const work = useCallback(async () => {
    if (!one || !two || !isSameSize) return null;
    const canvas = drawImage(one.element, one.width, one.height);
    const { changed, output } = diffPixels(readPixels(canvas).data, readPixels(drawImage(two.element, two.width, two.height)).data);
    canvas.getContext('2d')!.putImageData(new ImageData(output, one.width), 0, 0);
    return { share: changed / (one.width * one.height), picture: await saveCanvas(canvas) };
  }, [one, two, isSameSize]);
  const { value: changes, error } = useWork(work);

  const share = changes && (changes.share === 0 ? 0 : Math.max(changes.share * 100, 0.1));
  const size = (image: { width: number; height: number }) => `${image.width} × ${image.height} px`;

  return (
    <ToolLayout
      toolId="image-compare"
      title="Image Compare"
      description="Put two images on top of each other and see what changed."
      actions={<Segmented label="View" options={VIEWS} value={view} onChange={setView} />}
    >
      {one && two ? (
        <section className="tool-panel fill" aria-label="Comparison">
          <div className="tool-panel-header">
            <span className="tool-panel-title">
              {one.file.name} and {two.file.name}
            </span>
            <div className="tool-panel-actions">
              <FileDrop look="button" label="Before" wholePage={false} onFile={before.open} />
              <FileDrop look="button" label="After" wholePage={false} paste onFile={after.open} />
            </div>
          </div>
          <div className="stage">
            {view === 'slider' && (
              <div className="compare" style={{ '--at': `${position}%` } as React.CSSProperties}>
                <img className="checkerboard" src={one.url} alt="Before" />
                <img className="checkerboard compare-after" src={two.url} alt="After" />
                <input type="range" min={0} max={100} step={0.5} value={position} aria-label="Show more of before or after" aria-valuetext={`${Math.round(position)}% before`} onChange={(e) => setPosition(Number(e.target.value))} />
                <span className="compare-line" aria-hidden="true">
                  <span>
                    <ChevronsLeftRight size={18} />
                  </span>
                </span>
              </div>
            )}
            {view === 'side' && (
              <div className="compare-side">
                {[one, two].map((image, i) => (
                  <figure key={i}>
                    <img className="checkerboard" src={image.url} alt={i ? 'After' : 'Before'} />
                    <figcaption>{i ? 'After' : 'Before'}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            {view === 'changes' &&
              (isSameSize ? changes && <BlobImage blob={changes.picture} alt="Changed pixels in red" /> : <ErrorNote>The images have different sizes, so their pixels can&apos;t be compared.</ErrorNote>)}
          </div>
          <div className="tool-panel-footer">
            <span>{isSameSize ? `Both ${size(one)}` : `${size(one)} and ${size(two)}`}</span>
            {error && <span className="bad">{error}</span>}
            {isSameSize && share !== null && <span className={share ? 'bad' : 'good'}>{share ? `${share < 10 ? share.toFixed(1) : Math.round(share)}% of pixels changed` : 'No pixels changed'}</span>}
          </div>
        </section>
      ) : (
        <div className="tool-split-container">
          {[before, after].map(({ image, open }, i) => {
            const name = i ? 'After' : 'Before';
            return (
              <ToolPanel key={name} title={image ? `${name}: ${image.file.name}` : name}>
                <div className="stage">
                  {image ? (
                    <img className="checkerboard" src={image.url} alt={name} />
                  ) : (
                    <FileDrop look="big" label={i ? 'Choose the second image' : 'Choose the first image'} wholePage={false} paste={i === 0 || !!one} onFile={open} />
                  )}
                </div>
              </ToolPanel>
            );
          })}
        </div>
      )}
    </ToolLayout>
  );
};
