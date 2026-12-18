import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// 周报页面：展示「重点项目进展：本周完成与下周计划」周报视图
import { useEffect, useMemo } from 'react';
import { Alert, Empty, Spin, Table, Tag, Typography } from 'antd';
import { useWeeklyReport } from '../hooks/useWeeklyReport';
import { MultiLineText, TruncatedText } from '../components/MultiLineText';
const { Title, Text } = Typography;
/** 页面标题 */
const PAGE_TITLE = '重点项目进展：本周完成与下周计划';
/** 数据未更新提示文案 */
const STALE_ALERT_MESSAGE = '数据源暂时不可用，当前展示最近一次成功获取的数据';
/** 空数据文案 */
const EMPTY_TEXT = '暂无项目数据';
/** 最后更新时间前缀 */
const LAST_UPDATED_LABEL = '最后更新：';
/**
 * 将 ISO 8601 时间戳格式化为本地可读时间（YYYY-MM-DD HH:mm）。
 */
function formatLastUpdated(iso) {
    if (!iso)
        return '';
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime()))
            return iso;
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    catch {
        return iso;
    }
}
export function WeeklyReportPage() {
    const { data, status, error } = useWeeklyReport();
    // 文档标题随数据更新
    useEffect(() => {
        document.title = PAGE_TITLE;
    }, []);
    const columns = useMemo(() => [
        {
            title: '序号',
            dataIndex: 'seq',
            key: 'seq',
            width: 64,
            fixed: 'left',
            align: 'center',
        },
        {
            title: '项目名称',
            dataIndex: 'projectName',
            key: 'projectName',
            width: 220,
            render: (text) => _jsx(TruncatedText, { text: text }),
        },
        {
            title: '机构',
            dataIndex: 'organization',
            key: 'organization',
            width: 100,
            render: (text) => _jsx(TruncatedText, { text: text }),
        },
        {
            title: '是否包括灵基AI',
            dataIndex: 'includesLingeeAI',
            key: 'includesLingeeAI',
            width: 130,
            align: 'center',
            render: (text) => (_jsx(Tag, { color: text === '是' ? 'green' : 'default', children: text })),
        },
        {
            title: '销售人员',
            dataIndex: 'salesPerson',
            key: 'salesPerson',
            width: 120,
            render: (text) => _jsx(TruncatedText, { text: text }),
        },
        {
            title: '灵基FDE对接顾问',
            dataIndex: 'fdeConsultants',
            key: 'fdeConsultants',
            width: 150,
            render: (text) => _jsx(MultiLineText, { text: text, maxLines: 2 }),
        },
        {
            title: '本周进展要点',
            dataIndex: 'weeklyProgress',
            key: 'weeklyProgress',
            width: 300,
            render: (text) => _jsx(MultiLineText, { text: text, maxLines: 4 }),
        },
        {
            title: '风险关注点',
            dataIndex: 'riskFocus',
            key: 'riskFocus',
            width: 200,
            render: (text) => _jsx(MultiLineText, { text: text, maxLines: 3 }),
        },
        {
            title: '下周推进计划',
            dataIndex: 'nextWeekPlan',
            key: 'nextWeekPlan',
            width: 320,
            render: (text) => _jsx(MultiLineText, { text: text, maxLines: 4 }),
        },
    ], []);
    const weekRangeText = data
        ? `${data.weekRange.start} ~ ${data.weekRange.end}`
        : '';
    const lastUpdatedText = data ? formatLastUpdated(data.lastUpdated) : '';
    // 加载中（首次加载且无数据）
    if (status === 'loading' && !data) {
        return (_jsx("div", { className: "weekly-report-page", children: _jsx("div", { className: "weekly-report-loading", children: _jsx(Spin, { size: "large", tip: "\u52A0\u8F7D\u4E2D\u2026" }) }) }));
    }
    // 首次加载失败且无任何数据
    if (status === 'error' && !data) {
        return (_jsxs("div", { className: "weekly-report-page", children: [_jsx(Title, { level: 3, children: PAGE_TITLE }), _jsx(Alert, { type: "error", showIcon: true, message: "\u6570\u636E\u52A0\u8F7D\u5931\u8D25", description: error ?? '无法获取周报数据，请稍后重试' })] }));
    }
    return (_jsxs("div", { className: "weekly-report-page", children: [_jsxs("header", { className: "weekly-report-header", children: [_jsx(Title, { level: 3, style: { marginBottom: 4 }, children: PAGE_TITLE }), _jsxs("div", { className: "weekly-report-meta", children: [weekRangeText && (_jsx(Text, { className: "weekly-report-week-range", children: weekRangeText })), lastUpdatedText && (_jsxs(Text, { type: "secondary", className: "weekly-report-last-updated", children: [LAST_UPDATED_LABEL, lastUpdatedText] }))] })] }), data?.dataStale && (_jsx(Alert, { type: "warning", showIcon: true, banner: true, message: STALE_ALERT_MESSAGE, style: { marginBottom: 12 } })), data && data.items.length > 0 ? (_jsx(Table, { rowKey: "seq", columns: columns, dataSource: data.items, pagination: false, bordered: true, size: "middle", scroll: { x: 1600, y: 'calc(100vh - 220px)' }, tableLayout: "fixed" })) : (_jsx(Empty, { description: EMPTY_TEXT }))] }));
}
//# sourceMappingURL=WeeklyReportPage.js.map