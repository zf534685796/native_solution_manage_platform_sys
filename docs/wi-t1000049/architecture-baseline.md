# 系统设计

<!-- system-design: scope -->
## 1. 整体方案与设计基线

### 1.1 整体架构

本任务将任务1—6已完成的功能整合为"原生平台方案组综合管理平台"的统一入口。所有功能通过单一访问地址 `http://localhost:3000/` 提供，以两个子菜单组织已有功能，不新增业务逻辑。

整合方案为**单一全栈应用**：一个 Hono 服务端同时承载统一 API 和前端静态文件，一个 React SPA 提供两级导航（菜单 → Tab）和四个功能页面。各功能模块的前端组件和后端服务从已有工作项迁移合并，保持原有展示行为和数据来源不变。

```
http://localhost:3000/
│
├── Hono Server (PORT 3000)
│   ├── /api/opportunities/*        ← 商机模块 API（Excel + SQLite）
│   ├── /api/weekly-report          ← 周报模块 API（文件系统扫描）
│   ├── /api/health                 ← 健康检查
│   └── /* → index.html (SPA)       ← 前端静态托管
│
└── React SPA (Vite + Ant Design + ECharts)
    ├── 平台外壳（顶部标题栏 + 水平菜单导航）
    ├── 菜单1：重点商机跟踪
    │   ├── Tab1：重点商机最新进展    ← OpportunityTable 组件
    │   ├── Tab2：重点商机分阶段跟踪  ← StageTracking 组件 + ECharts
    │   └── Tab3：重点Agent场景应用火山图 ← AgentVolcanoChart 组件 + ECharts
    └── 菜单2：团队周报进展与计划
        └── WeeklyReportPage 组件
```

### 1.2 技术栈

| 层 | 技术 | 来源依据 |
|----|------|----------|
| 后端框架 | Hono 4 + @hono/node-server | wi-t1000040 已使用 Hono，比 wi-t1000042 的原生 http 更适合统一多路由 |
| 前端框架 | React 19 + Vite 6 | wi-t1000040 已使用 React 19 + Vite 6 |
| UI 组件库 | Ant Design 5 | wi-t1000040 和 wi-t1000042 均使用 Ant Design 5 |
| 图表库 | ECharts 5 + echarts-for-react | wi-t1000040 已使用，用于 Tab2 状态分布图和 Tab3 火山图 |
| 数据存储（商机风险） | SQLite（better-sqlite3） | wi-t1000040 已使用 SQLite 持久化风险事项 |
| 数据源（商机主数据） | Excel 文件 + 项目文件夹扫描 | wi-t1000040 已使用 ExcelReader + FolderScanner |
| 数据源（周报） | 文件系统目录扫描 + 缓存 | wi-t1000042 已使用 projectScanner + cache |
| 开发工具 | TypeScript 5 + tsx + concurrently | 两个已有工作项均使用 |
| 包管理器 | npm | 两个已有工作项均使用 |

### 1.3 数据归属

| 数据 | 权威归属 | 持久化方式 |
|------|----------|------------|
| 商机主数据（客户、项目、阶段、Agent） | Excel 文件 + 项目文件夹 | 只读外部数据源，每次请求读取或缓存 |
| 商机风险事项（用户编辑） | 应用内 SQLite | `data/key-opportunity.db`，版本化迁移 |
| 团队周报数据（项目进展、计划） | 外部文件系统目录 | 只读扫描 + 内存缓存，定时刷新 |

### 1.4 UI 全局基线

- **展示模板**：`saas-ops-console` — 管理控制台，左侧/水平导航 + 表格/图表主工作区。两个菜单切换 + Tab 页内切换属于典型的管理控制台导航模式。
- **视觉风格**：Modern SaaS — 柔和中性色、细边界、少阴影、中等圆角、清晰字体、一个主色（`#1677ff`）与状态色。与已有工作项的 Ant Design 默认主题一致。
- **组件体系**：Ant Design 5 — 复用已有工作项的 Tabs、Table、Form、Button、Tag、ConfigProvider（zhCN locale）等组件。
- **应用壳**：顶部标题栏（显示"原生平台方案组综合管理平台"）+ 水平菜单导航（2 个菜单项）+ 主工作区。
- **导航策略**：水平菜单切换菜单1/菜单2；菜单1内部使用 Ant Design Tabs 组件切换 3 个 Tab 页，切换不触发整页刷新。默认选中菜单1的第一个 Tab。
- **目标设备**：桌面 Web，最小宽度 1024px。
- **全局状态**：
  - 加载中：Ant Design Spin 组件
  - 空数据：Ant Design Empty 组件
  - 错误：Ant Design message 提示 + 错误边界
  - 成功：Ant Design message.success 提示

### 1.5 运行约定

| 配置项 | 环境变量 | 默认值 | 说明 |
|--------|----------|--------|------|
| 服务端口 | `PORT` | `3000` | 统一访问端口 |
| 商机数据库路径 | `DB_PATH` | `data/key-opportunity.db` | SQLite 文件路径 |
| Excel 文件路径 | `EXCEL_PATH` | （空，运行时按规则查找） | 商机主数据 Excel |
| 项目文件夹路径 | `PROJECT_FOLDER_PATH` | （空，运行时按规则查找） | 商机项目文件夹 |
| 周报数据源目录 | `DATA_SOURCE_DIR` | 硬编码路径（同 wi-t1000042） | 周报扫描根目录 |
| 周报刷新周期 | `REFRESH_INTERVAL_MS` | `1800000`（30 分钟） | 周报缓存刷新间隔 |
| Vite 开发端口 | — | `5173` | 前端开发服务器 |
| 开发代理目标 | `VITE_PROXY_TARGET` | `http://localhost:3000` | Vite 开发时 /api 代理 |

**启动命令**：
- 开发：`npm run dev`（concurrently 同时启动 Vite 和 Hono 后端）
- 生产构建：`npm run build`（先 `vite build` 再 `tsc`）
- 生产启动：`npm start`（`node dist/backend/src/index.js`，Hono 托管 `dist/` 静态文件）

**隔离测试**：使用空闲端口 `PORT=3999` 和临时 `DB_PATH=data/test-key-opportunity.db`；测试脚本负责启动和清理。

<!-- system-design: architecture-boundaries -->
## 2. 领域责任、模块边界与接口摘要

### 2.1 模块划分

统一平台包含三个模块，各自拥有独立的数据来源和服务逻辑：

| 模块 | 职责 | 数据来源 | 对应工作项 |
|------|------|----------|------------|
| 商机模块 | 提供重点商机的列表展示、分阶段跟踪图表、Agent 火山图、风险事项编辑 | Excel + 项目文件夹 + SQLite | wi-t1000040 |
| 周报模块 | 扫描项目文件夹中的周报文件，聚合展示本周完成与下周计划 | 文件系统目录 + 内存缓存 | wi-t1000042 |
| 平台外壳 | 统一导航、菜单切换、Tab 切换、布局和全局状态 | 无独立数据 | 本任务新建 |

### 2.2 接口摘要

所有 API 均以 `/api` 为前缀，由统一 Hono 服务端承载。

| 接口 | 方法 | 路径 | 用途 | 调用方 |
|------|------|------|------|--------|
| 商机列表 | GET | `/api/opportunities` | 获取重点商机列表（规则筛选 + 映射 + 关联） | Tab1 前端 |
| 风险事项保存 | PUT | `/api/opportunities/risk` | 保存指定商机的风险事项（≤200 字符） | Tab1 前端 |
| 状态分布统计 | GET | `/api/opportunities/stats/status` | 获取商机状态分布数据 | Tab2 前端 |
| Agent 统计 | GET | `/api/opportunities/stats/agents` | 获取 Agent 场景应用统计（含相似名合并） | Tab3 前端 |
| 周报数据 | GET | `/api/weekly-report` | 获取聚合后的团队周报进展与计划 | 菜单2 前端 |
| 健康检查 | GET | `/api/health` | 服务健康状态 | 运维 |

### 2.3 前端模块边界

| 前端模块 | 组件 | 来源 | 独立数据/状态 |
|----------|------|------|---------------|
| Tab1：重点商机最新进展 | `Tab1OpportunityTable.tsx` + `RiskEditableCell.tsx` | wi-t1000040 | 调用 `/api/opportunities` 和 `/api/opportunities/risk` |
| Tab2：重点商机分阶段跟踪 | `Tab2StageTracking.tsx` + `StatusBarChart.tsx` + `StatusScatterChart.tsx` | wi-t1000040 | 调用 `/api/opportunities/stats/status` |
| Tab3：重点Agent场景应用火山图 | `Tab3AgentVolcano.tsx` + `AgentVolcanoChart.tsx` | wi-t1000040 | 调用 `/api/opportunities/stats/agents` |
| 菜单2：团队周报 | `WeeklyReportPage.tsx` 及其子组件 | wi-t1000042 | 调用 `/api/weekly-report` |
| 平台外壳 | `App.tsx`（新建） | 本任务 | 管理 activeMenu 和 activeTab 状态 |

### 2.4 后端模块边界

| 后端模块 | 服务类 | 来源 | 独立数据/事实 |
|----------|--------|------|---------------|
| 商机服务 | `OpportunityService` + `RiskItemService` + `StatsService` | wi-t1000040 | Excel 读取、文件夹扫描、SQLite 风险持久化 |
| 商机数据读取 | `ExcelReader` + `FolderScanner` + `WorkspaceMemberResolver` | wi-t1000040 | 只读外部数据源 |
| 周报服务 | `cache` + `reportAggregator` + `projectScanner` + `progressParser` + `aiDetector` + `customerListParser` + `projectMatcher` | wi-t1000042 | 文件系统扫描、内存缓存、定时刷新 |
| 平台入口 | `index.ts`（新建，合并两个后端入口） | 本任务 | Hono app 装配、路由挂载、静态文件托管 |

### 2.5 整合策略

- **后端合并**：以 Hono 为统一服务端，将 wi-t1000040 的商机路由（`/api/opportunities/*`）和 wi-t1000042 的周报路由（`/api/weekly-report`）挂载到同一 Hono 实例。wi-t1000042 的原生 http 服务逻辑迁移为 Hono 路由。
- **前端合并**：以 wi-t1000040 的前端结构为基线（React 19 + Vite + Ant Design + ECharts），将 wi-t1000042 的 `WeeklyReportPage` 组件及其依赖迁移进来。新建统一 `App.tsx`，在外层添加菜单导航，内层复用已有的 Tabs 结构。
- **配置合并**：统一 `config.ts` 合并两个工作项的配置项（PORT、DB_PATH、EXCEL_PATH、PROJECT_FOLDER_PATH、DATA_SOURCE_DIR、REFRESH_INTERVAL_MS）。
- **目录结构**：采用 wi-t1000040 的 `backend/src` + `frontend` 布局，周报后端服务迁移至 `backend/src/services/weekly-report/`。

### 2.6 项目目录结构

```
repo_6ab1e874b3735342/
├── backend/
│   └── src/
│       ├── config.ts              # 统一配置（合并商机+周报）
│       ├── index.ts               # Hono 入口（合并路由+静态托管）
│       ├── types.ts               # 共享类型
│       ├── db/
│       │   └── database.ts        # SQLite 初始化与迁移
│       ├── readers/
│       │   ├── ExcelReader.ts
│       │   ├── FolderScanner.ts
│       │   └── WorkspaceMemberResolver.ts
│       ├── routes/
│       │   ├── opportunities.ts   # 商机 API 路由
│       │   └── weekly-report.ts   # 周报 API 路由（从 wi-t1000042 迁移）
│       └── services/
│           ├── OpportunityService.ts
│           ├── RiskItemService.ts
│           ├── StatsService.ts
│           └── weekly-report/     # 周报服务模块（从 wi-t1000042 迁移）
│               ├── cache.ts
│               ├── reportAggregator.ts
│               ├── projectScanner.ts
│               ├── progressParser.ts
│               ├── aiDetector.ts
│               ├── customerListParser.ts
│               └── projectMatcher.ts
├── frontend/
│   ├── App.tsx                    # 统一外壳（菜单导航 + Tab 切换）
│   ├── main.tsx
│   ├── config.ts
│   ├── api/
│   ├── hooks/
│   ├── types/
│   ├── pages/
│   │   ├── Tab1OpportunityTable.tsx
│   │   ├── Tab2StageTracking.tsx
│   │   ├── Tab3AgentVolcano.tsx
│   │   └── WeeklyReportPage.tsx   # 从 wi-t1000042 迁移
│   └── components/
│       ├── AgentVolcanoChart.tsx
│       ├── RiskEditableCell.tsx
│       ├── StateContainer.tsx
│       ├── StatusBarChart.tsx
│       └── StatusScatterChart.tsx
├── data/                          # SQLite 数据库目录
├── migrations/                    # 数据库迁移文件
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── docs/
    └── wi-t1000049/
        └── architecture-baseline.md  # 本文档
```

### 2.7 验收对应

本任务验收依赖浏览器交互验证（AC-01、AC-02、AC-03），无自动推进或异步事件。验证时通过 `npm run dev` 或 `npm start` 启动服务后，在浏览器中打开 `http://localhost:3000/` 执行交互验证：
- AC-01：访问首页确认导航结构和默认菜单。
- AC-02：在菜单1下依次点击三个 Tab，确认内容切换。
- AC-03：切换到菜单2，确认周报内容展示。
