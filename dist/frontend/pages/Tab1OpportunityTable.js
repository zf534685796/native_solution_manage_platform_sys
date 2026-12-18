import { jsx as _jsx } from "react/jsx-runtime";
/**
 * Tab 1 — 重点商机最新进展表格
 *
 * 9 列：序号、客户名称、项目名称、预算金额范围、机构销售对接人、
 *       机构FDE对接人、总部FDE负责人、当前状态、风险事项
 *
 * 风险事项列行内编辑保存（≤200字符），调用 PUT /api/opportunities/risk。
 */
import { useCallback, useMemo, useState } from 'react';
import { Table, Typography, message } from 'antd';
import { getOpportunities } from '../api';
import { ApiError } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import { StateContainer } from '../components/StateContainer';
import { RiskEditableCell } from '../components/RiskEditableCell';
export function Tab1OpportunityTable() {
    const { data, loading, error, reload } = useAsync(getOpportunities);
    // 本地行数据副本，用于风险事项保存后即时更新
    const [localItems, setLocalItems] = useState(null);
    const items = localItems ?? data?.items ?? [];
    const handleRiskSaved = useCallback((index, riskContent) => {
        setLocalItems((prev) => {
            const base = prev ?? data?.items ?? [];
            const next = [...base];
            next[index] = { ...next[index], riskContent };
            return next;
        });
    }, [data]);
    // 错误时统一提示
    if (error) {
        const apiErr = error instanceof ApiError ? error : null;
        const msg = apiErr?.code === 'EXCEL_READ_FAILED'
            ? '数据源文件读取失败，请检查文件路径'
            : '数据加载失败，请重试';
        // 仅在未提示过时显示
        message.error(msg);
    }
    const columns = useMemo(() => [
        {
            title: '序号',
            key: 'index',
            width: 60,
            align: 'center',
            render: (_value, _record, index) => index + 1,
        },
        {
            title: '客户名称',
            dataIndex: 'customerName',
            key: 'customerName',
            width: 120,
            sorter: (a, b) => (a.customerName ?? '').localeCompare(b.customerName ?? ''),
            render: (val) => (_jsx(Typography.Text, { ellipsis: { tooltip: val ?? '' }, children: val || '—' })),
        },
        {
            title: '项目名称',
            dataIndex: 'projectName',
            key: 'projectName',
            width: 140,
            render: (val) => (_jsx(Typography.Text, { ellipsis: { tooltip: val }, style: { fontWeight: 500 }, children: val })),
        },
        {
            title: '预算金额范围',
            dataIndex: 'budgetRange',
            key: 'budgetRange',
            width: 120,
            render: (val) => (_jsx(Typography.Text, { ellipsis: { tooltip: val ?? '' }, children: val || '—' })),
        },
        {
            title: '机构销售对接人',
            dataIndex: 'salesContact',
            key: 'salesContact',
            width: 120,
            render: (val) => val || '—',
        },
        {
            title: '机构FDE对接人',
            dataIndex: 'fdeContact',
            key: 'fdeContact',
            width: 120,
            render: (val) => val || '—',
        },
        {
            title: '总部FDE负责人',
            dataIndex: 'hqFdeOwner',
            key: 'hqFdeOwner',
            width: 120,
            render: (val) => val || '—',
        },
        {
            title: '当前状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            sorter: (a, b) => (a.status ?? '').localeCompare(b.status ?? ''),
            render: (val) => val || '—',
        },
        {
            title: '风险事项',
            dataIndex: 'riskContent',
            key: 'riskContent',
            width: 240,
            render: (_val, record, index) => {
                // 集合B独有项目（customerName 为空）不支持风险事项编辑
                if (!record.customerName) {
                    return _jsx(Typography.Text, { type: "secondary", children: "\u2014" });
                }
                return (_jsx(RiskEditableCell, { customerName: record.customerName, projectName: record.projectName, riskContent: record.riskContent ?? '', onSaved: (riskContent) => handleRiskSaved(index, riskContent) }));
            },
        },
    ], [handleRiskSaved]);
    return (_jsx(StateContainer, { loading: loading, error: error, empty: items.length === 0, emptyText: "\u6682\u65E0\u91CD\u70B9\u5546\u673A\u6570\u636E", onRetry: reload, children: _jsx(Table, { rowKey: (record, index) => `${record.customerName ?? ''}-${record.projectName}-${index}`, columns: columns, dataSource: items, pagination: false, scroll: { x: 1200 }, size: "middle", bordered: true }) }));
}
//# sourceMappingURL=Tab1OpportunityTable.js.map