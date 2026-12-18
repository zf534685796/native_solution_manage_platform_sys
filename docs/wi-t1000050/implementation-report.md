# 开发实现报告

> WorkItem: wi-t1000050 | IssueTask: T1000050 | 任务版本：26（冻结）
> 依据：`docs/wi-t1000050/requirements.md`、`docs/wi-t1000050/architecture-baseline.md`、`docs/wi-t1000050/technical-contract.md`
> 计划：`docs/wi-t1000050/development-task-plan.json`（planId `plan:6e95e613-ae26-47fe-b938-be151608971e`，2 个任务，T02 依赖 T01）

## 1. 结果概览

任务 1—6 的功能已整合为一个单服务全栈应用：`npm start`（生产）或 `npm run dev`（开发）一次启动，页面与接口同源，生产入口为 `http://localhost:3999/`，接口前缀 `/api`。三个菜单与两级导航按需求落地：

| 菜单 | 内容 | 实现落点 |
| --- | --- | --- |
| 菜单1 重点商机跟踪 | Tab1 重点商机最新进展（10 列含「所属机构名称」、风险事项行内编辑）、Tab2 分阶段跟踪（状态散点 + 柱状）、Tab3 重点Agent场景应用火山图 | `frontend/components/opportunities/`、`backend/src/routes/opportunities.ts`、`backend/src/services/OpportunitySnapshot.ts` |
| 菜单2 团队周报进展与计划 | 本周时间范围、9 列、12 行、`dataStale` 降级提示 | `frontend/components/weekly-report/`、`backend/src/routes/weekly-report.ts` |
| 菜单3 平台门户 | 门户首页、公告管理、文档管理、知识库、数据看板（只读，次级 Tabs 承载） | `frontend/components/portal/`、`backend/src/routes/portal.ts`、`data/portal/*.json` |

商机数据源默认即为需求 R-05 指定的路径，无需额外配置：

```
EXCEL_PATH 默认值 = D:\【04】2027年管理例行事项\2026年12月重点跟进项目\FDE客户名单盘点.xlsx
```

## 2. 任务与交付

### T01 工程骨架与后端服务（completed）

- 交付：`backend/src/`（配置、启动入口、路由、商机管道、周报聚合、门户只读服务）、`backend/src/types.ts`、`migrations/`、`tests/`、`data/portal/`，以及根目录 `package.json`、`tsconfig.json`、`tsconfig.backend.json`、`vite.config.ts`、`index.html`、`README.md`。
- 后端文件：`config.ts`、`index.ts`、`app.ts`、`db/database.ts`、`readers/ExcelReader.ts`、`readers/FolderScanner.ts`、`readers/WorkspaceMemberResolver.ts`、`routes/{health,opportunities,portal,weekly-report}.ts`、`services/{OpportunityService,OpportunitySnapshot,RiskItemService,StatsService}.ts`、`services/portal/store.ts`、`services/weekly-report/{cache,reportAggregator}.ts`、`migrations/001_init_risk_items.sql`。

### T02 平台外壳与三菜单前端（completed）

- 交付：`frontend/`（18 个文件）。
- 平台外壳 `App.tsx`：标题栏「原生平台方案组综合管理平台」+ 水平三菜单，菜单/页签切换不整页刷新，切回菜单 1 保留上次页签；默认菜单 1 与其第一个页签。
- 商机三页签：`OpportunitiesView`（共用一次取数与 5 分钟轮询、最近刷新时间与 `stale` 提示）、`OpportunityTable`（10 列固定顺序、`orgName ?? '-'`、风险事项 ≤200 字符行内编辑）、`StatusCharts`（散点 + 柱状）、`AgentVolcano`（火山图）。
- 周报：`WeeklyReportView`（本周时间范围、9 列、12 行、`dataStale` 提示、5 分钟轮询）。
- 门户：`PortalView` 次级 Tabs 承载 5 个入口，`AnnouncementView`/`DocumentView`（列表 + 详情 + 返回）、`KnowledgeBaseView`（分类 + 条目 + 详情）、`DashboardView`（内容计数 + 配置指标）、`PortalHome`（模块入口 + 最新公告/近期文档概览）。

## 3. 实际验证结果

以下为各任务真实执行并通过的检查（命令与结果原样来自任务回执）：

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 全项目类型检查 | `npx tsc --noEmit` | 通过，退出码 0，无错误 |
| 前端类型检查 | `npx tsc --noEmit -p tsconfig.json` | 通过，覆盖 `frontend/` 全部 18 个源文件 |
| 整体构建 | `npm run build` | 通过：前端 `dist/index.html` + `dist/assets/`，后端 `dist/backend/index.js` 等 19 个 CJS 文件 + `dist/backend/package.json` |
| 后端接口测试 | `npx vitest run` | 通过：4 个测试文件、29 个用例（健康检查 1、商机接口 13、门户接口 11、周报接口 4） |
| 生产启动 + 健康检查 | `npm start` + `GET /api/health` | 3999 端口启动成功；返回 `status=ok, port=3999` |
| 首页（SPA 托管） | `GET /` | 200，`text/html`，含 `<div id="root">` |
| 商机接口 | `GET /api/opportunities` | 200，29 条真实 Excel 筛选结果，含 `orgName`（缺失为 `null`）、`batchId`、`refreshedAt`、`refreshIntervalMs=300000`、`stale=false` |
| 商机统计接口 | `GET /api/opportunities/stats/{status,agents}` | 200，与列表同批次；状态分组含「未标注状态」兜底 |
| 风险事项保存 | `PUT /api/opportunities/risk` | 200，返回 `riskContent` 与 `updatedAt`；超 200 字符返回 `RISK_CONTENT_TOO_LONG` |
| 周报接口 | `GET /api/weekly-report` | 200，12 条项目，`weekRange=2026-12-14 ~ 2026-12-20`，`dataStale=false` |
| 门户接口 | `GET /api/announcements`、`GET /api/dashboard/stats` | 200，公告 3 条，看板 `summary=3/2/3/3` + 4 条配置指标 |
| 前端构建 | `npx vite build` | 通过，3619 模块，产出 `dist/index.html` + JS/CSS 资源 |

## 4. 实施过程中的偏差与修正

在整体构建核实阶段发现三处构建配置不一致，会使 `npm run build && npm start` 无法启动，已修正（仅构建基础设施，不改变业务行为与接口契约）：

| 位置 | 问题 | 修正 |
| --- | --- | --- |
| `tsconfig.backend.json` | `rootDir: "."` 使产物多一层 `backend/src`，与 `start` 路径不符；`module: ESNext` + 无扩展名 import 在 Node ESM 下无法解析 | `rootDir` 改为 `backend/src`；`module` 改 `CommonJS`、`moduleResolution` 改 `node` |
| `package.json` | `build` 先 `tsc` 后 `vite build`，vite 的 `emptyOutDir` 会清掉后端产物 | 改为 `vite build && tsc`，并写入 `dist/backend/package.json`（`{"type":"commonjs"}`）覆盖根 `package.json` 的 `module` 类型 |
| `backend/src/config.ts`、`backend/src/db/database.ts` | CJS 下 `import.meta.url` 不可用 | 改用 `process.cwd()` 解析仓库根；数据库连接兼容 CJS 生产与 ESM 测试两种运行时 |

## 5. 验收条件覆盖情况（实现阶段结论）

| ID | 实现覆盖 | 说明 |
| --- | --- | --- |
| AC-01 | 已实现 | 根路径由 3999 单服务托管 SPA，默认菜单 1 + 第一个页签；`GET /` 返回 200 HTML 已验证 |
| AC-02 | 已实现 | 水平三菜单为页内切换，切回菜单 1 保留上次页签 |
| AC-03 | 已实现 | 菜单 1 内 Ant Design Tabs 三页签，名称与顺序按需求 |
| AC-04 | 已实现 | 10 列固定顺序，`orgName` 取 Excel「机构」精确列，缺失显示 `-`；接口返回 29 条真实筛选结果 |
| AC-05 | 已实现 | 风险事项行内编辑 ≤200 字符，SQLite UPSERT 持久化，保存后立即可读回 |
| AC-06 | 已实现 | 统计接口返回状态分布与合并后的 Agent 计数，三接口同批次 |
| AC-07 | 已实现 | 服务端 5 分钟批次快照 + 前端 5 分钟轮询；三页签共用同一批次 |
| AC-08 | 已实现 | 周报 9 列 12 行、本周范围、30 分钟服务端刷新 + `dataStale` 降级 |
| AC-09 | 已实现 | 门户 5 入口与 8 个只读接口，路径与字段按契约 §1.7 |
| AC-10 | 已实现 | 默认 `EXCEL_PATH` 生效（29 条真实数据）；启动输出访问地址与访问方式；`/api/health` 可用；端口占用时以退出码 1 报错 |

以上为「实现阶段」的真实代码与接口事实。浏览器端的交互级验收（页签切换、图表呈现、5 分钟自动刷新观察、重启后风险持久化、端口占用复现）由后续验证阶段在 3999 端口上执行，本阶段未做浏览器验证。

## 6. 已知限制与使用约定

- 生产模式须在仓库根目录执行 `npm run build` 与 `npm start`：后端以 `process.cwd()` 解析仓库根与相对路径（`data/portal`、`data/key-opportunity.db`）。
- 开发模式 `npm run dev` 同时启动 Hono（3999）与 Vite（5173），开发调试访问 5173 并通过代理访问 `/api`；验收必须在 3999 执行。
- 端口 3999 被占用时启动失败并提示原因，不静默换端口（ADR-02）。
- `EXCEL_PATH` 为绝对路径默认值，换机器需通过环境变量覆盖（ADR-03）。
- 周报数据解析沿用任务 4 口径，解析缺失时按约定文案降级，不报错。
- 门户内容为随附 JSON 种子数据（公告 3、文档 2、知识条目 3、分类 3、指标 4），本次只读、不提供维护入口。

## 7. 未执行项

- 浏览器端交互与刷新周期观察（属验证阶段范围）。
- 网关/反向代理、HTTPS 与部署配置（需求明确为非目标）。