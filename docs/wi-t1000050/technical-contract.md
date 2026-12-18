# 技术契约

> WorkItem: wi-t1000050 | 关联架构基线：`docs/wi-t1000050/architecture-baseline.md`
> 本文件是接口字段、列映射与刷新语义的唯一字段级来源，实施与验证阶段以本文件为准。

## 1. API 契约

所有接口由同一 Hono 服务端提供，基础路径 `/api`，默认端口 3999。错误响应统一形状：

```json
{ "code": "ERROR_CODE", "message": "可直接展示的中文说明" }
```

### 1.1 GET /api/opportunities

商机列表（规则 1 筛选 + 机构 + 风险事项）。无请求参数。

**响应 200：**

```json
{
  "items": [
    {
      "customerName": "大参林医药集团股份有限公司",
      "projectName": "大参林医药集团股份有限公司",
      "orgName": "广州",
      "budgetRange": "30-100",
      "salesContact": "张小龙",
      "fdeContact": "麦嘉良/韦永康",
      "hqFdeOwner": "莫建华",
      "status": "交付中",
      "agentHighlights": "日常询价智能体、商城采购智能体、采购客服智能体",
      "riskContent": ""
    }
  ],
  "batchId": "20261218T103000Z-1",
  "refreshedAt": "2026-12-18T10:30:00.000Z",
  "refreshIntervalMs": 300000,
  "stale": false
}
```

| 字段 | 类型 | 可空 | 说明 |
| --- | --- | --- | --- |
| `items` | `OpportunityItem[]` | 否 | 规则 1 筛选并去重后的商机列表 |
| `items[].customerName` | string | 是 | 客户名称；集合 B 独有项目为空字符串 |
| `items[].projectName` | string | 否 | 项目名称（无项目名称列时取客户名称） |
| `items[].orgName` | string \| null | 是 | 所属机构名称；Excel「机构」为空时为 `null` |
| `items[].budgetRange` | string | 是 | 预算/合同金额范围 |
| `items[].salesContact` | string | 是 | 机构销售对接人 |
| `items[].fdeContact` | string | 是 | 机构FDE对接人 |
| `items[].hqFdeOwner` | string | 是 | 总部FDE负责人 |
| `items[].status` | string | 是 | 当前状态 |
| `items[].agentHighlights` | string | 是 | 亮点/智能体原文 |
| `items[].riskContent` | string | 否 | 风险事项；无记录为空字符串 |
| `batchId` | string | 否 | 当前商机批次标识；同一批次内三个接口一致 |
| `refreshedAt` | string | 否 | 批次刷新时间（ISO 8601） |
| `refreshIntervalMs` | number | 否 | 固定 `300000` |
| `stale` | boolean | 否 | `true` 表示最近一次刷新失败，返回的是旧批次 |

**错误：**

| 状态码 | code | 说明 |
| --- | --- | --- |
| 500 | `EXCEL_READ_FAILED` | Excel 不存在或解析失败；`message` 含路径与原因 |
| 500 | `INTERNAL_ERROR` | 其它内部错误 |

### 1.2 PUT /api/opportunities/risk

保存风险事项。请求体：

| 字段 | 类型 | 必填 | 校验 |
| --- | --- | --- | --- |
| `customerName` | string | 是 | 非空（CSV 独有项目允许空字符串，此时以 `projectName` 唯一识别） |
| `projectName` | string | 是 | 非空 |
| `riskContent` | string | 是 | 长度 0—200；空字符串表示清空 |

**响应 200：**

```json
{
  "customerName": "大参林医药集团股份有限公司",
  "projectName": "大参林医药集团股份有限公司",
  "riskContent": "预算审批延迟，需跟进",
  "updatedAt": "2026-12-18T10:35:00.000Z"
}
```

**错误：**

| 状态码 | code | 说明 |
| --- | --- | --- |
| 400 | `RISK_CONTENT_TOO_LONG` | 超过 200 字符 |
| 400 | `MISSING_REQUIRED_FIELD` | `projectName` 为空 |
| 500 | `INTERNAL_ERROR` | 数据库写入失败 |

保存后下一次 `GET /api/opportunities` 立即可读回，不等待批次刷新。

### 1.3 GET /api/opportunities/stats/status

状态分布（Tab2 散点图 + 柱状图）。无请求参数。

**响应 200：**

```json
{
  "distributions": [
    {
      "status": "交付中",
      "count": 5,
      "projects": [
        { "customerName": "大参林医药集团股份有限公司", "projectName": "大参林医药集团股份有限公司" }
      ]
    }
  ],
  "batchId": "20261218T103000Z-1",
  "refreshedAt": "2026-12-18T10:30:00.000Z",
  "refreshIntervalMs": 300000,
  "stale": false
}
```

| 字段 | 类型 | 可空 | 说明 |
| --- | --- | --- | --- |
| `distributions[].status` | string | 否 | 状态值；空值统一为「未标注状态」 |
| `distributions[].count` | number | 否 | 该状态项目数 |
| `distributions[].projects` | `{customerName, projectName}[]` | 否 | 该状态下的项目（散点逐点标注用） |

错误同 §1.1。

### 1.4 GET /api/opportunities/stats/agents

Agent 场景统计（Tab3 火山图）。无请求参数。

**响应 200：**

```json
{
  "agents": [
    { "agentName": "日常询价", "count": 8 },
    { "agentName": "商城采购", "count": 5 }
  ],
  "batchId": "20261218T103000Z-1",
  "refreshedAt": "2026-12-18T10:30:00.000Z",
  "refreshIntervalMs": 300000,
  "stale": false
}
```

| 字段 | 类型 | 可空 | 说明 |
| --- | --- | --- | --- |
| `agents[].agentName` | string | 否 | 合并后的展示名称 |
| `agents[].count` | number | 否 | 出现次数（按商机计） |

排序：`count` 降序，相同次数按名称升序。错误同 §1.1。

### 1.5 GET /api/weekly-report

团队周报（菜单 2）。返回内存缓存，不直接触发数据源读取。

**响应 200：**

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
      "weeklyProgress": "1、完成成分机构首轮灵基FDE培训…",
      "riskFocus": "未提及",
      "nextWeekPlan": "1、与通威事业部项目经理确定优先级…"
    }
  ],
  "lastUpdated": "2026-12-18T10:00:00.000Z",
  "dataStale": false
}
```

字段约束沿用任务 4 契约：`seq` 从 1 递增；`organization`/`salesPerson` 未匹配为「未匹配」；`fdeConsultants` 无人员为「未配置」；`weeklyProgress` 无进展为「本周未提交进展」；`riskFocus` 无风险为「未提及」；`nextWeekPlan` 无计划为「下周暂无明确计划」。

**错误：** 500 `INTERNAL_ERROR`（不暴露堆栈）。数据源不可用时不报错，返回 `200` + `dataStale: true` + 上次成功数据。

### 1.6 GET /api/health

**响应 200：**

```json
{ "status": "ok", "uptimeMs": 12345, "port": 3999 }
```

健康检查不依赖 Excel 与周报数据源可用性，用于验证服务进程与端口。

### 1.7 门户接口（菜单 3）

门户接口全部为只读，字段与任务 1 保持一致，路径统一挂在 `/api`。列表接口支持 `limit`（默认 20，最大 100）；详情未命中返回 `404 NOT_FOUND`。

| 接口 | 方法 | 参数 | 响应 |
| --- | --- | --- | --- |
| `/api/announcements` | GET | `limit?` | `{ items: Announcement[] }`，按 `created_at` 倒序 |
| `/api/announcements/:id` | GET | — | `Announcement` |
| `/api/documents` | GET | `limit?` | `{ items: Document[] }`，按 `created_at` 倒序 |
| `/api/documents/:id` | GET | — | `Document` |
| `/api/kb/categories` | GET | — | `{ items: KbCategory[] }` |
| `/api/kb/entries` | GET | `category_id?`、`limit?` | `{ items: KbEntry[] }`，按 `created_at` 倒序 |
| `/api/kb/entries/:id` | GET | — | `KbEntry` |
| `/api/dashboard/stats` | GET | — | `{ summary, metrics }` |

```typescript
interface Announcement {
  id: string;          // UUID
  title: string;       // 非空
  content: string;     // 纯文本或 Markdown
  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601
}

interface Document {
  id: string;
  title: string;
  content: string;     // Markdown
  created_at: string;
  updated_at: string;
}

interface KbCategory {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

interface KbEntry {
  id: string;
  category_id: string; // 关联 KbCategory.id
  title: string;
  content: string;     // Markdown
  created_at: string;
  updated_at: string;
}

interface DashboardStats {
  summary: {
    announcement_count: number;
    document_count: number;
    kb_entry_count: number;
    kb_category_count: number;
  };
  metrics: Array<{
    id: string;
    metric_key: string;
    metric_value: string;
    metric_label: string;
    updated_at: string;
  }>;
}
```

**错误：** `500 INTERNAL_ERROR`（JSON 集合读取失败；单文件缺失时降级为空集合，不返回 500）；`404 NOT_FOUND`（详情不存在）；`400 INVALID_PARAMETER`（`limit` 或 `category_id` 非法）。

门户数据文件：`PORTAL_DATA_DIR`（默认 `data/portal`）下的 `announcements.json`、`documents.json`、`kb_categories.json`、`kb_entries.json`、`dashboard_metrics.json`，启动时加载到内存，只读。

### 1.8 测试控制接口（仅测试环境）

仅当 `ENABLE_TEST_CONTROLS=1` 时注册；未启用时这些路径返回 `404 NOT_FOUND`，正常运行逻辑不变。

| 接口 | 方法 | 说明 | 响应 |
| --- | --- | --- | --- |
| `/api/test/opportunity-refresh` | POST | 立即触发一次商机批次刷新，返回新批次 | `{ batchId, refreshedAt }` |
| `/api/test/refresh` | POST | 立即刷新周报缓存（沿用任务 4） | `{ success, lastUpdated, dataStale }` |

用途：验证脚本据此产生确定的新批次，避免等待真实 5 分钟/30 分钟周期。

## 2. ID 与键对照

| 标识 | 生成方 | 存储 | API | 前端 | 说明 |
| --- | --- | --- | --- | --- | --- |
| 商机唯一键 `customerName + projectName` | 后端合并去重 | 内存（批次快照） | 两个 string 字段 | 原样回传 | 风险事项保存的关联键 |
| `risk_items.id` | SQLite AUTOINCREMENT | INTEGER | 不暴露 | 不使用 | 内部主键 |
| `batchId` | 商机快照服务 | 内存 | string | 仅展示与一致性校验 | 格式 `YYYYMMDDThhmmssZ-<序号>` |
| 周报 `seq` | 后端 | 不持久化 | number | 行号 | 按目录序号升序 |
| 门户 `id` | 数据文件（UUID） | JSON 文件 | string | 详情请求路径 | 公告、文档、分类、条目、指标统一使用 |
| `category_id` | 数据文件 | JSON 文件 | string | `GET /api/kb/entries?category_id=` | 关联知识库分类 |

## 3. 刷新与轮询语义

| 项 | 值 | 落点 |
| --- | --- | --- |
| 商机服务端批次周期 | 300000 ms（5 分钟） | `OpportunitySnapshot` |
| 商机前端轮询 | 300000 ms（5 分钟）；切到 Tab 时立即请求 | `useOpportunityPolling` |
| 商机批次一致性 | 三个接口共用同一批次；同一响应含相同 `batchId` | 快照服务单实例 |
| 刷新失败 | 保留旧批次，`stale: true`，HTTP 200 | 快照服务 |
| 首次请求无批次 | 同步刷新，最长等待 30 秒 | 快照服务 |
| 周报服务端刷新 | 1800000 ms（30 分钟） | `weekly-report/cache.ts` |
| 周报前端轮询 | 300000 ms（5 分钟） | `useWeeklyReport` |

前端轮询规则：挂载立即请求一次；请求完成后按固定间隔重新计时（避免请求堆积）；卸载清除计时器；失败保留旧数据并在顶部提示。

## 4. 后端模块接口

### 4.1 ExcelReader

```
read(excelPath: string): Promise<ExcelRow[]>
```

列别名表（**精确匹配优先；前缀匹配仅用于明确需要容错的列；「机构」只做精确匹配**）：

| 字段 | 别名（按优先级） |
| --- | --- |
| `customerName` | 客户名称 |
| `projectName` | 项目名称 |
| `orgName` | 机构（仅精确） |
| `budgetRange` | 灵基合同金额、灵基产品金额、预算金额范围 |
| `salesContact` | 销售、机构销售对接人 |
| `fdeContact` | 机构FDE、机构FDE对接人 |
| `hqFdeOwner` | 本部FDE、总部FDE负责人、组织负责 |
| `status` | 状态、当前状态 |
| `agentHighlights` | 亮点/智能体、亮点 |

表头归一化：去除全部空白（含全角空格与换行）；单元格取 `cell.text`，兼容富文本与公式结果。

### 4.2 FolderScanner

```
scan(folderPath: string): Promise<FolderProject[]>
```

读取第一层子目录名作为项目名称；目录不存在返回空数组，不抛错。

### 4.3 WorkspaceMemberResolver

```
resolve(): Promise<string[]>
```

- `local`：读取 `WORKSPACE_MEMBER_CONFIG` 指向的 JSON（支持 `{ members: string[] }` 或字符串数组）。
- `api`：预留，当前返回空列表。
- 失败降级为空列表；固定三人「张飞、李志强、齐欢欢」由调用方附加。

### 4.4 OpportunitySnapshot

```
getSnapshot(): Promise<OpportunitySnapshot>   // 命中未过期批次直接返回；过期则刷新
invalidate(): void                             // 测试用，强制下次请求刷新
```

刷新流程：读 Excel → 扫描文件夹 → 规则 1 合并去重 → 映射字段（含 `orgName`）→ 计算状态分布与 Agent 统计 → 生成新 `batchId` 与 `refreshedAt` → 原子替换。进程内互斥，不并发读文件。

### 4.5 StatsService

```
statusDistribution(items): StatusDistribution[]
agentStats(items): AgentStat[]
```

Agent 名称合并：去首尾空白 → 统一大小写 → 去除「智能体 / Agent / 助手 / 场景」等后缀 → 精确匹配合并；合并后展示名取首次出现的原始名（去后缀形式）。同一商机内重复出现同一名称只计一次。

### 4.6 PortalStore

```
load(): void                                  // 启动加载全部集合；单文件失败降级为空集合
list(collection, { limit? }): T[]             // 按 created_at 倒序 + limit
findById(collection, id): T | undefined       // 详情
listEntries(categoryId?): KbEntry[]           // 条目筛选
stats(): DashboardStats                       // 看板聚合
```

`collection` 取值为 `announcements`、`documents`、`kbCategories`、`kbEntries`、`dashboardMetrics`。集合来源文件与 §1.7 一致。

## 5. 前端展示映射

| 页面 | 数据来源 | 映射 |
| --- | --- | --- |
| Tab1 表格 | `GET /api/opportunities` | 列（顺序固定）：序号（行号）、客户名称、项目名称、预算金额范围、机构销售对接人、机构FDE对接人、总部FDE负责人、所属机构名称（`orgName ?? '-'`）、当前状态、风险事项（可编辑） |
| Tab1 风险保存 | `PUT /api/opportunities/risk` | 成功后更新本地行数据；失败 `message.error` 并保留编辑框内容 |
| Tab2 散点图 | `GET /api/opportunities/stats/status` | 横轴 `status`，纵轴项目序号，点标签 `customerName || projectName` |
| Tab2 柱状图 | 同上 | 横轴 `status`，纵轴 `count` |
| Tab3 火山图 | `GET /api/opportunities/stats/agents` | 横轴 `agentName`，纵轴 `count` |
| 菜单2 周报 | `GET /api/weekly-report` | 列沿用任务 4；顶部显示 `weekRange` 与 `lastUpdated`；`dataStale` 时显示提示 |
| 全局刷新提示 | 三个商机接口的 `refreshedAt` / `stale` | 内容区顶部显示「最近刷新：<时间>」；`stale` 时显示失败提示 |
| 菜单3 门户首页 | `GET /api/announcements?limit=3`、`GET /api/documents?limit=3`、`GET /api/dashboard/stats` | 平台名称 + 5 个入口 + 最新 3 条公告 + 最近 3 篇文档 + 指标卡片 |
| 菜单3 公告管理/详情 | `GET /api/announcements`、`/api/announcements/:id` | 表格列：标题、时间；点击行进入详情；详情显示标题、时间、正文 |
| 菜单3 文档管理/详情 | `GET /api/documents`、`/api/documents/:id` | 同上；正文用 `MarkdownView` 渲染 |
| 菜单3 知识库 | `GET /api/kb/categories`、`/api/kb/entries`、`/api/kb/entries/:id` | 左侧分类、右侧条目表格；点击条目进入详情 |
| 菜单3 数据看板 | `GET /api/dashboard/stats` | 4 个内容计数卡片 + 指标卡片网格；标注「门户配置指标」 |

占位符约定：所属机构名称缺值显示 `-`；其他字段缺值显示 `—`（沿用任务 2 既有占位符）。两者差异是有意的，分别对应任务 3 与任务 2 的既有验收口径。

## 6. 启动输出与退出码

| 场景 | 输出 | 退出码 |
| --- | --- | --- |
| 启动成功 | 平台名称、访问地址 `http://localhost:3999/`、访问方式、健康检查地址、商机与周报数据源路径 | 进程持续运行 |
| 端口被占用 | `端口 3999 已被占用，无法启动` + 原因 | 1 |
| Excel 不存在 | 启动成功 + 警告 `商机数据源不存在: <path>` | 进程持续运行 |
| 门户数据缺失 | 启动成功 + 警告 `门户数据缺失: <file>`，对应集合为空 | 进程持续运行 |
| 数据库初始化失败 | 失败原因 | 1 |
