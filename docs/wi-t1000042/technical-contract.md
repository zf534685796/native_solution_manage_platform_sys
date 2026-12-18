# 技术契约

> 关联架构基线：`docs/wi-t1000042/architecture-baseline.md`
> 本文件定义前后端 API 字段级细节，是接口字段的唯一来源。

## 1. 接口定义

### 1.1 GET /api/weekly-report

获取当前周报数据。服务端从内存缓存返回，不直接触发数据源读取。

**请求**

- 方法：`GET`
- 路径：`/api/weekly-report`
- 查询参数：无
- 请求体：无

**响应**

- 状态码：`200 OK`（无论数据是否为最新，均返回缓存内容）

```typescript
interface WeeklyReportResponse {
  weekRange: {
    start: string;   // 周一日期，格式 YYYY-MM-DD，非空
    end: string;     // 周日日期，格式 YYYY-MM-DD，非空
  };
  items: WeeklyReportItem[];  // 按目录序号升序排列，非空数组（可能含空项）
  lastUpdated: string;        // ISO 8601 时间戳，如 "2026-12-18T10:00:00.000Z"，非空
  dataStale: boolean;         // true=数据源不可用，展示的是最近一次成功数据
}

interface WeeklyReportItem {
  seq: number;              // 行号 1…N，非空
  projectName: string;      // 项目名称，非空
  organization: string;     // 机构，未匹配时 "未匹配"，非空
  includesLingeeAI: string; // "是" 或 "否"，非空
  salesPerson: string;      // 销售人员，未匹配时 "未匹配"，非空
  fdeConsultants: string;   // 灵基FDE对接顾问，无人员时 "未配置"，非空
  weeklyProgress: string;   // 本周进展要点，无进展时 "本周未提交进展"，非空
  riskFocus: string;        // 风险关注点，无风险时 "未提及"，非空
  nextWeekPlan: string;     // 下周推进计划，无计划时 "下周暂无明确计划"，非空
}
```

**错误场景**

| 场景 | 状态码 | 响应体 | 说明 |
| --- | --- | --- | --- |
| 服务端内部错误 | `500` | `{ "error": "INTERNAL_ERROR", "message": "<描述>" }` | 不暴露堆栈信息 |

**示例响应**

```json
{
  "weekRange": { "start": "2026-12-14", "end": "2026-12-20" },
  "items": [
    {
      "seq": 1,
      "projectName": "通威灵基AI项目",
      "organization": "成都",
      "includesLingeeAI": "是",
      "salesPerson": "侯果",
      "fdeConsultants": "徐丹、李志强",
      "weeklyProgress": "1、完成成分机构首轮灵基FDE培训，总部+成分约25人参与，创建SKILL与Agent约40项。\n2、通过在线FAQ收集和反馈培训问题与需求。",
      "riskFocus": "未提及",
      "nextWeekPlan": "1、与通威事业部项目经理确定优先级最高的灵基应用场景需求与方案。\n2、持续根据在线FAQ反馈落实培训要求。（李志强）\n3、与成分机构灵基FDE负责人徐丹沟通，梳理高潜力FDE客户/项目清单。"
    }
  ],
  "lastUpdated": "2026-12-18T10:00:00.000Z",
  "dataStale": false
}
```

### 1.2 POST /api/test/refresh

测试专用：立即触发一次数据源重读与缓存更新。仅用于测试环境，不影响正常运行逻辑。

**请求**

- 方法：`POST`
- 路径：`/api/test/refresh`
- 请求体：无

**响应**

- 状态码：`200 OK`

```typescript
interface RefreshResponse {
  success: boolean;     // 刷新是否成功
  lastUpdated: string;  // ISO 8601 时间戳
  dataStale: boolean;   // 刷新后数据源状态
}
```

**错误场景**

| 场景 | 状态码 | 响应体 | 说明 |
| --- | --- | --- | --- |
| 数据源读取失败 | `200` | `{ "success": false, "lastUpdated": "<上次时间>", "dataStale": true }` | 读取失败不报错，返回降级状态 |
| 服务端内部错误 | `500` | `{ "error": "INTERNAL_ERROR", "message": "<描述>" }` | — |

## 2. 实体 ID 对照表

本应用无跨系统实体 ID。行号 `seq` 为前端展示用序号，由后端按目录序号升序生成（1…N），非持久化标识，无数据库主键。

## 3. 前端轮询策略

| 参数 | 值 | 说明 |
| --- | --- | --- |
| 轮询端点 | `GET /api/weekly-report` | — |
| 轮询间隔 | 5 分钟（300000 ms） | 服务端 30 分钟刷新缓存，前端 5 分钟轮询确保用户及时获取更新 |
| 轮询触发 | 页面加载时首次请求 + `setInterval` | 页面关闭时停止轮询 |
| 降级处理 | 响应 `dataStale: true` 时显示提示横幅，不停止轮询 | 数据源恢复后自动获取最新数据 |

## 4. 环境变量

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 后端 HTTP 服务端口 |
| `DATA_SOURCE_DIR` | `D:\【04】2027年管理例行事项\2026年12月重点跟进项目` | 数据源根目录绝对路径 |
| `REFRESH_INTERVAL_MS` | `1800000` | 数据刷新周期（毫秒），30 分钟 |

## 5. 字段映射责任

| 输出字段 | 数据来源 | 转换责任方 | 规则摘要 |
| --- | --- | --- | --- |
| `seq` | 后端生成 | 报告聚合器 | 按目录名三位序号升序生成行号 |
| `projectName` | 目录名 | 项目目录扫描器 | 去 `有进展--`/`无进展--`+序号+`【】`阶段描述 |
| `organization` | 名单表「机构」列 | 客户名单解析器 + 项目-客户匹配器 | 合并单元格继承，匹配不到→「未匹配」 |
| `includesLingeeAI` | 进展说明 + 名单表 | AI 判定器 | 四级判定，输出「是」/「否」 |
| `salesPerson` | 名单表「销售」列 | 项目-客户匹配器 | 匹配不到→「未匹配」 |
| `fdeConsultants` | 名单表「机构FDE」「本部FDE」列 | 项目-客户匹配器 | 合并两列，「、」分隔，无人员→「未配置」 |
| `weeklyProgress` | 进展说明「本周」块 | 进展文本解析器 | 提炼 1–3 点 ≤100 字，无→「本周未提交进展」 |
| `riskFocus` | 进展说明「本周」「下周」块 | 进展文本解析器 | 风险关键词匹配，无→「未提及」 |
| `nextWeekPlan` | 进展说明「下周」块 | 进展文本解析器 | 逐条呈现，无→「下周暂无明确计划」 |
| `weekRange.start` | 系统当前日期 | 报告聚合器 | 当前周一 `YYYY-MM-DD` |
| `weekRange.end` | 系统当前日期 | 报告聚合器 | 当前周日 `YYYY-MM-DD` |
| `lastUpdated` | 系统时间 | 缓存与刷新调度器 | 最近一次成功更新时间 ISO 8601 |
| `dataStale` | 数据源读取结果 | 缓存与刷新调度器 | 上次读取失败→`true` |
