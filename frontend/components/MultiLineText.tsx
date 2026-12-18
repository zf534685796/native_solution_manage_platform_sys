// 多行文本单元格组件：支持多条换行、可截断悬停显示全文
import { Tooltip, Typography } from 'antd';
import type { CSSProperties } from 'react';

const { Paragraph } = Typography;

export interface MultiLineTextProps {
  /** 原始文本，可能含换行符 \n */
  text: string;
  /** 最大显示行数，超出截断 */
  maxLines?: number;
  /** 单元格宽度样式，用于控制截断区域 */
  style?: CSSProperties;
}

/**
 * 将含换行符的文本渲染为多行，超过 maxLines 行时截断，
 * 鼠标悬停时通过 Tooltip 显示完整原文。
 */
export function MultiLineText({ text, maxLines = 3, style }: MultiLineTextProps) {
  const hasNewline = text.includes('\n');
  const content = (
    <div
      className="multi-line-cell"
      style={{
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overflow: 'hidden',
        display: '-webkit-box',
        WebkitLineClamp: maxLines,
        WebkitBoxOrient: 'vertical',
        ...style,
      }}
    >
      {text}
    </div>
  );

  // 仅当文本可能被截断（含换行或较长）时启用 Tooltip
  const needsTooltip = hasNewline || text.length > 40;
  if (!needsTooltip) {
    return content;
  }

  return (
    <Tooltip
      title={<div style={{ whiteSpace: 'pre-wrap', maxWidth: 480 }}>{text}</div>}
      placement="topLeft"
      overlayStyle={{ maxWidth: 520 }}
    >
      {content}
    </Tooltip>
  );
}

/** 简单单行可截断文本，悬停显示全文 */
export function TruncatedText({ text, style }: { text: string; style?: CSSProperties }) {
  return (
    <Tooltip title={text} placement="topLeft">
      <Paragraph
        ellipsis={{ rows: 1, tooltip: false }}
        style={{ marginBottom: 0, ...style }}
      >
        {text}
      </Paragraph>
    </Tooltip>
  );
}
