# 开发任务编排

<!-- sourcePlanId: plan:6e95e613-ae26-47fe-b938-be151608971e | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | 建立统一全栈工程骨架与后端服务：3999 单端口、商机数据管道、风险事项持久化、周报聚合、门户只读接口 | spawn_task | - | engineering.implementation |
| T02 | 构建平台外壳与三菜单前端页面：菜单与页签导航、商机三页签、团队周报、门户五入口 | spawn_task | T01 | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>建立统一全栈工程骨架与后端服务：3999 单端口、商机数据管道、风险事项持久化、周报聚合、门户只读接口<br/>spawn_task"]
  task1["T02<br/>构建平台外壳与三菜单前端页面：菜单与页签导航、商机三页签、团队周报、门户五入口<br/>spawn_task"]
  finish(["完成"])
  start --> task0
  task0 --> task1
  task1 --> finish
```

## 任务契约

### T01

**目标**

## 目标

在空白工作区建立「原生平台方案组综合管理平台」的工程骨架与后端服务，使统一服务在默认配置下即可按 `docs/wi-t1000050/technical-contract.md` 提供全部 `/api` 接口与前端静态托管入口。

## 范围

- 工程骨架：`package.json`（含 react/react-dom/antd/echarts 等前端依赖与 hono/@hono/node-server/exceljs 等后端依赖、dev/build/start/test 脚本）、`tsconfig.json`、`vite.config.ts`、根 `index.html`（挂载 `frontend/main.tsx`）、`README.md`。前端页面文件由 T02 编写，本任务只需保证构建配置能指向 `frontend/`。
- 后端：`backend/src/config.ts` 统一配置与默认值（`PORT=3999`、`EXCEL_PATH`=需求 R-06 路径、`PROJECT_FOLDER_PATH`、`DATA_SOURCE_DIR` 同目录、`DB_PATH`、`PORTAL_DATA_DIR`、刷新周期、`ENABLE_TEST_CONTROLS`）；`backend/src/index.ts` 启动入口（端口占用检测与退出码、启动信息输出、健康检查路由注册、SPA 静态托管）。
- 商机模块：Excel 列映射（含「机构」精确匹配仅取 orgName）、项目文件夹扫描、工作空间成员解析、规则 1 并集去重、规则 2 字段映射、5 分钟批次快照（`batchId`/`refreshedAt`/`refreshIntervalMs`/`stale`、互斥刷新、失败保留旧批次）、状态分布与 Agent 名称合并统计。
- 风险事项：`node:sqlite` + `migrations/001_init_risk_items.sql`，UPSERT 保存、≤200 字符校验、响应时实时关联读回。
- 周报模块：项目目录扫描、进展解析、客户名单匹配、要点提炼、30 分钟缓存与 `dataStale` 降级。
- 门户模块：`data/portal/` 下 5 个 JSON 集合（公告、文档、知识库分类、知识条目、看板指标）的随附种子内容与启动加载、列表/详情/看板只读接口（路径与字段严格按契约 §1.7）。
- 测试控制接口：`/api/test/opportunity-refresh`、`/api/test/refresh`，仅当 `ENABLE_TEST_CONTROLS=1` 注册，未启用时返回 404。
- `tests/` 下的后端接口测试：健康检查、商机列表字段（含 orgName 与集合 B 空字段）、风险保存与读回、统计接口批次一致性、周报接口降级、门户接口列表与 404。

## 边界

- 不编写 `frontend/` 下的页面与组件代码（由 T02 负责）；不新增契约外的接口或字段。
- 业务口径、刷新周期、字段占位符与错误形状以 `technical-contract.md` 为准，不自行调整。

## 验证

- 依据实际项目配置运行类型检查/构建与所写接口测试，并在具备数据源的条件下本地启动服务确认 `/api/health` 与商机接口返回真实筛选结果（数据源缺失时按契约返回 `EXCEL_READ_FAILED` 或警告启动）。
- 报告中记录实际执行的检查、真实结果与未执行项。

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-09
- AC-10

**输入**

- docs/wi-t1000050/requirements.md
- docs/wi-t1000050/architecture-baseline.md
- docs/wi-t1000050/technical-contract.md

**产物**

- backend/src/
- backend/src/types.ts
- migrations/
- tests/
- data/portal/

**可写范围**

- backend/src/
- backend/src/types.ts
- migrations/
- tests/
- data/portal/
- package.json
- tsconfig.json
- vite.config.ts
- index.html
- README.md

**阻塞码**

- （无）

### T02

**目标**

## 目标

在 T01 提供的工程骨架与接口之上，实现唯一的 React 单页应用，使浏览器打开 `http://localhost:3999/` 即可在三个菜单间切换并完整使用商机三页签、团队周报与平台门户，全部数据取自契约定义的 `/api` 接口。

## 范围

- 平台外壳：标题栏「原生平台方案组综合管理平台」+ 水平菜单「重点商机跟踪」「团队周报进展与计划」「平台门户」，默认菜单 1 与其第一个页签，菜单/页签切换不整页刷新，切回菜单 1 保留上次页签（需求 §5）。
- 菜单 1：Tab1 十列商机表格（含「所属机构名称」，缺值 `-`，风险事项行内编辑并保存）、Tab2 状态散点图 + 柱状图、Tab3 Agent 火山图，三页签数据范围一致且共用 5 分钟前端轮询、显示最近刷新时间与刷新失败提示。
- 菜单 2：周报页面（本周时间范围、9 列、12 行、`dataStale` 提示、5 分钟轮询）。
- 菜单 3：门户首页、公告管理/详情、文档管理/详情、知识库（分类 + 条目 + 详情）、数据看板，入口用次级 Tabs 承载，详情在内容区内切换并提供返回。
- 全局状态表现（加载、空数据、数据源错误、刷新失败、保存反馈）按需求 §非功能与架构 §4.4 呈现，不出现白屏或异常堆栈。

## 边界

- 只写 `frontend/` 下的文件；不修改 `backend/`、`migrations/`、`tests/`、`data/portal/` 与根构建配置（如需调整根配置，在报告中说明并交由协调者处理）。
- 接口字段、列顺序、占位符与轮询周期严格按 `technical-contract.md`；不发明契约外的接口行为。

## 验证

- 依据实际项目配置运行前端类型检查/构建，确认无类型错误与构建失败；如需运行期检查，仅本地启动服务并确认首页可加载（浏览器端 E2E 由验证阶段负责）。
- 报告中记录实际执行的检查、真实结果与未执行项。

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-09

**输入**

- docs/wi-t1000050/requirements.md
- docs/wi-t1000050/technical-contract.md
- backend/src/types.ts (来自 T01)

**产物**

- frontend/

**可写范围**

- frontend/

**阻塞码**

- （无）
