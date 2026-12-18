# 开发任务编排

<!-- sourcePlanId: plan:8039e0a0-a9a7-49dc-b295-b19d6283175e | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | 统一 Hono 后端：合并商机与周报 API 路由，迁移服务模块，托管前端静态文件 | spawn_task | - | engineering.implementation |
| T02 | 统一 React 前端：平台外壳导航 + 迁移四个功能页面组件 | spawn_task | - | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>统一 Hono 后端：合并商机与周报 API 路由，迁移服务模块，托管前端静态文件<br/>spawn_task"]
  task1["T02<br/>统一 React 前端：平台外壳导航 + 迁移四个功能页面组件<br/>spawn_task"]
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

实现统一 Hono 服务端，将 wi-t1000040 的商机模块和 wi-t1000042 的周报模块迁移合并到 `backend/src/` 下，创建统一入口承载所有 API 和前端静态文件托管。

## 范围

### 迁移商机模块（来源：wi-t1000040）
- `OpportunityService`、`RiskItemService`、`StatsService` → `backend/src/services/`
- `ExcelReader`、`FolderScanner`、`WorkspaceMemberResolver` → `backend/src/readers/`
- `db/database.ts`（SQLite 初始化与迁移）→ `backend/src/db/`
- `routes/opportunities.ts`（商机 API 路由）→ `backend/src/routes/`
- `migrations/` 目录（数据库迁移文件）

### 迁移周报模块（来源：wi-t1000042）
- `cache`、`reportAggregator`、`projectScanner`、`progressParser`、`aiDetector`、`customerListParser`、`projectMatcher` → `backend/src/services/weekly-report/`
- 将 wi-t1000042 的原生 http 服务逻辑迁移为 Hono 路由 → `backend/src/routes/weekly-report.ts`

### 新建统一入口
- `backend/src/index.ts`：Hono app 装配，挂载 `/api/opportunities/*`、`/api/weekly-report`、`/api/health` 路由，配置 `serveStatic` 托管 `dist/` 目录，监听 PORT 3000
- `backend/src/config.ts`：统一配置，合并商机模块（PORT、DB_PATH、EXCEL_PATH、PROJECT_FOLDER_PATH）和周报模块（DATA_SOURCE_DIR、REFRESH_INTERVAL_MS）的配置项
- `backend/src/types.ts`：共享类型定义

### 共享项目文件（T01 负责初始化）
- `package.json`：统一依赖（Hono 4、@hono/node-server、better-sqlite3、React 19、Vite 6、Ant Design 5、ECharts 5、echarts-for-react、TypeScript 5、tsx、concurrently），统一脚本（dev/build/start）
- `tsconfig.json`：覆盖 backend + frontend 的 TypeScript 配置

## 数据来源

- 商机主数据：Excel 文件 + 项目文件夹扫描（只读）
- 商机风险事项：SQLite（`data/key-opportunity.db`）
- 周报数据：文件系统目录扫描 + 内存缓存（定时刷新，默认 30 分钟）

## 验证

- `tsc` 编译通过（无类型错误）
- `npm run dev` 启动后 `GET /api/health` 返回 200
- 商机 API 端点可响应（`/api/opportunities`、`/api/opportunities/stats/status`、`/api/opportunities/stats/agents`）
- 周报 API 端点可响应（`/api/weekly-report`）

## AC 贡献

- AC-01：后端托管 SPA 静态文件，使统一访问地址可用
- AC-02：提供 Tab1/Tab2/Tab3 所需的商机 API
- AC-03：提供菜单2 所需的周报 API

## 依赖

- 无前端依赖，可与 T02 并行执行
- 最终 E2E 集成验证由后续 QA 阶段负责

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02
- AC-03

**输入**

- docs/wi-t1000049/architecture-baseline.md
- docs/wi-t1000049/requirements.md

**产物**

- backend/src/

**可写范围**

- backend/src/
- package.json
- package-lock.json
- tsconfig.json
- migrations/

**阻塞码**

- （无）

### T02

**目标**

## 目标

实现统一 React SPA 前端，创建平台外壳提供两级导航（菜单 → Tab），迁移四个已有功能页面组件，使所有功能在 `http://localhost:3000/` 下统一展示。

## 范围

### 新建平台外壳
- `frontend/App.tsx`：统一外壳，包含顶部标题栏（显示"原生平台方案组综合管理平台"）+ 水平菜单导航（2 个菜单项）
- 菜单1"重点商机跟踪"：使用 Ant Design `Tabs` 组件包含 3 个 Tab 页，切换不触发整页刷新
  - Tab1：重点商机最新进展
  - Tab2：重点商机分阶段跟踪
  - Tab3：重点Agent场景应用火山图
- 菜单2"团队周报进展与计划"：展示周报页面
- 默认选中菜单1的第一个 Tab
- `frontend/main.tsx`：React 入口，配置 `ConfigProvider`（zhCN locale）
- `frontend/config.ts`：前端配置（API 基址等）

### 迁移商机前端组件（来源：wi-t1000040）
- `Tab1OpportunityTable.tsx` + `RiskEditableCell.tsx` → `frontend/pages/` + `frontend/components/`
- `Tab2StageTracking.tsx` + `StatusBarChart.tsx` + `StatusScatterChart.tsx` → `frontend/pages/` + `frontend/components/`
- `Tab3AgentVolcano.tsx` + `AgentVolcanoChart.tsx` → `frontend/pages/` + `frontend/components/`
- `StateContainer.tsx` → `frontend/components/`
- `frontend/api/`、`frontend/hooks/`、`frontend/types/`：迁移 API 调用、自定义 Hook 和类型定义

### 迁移周报前端组件（来源：wi-t1000042）
- `WeeklyReportPage.tsx` 及其子组件 → `frontend/pages/`
- 相关 API 调用和类型定义迁移到 `frontend/api/`、`frontend/types/`

### 前端项目文件
- `index.html`：Vite 入口 HTML
- `vite.config.ts`：Vite 配置（开发代理 `/api` → `http://localhost:3000`，构建输出 `dist/`）

## 全局状态

- 加载中：Ant Design `Spin`
- 空数据：Ant Design `Empty`
- 错误：Ant Design `message` + 错误边界
- 成功：Ant Design `message.success`

## 验证

- `tsc` 编译通过（无类型错误）
- `vite build` 构建成功，输出 `dist/` 目录
- 页面渲染导航结构：2 个菜单项 + 菜单1 下 3 个 Tab
- Tab 切换和菜单切换功能正常（不触发整页刷新）

## AC 贡献

- AC-01：渲染统一导航结构（2 个菜单 + 默认选中菜单1）
- AC-02：实现菜单1 下 3 个 Tab 页切换
- AC-03：实现切换到菜单2 展示周报内容

## 依赖

- 无后端依赖，可与 T01 并行执行
- 前端使用契约定义的 API 类型，不自行发明 API 行为
- 最终 E2E 集成验证由后续 QA 阶段负责

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02
- AC-03

**输入**

- docs/wi-t1000049/architecture-baseline.md
- docs/wi-t1000049/requirements.md

**产物**

- frontend/

**可写范围**

- frontend/
- index.html
- vite.config.ts

**阻塞码**

- （无）
