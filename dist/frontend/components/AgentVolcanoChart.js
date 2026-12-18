import { jsx as _jsx } from "react/jsx-runtime";
/**
 * 火山图 — Tab 3。
 *
 * 横轴 = 合并后 Agent 名称，纵轴 = 出现次数。
 * 数据来源：GET /api/opportunities/stats/agents → agents[]
 *
 * 火山图以柱状图为基础，按出现次数从高到低排列，颜色渐变突出高频 Agent。
 */
import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
export function AgentVolcanoChart({ agents }) {
    const option = useMemo(() => {
        // 按出现次数降序排列
        const sorted = [...agents].sort((a, b) => b.count - a.count);
        const names = sorted.map((a) => a.agentName);
        const counts = sorted.map((a) => a.count);
        const maxCount = Math.max(...counts, 1);
        return {
            title: {
                text: 'Agent 场景应用出现次数',
                left: 'center',
                textStyle: { fontSize: 14 },
            },
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                formatter: (params) => {
                    const p = params[0];
                    return `<b>${p.name}</b><br/>出现次数：${p.value}`;
                },
            },
            xAxis: {
                type: 'category',
                data: names,
                name: 'Agent/智能体名称',
                nameLocation: 'middle',
                nameGap: 40,
                axisLabel: {
                    rotate: names.length > 6 ? 30 : 0,
                    fontSize: 12,
                    interval: 0,
                },
            },
            yAxis: {
                type: 'value',
                name: '出现次数',
                minInterval: 1,
            },
            series: [
                {
                    name: '出现次数',
                    type: 'bar',
                    data: counts.map((c) => ({
                        value: c,
                        itemStyle: {
                            // 频率越高颜色越深（火山图效果）
                            color: `rgba(22, 119, 255, ${0.4 + 0.6 * (c / maxCount)})`,
                            borderRadius: [4, 4, 0, 0],
                        },
                    })),
                    barWidth: '60%',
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
                bottom: '15%',
                top: '15%',
                containLabel: true,
            },
        };
    }, [agents]);
    return (_jsx(ReactECharts, { option: option, style: { height: '480px', width: '100%' }, opts: { renderer: 'canvas' } }));
}
//# sourceMappingURL=AgentVolcanoChart.js.map