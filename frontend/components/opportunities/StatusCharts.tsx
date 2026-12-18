// Tab2 重点商机分阶段跟踪 — 左侧散点图 + 右侧柱状图
// 散点: x=status, 每点标注 customerName||projectName; 柱状: x=status, y=count

import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { Spin, Empty, Alert } from 'antd';
import type { StatusDistribution } from '../../types';

interface StatusChartsProps {
  data: StatusDistribution[] | null;
  loading: boolean;
  itemCount: number | null;
}

export function StatusCharts({ data, loading, itemCount }: StatusChartsProps) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载状态分布数据…</div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <Empty description="暂无状态分布数据" />
      </div>
    );
  }

  const statuses = data.map((d) => d.status);

  // 散点图数据：每个状态下多个项目垂直排列
  const scatterSeriesData: Array<[number, number, string]> = [];
  data.forEach((dist, statusIdx) => {
    dist.projects.forEach((proj, projIdx) => {
      const label = proj.customerName || proj.projectName;
      scatterSeriesData.push([statusIdx, projIdx, label]);
    });
  });

  const scatterOption: EChartsOption = {
    title: {
      text: '状态散点图',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        const [statusIdx, , label] = params.data as [number, number, string];
        const status = statuses[statusIdx] ?? '未知';
        return `${label}<br/>状态：${status}`;
      },
    },
    grid: { left: 60, right: 30, top: 50, bottom: 80 },
    xAxis: {
      type: 'category',
      data: statuses,
      name: '状态',
      axisLabel: { rotate: 30, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '项目序号',
      min: 0,
      splitArea: { show: true },
    },
    series: [
      {
        type: 'scatter',
        data: scatterSeriesData,
        symbolSize: 12,
        label: {
          show: true,
          formatter: (params: any) => (params.data as [number, number, string])[2],
          position: 'right',
          fontSize: 11,
          overflow: 'truncate',
          width: 120,
        },
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' },
        },
      },
    ],
  };

  const barOption: EChartsOption = {
    title: {
      text: '状态项目数柱状图',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    grid: { left: 60, right: 30, top: 50, bottom: 80 },
    xAxis: {
      type: 'category',
      data: statuses,
      name: '状态',
      axisLabel: { rotate: 30, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '项目数',
      minInterval: 1,
    },
    series: [
      {
        type: 'bar',
        data: data.map((d) => d.count),
        itemStyle: { color: '#5b8ff9' },
        label: {
          show: true,
          position: 'top',
          fontSize: 12,
        },
        barMaxWidth: 50,
      },
    ],
  };

  const totalProjects = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <div>
      {itemCount !== null && totalProjects !== itemCount && (
        <Alert
          type="info"
          message={`状态分布总项目数（${totalProjects}）与最新进展行数（${itemCount}）可能因批次差异暂不一致，请等待下次刷新。`}
          showIcon
          style={{ marginBottom: 12 }}
        />
      )}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 48%', minWidth: 400 }}>
          <ReactECharts option={scatterOption} style={{ height: 420 }} />
        </div>
        <div style={{ flex: '1 1 48%', minWidth: 400 }}>
          <ReactECharts option={barOption} style={{ height: 420 }} />
        </div>
      </div>
    </div>
  );
}
