// 阶段状态颜色与排序
const STATUS_COLOR: Record<string, { bg: string; color: string; cls: string }> = {
  前期对接: { bg: '#f0f9ff', color: '#0369a1', cls: 'early' },
  需求沟通: { bg: '#ecfeff', color: '#0e7490', cls: 'early' },
  需求调研: { bg: '#f0fdf4', color: '#15803d', cls: 'status' },
  立项沟通: { bg: '#f0fdf4', color: '#166534', cls: 'status' },
  场景梳理与赋能: { bg: '#eef2ff', color: '#4338ca', cls: 'poc' },
  方案沟通: { bg: '#eef2ff', color: '#4338ca', cls: 'poc' },
  POC验证: { bg: '#eef2ff', color: '#4338ca', cls: 'poc' },
  招投标: { bg: '#fef2f2', color: '#b91c1c', cls: 'bid' },
  意向洽谈中: { bg: '#fffbeb', color: '#b45309', cls: 'proc' },
  准备入场: { bg: '#fffbeb', color: '#b45309', cls: 'proc' },
  待签约: { bg: '#fef2f2', color: '#b91c1c', cls: 'bid' },
  已签约: { bg: '#f0fdf4', color: '#15803d', cls: 'status' },
  交付中: { bg: '#f0fdf4', color: '#15803d', cls: 'status' },
  已上线: { bg: '#f0fdf4', color: '#15803d', cls: 'status' },
  待补充: { bg: '#f1f5f9', color: '#64748b', cls: 'muted' },
};

export function statusStyle(status: string) {
  return STATUS_COLOR[status] || { bg: '#f1f5f9', color: '#475569', cls: 'muted' };
}

// 阶段排序（散点图横轴顺序）
export const STATUS_ORDER = [
  '前期对接', '需求沟通', '需求调研', '立项沟通', '场景梳理与赋能',
  '方案沟通', 'POC验证', '招投标', '意向洽谈中', '准备入场',
  '待签约', '已签约', '交付中', '已上线', '待补充',
];

export function sortStatuses(statuses: string[]): string[] {
  return [...new Set(statuses)].sort((a, b) => {
    const ia = STATUS_ORDER.indexOf(a);
    const ib = STATUS_ORDER.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
}

export function shortCustomer(name: string): string {
  return String(name || '')
    .replace(/股份有限公司|有限责任公司|有限公司|集团股份有限公司|集团/g, '')
    .slice(0, 10);
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function timeAgo(iso?: string | null): string {
  if (!iso) return '尚未同步';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return `${sec}秒前`;
  if (sec < 3600) return `${Math.floor(sec / 60)}分钟前`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}小时前`;
  return `${Math.floor(sec / 86400)}天前`;
}
