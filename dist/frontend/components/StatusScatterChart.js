import { jsx as _jsx } from "react/jsx-runtime";
/**
 * 散点图 — Tab 2 左侧。
 *
 * 横轴 = 状态维度，纵轴 = 项目点（同状态多项目垂直排列），标注客户名称。
 * 数据来源：GET /api/opportunities/stats/status → distributions[].projects
 */
import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
export function StatusScatterChart({ distributions }) {
    const option = useMemo(() => {
        const categories = distributions.map((d) => d.status);
        // 构建散点数据：[xIndex, yIndex]
        // 同一状态多个项目在 y 轴垂直排列
        const scatterData = [];
        distributions.forEach((dist, xIdx) => {
            dist.projects.forEach((_proj, yIdx) => {
                scatterData.push([xIdx, yIdx]);
            });
        });
        return {
            title: {
                text: '项目分阶段状态分布',
                left: 'center',
                textStyle: { fontSize: 14 },
            },
            tooltip: {
                trigger: 'item',
                formatter: (params) => {
                    const [xIdx, yIdx] = scatterData[params.dataIndex] ?? [-1, -1];
                    const dist = distributions[xIdx];
                    if (!dist)
                        return '';
                    const proj = dist.projects[yIdx];
                    if (!proj)
                        return '';
                    return `<b>${dist.status}</b><br/>${proj.customerName || '(无客户名)'} — ${proj.projectName}`;
                },
            },
            xAxis: {
                type: 'category',
                data: categories,
                name: '状态',
                nameLocation: 'middle',
                nameGap: 30,
                axisLabel: { rotate: 0, fontSize: 12 },
            },
            yAxis: {
                type: 'value',
                name: '项目点',
                min: 0,
                // y 轴留出足够空间垂直排列
                max: Math.max(...distributions.map((d) => d.projects.length), 1) + 1,
                splitLine: { show: true },
            },
            series: [
                {
                    name: '项目',
                    type: 'scatter',
                    symbolSize: 14,
                    data: scatterData,
                    itemStyle: {
                        color: '#1677ff',
                    },
                    // ECharts label 通过 series.label 配置
                    label: {
                        show: true,
                        // 此处使用 formatter 引用 series data 对应的标注
                        formatter: (_params) => {
                            const [xIdx, yIdx] = scatterData[_params.dataIndex] ?? [-1, -1];
                            const dist = distributions[xIdx];
                            const proj = dist?.projects[yIdx];
                            return proj ? (proj.customerName || proj.projectName) : '';
                        },
                        position: 'right',
                        fontSize: 12,
                    },
                },
            ],
            grid: {
                left: '8%',
                right: '15%',
                bottom: '12%',
                top: '15%',
                containLabel: true,
            },
        };
    }, [distributions]);
    return (_jsx(ReactECharts, { option: option, style: { height: '420px', width: '100%' }, opts: { renderer: 'canvas' } }));
}
//# sourceMappingURL=StatusScatterChart.js.map