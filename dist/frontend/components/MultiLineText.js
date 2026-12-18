import { jsx as _jsx } from "react/jsx-runtime";
// 多行文本单元格组件：支持多条换行、可截断悬停显示全文
import { Tooltip, Typography } from 'antd';
const { Paragraph } = Typography;
/**
 * 将含换行符的文本渲染为多行，超过 maxLines 行时截断，
 * 鼠标悬停时通过 Tooltip 显示完整原文。
 */
export function MultiLineText({ text, maxLines = 3, style }) {
    const hasNewline = text.includes('\n');
    const content = (_jsx("div", { className: "multi-line-cell", style: {
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: maxLines,
            WebkitBoxOrient: 'vertical',
            ...style,
        }, children: text }));
    // 仅当文本可能被截断（含换行或较长）时启用 Tooltip
    const needsTooltip = hasNewline || text.length > 40;
    if (!needsTooltip) {
        return content;
    }
    return (_jsx(Tooltip, { title: _jsx("div", { style: { whiteSpace: 'pre-wrap', maxWidth: 480 }, children: text }), placement: "topLeft", overlayStyle: { maxWidth: 520 }, children: content }));
}
/** 简单单行可截断文本，悬停显示全文 */
export function TruncatedText({ text, style }) {
    return (_jsx(Tooltip, { title: text, placement: "topLeft", children: _jsx(Paragraph, { ellipsis: { rows: 1, tooltip: false }, style: { marginBottom: 0, ...style }, children: text }) }));
}
//# sourceMappingURL=MultiLineText.js.map