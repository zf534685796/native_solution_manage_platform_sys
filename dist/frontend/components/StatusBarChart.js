import { jsx as _jsx } from "react/jsx-runtime";
/**
 * 柱状图 — Tab 2 右侧。
 *
 * 横轴 = 状态维度，纵轴 = 项目数量。
 * 数据来源：GET /api/opportunities/stats/status → distributions[].count
 */
import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
export function StatusBarChart({ distributions }) {
    const option = useMemo(() => {
        const categories = distributions.map((d) => d.status);
        const counts = distributions.map((d) => d.count);
        return {
            title: {
                text: '各状态项目数量',
                left: 'center',
                textStyle: { fontSize: 14 },
            },
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
            },
            xAxis: {
                type: 'category',
                data: categories,
                name: '状态',
                nameLocation: 'middle',
                nameGap: 30,
                axisLabel: { fontSize: 12 },
            },
            yAxis: {
                type: 'value',
                name: '项目数量',
                minInterval: 1,
            },
            series: [
                {
                    name: '项目数量',
                    type: 'bar',
                    data: counts,
                    barWidth: '50%',
                    itemStyle: {
                        color: '#1677ff',
                        borderRadius: [4, 4, 0, 0],
                    },
                    label: {
                        show: true,
                        position: 'top',
                        fontSize: 12,
                    },
                },
            ],
            grid: {
                left: '8%',
                right: '8%',
                bottom: '12%',
                top: '15%',
                containLabel: true,
            },
        };
    }, [distributions]);
    return (_jsx(ReactECharts, { option: option, style: { height: '420px', width: '100%' }, opts: { renderer: 'canvas' } }));
}
//# sourceMappingURL=StatusBarChart.js.map