# 开发任务编排

<!-- sourcePlanId: plan:6e9d1e0a-ee65-4744-9c69-2d77e9c5c5b8 | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | 后端服务：数据源读取、进展文本解析、客户名单匹配、AI判定、报告聚合、API端点与30分钟定时刷新 | spawn_task | - | engineering.implementation |
| T02 | 前端SPA：周报表格页面（9列固定顺序）、本周时间范围展示、5分钟轮询刷新与数据未更新降级提示 | spawn_task | - | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>后端服务：数据源读取、进展文本解析、客户名单匹配、AI判定、报告聚合、API端点与30分钟定时刷新<br/>spawn_task"]
  task1["T02<br/>前端SPA：周报表格页面（9列固定顺序）、本周时间范围展示、5分钟轮询刷新与数据未更新降级提示<br/>spawn_task"]
  finish(["完成"])
  start --> task0
  start --> task1
  task0 --> finish
  task1 --> finish
```

## 任务契约

### T01

**目标**

## 后端实现目标

实现 Hono (Node.js) 后端服务，读取本地项目目录与客户名单表，解析进展说明文本，聚合为结构化周报数据并通过 API 提供。

### 实现范围

1. **项目目录扫描器**：扫描 `DATA_SOURCE_DIR` 根目录，识别 `有进展--`/`无进展--` + 三位序号开头的项目子文件夹，提取序号与项目名称（去前缀与【】阶段描述），按序号升序排列。
2. **进展文本解析器**：在项目文件夹第一层定位进展说明 `.txt`（优先文件名含「进展情况」者，多个取最近修改；无则取同时含「本周」「下周」的 .txt；无则视为未提交）。解析最靠前的「本周」块与对应「下周」块；提炼本周进展要点为 1-3 个、合计≤100字（含标点）；从本周/下周块中识别风险关键词提取风险短句；下周计划逐条保留。
3. **客户名单解析器**：使用 xlsx (SheetJS) 解析 `FDE客户名单盘点.xlsx`，处理「机构」列合并单元格向下继承，提取客户名称、机构、销售、机构FDE、本部FDE。
4. **项目-客户匹配器**：按客户主体名称将项目与名单表记录匹配（非字符串完全相等），输出机构、销售人员、灵基FDE对接顾问（机构FDE+本部FDE合并、「、」分隔），未匹配显示「未匹配」/「未配置」。
5. **AI判定器**：四级判定顺序输出「是」/「否」（否认→进展含关键词→名单表有FDE→否）。
6. **报告聚合器**：整合以上模块，按系统当前日期计算周一至周日（YYYY-MM-DD ~ YYYY-MM-DD），生成完整 WeeklyReportData。
7. **内存缓存与刷新调度器**：启动时立即读取并缓存；setInterval 每 `REFRESH_INTERVAL_MS`（默认30分钟）重读；读取失败保留旧缓存并标记 `dataStale: true`。
8. **API端点**：`GET /api/weekly-report` 返回缓存数据；`POST /api/test/refresh` 立即触发刷新（测试用）；生产环境静态托管前端构建产物。

### 验证

- TypeScript 类型检查通过（`tsc --noEmit`）
- 后端服务可启动并监听 `PORT`（默认3000）
- `GET /api/weekly-report` 返回符合 technical-contract.md 定义的 WeeklyReportResponse 结构
- `POST /api/test/refresh` 返回 RefreshResponse 结构
- 验证返回数据包含12行、序号连续、字段取值符合需求规则

### 写入范围

- `backend/`：所有后端源码
- `package.json`：项目依赖与脚本（前后端共用，后端拥有）
- `tsconfig.json`：TypeScript 基础配置
- `config/`：配置文件
- `scripts/`：构建/启动辅助脚本

### 跨任务协作

- 与 T02 共享 technical-contract.md 中的 API 契约定义
- 拥有 `package.json` 与 `tsconfig.json`，T02 前端依赖通过 root package.json 安装
- 生产构建：T01 后端静态托管 T02 前端构建产物（`frontend/dist`）
- 后续 QA 负责端到端集成验证

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07

**输入**

- docs/wi-t1000042/requirements.md
- docs/wi-t1000042/architecture-baseline.md
- docs/wi-t1000042/technical-contract.md

**产物**

- backend/

**可写范围**

- backend/
- package.json
- tsconfig.json
- config/
- scripts/

**阻塞码**

- （无）

### T02

**目标**

## 前端实现目标

实现 React + Vite SPA 前端页面，展示「重点项目进展：本周完成与下周计划」周报视图，使用 Ant Design Table 呈现9列数据，支持自动轮询刷新与降级展示。

### 实现范围

1. **周报页面（WeeklyReportPage）**：
   - 标题栏显示「重点项目进展：本周完成与下周计划」+ 本周时间范围（来自 API `weekRange`，格式 YYYY-MM-DD ~ YYYY-MM-DD）
   - Ant Design Table，9列固定顺序：序号、项目名称、机构、是否包括灵基AI（Tag标签区分是/否）、销售人员、灵基FDE对接顾问、本周进展要点（多要点换行、可截断悬停显示全文）、风险关注点、下周推进计划（多条换行、可截断悬停显示全文）
   - 显示最后更新时间（`lastUpdated`）

2. **数据获取与轮询**：
   - 页面加载时请求 `GET /api/weekly-report`
   - 之后每5分钟（300000ms）轮询同一端点
   - 页面关闭时停止轮询

3. **状态展示**：
   - 加载中：Spin 加载态
   - 空数据：「暂无项目数据」空态
   - 数据未更新（`dataStale: true`）：顶部 Alert 提示横幅「数据源暂时不可用，当前展示最近一次成功获取的数据」
   - 成功：表格正常渲染

4. **API 类型定义**：基于 technical-contract.md 中的 WeeklyReportResponse / WeeklyReportItem 定义 TypeScript 类型，不臆造 API 行为。

### 验证

- TypeScript 类型检查通过（`tsc --noEmit`）
- Vite 构建成功（`vite build`）
- 页面可正常渲染，表格列顺序与数量正确
- 轮询逻辑正确实现
- 降级提示横幅在 `dataStale: true` 时正确显示

### 写入范围

- `frontend/`：所有前端源码（React 组件、类型定义、样式）
- `index.html`：SPA 入口 HTML
- `vite.config.ts`：Vite 构建配置

### 跨任务协作

- 使用 technical-contract.md 中的 API 契约定义类型，基于 contract-based types 实现
- 不拥有 `package.json`（T01 拥有），前端依赖通过 root package.json 安装
- 构建产物输出到 `frontend/dist`，由 T01 后端静态托管
- 后续 QA 负责端到端集成验证

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01
- AC-06
- AC-07

**输入**

- docs/wi-t1000042/requirements.md
- docs/wi-t1000042/architecture-baseline.md
- docs/wi-t1000042/technical-contract.md

**产物**

- frontend/

**可写范围**

- frontend/
- index.html
- vite.config.ts

**阻塞码**

- （无）
