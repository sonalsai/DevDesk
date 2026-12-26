const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Only link types that cannot run script. */
const isSafeUrl = (url: string) => /^(https?:|mailto:|tel:|#|\/|\.{1,2}\/)/i.test(url) || !/[:&]/.test(url);

/** Bold, italic, code, links. Everything is escaped first, so only the tags added here can appear. */
function renderInline(text: string): string {
  // Finished pieces are swapped for a placeholder so that later rules cannot change them
  const done: string[] = [];
  const keep = (html: string) => `\uE000${done.push(html) - 1}\uE000`;

  const html = escapeHtml(text.replaceAll('\uE000', ''))
    .replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`))
    .replace(/(!?)\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, bang, label, url) =>
      isSafeUrl(url.replaceAll('&amp;', ''))
        ? `${keep(`<a href="${url}" target="_blank" rel="noopener noreferrer">`)}${bang ? 'Image: ' : ''}${label}${keep('</a>')}`
        : whole
    )
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\W)__(.+?)__(?!\w)/g, '$1<strong>$2</strong>')
    .replace(/\*([^*\s](?:[^*]*[^*\s])?)\*/g, '<em>$1</em>')
    .replace(/(^|\W)_([^_]+)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>');

  return html.replace(/\uE000(\d+)\uE000/g, (_, i) => done[Number(i)]);
}

const tableCells = (line: string) =>
  line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());

/** -1 for a blank line. */
const indentOf = (line: string) => line.search(/\S/);
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const BLOCK_START = /^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s|\|)|^\s*([-*_])(\s*\3){2,}\s*$/;

/**
 * Turns Markdown into safe HTML: headings, lists, task lists, tables, quotes, code and links.
 * ponytail: a blank line ends a list; add a real Markdown parser if that matters.
 */
export function renderMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const heading = line.match(/^(#{1,6})\s+(.*?)\s*#*$/);

    if (!line.trim()) {
      i++;
    } else if (line.startsWith('```')) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i]);
      i++;
      out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
    } else if (heading) {
      out.push(`<h${heading[1].length}>${renderInline(heading[2])}</h${heading[1].length}>`);
      i++;
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push('<hr/>');
      i++;
    } else if (line.startsWith('>')) {
      const quote: string[] = [];
      for (; i < lines.length && lines[i].startsWith('>'); i++) quote.push(lines[i].replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`);
    } else if (LIST_ITEM.test(line)) {
      const tag = /^\s*\d/.test(line) ? 'ol' : 'ul';
      const start = tag === 'ol' ? Number(line.match(/\d+/)![0]) : 1;
      const items: string[] = [];
      while (i < lines.length && LIST_ITEM.test(lines[i]) && /^\s*\d/.test(lines[i]) === (tag === 'ol')) {
        const indent = indentOf(lines[i]);
        let text = lines[i++].match(LIST_ITEM)![3];
        // Lines further in belong to this item: first the rest of its text, then lists or code inside it
        while (i < lines.length && indentOf(lines[i]) > indent && !BLOCK_START.test(lines[i].trim())) text += `\n${lines[i++].trim()}`;
        const inner: string[] = [];
        while (i < lines.length && indentOf(lines[i]) > indent) inner.push(lines[i++]);
        const nested = inner.length ? renderMarkdown(inner.map((l) => l.slice(Math.min(indentOf(l), indentOf(inner[0])))).join('\n')) : '';
        const task = text.match(/^\[([ xX])\]\s+([^]*)$/);
        items.push(
          task
            ? `<li class="task-item"><input type="checkbox" disabled${task[1] === ' ' ? '' : ' checked'}/> ${renderInline(task[2])}${nested}</li>`
            : `<li>${renderInline(text)}${nested}</li>`
        );
      }
      out.push(`<${tag}${start !== 1 ? ` start="${start}"` : ''}>${items.join('')}</${tag}>`);
    } else if (line.trim().startsWith('|') && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] ?? '')) {
      const head = tableCells(line).map((c) => `<th>${renderInline(c)}</th>`).join('');
      const rows: string[] = [];
      for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) {
        rows.push(`<tr>${tableCells(lines[i]).map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`);
      }
      out.push(`<table><thead><tr>${head}</tr></thead><tbody>${rows.join('')}</tbody></table>`);
    } else {
      const paragraph = [line];
      for (i++; i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i]); i++) paragraph.push(lines[i]);
      out.push(`<p>${renderInline(paragraph.join('\n'))}</p>`);
    }
  }
  return out.join('\n');
}
