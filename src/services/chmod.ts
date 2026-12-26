/** Reads "755", "0755", "rwxr-xr-x" or what `ls -l` prints. Null when it is none of these. */
export function parseMode(text: string): number | null {
  const mode = text.trim();
  if (/^0?[0-7]{3}$/.test(mode)) return parseInt(mode, 8);
  if (!/^[-dl]?([r-][w-][x-]){3}$/.test(mode)) return null;
  return [...mode.slice(-9)].reduce((sum, letter) => sum * 2 + (letter === '-' ? 0 : 1), 0);
}

export const formatMode = (mode: number) => ({
  octal: mode.toString(8).padStart(3, '0'),
  letters: [...'rwxrwxrwx'].map((letter, i) => (mode & (0o400 >> i) ? letter : '-')).join(''),
});
