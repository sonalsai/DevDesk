import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface FileDropProps {
  /** Such as "Choose an image" */
  label: string;
  accept?: string;
  onFile: (file: File) => void;
  /** Takes a file dropped anywhere on the page, not only here. Off when a page has two of these. */
  wholePage?: boolean;
  /** Takes a pasted file */
  paste?: boolean;
  look?: 'box' | 'big' | 'button';
}

/** Choose a file, drop it or paste it. */
export const FileDrop: React.FC<FileDropProps> = ({ label, accept = 'image/*', onFile, wholePage = true, paste = wholePage, look = 'box' }) => {
  const zoneRef = useRef<HTMLLabelElement>(null);
  const [isOver, setIsOver] = useState(false);

  const takeDrop = useEffectEvent((e: DragEvent) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    // Without this the browser leaves the page to show the file
    e.preventDefault();
    const isHere = wholePage || zoneRef.current?.contains(e.target as Node) === true;
    setIsOver(isHere && e.type === 'dragover');
    const file = e.dataTransfer.files[0];
    if (e.type === 'drop' && isHere && file) onFile(file);
  });
  const takePaste = useEffectEvent((e: ClipboardEvent) => {
    const file = e.clipboardData?.files[0];
    if (!paste || !file) return;
    // A cell copied from a spreadsheet is a picture and text; in a text box the text is wanted
    if (e.target instanceof HTMLElement && e.target.matches('input, textarea') && e.clipboardData?.types.includes('text/plain')) return;
    e.preventDefault();
    onFile(file);
  });

  useEffect(() => {
    const drop = (e: DragEvent) => takeDrop(e);
    const pasted = (e: ClipboardEvent) => takePaste(e);
    const leave = (e: DragEvent) => !e.relatedTarget && setIsOver(false);
    window.addEventListener('dragover', drop);
    window.addEventListener('drop', drop);
    window.addEventListener('dragleave', leave);
    window.addEventListener('paste', pasted);
    return () => {
      window.removeEventListener('dragover', drop);
      window.removeEventListener('drop', drop);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('paste', pasted);
    };
  }, []);

  return (
    <label ref={zoneRef} className={`${look === 'button' ? 'btn btn-subtle btn-sm file-button' : `drop-zone ${look}`} ${isOver ? 'over' : ''}`}>
      <input
        type="file"
        className="sr-only"
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // So the same file can be chosen again
          if (file) onFile(file);
        }}
      />
      {look === 'button' ? (
        <>
          <Upload size={16} aria-hidden="true" />
          <span>{label}</span>
        </>
      ) : (
        <>
          <span className="drop-zone-action">{label}</span>
          <span>{paste ? 'or drop or paste it here' : 'or drop it here'}</span>
        </>
      )}
    </label>
  );
};
