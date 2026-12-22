/**
 * Minimal, safe Markdown → HTML renderer for admin-authored blog posts.
 * Supports: # headings, **bold**, *italic*, `code`, fenced ``` blocks,
 * [links](url), ![images](url), - / 1. lists, > quotes, --- rules, paragraphs.
 * Input is HTML-escaped first, so no raw HTML passes through.
 */

const escapeHtml = (s: string) =>
  s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));

const safeUrl = (url: string): string => {
  const u = url.trim();
  if (/^(https?:\/\/|\/|mailto:|#)/i.test(u)) return u;
  return '#';
};

function inline(text: string): string {
  let out = text;
  // images: ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, url) =>
    `<img src="${safeUrl(url)}" alt="${alt}" class="my-4 w-full rounded" loading="lazy" />`,
  );
  // links: [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) =>
    `<a href="${safeUrl(url)}" class="text-maroon-600 underline" ${
      /^https?:/i.test(url) ? 'target="_blank" rel="noopener noreferrer"' : ''
    }>${label}</a>`,
  );
  // inline code
  out = out.replace(/`([^`]+)`/g, '<code class="rounded bg-ivory-200 px-1 py-0.5 text-sm">$1</code>');
  // bold then italic
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return out;
}

export function renderMarkdown(src: string): string {
  const lines = escapeHtml(src.replace(/\r\n/g, '\n')).split('\n');
  const html: string[] = [];
  let i = 0;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      html.push(`<p class="my-4 leading-relaxed">${inline(para.join(' '))}</p>`);
      para = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (/^```/.test(line)) {
      flushPara();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; // closing fence
      html.push(`<pre class="my-4 overflow-x-auto rounded bg-ink-900 p-4 text-sm text-ivory-100"><code>${buf.join('\n')}</code></pre>`);
      continue;
    }

    // Blank line → paragraph break
    if (/^\s*$/.test(line)) {
      flushPara();
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      flushPara();
      html.push('<hr class="my-8 border-ivory-300" />');
      i++;
      continue;
    }

    // Heading
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      flushPara();
      const level = h[1].length;
      const size = ['text-3xl', 'text-2xl', 'text-xl', 'text-lg'][level - 1];
      html.push(`<h${level} class="mt-8 mb-3 font-display ${size} text-maroon-600">${inline(h[2])}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      flushPara();
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      html.push(`<blockquote class="my-4 border-l-4 border-gold-400 pl-4 italic text-ink-700">${inline(buf.join(' '))}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      flushPara();
      const buf: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      html.push(`<ul class="my-4 list-disc space-y-1 pl-6">${buf.map((b) => `<li>${inline(b)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      flushPara();
      const buf: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*\d+\.\s+/, ''));
      html.push(`<ol class="my-4 list-decimal space-y-1 pl-6">${buf.map((b) => `<li>${inline(b)}</li>`).join('')}</ol>`);
      continue;
    }

    // Accumulate paragraph text
    para.push(line.trim());
    i++;
  }
  flushPara();
  return html.join('\n');
}
