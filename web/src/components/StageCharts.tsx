import { useECharts } from './useECharts';
import { sortStatuses, statusStyle } from '../theme';
import type { StageDistribution } from '../types';

export function StageScatter({ data }: { data: StageDistribution }) {
  const statuses = sortStatuses(data.statuses);
  const points = data.points.map((p) => {
    const xi = statuses.indexOf(p.status);
    return { ...p, xi: xi === -1 ? statuses.length : xi };
  });
  const maxStack = Math.max(1, ...statuses.map((s) => points.filter((p) => p.status === s).length));

  const option = {
    grid: { left: 60, right: 30, top: 30, bottom: 90 },
    tooltip: {
      trigger: 'item',
      formatter: (p: any) =>
        `<b>${p.data.customer}</b><br/>状态：${p.data.status}<br/>项目：${p.data.project || '—'}`,
    },
    xAxis: {
      type: 'category',
      data: statuses,
      axisLabel: { rotate: 38, fontSize: 11, color: '#475569', interval: 0 },
      axisLine: { lineStyle: { color: '#cbd5e1' } },
      axisTick: { alignWithLabel: true },
    },
    yAxis: {
      type: 'value',
      name: '项目（垂直堆叠）',
      nameTextStyle: { color: '#94a3b8', fontSize: 11 },
      min: 0,
      max: maxStack + 1,
      splitLine: { lineStyle: { color: '#f1f5f9' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
    },
    series: [
      {
        type: 'scatter',
        symbolSize: 22,
        data: points.map((p) => ({
          value: [p.xi, p.y],
          customer: p.customer,
          status: p.status,
          project: p.project,
        })),
        label: {
          show: true,
          formatter: (p: any) => p.data.customer.slice(0, 8),
          position: 'right',
          fontSize: 11,
          color: '#334155',
        },
        itemStyle: {
          color: (p: any) => statusStyle(p.data.status).color,
          borderColor: '#fff',
          borderWidth: 1.5,
          shadowBlur: 4,
          shadowColor: 'rgba(15,23,42,.15)',
        },
      },
    ],
  };

  const ref = useECharts(option, [data]);
  return <div ref={ref} style={{ height: 340 }} className="chart-box" />;
}

export function StageBar({ data }: { data: StageDistribution }) {
  const statuses = sortStatuses(data.statuses);
  const bars = statuses.map((s) => data.bars.find((b) => b.status === s) || { status: s, count: 0, index: 0 });

  const option = {
    grid: { left: 50, right: 30, top: 24, bottom: 90 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const p = params[0];
        const bar = bars[p.dataIndex];
        const items = data.points.filter((pt) => pt.status === bar.status);
        const list = items.map((i) => `· ${i.customer}`).join('<br/>');
        return `<b>${bar.status}</b>（${bar.count} 个）<br/>${list}`;
      },
    },
    xAxis: {
      type: 'category',
      data: statuses,
      axisLabel: { rotate: 38, fontSize: 11, color: '#475569', interval: 0 },
      axisLine: { lineStyle: { color: '#cbd5e1' } },
    },
    yAxis: {
      type: 'value',
      name: '项目数量',
      nameTextStyle: { color: '#94a3b8', fontSize: 11 },
      minInterval: 1,
      splitLine: { lineStyle: { color: '#f1f5f9' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
    },
    series: [
      {
        type: 'bar',
        barWidth: '55%',
        data: bars.map((b) => ({
          value: b.count,
          itemStyle: {
            color: statusStyle(b.status).bg,
            borderColor: statusStyle(b.status).color,
            borderWidth: 1,
          },
        })),
        label: { show: true, position: 'top', color: '#475569', fontSize: 11 },
      },
    ],
  };

  const ref = useECharts(option, [data]);
  return <div ref={ref} style={{ height: 300 }} className="chart-box" />;
}
