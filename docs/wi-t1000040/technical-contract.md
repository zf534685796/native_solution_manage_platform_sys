# 技术契约 — 重点商机跟踪

> WorkItem: wi-t1000040 | 关联架构基线: `architecture-baseline.md`

## 1. API 契约

### 1.1 GET /api/opportunities

获取规则1筛选后的重点商机列表，含风险事项关联。

**请求：** 无参数

**响应：** `200 OK`

```json
{
  "items": [
    {
      "customerName": "客户A",
      "projectName": "项目X",
      "budgetRange": "100-200万",
      "salesContact": "张飞",
      "fdeContact": "李四",
      "hqFdeOwner": "王五",
      "status": "方案设计",
      "agentHighlights": "智能客服Agent,数据分析Agent",
      "riskContent": "预算审批延迟"
    }
  ]
}
```

| 字段 | 类型 | 可空 | 说明 |
|------|------|------|------|
| items | Array&lt;OpportunityItem&gt; | 否 | 商机列表，已按规则1筛选去重 |
| items[].customerName | string | 是 | 客户名称；集合B独有项目为空 |
| items[].projectName | string | 否 | 项目名称 |
| items[].budgetRange | string | 是 | 预算金额范围 |
| items[].salesContact | string | 是 | 机构销售对接人 |
| items[].fdeContact | string | 是 | 机构FDE对接人 |
| items[].hqFdeOwner | string | 是 | 总部FDE负责人 |
| items[].status | string | 是 | 当前状态 |
| items[].agentHighlights | string | 是 | 亮点/智能体 |
| items[].riskContent | string | 是 | 风险事项内容；未编辑时为空字符串 |

**错误响应：**

| 状态码 | code | 说明 |
|--------|------|------|
| 500 | `EXCEL_READ_FAILED` | Excel 文件读取失败 |
| 500 | `INTERNAL_ERROR` | 其他内部错误 |

### 1.2 PUT /api/opportunities/risk

保存风险事项内容（规则3）。

**请求体：**

```json
{
  "customerName": "客户A",
  "projectName": "项目X",
  "riskContent": "预算审批延迟，需跟进"
}
```

| 字段 | 类型 | 可空 | 校验 | 说明 |
|------|------|------|------|------|
| customerName | string | 否 | 非空 | 客户名称 |
| projectName | string | 否 | 非空 | 项目名称 |
| riskContent | string | 否 | 长度 0-200 | 风险事项内容，空字符串表示清空 |

**响应：** `200 OK`

```json
{
  "customerName": "客户A",
  "projectName": "项目X",
  "riskContent": "预算审批延迟，需跟进",
  "updatedAt": "2026-12-18T10:30:00.000Z"
}
```

| 字段 | 类型 | 可空 | 说明 |
|------|------|------|------|
| customerName | string | 否 | 客户名称 |
| projectName | string | 否 | 项目名称 |
| riskContent | string | 否 | 保存后的风险事项内容 |
| updatedAt | string | 否 | 保存时间（ISO 8601） |

**错误响应：**

| 状态码 | code | 说明 |
|--------|------|------|
| 400 | `RISK_CONTENT_TOO_LONG` | riskContent 超过 200 字符 |
| 400 | `MISSING_REQUIRED_FIELD` | customerName 或 projectName 为空 |
| 500 | `INTERNAL_ERROR` | 数据库写入失败 |

### 1.3 GET /api/opportunities/stats/status

获取状态分布统计数据（Tab 2 散点图 + 柱状图）。

**请求：** 无参数

**响应：** `200 OK`

```json
{
  "distributions": [
    {
      "status": "方案设计",
      "count": 5,
      "projects": [
        { "customerName": "客户A", "projectName": "项目X" },
        { "customerName": "客户B", "projectName": "项目Y" }
      ]
    }
  ]
}
```

| 字段 | 类型 | 可空 | 说明 |
|------|------|------|------|
| distributions | Array&lt;StatusDistribution&gt; | 否 | 状态分布列表 |
| distributions[].status | string | 否 | 状态维度值 |
| distributions[].count | number | 否 | 该状态下项目数量 |
| distributions[].projects | Array&lt;{customerName: string, projectName: string}&gt; | 否 | 该状态下的项目列表（散点图标注用） |

**错误响应：** 同 GET /api/opportunities

### 1.4 GET /api/opportunities/stats/agents

获取 Agent 场景统计数据（Tab 3 火山图，含相似名称合并）。

**请求：** 无参数

**响应：** `200 OK`

```json
{
  "agents": [
    { "agentName": "智能客服", "count": 8 },
    { "agentName": "数据分析", "count": 5 }
  ]
}
```

| 字段 | 类型 | 可空 | 说明 |
|------|------|------|------|
| agents | Array&lt;AgentStat&gt; | 否 | Agent 统计列表，已合并相似名称 |
| agents[].agentName | string | 否 | 合并后的展示名称 |
| agents[].count | number | 否 | 出现次数 |

**错误响应：** 同 GET /api/opportunities

## 2. ID 对照表

本应用无多实体 ID 类型差异。唯一业务标识为复合键 `customerName + projectName`，在所有层一致使用 string 类型。

| 标识 | 生成方 | 数据库类型 | API JSON 类型 | 前端类型 | 转换/校验位置 |
|------|--------|-----------|--------------|----------|-------------|
| risk_items.id | SQLite AUTOINCREMENT | INTEGER | 不暴露 | 不使用 | 后端内部使用 |
| customerName + projectName | Excel / 文件夹 | TEXT (UNIQUE) | string (JSON) | string | 后端去重时生成；前端原样回传 |

## 3. 后端模块接口

### 3.1 ExcelReader

```
ExcelReader.read(excelPath: string): Promise<ExcelRow[]>
```

| 参数 | 类型 | 说明 |
|------|------|------|
| excelPath | string | Excel 文件绝对路径 |
| 返回 | ExcelRow[] | 解析后的行数据数组 |

**ExcelRow 结构：**

| 属性 | 类型 | 说明 |
|------|------|------|
| customerName | string | 客户名称 |
| projectName | string | 项目名称 |
| budgetRange | string | 预算金额范围 |
| salesContact | string | 机构销售对接人 |
| fdeContact | string | 机构FDE对接人 |
| hqFdeOwner | string | 总部FDE负责人 |
| status | string | 状态 |
| agentHighlights | string | 亮点/智能体 |

**列映射：** 按 Excel 列标题精确匹配中文列名："客户名称""项目名称""预算金额范围""机构销售对接人""机构FDE对接人""总部FDE负责人""状态""亮点/智能体"。

### 3.2 FolderScanner

```
FolderScanner.scan(folderPath: string): Promise<FolderProject[]>
```

| 参数 | 类型 | 说明 |
|------|------|------|
| folderPath | string | 项目文件夹路径 |
| 返回 | FolderProject[] | 项目列表 |

**FolderProject 结构：**

| 属性 | 类型 | 说明 |
|------|------|------|
| projectName | string | 子文件夹名称，作为项目名称 |

### 3.3 WorkspaceMemberResolver

```
WorkspaceMemberResolver.resolve(): Promise<string[]>
```

| 参数 | 类型 | 说明 |
|------|------|------|
| 返回 | string[] | 成员名称列表（含动态获取的空间成员，不包含固定三人，固定三人由调用方附加） |

### 3.4 OpportunityService

```
OpportunityService.list(): Promise<OpportunityItem[]>
```

执行规则1（集合A ∪ 集合B，去重）+ 规则2（字段映射）+ 规则3（风险事项关联查询）。

```
OpportunityService.getStatsByStatus(): Promise<StatusDistribution[]>
```

返回状态分布统计数据。

```
OpportunityService.getStatsByAgents(): Promise<AgentStat[]>
```

返回 Agent 场景统计数据（含相似名称合并）。

### 3.5 RiskItemService

```
RiskItemService.get(customerName: string, projectName: string): Promise<string>
```

获取指定商机的风险事项内容。不存在时返回空字符串。

```
RiskItemService.upsert(customerName: string, projectName: string, riskContent: string): Promise<{riskContent: string, updatedAt: string}>
```

保存（插入或更新）风险事项。riskContent 长度校验在调用前完成。

**调用方向：** OpportunityService → RiskItemService → better-sqlite3

## 4. 前端数据流

| Tab | API 调用 | 数据处理 |
|-----|----------|----------|
| Tab 1 | `GET /api/opportunities` | 渲染表格；风险事项编辑后 `PUT /api/opportunities/risk` 保存 |
| Tab 2 | `GET /api/opportunities/stats/status` | 散点图：遍历 distributions，每个 status 位置放置 projects 个点；柱状图：以 status 为 X 轴，count 为 Y 轴 |
| Tab 3 | `GET /api/opportunities/stats/agents` | 火山图：以 agentName 为 X 轴，count 为 Y 轴 |

## 5. 错误处理约定

| 场景 | HTTP 状态 | 前端行为 |
|------|-----------|----------|
| Excel 文件不存在/无法读取 | 500 `EXCEL_READ_FAILED` | 显示"数据源文件读取失败，请检查文件路径"提示 |
| 项目文件夹不存在 | — (返回空列表) | 不影响数据展示，仅 Excel 来源数据展示 |
| 成员列表获取失败 | — (返回空列表) | 仅按固定三人筛选 |
| 风险事项内容超 200 字符 | 400 `RISK_CONTENT_TOO_LONG` | 输入框校验提示"风险事项不超过200个字符" |
| 数据库写入失败 | 500 `INTERNAL_ERROR` | 显示"保存失败，请重试"提示 |
