import { Empty, Skeleton, Tooltip } from 'antd'
import { useMemo } from 'react'
import type { AgentVolcanoItem } from '../../shared/dashboard-types'

/** 按 scenarioLayer 分配稳定颜色（Modern SaaS 主色 + 状态色系）。 */
const LAYER_COLORS: string[] = [
  '#1677ff',
  '#52c41a',
  '#fa8c16',
  '#722ed1',
  '#13c2c2',
  '#eb2f96',
]

function colorForLayer(layer: string, layerIndex: Map<string, number>): string {
  const idx = layerIndex.get(layer)
  if (idx === undefined) return '#8c8c8c'
  return LAYER_COLORS[idx % LAYER_COLORS.length]
}

/** 计算坐标轴“nice”上限，保证有绘制空间。 */
function niceCeil(value: number): number {
  if (value <= 0) return 1
  const pow = Math.pow(10, Math.floor(Math.log10(value)))
  const ratio = value / pow
  let nice: number
  if (ratio <= 1) nice = 1
  else if (ratio <= 2) nice = 2
  else if (ratio <= 5) nice = 5
  else nice = 10
  return nice * pow
}

interface AgentVolcanoTabProps {
  data: AgentVolcanoItem[] | undefined
  loading: boolean
}

/**
 * 「重点Agent场景应用火山图」：项目内响应式 SVG 自绘，不引入额外图表库。
 * 横轴 coveredOrgCount、纵轴 applicationCount，按 scenarioLayer 着色并给图例。
 * 无数据时显示 Empty。
 */
export function AgentVolcanoTab({ data, loading }: AgentVolcanoTabProps) {
  if (loading && !data) {
    return <Skeleton active paragraph={{ rows: 6 }} />
  }
  if (!data || data.length === 0) {
    return <Empty description="暂无重点Agent场景应用数据" />
  }
  return <VolcanoChart items={data} />
}

interface VolcanoChartProps {
  items: AgentVolcanoItem[]
}

function VolcanoChart({ items }: VolcanoChartProps) {
  const model = useMemo(() => {
    const layerIndex = new Map<string, number>()
    items.forEach((item) => {
      if (!layerIndex.has(item.scenarioLayer)) {
        layerIndex.set(item.scenarioLayer, layerIndex.size)
      }
    })

    const maxX = Math.max(1, ...items.map((d) => d.coveredOrgCount))
    const maxY = Math.max(1, ...items.map((d) => d.applicationCount))
    const xCeil = niceCeil(maxX)
    const yCeil = niceCeil(maxY)

    // 绘图区域常量（viewBox 坐标，响应式缩放由 CSS width:100% 控制）。
    const width = 880
    const height = 460
    const padding = { top: 24, right: 24, bottom: 56, left: 64 }
    const plotW = width - padding.left - padding.right
    const plotH = height - padding.top - padding.bottom

    const xScale = (v: number) => padding.left + (v / xCeil) * plotW
    const yScale = (v: number) => padding.top + plotH - (v / yCeil) * plotH

    // 坐标轴刻度（4 等分）。
    const ticks = Array.from({ length: 5 }, (_, i) => i)
    const xTicks = ticks.map((i) => Math.round((xCeil * i) / 4))
    const yTicks = ticks.map((i) => Math.round((yCeil * i) / 4))

    const points = items.map((item) => ({
      id: item.id,
      scenarioName: item.scenarioName,
      scenarioLayer: item.scenarioLayer,
      applicationCount: item.applicationCount,
      coveredOrgCount: item.coveredOrgCount,
      cx: xScale(item.coveredOrgCount),
      cy: yScale(item.applicationCount),
      fill: colorForLayer(item.scenarioLayer, layerIndex),
    }))

    const layers = Array.from(layerIndex.entries()).map(([layer, idx]) => ({
      layer,
      color: LAYER_COLORS[idx % LAYER_COLORS.length],
    }))

    return {
      width,
      height,
      padding,
      plotW,
      plotH,
      xScale,
      yScale,
      xTicks,
      yTicks,
      points,
      layers,
    }
  }, [items])

  return (
    <div className="ko-volcano">
      {/* 图例 */}
      <div className="ko-volcano-legend">
        {model.layers.map((entry) => (
          <span key={entry.layer} className="ko-volcano-legend-item">
            <span className="ko-volcano-legend-dot" style={{ background: entry.color }} />
            {entry.layer}
          </span>
        ))}
      </div>
      <svg
        className="ko-volcano-svg"
        viewBox={`0 0 ${model.width} ${model.height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="重点Agent场景应用火山图"
      >
        {/* 网格线 + Y 轴刻度 */}
        {model.yTicks.map((tick) => {
          const y = model.yScale(tick)
          return (
            <g key={`y-${tick}`}>
              <line
                x1={model.padding.left}
                y1={y}
                x2={model.width - model.padding.right}
                y2={y}
                stroke="#f0f0f0"
                strokeWidth={1}
              />
              <text
                x={model.padding.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize={12}
                fill="#8c8c8c"
              >
                {tick}
              </text>
            </g>
          )
        })}
        {/* X 轴刻度 */}
        {model.xTicks.map((tick) => {
          const x = model.xScale(tick)
          return (
            <text
              key={`x-${tick}`}
              x={x}
              y={model.height - model.padding.bottom + 20}
              textAnchor="middle"
              fontSize={12}
              fill="#8c8c8c"
            >
              {tick}
            </text>
          )
        })}
        {/* 坐标轴 */}
        <line
          x1={model.padding.left}
          y1={model.padding.top}
          x2={model.padding.left}
          y2={model.height - model.padding.bottom}
          stroke="#d9d9d9"
          strokeWidth={1}
        />
        <line
          x1={model.padding.left}
          y1={model.height - model.padding.bottom}
          x2={model.width - model.padding.right}
          y2={model.height - model.padding.bottom}
          stroke="#d9d9d9"
          strokeWidth={1}
        />
        {/* 轴标题 */}
        <text
          x={model.padding.left + model.plotW / 2}
          y={model.height - 12}
          textAnchor="middle"
          fontSize={13}
          fill="#595959"
        >
          覆盖机构数
        </text>
        <text
          x={16}
          y={model.padding.top + model.plotH / 2}
          textAnchor="middle"
          fontSize={13}
          fill="#595959"
          transform={`rotate(-90 16 ${model.padding.top + model.plotH / 2})`}
        >
          应用次数
        </text>
        {/* 数据点 */}
        {model.points.map((pt) => (
          <Tooltip
            key={pt.id}
            title={`${pt.scenarioName}（${pt.scenarioLayer}）｜覆盖机构 ${pt.coveredOrgCount}｜应用 ${pt.applicationCount}`}
          >
            <circle
              cx={pt.cx}
              cy={pt.cy}
              r={7}
              fill={pt.fill}
              fillOpacity={0.55}
              stroke={pt.fill}
              strokeWidth={1.5}
            />
          </Tooltip>
        ))}
      </svg>
    </div>
  )
}
