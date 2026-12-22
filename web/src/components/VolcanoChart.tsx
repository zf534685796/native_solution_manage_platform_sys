import { useECharts } from './useECharts';
import type { ScenarioItem } from '../types';

// 火山图：场景按出现次数降序，中心为最高峰，向两侧对称排布，形成火山轮廓。
export function VolcanoChart({ items }: { items: ScenarioItem[] }) {
  if (!items || items.length === 0) {
    return <div className="empty-state"><h3>暂无 Agent 场景数据</h3><p>等待 Agent 自动录入助手同步数据…</p></div>;
  }

  // 降序
  const sorted = [...items].sort((a, b) => b.count - a.count);
  // 对称排布：index 0 放中心，之后左右交替
  const arranged: (ScenarioItem | null)[] = [];
  const positions: number[] = [];
  sorted.forEach((it, i) => {
    if (i === 0) {
      arranged[0] = it;
      positions[0] = 0;
    } else {
      const side = i % 2 === 1 ? -1 : 1;
      const step = Math.ceil(i / 2);
      const pos = side * step;
      const idx = pos < 0 ? -pos * 2 - 1 : pos * 2 - 2; // 映射到数组下标（中心0在第0位）
      // 简化：直接按 中心→左→右→左… 排到一维数组
      arranged.push(it);
      positions.push(arranged.length - 1);
    }
  });
  void positions;

  // 构造对称的 x 轴顺序：最高在中心，向右递减一半，向左递减另一半
  const half = Math.ceil(sorted.length / 2);
  const right = sorted.slice(0, half);
  const left = sorted.slice(half).reverse();
  const order = [...left, ...right];
  const xData = order.map((i) => i.name);
  const yData = order.map((i) => i.count);
  const maxCount = Math.max(...yData);

  const option = {
    grid: { left: 56, right: 30, top: 40, bottom: 130 },
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => {
        const it = order[p.dataIndex];
        const custs = it.customers.slice(0, 6).join('、');
        return `<b>${it.name}</b><br/>出现次数：${it.count}<br/>涉及客户：${custs}${it.customers.length > 6 ? '…' : ''}`;
      },
    },
    xAxis: {
      type: 'category',
      data: xData,
      axisLabel: { rotate: 52, fontSize: 10, color: '#475569', interval: 0 },
      axisLine: { lineStyle: { color: '#cbd5e1' } },
      axisTick: { alignWithLabel: true },
    },
    yAxis: {
      type: 'value',
      name: '出现次数',
      nameTextStyle: { color: '#94a3b8', fontSize: 11 },
      minInterval: 1,
      splitLine: { lineStyle: { color: '#f1f5f9' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
    },
    series: [
      {
        type: 'bar',
        barWidth: '62%',
        data: yData.map((v, i) => {
          // 颜色：中心高（红橙），两侧渐变蓝
          const dist = Math.abs(i - (order.length - 1) / 2);
          const ratio = order.length > 1 ? dist / ((order.length - 1) / 2) : 0;
          const r = Math.round(234 - ratio * 100);
          const g = Math.round(88 + ratio * 80);
          const b = Math.round(12 + ratio * 130);
          return {
            value: v,
            itemStyle: {
              color: `rgb(${r},${g},${b})`,
              borderRadius: [4, 4, 0, 0],
            },
          };
        }),
        label: { show: true, position: 'top', color: '#475569', fontSize: 11, formatter: '{c}' },
        markLine: {
          silent: true,
          symbol: 'none',
          data: [{ yAxis: maxCount, lineStyle: { color: '#dc2626', type: 'dashed', width: 1 }, label: { show: false } }],
        },
      },
    ],
  };

  const ref = useECharts(option, [items]);
  return <div ref={ref} style={{ height: 420 }} className="chart-box" />;
}
