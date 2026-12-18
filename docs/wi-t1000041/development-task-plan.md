# 开发任务编排

<!-- sourcePlanId: plan:6738028a-a8dc-4120-9a4a-c5ca625de173 | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | 实现后端：批次快照、5 分钟刷新调度、聚合接口与所属机构名称解析 | spawn_task | - | engineering.implementation |
| T02 | 实现前端：三页签看板、所属机构名称列与 5 分钟自动刷新 | spawn_task | - | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>实现后端：批次快照、5 分钟刷新调度、聚合接口与所属机构名称解析<br/>spawn_task"]
  task1["T02<br/>实现前端：三页签看板、所属机构名称列与 5 分钟自动刷新<br/>spawn_task"]
  finish(["完成"])
  start --> task0
  start --> task1
  task0 --> finish
  task1 --> finish
```

## 任务契约

### T01

**目标**

## 目标

在 `app/key-opportunities` 后端实现商机跟踪看板的数据侧闭环，字段与接口以 `docs/wi-t1000041/technical-contract.md` 为准，架构与刷新模型以 `docs/wi-t1000041/architecture-baseline.md` 为准。

## 范围

- 版本化迁移 `app/key-opportunities/src/server/migrations/sqlite/`：建源数据表（`organizations`、`opportunities`、`opportunity_progress`、`opportunity_stage_tracking`、`agent_scenario_applications`）、批次表（`refresh_batches`）与三张快照表，并写入演示种子；种子须包含机构、一条 `org_id` 为空的商机及其进展记录（用于 AC-01 缺值验收）。
- 刷新调度层：周期固定 300000 毫秒，启动时无可用批次即立即刷新一次，进程内互斥避免重叠，刷新在单事务内写入新批次并清理旧批次，失败保留上一批次且不更新批次表。
- 刷新时通过 `opportunities.org_id → organizations.name` 解析 `org_name` 落库，`org_id` 为空或关联不到机构时写 `NULL`；接口不返回 `org_id`。
- 路由：`GET /api/key-opportunities/dashboard`（同批返回三个页签数据与批次元信息，含 `refreshIntervalMs`、`nextRefreshAt`）、`GET /api/health`（按契约返回最近批次状态，无批次时 `degraded`）、`POST /api/_test/refresh`（仅 `ENABLE_TEST_CONTROLS=1` 时注册，支持 `append-progress`、`bump-scenario`、`none` 并复用同一刷新函数）。
- 在 `app/key-opportunities/test/` 补充服务端测试：健康检查与批次状态、dashboard 三数据集同批且 `refreshIntervalMs` 为 300000、`orgName` 缺值为 `null`、测试刷新入口产生新批次并体现数据变化。

## 边界与归属

- 只写 `app/key-opportunities/src/server/` 与 `app/key-opportunities/test/`；不写 `src/client/`、`src/shared/`、包配置文件与锁文件。
- 现有 `test/platform.test.mjs` 中 `/api/health` 的旧断言与契约冲突，按契约更新该断言，其余既有断言保持不变。

## 验收贡献

- AC-01：后端为每条进展记录提供解析后的 `orgName`，缺值下发 `null`。
- AC-03：后端按 5 分钟周期刷新快照，接口返回最近一次已完成批次的数据与刷新周期。

## 验证

- 使用包内 `typecheck:server` 与 `test` 脚本实际运行并记录结果；测试使用独立 `DB_PATH`，不污染默认数据库。

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-03

**输入**

- docs/wi-t1000041/requirements.md
- docs/wi-t1000041/architecture-baseline.md
- docs/wi-t1000041/technical-contract.md

**产物**

- （无）

**可写范围**

- app/key-opportunities/src/server/
- app/key-opportunities/test/

**阻塞码**

- （无）

### T02

**目标**

## 目标

在 `app/key-opportunities` 前端实现商机跟踪看板，字段映射与刷新行为以 `docs/wi-t1000041/technical-contract.md` 第 6 节为准，UI 基线以 `docs/wi-t1000041/architecture-baseline.md` 第 1.3 节为准。

## 范围

- 以 Ant Design 5 + `@ant-design/icons` 搭应用壳与 `Tabs`，页签名称严格为「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」；所需依赖写入 `app/key-opportunities/package.json` 并更新根 `package-lock.json`。
- 「重点商机最新进展」按商机名称、所属机构名称、当前阶段、进展时间、进展内容、负责人展示；`orgName` 为 `null` 或空串显示「-」，不过滤记录、不隐藏列；表格允许容器内横向滚动。
- 「重点商机分阶段跟踪」按契约映射状态标签与可空字段占位；「重点Agent场景应用火山图」用项目内响应式 SVG 自绘点位、图例与坐标轴，无数据时显示 `Empty`。
- 刷新：挂载立即请求一次，随后以响应 `refreshIntervalMs` 设置下一次计时（请求完成后重设，避免堆积），卸载或请求被取代时用 `AbortController` 取消；轮询失败保留上一批次数据并在顶部提示，不提供手动刷新控件；顶部展示最近刷新时间与「每 5 分钟自动刷新」说明。
- 首次加载用 `Skeleton`，空数据用 `Empty`，均按页签隔离；接口类型按契约在 `src/shared/` 定义并经 `src/client/platform/api-client.ts` 调用。

## 边界与归属

- 只写 `app/key-opportunities/src/client/`、`app/key-opportunities/src/shared/`、`app/key-opportunities/package.json`、根 `package-lock.json` 与构建产物目录 `app/key-opportunities/dist/`；不写 `src/server/` 与 `test/`。
- 不自行发明接口字段或改接口行为；后端未就绪时以契约为准的类型与空数据渲染即可完成层内验证。

## 验收贡献

- AC-01：前端展示「所属机构名称」列，缺值显示「-」且该记录正常展示。
- AC-02：三个页签数据按 5 分钟周期自动刷新，无需手动刷新或重新进入页面。

## 验证

- 使用包内 `typecheck:client` 与 `build:client` 实际运行并记录结果；需要运行页面时用后台任务启动开发服务并记录地址。

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02

**输入**

- docs/wi-t1000041/requirements.md
- docs/wi-t1000041/architecture-baseline.md
- docs/wi-t1000041/technical-contract.md

**产物**

- （无）

**可写范围**

- app/key-opportunities/package.json
- package-lock.json
- app/key-opportunities/src/client/
- app/key-opportunities/src/shared/
- app/key-opportunities/dist/

**阻塞码**

- （无）
