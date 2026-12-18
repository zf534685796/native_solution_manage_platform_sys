/** Markdown 渲染工具 — 将 Markdown 文本转为 HTML，覆盖标题、列表、代码块、引用等常用语法。 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * 轻量级 Markdown → HTML 转换器。
 * 支持：标题 h1-h3、无序/有序列表、代码块、行内代码、引用块、粗体/斜体、链接、段落。
 * 不依赖外部库，满足公告/文档/知识库正文展示需求。
 */
export function renderMarkdown(md: string): string {
  if (!md) return '';
  const lines = md.split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let inList: 'ul' | 'ol' | null = null;

  const flushList = () => {
    if (inList) {
      html.push(`</${inList}>`);
      inList = null;
    }
  };

  for (const raw of lines) {
    const line = raw;

    // 代码块边界
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        html.push(
          `<pre><code>${escapeHtml(codeBuffer.join('\n'))}</code></pre>`,
        );
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        flushList();
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // 空行
    if (line.trim() === '') {
      flushList();
      continue;
    }

    // 标题
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(.+)$/);
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      flushList();
      html.push(`<h3>${inline(h3[1])}</h3>`);
      continue;
    }
    if (h2) {
      flushList();
      html.push(`<h2>${inline(h2[1])}</h2>`);
      continue;
    }
    if (h1) {
      flushList();
      html.push(`<h1>${inline(h1[1])}</h1>`);
      continue;
    }

    // 引用块
    if (line.startsWith('>')) {
      flushList();
      html.push(`<blockquote>${inline(line.slice(1).trim())}</blockquote>`);
      continue;
    }

    // 无序列表
    if (line.match(/^[-*]\s+/)) {
      if (inList !== 'ul') {
        flushList();
        html.push('<ul>');
        inList = 'ul';
      }
      html.push(`<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }

    // 有序列表
    if (line.match(/^\d+\.\s+/)) {
      if (inList !== 'ol') {
        flushList();
        html.push('<ol>');
        inList = 'ol';
      }
      html.push(`<li>${inline(line.replace(/^\d+\.\s+/, ''))}</li>`);
      continue;
    }

    // 段落
    flushList();
    html.push(`<p>${inline(line)}</p>`);
  }

  // 收尾
  if (inCodeBlock) {
    html.push(`<pre><code>${escapeHtml(codeBuffer.join('\n'))}</code></pre>`);
  }
  flushList();

  return html.join('\n');
}

/** 行内格式：粗体、斜体、行内代码、链接 */
function inline(text: string): string {
  let t = escapeHtml(text);
  // 行内代码
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  // 粗体
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // 斜体
  t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  // 链接 [text](url)
  t = t.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-brand-600 hover:underline">$1</a>',
  );
  return t;
}
