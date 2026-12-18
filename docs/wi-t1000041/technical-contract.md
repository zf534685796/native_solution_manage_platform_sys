# 技术契约

本文件是接口、字段、ID 与前端映射的唯一字段级来源。架构与职责见 `architecture-baseline.md`。

## 1. 通用约定

- 传输：JSON，UTF-8；请求与响应 `Content-Type: application/json`。
- 时间：ISO 8601 带时区的 UTC 字符串（如 `2026-12-18T06:30:00.000Z`）。数据库以同格式存储，服务端不做本地时区换算。
- 排序：所有列表按快照 `ordinal` 升序返回，前端不再重排。
- 错误响应统一为：

```json
{ "error": { "code": "REFRESH_NOT_READY", "message": "数据尚未完成首次刷新" } }
```

  - `400 INVALID_REQUEST`：测试接口参数不合法。
  - `404 NOT_FOUND`：未知路由或测试入口未启用。
  - `503 REFRESH_NOT_READY`：当前没有任何可用批次（正常启动后不应出现）。
  - `500 INTERNAL_ERROR`：快照读取或刷新异常，不返回堆栈。
- 幂等性与只读性：`GET` 接口无副作用；`POST /api/_test/refresh` 为验收专用，允许重复调用，每次产生新批次。

## 2. 实体 ID 对照

| 实体 | 生成方 | 数据库主键 | 外键 | API JSON | 前端类型 | 校验/转换位置 |
| --- | --- | --- | --- | --- | --- | --- |
| `Organization` | 迁移种子写入固定 UUID v4 字面量 | `TEXT` | 被 `opportunities.org_id` 引用 | 不下发（仅以名称出现） | 不使用 | 刷新层解析 |
| `Opportunity` | 迁移种子 / 服务端 `crypto.randomUUID()` | `TEXT` | — | `string`（`opportunityId`） | `string` | 服务端原样下发 |
| `OpportunityProgress` | 迁移种子 / 测试入口 `crypto.randomUUID()` | `TEXT` | `opportunity_id → opportunities.id` | `string`（`id`） | `string` | 服务端生成，前端只读 |
| `StageTracking` | 迁移种子 | `TEXT` | `opportunity_id → opportunities.id` | `string`（`id`） | `string` | 服务端生成，前端只读 |
| `AgentScenario` | 迁移种子 | `TEXT` | — | `string`（`id`） | `string` | 服务端生成，前端只读 |
| `RefreshBatch` | 刷新调度器 `crypto.randomUUID()` | `TEXT` | 被三张快照表 `batch_id` 引用 | `string`（`batchId`） | `string` | 服务端生成，前端只读 |

所有实体 ID 在数据库中为 `TEXT`，接口 JSON 与前端类型均为 `string`，不存在数值 ID 或格式转换。

## 3. `GET /api/key-opportunities/dashboard`

用途：一次返回三个页签的数据与批次元信息，保证同一响应内数据同批。

请求：无参数、无请求体。

响应 `200`：

```json
{
  "batchId": "3f1c0a52-8f5f-4b0e-9f1f-5c7f2a1d9c11",
  "refreshedAt": "2026-12-18T06:30:00.000Z",
  "refreshIntervalMs": 300000,
  "nextRefreshAt": "2026-12-18T06:35:00.000Z",
  "latestProgress": [
    {
      "id": "a1f0c3d4-1c2b-4f6e-8a77-2b0c9d8e7f01",
      "opportunityId": "0b6f0b9e-3c4d-4a11-9f21-77c1d2e3a001",
      "opportunityName": "华东制造集团数字化升级",
      "orgName": "华东大区",
      "stageName": "方案确认",
      "progressAt": "2026-12-18T02:10:00.000Z",
      "summary": "完成方案二次评审，等待客户预算确认",
      "ownerName": "李明"
    }
  ],
  "stageTracking": [
    {
      "id": "5d2e7a10-9b3c-4f52-b8a1-6e7c0d1f2a03",
      "opportunityId": "0b6f0b9e-3c4d-4a11-9f21-77c1d2e3a001",
      "opportunityName": "华东制造集团数字化升级",
      "stageCode": "solution",
      "stageName": "方案确认",
      "status": "in_progress",
      "plannedAt": "2026-12-20T00:00:00.000Z",
      "completedAt": null,
      "note": "预算待客户内部审批"
    }
  ],
  "agentVolcano": [
    {
      "id": "9c8b7a65-4321-4def-8abc-0123456789ab",
      "scenarioName": "智能销售预测",
      "scenarioLayer": "业务场景层",
      "applicationCount": 42,
      "coveredOrgCount": 18
    }
  ]
}
```

字段规则：

| 字段 | 类型 | 可空 | 说明 |
| --- | --- | --- | --- |
| `batchId` | `string` | 否 | 当前批次，三个数据集共享 |
| `refreshedAt` | `string` | 否 | 该批次刷新完成时间 |
| `refreshIntervalMs` | `number` | 否 | 固定 `300000`，前端唯一轮询依据 |
| `nextRefreshAt` | `string` | 否 | `refreshedAt + refreshIntervalMs` |
| `latestProgress[].id` | `string` | 否 | 进展记录 ID |
| `latestProgress[].opportunityId` | `string` | 否 | 关联商机 ID |
| `latestProgress[].opportunityName` | `string` | 否 | 商机名称 |
| `latestProgress[].orgName` | `string` | 是 | 商机所属机构名称；商机未维护机构时 `null` |
| `latestProgress[].stageName` | `string` | 否 | 商机当前阶段名称 |
| `latestProgress[].progressAt` | `string` | 否 | 进展发生时间 |
| `latestProgress[].summary` | `string` | 否 | 进展内容 |
| `latestProgress[].ownerName` | `string` | 否 | 负责人 |
| `stageTracking[].id` | `string` | 否 | 阶段跟踪记录 ID |
| `stageTracking[].opportunityId` | `string` | 否 | 关联商机 ID |
| `stageTracking[].opportunityName` | `string` | 否 | 商机名称 |
| `stageTracking[].stageCode` | `string` | 否 | 阶段编码 |
| `stageTracking[].stageName` | `string` | 否 | 阶段名称 |
| `stageTracking[].status` | `"completed" \| "in_progress" \| "pending"` | 否 | 阶段状态 |
| `stageTracking[].plannedAt` | `string` | 是 | 计划时间 |
| `stageTracking[].completedAt` | `string` | 是 | 完成时间，未完成时 `null` |
| `stageTracking[].note` | `string` | 是 | 备注 |
| `agentVolcano[].id` | `string` | 否 | 场景 ID |
| `agentVolcano[].scenarioName` | `string` | 否 | Agent 场景名称 |
| `agentVolcano[].scenarioLayer` | `string` | 否 | 场景层级，用于图表着色分组 |
| `agentVolcano[].applicationCount` | `number` | 否 | 应用次数（纵轴） |
| `agentVolcano[].coveredOrgCount` | `number` | 否 | 覆盖机构数（横轴） |

- 不做服务端分页：数据集为三个页签的当前展示范围，由刷新快照整体下发。
- 数组为空时返回 `[]`，不返回 `null`。

## 4. `GET /api/health`

用途：启动与验收探测；同时暴露最近批次状态。

响应 `200`：

```json
{
  "status": "ok",
  "batchId": "3f1c0a52-8f5f-4b0e-9f1f-5c7f2a1d9c11",
  "refreshedAt": "2026-12-18T06:30:00.000Z",
  "refreshIntervalMs": 300000
}
```

- 无可用批次时 `status` 为 `degraded`，`batchId` 与 `refreshedAt` 为 `null`。
- 该接口不触发刷新，只读状态。

## 5. `POST /api/_test/refresh`

用途：仅测试环境的验收控制入口，用于在不等待 5 分钟的情况下验证刷新与页面更新，以及制造数据变化。

启用条件：环境变量 `ENABLE_TEST_CONTROLS=1`；未启用时返回 `404 NOT_FOUND`。

请求体（可选）：

```json
{ "change": "append-progress" }
```

| 字段 | 类型 | 可空 | 取值 | 说明 |
| --- | --- | --- | --- | --- |
| `change` | `string` | 是 | `append-progress` \| `bump-scenario` \| `none` | 默认 `append-progress`；`none` 只刷新不改源数据 |

响应 `200`：

```json
{
  "batchId": "7c9d1e2f-3a4b-4c5d-8e9f-0a1b2c3d4e5f",
  "refreshedAt": "2026-12-18T06:31:12.000Z",
  "refreshIntervalMs": 300000,
  "appliedChange": "append-progress"
}
```

- `append-progress`：为种子中指定商机追加一条进展记录并同步刷新，`latestProgress` 会在下次读取时多一条。
- `bump-scenario`：将指定场景的 `application_count` 加一后刷新，`agentVolcano` 点位随之变化。
- 与周期刷新使用同一刷新函数，保证批次写入语义一致。

## 6. 前端数据映射与刷新契约

- 「重点商机最新进展」列：商机名称 → `opportunityName`；所属机构名称 → `orgName`（`null` 或空字符串显示「-」）；当前阶段 → `stageName`；进展时间 → `progressAt`（本地时区格式化展示，缺失不出现，因字段非空）；进展内容 → `summary`；负责人 → `ownerName`。不对 `orgName` 为空的记录做过滤或隐藏。
- 「重点商机分阶段跟踪」列：商机名称、阶段名称、状态（`completed` 显示「已完成」、`in_progress` 显示「进行中」、`pending` 显示「未开始」，用 `Tag` 区分颜色）、计划时间、完成时间（`null` 显示「-」）、备注（`null` 显示「-」）。
- 「重点Agent场景应用火山图」：每个 `agentVolcano` 元素一个点，横轴 `coveredOrgCount`、纵轴 `applicationCount`，按 `scenarioLayer` 着色并给出图例；点位展示 `scenarioName` 与两个数值，悬停显示完整信息。坐标轴根据数据范围自动缩放，无数据时显示 `Empty`。
- 刷新：挂载时立即请求一次；随后以响应中的 `refreshIntervalMs` 设置 `setInterval`，请求完成后重设下一次计时，避免请求堆积；组件卸载或请求被取代时用 `AbortController` 取消。轮询失败保留上一批次数据、顶部提示，不做本地重试循环，不提供手动刷新控件。
- 顶部上下文展示 `refreshedAt` 的本地化时间与固定说明「每 5 分钟自动刷新」。
- 校验责任：服务端负责空值语义（`orgName`/`plannedAt`/`completedAt`/`note` 可空）、时间格式与排序；前端只负责空值占位和本地时间格式化，不重新计算业务数据，也不缓存跨批次数据。

## 7. 数据库字段与接口映射

| 快照表.字段 | 接口字段 | 备注 |
| --- | --- | --- |
| `latest_progress_snapshot.progress_id` | `latestProgress[].id` | 同值 |
| `latest_progress_snapshot.opportunity_id` | `latestProgress[].opportunityId` | 同值 |
| `latest_progress_snapshot.org_name` | `latestProgress[].orgName` | `NULL` → `null` |
| `latest_progress_snapshot.progress_at` | `latestProgress[].progressAt` | 存储即 ISO 字符串 |
| `stage_tracking_snapshot.status` | `stageTracking[].status` | 枚举三值，无映射 |
| `agent_volcano_snapshot.application_count` | `agentVolcano[].applicationCount` | SQLite `INTEGER` → JSON `number` |
| `refresh_batches.id` | `batchId` | 三张快照按 `batch_id` 关联 |

`org_name` 由刷新层从 `opportunities.org_id` 关联 `organizations.name` 解析；`opportunities.org_id` 为 `NULL` 或关联不到机构时写入 `NULL`，接口不返回 `org_id`。