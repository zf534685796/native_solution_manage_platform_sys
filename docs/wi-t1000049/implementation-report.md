# 实现报告：任务7 — 整合到统一的页面上

## 概述

本任务将任务1—6已完成的功能整合为"原生平台方案组综合管理平台"的统一入口。所有功能通过单一访问地址 `http://localhost:3000/` 提供，以两个子菜单组织：菜单1"重点商机跟踪"（含3个Tab页）和菜单2"团队周报进展与计划"。

实现采用计划执行模式，拆分为两个并行任务：

| 任务 | 范围 | 状态 |
|------|------|------|
| T01 | 统一 Hono 后端：合并商机与周报 API 路由，迁移服务模块，托管前端静态文件 | 已完成 |
| T02 | 统一 React 前端：平台外壳导航 + 迁移四个功能页面组件 | 已完成 |

## 任务执行详情

### T01：统一 Hono 后端

**目标**：实现统一 Hono 服务端，将 wi-t1000040 的商机模块和 wi-t1000042 的周报模块迁移合并到 `backend/src/` 下。

**已创建文件**（共 22 个）：

**配置文件**：
- `package.json` — 统一依赖（Hono 4、@hono/node-server、exceljs、xlsx、React 19、Vite 6、Ant Design 5、ECharts 5、echarts-for-react、TypeScript 5、tsx、concurrently），统一脚本（dev/build/start）
- `tsconfig.json` — 覆盖 backend + frontend 的 TypeScript 配置（含 jsx: react-jsx）
- `migrations/001_create_risk_items.sql` — 数据库迁移文件

**商机模块**（迁移自 wi-t1000040）：
- `backend/src/config.ts` — 统一配置（合并商机+周报配置项）
- `backend/src/types.ts` — 共享类型定义
- `backend/src/index.ts` — Hono 统一入口，挂载 `/api/opportunities/*`、`/api/weekly-report`、`/api/health`，配置 `serveStatic` 托管 `dist/`
- `backend/src/db/database.ts` — SQLite 初始化与迁移
- `backend/src/readers/ExcelReader.ts`、`FolderScanner.ts`、`WorkspaceMemberResolver.ts`
- `backend/src/routes/opportunities.ts` — 商机 API 路由
- `backend/src/services/OpportunityService.ts`、`RiskItemService.ts`、`StatsService.ts`

**周报模块**（迁移自 wi-t1000042，原生 http 迁移为 Hono 路由）：
- `backend/src/routes/weekly-report.ts` — Hono 路由
- `backend/src/services/weekly-report/cache.ts`、`reportAggregator.ts`、`projectScanner.ts`、`progressParser.ts`、`aiDetector.ts`、`customerListParser.ts`、`projectMatcher.ts`

**验证结果**：

| 检查项 | 状态 | 命令 | 退出码 |
|--------|------|------|--------|
| TypeScript 类型检查 | passed | `npx tsc -p tsconfig.json --noEmit` | 0 |
| API 健康检查 | passed | `Invoke-WebRequest http://localhost:3999/api/health` | 0 |
| 商机列表 API | passed | `Invoke-WebRequest http://localhost:3999/api/opportunities` | 0 |
| 状态分布统计 API | passed | `Invoke-WebRequest http://localhost:3999/api/opportunities/stats/status` | 0 |
| Agent 统计 API | passed | `Invoke-WebRequest http://localhost:3999/api/opportunities/stats/agents` | 0 |
| 周报数据 API | passed | `Invoke-WebRequest http://localhost:3999/api/weekly-report` | 0 |

### T02：统一 React 前端

**目标**：实现统一 React SPA 前端，创建平台外壳提供两级导航（菜单 → Tab），迁移四个已有功能页面组件。

**已创建文件**：

**平台外壳**：
- `frontend/App.tsx` — 统一外壳（顶部标题栏"原生平台方案组综合管理平台" + 水平菜单导航 2 个菜单项）
- `frontend/main.tsx` — React 入口，配置 ConfigProvider（zhCN locale）
- `frontend/config.ts` — 前端配置

**商机前端组件**（迁移自 wi-t1000040）：
- `frontend/pages/Tab1OpportunityTable.tsx` — 重点商机最新进展
- `frontend/pages/Tab2StageTracking.tsx` — 重点商机分阶段跟踪
- `frontend/pages/Tab3AgentVolcano.tsx` — 重点Agent场景应用火山图
- `frontend/components/AgentVolcanoChart.tsx`、`RiskEditableCell.tsx`、`StateContainer.tsx`、`StatusBarChart.tsx`、`StatusScatterChart.tsx`
- `frontend/api/`、`frontend/hooks/`、`frontend/types/` — API 调用、Hook 和类型定义

**周报前端组件**（迁移自 wi-t1000042）：
- `frontend/pages/WeeklyReportPage.tsx` — 团队周报进展与计划

**前端项目文件**：
- `index.html` — Vite 入口 HTML
- `vite.config.ts` — Vite 配置（开发代理 /api → http://localhost:3000，构建输出 dist/）

**验证结果**：

| 检查项 | 状态 | 命令 | 退出码 |
|--------|------|------|--------|
| TypeScript 类型检查 | passed | `npx tsc -p tsconfig.json --noEmit` | 0 |
| Vite 构建 | passed | `node frontend/node_modules/vite/bin/vite.js build` | 0 |

## 验收标准覆盖

| 验收标准 | T01 贡献 | T02 贡献 | 结论 |
|----------|----------|----------|------|
| AC-01：用户通过统一访问地址进入平台并看到导航结构 | 后端托管 SPA 静态文件，使统一访问地址可用 | 渲染统一导航结构（2 个菜单 + 默认选中菜单1） | 已覆盖 |
| AC-02：用户在"重点商机跟踪"菜单下可切换三个tab页 | 提供 Tab1/Tab2/Tab3 所需的商机 API | 实现菜单1 下 3 个 Tab 页切换 | 已覆盖 |
| AC-03：用户可切换到"团队周报进展与计划"菜单 | 提供菜单2 所需的周报 API | 实现切换到菜单2 展示周报内容 | 已覆盖 |

## 运行说明

- **开发模式**：`npm run dev`（concurrently 同时启动 Vite 和 Hono 后端）
- **生产构建**：`npm run build`（先 `vite build` 再 `tsc`）
- **生产启动**：`npm start`（`node dist/backend/src/index.js`，Hono 托管 `dist/` 静态文件）
- **访问地址**：`http://localhost:3000/`

## 注意事项

- 浏览器交互验证（AC-01、AC-02、AC-03）由后续 QA 阶段负责执行。
- 前端 node_modules 在结算时已清理以避免文件句柄溢出，运行前需执行 `npm install` 恢复依赖。
