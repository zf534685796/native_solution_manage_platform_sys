// Tab3 重点Agent场景应用火山图 — 横轴 agentName，纵轴 count
// 契约 §5: 横轴为合并后的智能体名称、纵轴为出现次数

import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { Spin, Empty } from 'antd';
import type { AgentStat } from '../../types';

interface AgentVolcanoProps {
  data: AgentStat[] | null;
  loading: boolean;
}

export function AgentVolcano({ data, loading }: AgentVolcanoProps) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载 Agent 场景统计数据…</div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <Empty description="暂无 Agent 场景应用数据" />
      </div>
    );
  }

  // 后端已排序：count 降序，相同次数按名称升序
  const names = data.map((d) => d.agentName);
  const counts = data.map((d) => d.count);

  const option: EChartsOption = {
    title: {
      text: 'Agent 场景应用火山图',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const idx = params?.[0]?.dataIndex ?? 0;
        return `${names[idx]}：${counts[idx]} 次`;
      },
    },
    grid: {
      left: 60,
      right: 30,
      top: 50,
      bottom: 100,
    },
    xAxis: {
      type: 'category',
      data: names,
      name: '智能体名称',
      axisLabel: {
        rotate: 45,
        fontSize: 11,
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
        type: 'bar',
        data: counts,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#ff7875' },
              { offset: 1, color: '#ffd8bf' },
            ],
          },
        },
        label: {
          show: true,
          position: 'top',
          fontSize: 12,
        },
        barMaxWidth: 60,
      },
    ],
  };

  return (
    <div>
      <ReactECharts option={option} style={{ height: 480 }} />
    </div>
  );
}
