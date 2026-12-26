export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const downloadText = (filename: string, text: string, type = 'application/json'): void =>
  downloadBlob(filename, new Blob([text], { type }));
