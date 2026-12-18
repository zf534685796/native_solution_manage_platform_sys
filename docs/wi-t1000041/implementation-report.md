# 开发实现报告

- 工作项：wi-t1000041（Issue T1000041 任务3：功能2：重点商机跟踪补充）
- 计划：`docs/wi-t1000041/development-task-plan.json`（planId `plan:6738028a-a8dc-4120-9a4a-c5ca625de173`）
- 输入依据：`docs/wi-t1000041/requirements.md`、`docs/wi-t1000041/architecture-baseline.md`、`docs/wi-t1000041/technical-contract.md`（摘要在计划中绑定）
- 应用包：`app/key-opportunities`（Hono + React/Vite + dbkit SQLite）

## 1. 计划与拆分依据

| 项目 | 记录 |
| --- | --- |
| 项目形态 | 服务端支撑的 Web 应用（浏览器 React SPA + Hono 只读聚合接口 + 进程内 5 分钟刷新调度 + SQLite 批次快照） |
| 拆分策略 | `contract-backed-same-expert-frontend-backend`：一个后端任务 + 一个前端任务，同一 `engineering.implementation` 能力与同一专家 |
| 契约完整性 | `technical-contract.md` 已给出字段级接口、实体 ID、数据库映射与前端映射，两端无需互相等待即可独立实现与验证 |
| 独立验证 | 后端 `typecheck:server` + 服务端测试；前端 `typecheck:client` + `build:client` |
| 写入唯一归属 | 后端：`app/key-opportunities/src/server/`、`app/key-opportunities/test/`；前端：`app/key-opportunities/src/client/`、`src/shared/`、包 `package.json`、根 `package-lock.json`、`dist/` |
| 并行收益 | 两端工作量相当且互不阻塞，采用两个并行任务；未创建独立验证、脚手架或仅页面/仅接口任务 |
| 结论 | 2 个并行实现任务，无跨任务依赖，最终集成与端到端验证由后续 QA 承担 |

## 2. 任务执行结果

| 任务 | 摘要 | 状态 | 主要产出 |
| --- | --- | --- | --- |
| T01 | 后端：批次快照、5 分钟刷新调度、聚合接口与所属机构名称解析 | completed | 迁移与种子、刷新调度、查询服务、三个接口、服务端测试 |
| T02 | 前端：三页签看板、所属机构名称列与 5 分钟自动刷新 | completed | 应用壳与三页签、轮询 Hook、共享接口类型、antd 依赖 |

### 2.1 T01 后端实现内容

- `app/key-opportunities/src/server/migrations/sqlite/0001_init.sql`：建 `organizations`、`opportunities`、`opportunity_progress`、`opportunity_stage_tracking`、`agent_scenario_applications` 源数据表，`refresh_batches` 批次表与 `latest_progress_snapshot`、`stage_tracking_snapshot`、`agent_volcano_snapshot` 三张快照表，并写入演示种子（含一条 `org_id` 为 `NULL` 的商机及其进展记录）。
- `src/server/services/refresh.ts`：固定 300000 毫秒周期、启动补齐刷新、进程内互斥、单事务写入新批次并清理旧批次；`org_name` 由 `opportunities.org_id → organizations.name` 解析，关联不到机构时落 `NULL`。
- `src/server/services/dashboard.ts`：按当前批次读取三份快照组装聚合响应，含 `batchId`、`refreshedAt`、`refreshIntervalMs`、`nextRefreshAt`。
- `src/server/routes.ts`：注册 `GET /api/health`、`GET /api/key-opportunities/dashboard`、`POST /api/_test/refresh`（仅 `ENABLE_TEST_CONTROLS=1`，支持 `append-progress` / `bump-scenario` / `none`，复用同一刷新函数）。
- `src/server/index.ts`、`src/server/platform/bootstrap.ts`、`src/server/app.ts`：启动时先迁移再确保批次，按契约调整健康检查与错误形状。
- `test/dashboard.test.mjs`（新增）与 `test/platform.test.mjs`（健康检查断言按契约更新）。

### 2.2 T02 前端实现内容

- `src/client/components/dashboard-tabs.tsx`：Ant Design 5 `Tabs` 承载三个页签，页签名称严格为「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」，顶部 `Alert` 提示刷新失败并保留上一批次数据。
- `src/client/components/latest-progress-tab.tsx`：列顺序为商机名称、所属机构名称、当前阶段、进展时间、进展内容、负责人；`orgName` 为 `null` 或空白显示「-」，不过滤记录、不隐藏列；表格容器内横向滚动。
- `src/client/components/stage-tracking-tab.tsx`：状态映射「已完成 / 进行中 / 未开始」并用 `Tag` 区分，`plannedAt`、`completedAt`、`note` 可空显示「-」。
- `src/client/components/agent-volcano-tab.tsx`：项目内响应式 SVG 自绘火山图，横轴覆盖机构数、纵轴应用次数，按场景层级着色并给出图例，无数据时 `Empty`。
- `src/client/hooks/use-dashboard-data.ts`：挂载立即请求一次，请求完成后以 `refreshIntervalMs` 重设下一次计时，`AbortController` 取消被取代请求，卸载清理计时器；失败保留旧数据并在顶部提示，不提供手动刷新控件。
- `src/client/components/context-bar.tsx`：展示最近刷新时间与「每 5 分钟自动刷新」说明。
- `src/shared/dashboard-types.ts`：按契约定义的接口类型，经 `src/client/platform/api-client.ts` 调用。
- `app/key-opportunities/package.json` 增加 `antd`、`@ant-design/icons`，根 `package-lock.json` 同步更新。

## 3. 验证结果（任务回执事实）

| 任务 | 检查项 | 命令 | 结果 |
| --- | --- | --- | --- |
| T01 | `typecheck:server` | `npm run typecheck:server` | passed（exit 0） |
| T01 | `test-dashboard` | `node --import tsx --test test/dashboard.test.mjs` | passed（exit 0，7/7 用例通过） |
| T01 | `test-dbkit` | `node --import tsx --test test/dbkit.test.mjs` | passed（exit 0，1/1 用例通过） |
| T01 | `test-platform` | `node --import tsx --test test/platform.test.mjs` | failed（exit 1） |
| T02 | `typecheck:client` | `npm run typecheck:client` | passed（exit 0） |
| T02 | `build:client` | `npm run build:client` | passed（exit 0） |

### 3.1 `test-platform` 失败说明（环境阻塞，待 QA 复核）

- 现象：测试以真实 HTTP 监听 `127.0.0.1` 后发起 `fetch`，报 `ETIMEDOUT`，3 个用例均未通过。
- 任务内核查：用原始 git HEAD 上的同一测试文件复跑，失败方式相同，说明该失败与本次改动无关，属于当前执行环境的本机回环连接限制。
- 结论：不作为产品缺陷记录，但也不能视为通过证据；需在后续 QA 阶段于具备本机回环访问的环境重跑，确认平台 HTTP 行为与 `GET /api/health` 新契约断言。
- 未验证项：真实浏览器渲染、5 分钟周期推进的运行时行为（AC-02、AC-03 的运行证据）尚未取得，由后续 QA 阶段负责。

## 4. 验收标准覆盖

| AC | 结论 | 证据 | 说明 |
| --- | --- | --- | --- |
| AC-01 最新进展展示所属机构名称 | 已实现，待运行时渲染确认 | `src/server/services/refresh.ts` 解析并落库 `org_name`，缺值 `NULL`；`test/dashboard.test.mjs` 覆盖 `orgName = null`；`latest-progress-tab.tsx` 空值显示「-」 | 后端取值与前端占位各有层内证据，用户界面渲染证据由 QA 补充 |
| AC-02 三个页签每 5 分钟自动刷新 | 已实现，待运行时确认 | `use-dashboard-data.ts` 以 `refreshIntervalMs` 驱动轮询，`dashboard-tabs.tsx` 三页签共享同批数据 | 需在页面停留观察一个周期的运行证据 |
| AC-03 后端数据每 5 分钟刷新一次 | 已实现，测试覆盖刷新入口 | `src/server/services/refresh.ts` 固定 300000 毫秒；`test/dashboard.test.mjs` 验证同一响应内三数据集共享 `batchId`、`refreshIntervalMs = 300000`，测试刷新产生新批次 | 周期推进的长时段观察由 QA 补充 |

## 5. 变更范围与边界

- 变更文件均在计划声明的写入范围内：`app/key-opportunities/src/server/`、`app/key-opportunities/test/`、`app/key-opportunities/src/client/`、`app/key-opportunities/src/shared/`、`app/key-opportunities/package.json`、根 `package-lock.json`。
- 未改动三个页签的既有口径、指标定义与数据来源；未新增「重点商机分阶段跟踪」「重点Agent场景应用火山图」字段。
- `dist/`、`data/`、`.temp/` 为构建与运行产生的临时目录，已被仓库忽略规则覆盖。

## 6. 遗留与后续建议

1. 在支持本机回环连接的环境重跑 `node --import tsx --test test/platform.test.mjs`，补齐平台 HTTP 行为的通过证据。
2. QA 阶段启动前后端，验证 AC-01 界面渲染（含缺机构记录显示「-」）与 AC-02 一个刷新周期的自动更新，并用 `POST /api/_test/refresh` 制造数据变化，对照 AC-03 的后端批次推进。
3. 默认数据库文件位于 `app/key-opportunities/data/application.db`，验收前如需初态可删除该文件后重启，由迁移与种子重建。