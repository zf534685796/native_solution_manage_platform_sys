# 开发任务编排

<!-- sourcePlanId: plan:a021a8a2-c83e-414a-87ab-0bdf76760abe | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | 前端实现：3 个 Tab 页签（商机进展表格、分阶段跟踪图表、Agent 火山图）及风险事项行内编辑 | spawn_task | - | engineering.implementation |
| T02 | 后端实现：Hono 服务、Excel 解析、文件夹扫描、成员解析、风险事项 CRUD、统计计算及项目配置 | spawn_task | - | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>前端实现：3 个 Tab 页签（商机进展表格、分阶段跟踪图表、Agent 火山图）及风险事项行内编辑<br/>spawn_task"]
  task1["T02<br/>后端实现：Hono 服务、Excel 解析、文件夹扫描、成员解析、风险事项 CRUD、统计计算及项目配置<br/>spawn_task"]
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

基于已批准的技术契约实现「重点商机跟踪」前端 SPA（React + Vite + Ant Design + ECharts），包含 3 个 Tab 子页签：

- **Tab 1 重点商机最新进展：** 表格展示 9 列字段（序号、客户名称、项目名称、预算金额范围、机构销售对接人、机构FDE对接人、总部FDE负责人、当前状态、风险事项），其中风险事项支持行内编辑保存（≤200 字符），调用 `PUT /api/opportunities/risk`。
- **Tab 2 重点商机分阶段跟踪：** 左右分布布局，左侧散点图（横轴=状态维度，纵轴=项目点，同状态多项目垂直排列，标注客户名称），右侧柱状图（横轴=状态维度，纵轴=项目数量）。
- **Tab 3 重点 Agent 场景应用火山图：** 火山图（横轴=合并后 Agent 名称，纵轴=出现次数）。

## API 对接

严格遵循 `technical-contract.md` 第 1 节定义的 4 个端点：
- `GET /api/opportunities` — Tab 1 表格数据
- `PUT /api/opportunities/risk` — 风险事项保存
- `GET /api/opportunities/stats/status` — Tab 2 状态分布
- `GET /api/opportunities/stats/agents` — Tab 3 Agent 统计

前端基于契约定义的 TypeScript 类型对接，不自行发明 API 行为。数据流遵循契约第 4 节。

## 验证

- 运行 `npm run build`（Vite 构建）确认前端编译通过
- 运行前端类型检查确认类型安全
- 验证 Tab 1/2/3 组件能正确渲染契约示例数据（使用 Mock 数据）
- 风险事项编辑组件 ≤200 字符限制生效

## 写入范围

- 前端源码目录：`frontend/`、`components/`、`pages/`、`styles/`
- 前端配置文件：`vite.config.ts`、`index.html`
- 前端入口与路由：`frontend/` 下的 App、Tab 组件、API client

> 注意：`package.json`、`package-lock.json`、`tsconfig.json`、`README.md` 由后端任务 T02 统一管理（作为运行时宿主），前端依赖通过契约约定声明。

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02
- AC-03
- AC-04

**输入**

- docs/wi-t1000040/technical-contract.md
- docs/wi-t1000040/architecture-baseline.md
- docs/wi-t1000040/requirements.md

**产物**

- frontend/

**可写范围**

- frontend/
- vite.config.ts
- index.html
- components/
- pages/
- styles/

**阻塞码**

- （无）

### T02

**目标**

## 目标

基于已批准的技术契约实现「重点商机跟踪」后端服务（Hono / Node.js + better-sqlite3 + exceljs），作为运行时宿主托管前端静态文件并提供全部 API。

## API 实现

严格遵循 `technical-contract.md` 第 1 节定义的 4 个端点：
- `GET /api/opportunities` — 执行规则1筛选（集合A ∪ 集合B，去重）+ 规则2字段映射 + 规则3风险事项关联查询
- `PUT /api/opportunities/risk` — 风险事项保存（≤200 字符校验）
- `GET /api/opportunities/stats/status` — 状态分布统计
- `GET /api/opportunities/stats/agents` — Agent 统计（含相似名称合并）

## 模块实现

遵循架构基线第 2.2 节后端模块职责：
- **OpportunityService：** Excel 读取、文件夹扫描、成员列表获取、规则1筛选并集去重、规则2字段映射、规则3风险事项关联
- **RiskItemService：** 基于 better-sqlite3 的风险事项 CRUD，以 customer_name + project_name 为唯一键
- **StatsService：** 状态分布统计、Agent 场景统计含相似名称合并（拆分→清洗→后缀去除→精确匹配合并）
- **ExcelReader：** 使用 exceljs 解析《FDE客户名单盘点.xlsx》，按中文列名映射
- **FolderScanner：** 扫描本地项目文件夹子目录提取项目名称
- **WorkspaceMemberResolver：** 获取工作空间成员列表，失败时降级为仅按固定三人筛选

## 数据库

- SQLite 迁移文件 `migrations/001_create_risk_items.sql`（架构基线第 4.2 节 DDL）
- 服务启动时自动创建 `data/` 目录并执行迁移

## 项目配置（宿主职责）

- 管理 `package.json`（前端+后端全部依赖）、`tsconfig.json`、`README.md`
- `npm start` 启动 Hono 后端（含前端静态文件托管）
- `npm run dev` 同时启动前端 Vite dev server 和后端开发模式
- 环境变量：PORT(默认3000)、DB_PATH、EXCEL_PATH、PROJECT_FOLDER_PATH、WORKSPACE_MEMBER_SOURCE、WORKSPACE_MEMBER_CONFIG

## 验证

- 运行 `npm run build` 确认整体构建通过（含前端构建产物）
- 运行后端类型检查或 Node 语法检查
- API 单元测试：使用测试 Excel 文件和测试数据库验证 4 个端点的正确响应
- 规则1筛选去重逻辑验证
- 风险事项 CRUD + 200 字符限制验证
- Agent 相似名称合并逻辑验证

## 写入范围

- 后端源码目录：`backend/`
- 数据库迁移：`migrations/`
- 脚本目录：`scripts/`
- 项目配置：`package.json`、`tsconfig.json`、`README.md`

## 跨任务协调

- T01（前端）负责前端源码和 vite.config.ts；本任务负责项目级配置和后端代码
- 整包 `npm run build` 产出合并构建产物
- 最终 E2E 验证由后续 QA 阶段负责

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02
- AC-03
- AC-04

**输入**

- docs/wi-t1000040/technical-contract.md
- docs/wi-t1000040/architecture-baseline.md
- docs/wi-t1000040/requirements.md

**产物**

- backend/
- migrations/

**可写范围**

- backend/
- migrations/
- package.json
- tsconfig.json
- README.md
- scripts/

**阻塞码**

- （无）
