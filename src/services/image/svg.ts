const escapeXml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ATTRIBUTE = /([^\s=/>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const camel = (name: string) => name.replace(/[-:]([a-z])/g, (_, letter: string) => letter.toUpperCase());

function toJsxAttribute(name: string, value: string): string {
  // Click handlers and the notes that drawing programs leave behind don't belong in a component
  if (/^on/i.test(name) || (/:/.test(name) && !/^(xlink:href|xml:space)$/.test(name))) return '';
  if (name === 'style') {
    const rules = value.split(/;(?![^(]*\))/).flatMap((rule) => {
      const [, key, text] = /^\s*([\w-]+)\s*:\s*([^]*?)\s*$/.exec(rule) ?? [];
      return key ? [`${key.startsWith('--') ? `'${key}'` : camel(key)}: '${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`] : [];
    });
    return ` style={{ ${rules.join(', ')} }}`;
  }
  const label = name === 'class' ? 'className' : /^(aria|data)-/.test(name) ? name : camel(name);
  return ` ${label}="${value.replaceAll('"', '&quot;')}"`;
}

/** Writes an SVG as a React component. */
export function svgToJsx(svg: string): string {
  const clean = svg
    .replace(/<\?[^]*?\?>|<!--[^]*?-->|<!DOCTYPE[^>]*>/gi, '')
    .replace(/<metadata\b[^]*?<\/metadata>|<script\b[^]*?<\/script>|<(\w+:\w+)\b[^>]*(?:\/>|>[^]*?<\/\1>)/gi, '')
    .trim();

  const lines: string[] = [];
  let depth = 1;
  let isRoot = true;
  // Tags one by one, each with the text that follows it
  for (const [, slash, name, attributes, closed, text] of clean.matchAll(/<(\/?)([\w-]+)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>([^<]*)/g)) {
    if (slash) depth--;
    const attrs = [...attributes.matchAll(ATTRIBUTE)].map(([, key, double, single]) => toJsxAttribute(key, double ?? single)).join('');
    const tag = slash ? `</${name}>` : `<${name}${attrs}${isRoot ? ' {...props}' : ''}${closed ? ' />' : '>'}`;
    const content = !text.trim() ? '' : name === 'style' && !slash ? `{\`${text.trim().replace(/[`\\$]/g, '\\$&')}\`}` : text.trim().replace(/[{}]/g, "{'$&'}");
    // A closing tag right after its text stays on the same line
    const previous = lines.at(-1);
    if (slash && previous?.trimStart().startsWith(`<${name}`) && !previous.endsWith('>')) lines[lines.length - 1] += tag + content;
    else if (slash && previous?.endsWith('`}') && name === 'style') lines[lines.length - 1] += tag;
    else lines.push(`${'  '.repeat(depth)}${tag}${content}`);
    if (!slash && !closed) depth++;
    isRoot = false;
  }
  return `export const Icon = (props) => (\n${lines.join('\n')}\n);\n`;
}

/** The size in px from width and height, or else from the viewBox. */
export function svgSize(svg: string): { width: number; height: number } {
  const root = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? '';
  const size = (name: string) => Number(new RegExp(`\\s${name}\\s*=\\s*["']\\s*([\\d.]+)(?:px)?\\s*["']`).exec(root)?.[1]);
  const [boxWidth, boxHeight] = (/viewBox\s*=\s*["']([^"']+)/.exec(root)?.[1] ?? '').trim().split(/[\s,]+/).slice(2).map(Number);
  const [width, height] = [size('width'), size('height')];
  if (width && height) return { width, height };
  return boxWidth && boxHeight ? { width: boxWidth, height: boxHeight } : { width: width || 300, height: height || 150 };
}

/** An image can only show SVG that names its namespace. */
export const withNamespace = (svg: string) =>
  /<svg\b[^>]*\sxmlns\s*=/i.test(svg) ? svg : svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');

/** Shorter than Base64, and can still be read. */
export const svgToDataUri = (svg: string) =>
  `data:image/svg+xml,${encodeURIComponent(withNamespace(svg.trim())).replace(/%(20|3D|3A|2F|2C|3B)/g, decodeURIComponent)}`;

interface Placeholder {
  width: number;
  height: number;
  background: string;
  color: string;
  text: string;
}

export function placeholderSvg({ width, height, background, color, text }: Placeholder): string {
  const label = text || `${width} × ${height}`;
  const size = Math.round(Math.min(height / 3, (width * 0.85) / Math.max(label.length * 0.6, 1)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${escapeXml(background)}"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${size}" font-weight="600" fill="${escapeXml(color)}">${escapeXml(label)}</text></svg>`;
}
