// 简易 Markdown 渲染组件 — 支持标题、列表、代码块、段落
// 门户文档与知识库内容为简单 Markdown，无需引入完整库

import { useMemo } from 'react';

interface MarkdownViewProps {
  content: string;
}

interface Block {
  type: 'heading' | 'paragraph' | 'list' | 'code' | 'quote';
  level?: number;
  text?: string;
  items?: string[];
  ordered?: boolean;
}

function parseMarkdown(md: string): Block[] {
  const lines = md.split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 跳过空行
    if (line.trim() === '') {
      i++;
      continue;
    }

    // 代码块
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // 跳过结束 ```
      blocks.push({ type: 'code', text: codeLines.join('\n') });
      continue;
    }

    // 标题
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2] });
      i++;
      continue;
    }

    // 引用
    if (line.trim().startsWith('>')) {
      blocks.push({ type: 'quote', text: line.trim().replace(/^>\s*/, '') });
      i++;
      continue;
    }

    // 有序列表
    if (/^\d+\.\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // 无序列表
    if (/^[-*]\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // 段落
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

function renderInline(text: string): React.ReactNode {
  // 处理 **粗体** 和 *斜体*
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export function MarkdownView({ content }: MarkdownViewProps) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);

  return (
    <div className="markdown-view">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            const level = block.level ?? 1;
            const fontSize = level === 1 ? 22 : level === 2 ? 18 : 16;
            return (
              <h3
                key={idx}
                style={{ fontSize, fontWeight: 600, marginTop: idx > 0 ? 16 : 0, marginBottom: 8 }}
              >
                {block.text}
              </h3>
            );
          }
          case 'paragraph':
            return (
              <p key={idx} style={{ margin: '8px 0', lineHeight: 1.8 }}>
                {renderInline(block.text ?? '')}
              </p>
            );
          case 'list':
            return block.ordered ? (
              <ol key={idx} style={{ margin: '8px 0', paddingLeft: 24, lineHeight: 1.8 }}>
                {block.items?.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ol>
            ) : (
              <ul key={idx} style={{ margin: '8px 0', paddingLeft: 24, lineHeight: 1.8 }}>
                {block.items?.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          case 'code':
            return (
              <pre
                key={idx}
                style={{
                  background: '#f5f5f5',
                  padding: 12,
                  borderRadius: 6,
                  overflow: 'auto',
                  fontSize: 13,
                  margin: '8px 0',
                }}
              >
                <code>{block.text}</code>
              </pre>
            );
          case 'quote':
            return (
              <blockquote
                key={idx}
                style={{
                  borderLeft: '4px solid #d9d9d9',
                  paddingLeft: 12,
                  margin: '8px 0',
                  color: '#666',
                }}
              >
                {block.text}
              </blockquote>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
