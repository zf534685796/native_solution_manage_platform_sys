# 系统设计

<!-- system-design: scope -->
## 1. 整体方案与设计基线

### 1.1 应用概述

「重点商机跟踪」是一个全栈 Web 应用，通过 3 个 Tab 页签集中展示重点商机的最新进展、分阶段状态分布和 Agent 场景应用需求，帮助管理者快速掌握重点商机全貌并维护风险事项。

### 1.2 技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 前端框架 | React + Vite (SPA) | 单页应用 |
| UI 组件体系 | Ant Design (`antd` + `@ant-design/icons`) | 管理工作台默认方案 |
| 图表库 | ECharts (`echarts` + `echarts-for-react`) | 支持散点图、柱状图、火山图 |
| 后端框架 | Hono (Node.js) | 轻量 Web 服务 |
| 数据库 | SQLite (via `better-sqlite3`) | 文件数据库，持久化风险事项 |
| Excel 解析 | `exceljs` | 服务端读取《FDE客户名单盘点.xlsx》 |
| 包管理器 | npm | |

### 1.3 数据库方案与 CommonApp 评估

**CommonApp dbkit 评估结论：** 对 `dbkit@0.2.0`（manifest SHA-256: `f343ad1fc6ceae6843b0c43efc72f6c59c568f826619570f0808c017ec06eec6`，status: ready）进行了候选评估。workspace-init 初始化时因仓库已有 `README.md` 与脚手架模板生成的 `ReadMe.md` 发生大小写冲突（Windows 文件系统大小写不敏感），初始化被阻塞并已回滚。

**降级决策：** 不使用 dbkit，改为项目内直接使用 `better-sqlite3`（dbkit 的运行时依赖）实现 SQLite 持久化。项目内实现承担以下边界：
- 数据库初始化与连接管理：直接使用 `better-sqlite3` API
- 版本化迁移：使用 SQL 迁移文件，服务启动时执行
- 查询与事务：使用 prepared statements

**未选择其他 CommonApp 模块：**
- authkit/userkit/permissionkit：需求未要求用户认证、权限体系或登录功能。
- attachment：数据源为本地文件系统路径，由后端直接读取。
- auditkit：需求未要求审计日志。

### 1.4 数据归属

| 数据 | 权威来源 | 归属层 | 持久化 |
|------|----------|--------|--------|
| 商机基础字段（客户名称、项目名称、预算金额范围、机构销售对接人、机构FDE对接人、总部FDE负责人、当前状态、亮点/智能体） | 《FDE客户名单盘点.xlsx》(DS-2) | 后端（文件读取） | 否，每次请求实时读取 |
| 本地项目文件夹清单 | `D:\【04】2027年管理例行事项\2026年12月重点跟进项目`(DS-1) | 后端（文件系统扫描） | 否，每次请求实时扫描 |
| 工作空间成员列表 | 工作空间系统（外部集成） | 后端（集成获取） | 否，动态获取 |
| 风险事项内容 | 用户手工录入 | 后端（SQLite） | 是，better-sqlite3 持久化 |
| 状态分布统计（Tab 2） | 派生自商机数据 | 前端计算 | 否 |
| Agent 场景统计（Tab 3） | 派生自商机数据（含相似名称合并） | 后端计算 | 否 |

### 1.5 运行约定

- **常规启动命令：** `npm start`（启动 Hono 后端服务，含前端静态文件托管）
- **开发模式：** `npm run dev`（前端 Vite dev server + 后端开发模式）
- **监听端口：** `PORT` 环境变量，默认 `3000`
- **数据库路径：** `DB_PATH` 环境变量，默认 `./data/key-opportunity.db`
- **数据库初始化：** 启动时自动创建 `data/` 父目录并运行 SQL 迁移脚本
- **测试数据库：** 验证时通过 `DB_PATH=./data/test.db` 覆盖，使用空闲端口

### 1.6 验收可重复性

| AC | 验证方式 |
|----|----------|
| AC-01 | 预置：在 `DB_PATH` 指定的数据库中运行迁移；后端能读取测试用 Excel 文件和测试目录。验证：GET /api/opportunities 返回筛选后的商机列表，字段完整 |
| AC-02 | 预置：启动服务。验证：PUT /api/opportunities/risk 保存风险事项，GET /api/opportunities 能读回；超过 200 字符时返回校验错误 |
| AC-03 | 预置：同 AC-01。验证：GET /api/opportunities/stats/status 返回状态分布数据，前端渲染散点图和柱状图 |
| AC-04 | 预置：同 AC-01。验证：GET /api/opportunities/stats/agents 返回合并后的 Agent 统计数据，前端渲染火山图 |

<!-- system-design: architecture-boundaries -->
## 2. 领域责任、模块边界与接口摘要

### 2.1 系统架构

```
┌─────────────────────────────────────────────────┐
│                   前端 (React SPA)                │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Tab 1    │  │ Tab 2    │  │ Tab 3         │  │
│  │ 商机进展  │  │ 分阶段   │  │ Agent火山图   │  │
│  │ 表格     │  │ 散点+柱状 │  │              │  │
│  └────┬─────┘  └────┬─────┘  └──────┬────────┘  │
│       └──────┬──────┴───────────────┘            │
│         HTTP API (fetch)                          │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────┴────────────────────────────────┐
│              后端 (Hono / Node.js)               │
│                                                   │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────┐ │
│  │ 商机数据模块 │  │ 风险事项模块  │  │ 统计模块 │ │
│  │ Opportunity │  │ RiskItem     │  │ Stats   │ │
│  └──────┬──────┘  └──────┬───────┘  └────┬────┘ │
│         │                │               │       │
│  ┌──────┴──────┐  ┌──────┴───────┐       │      │
│  │ Excel 读取  │  │ better-sqlite3│      │      │
│  │ 文件夹扫描  │  │              │       │      │
│  │ 成员列表获取 │  │              │       │      │
│  └─────────────┘  └──────────────┘       │      │
└───────────────────────────────────────────┘
```

### 2.2 模块职责

#### 前端模块

| 模块 | 职责 | 数据归属 |
|------|------|----------|
| Tab1OpportunityTable | 重点商机最新进展表格，含风险事项行内编辑 | 从后端获取，风险事项编辑提交后端 |
| Tab2StageTracking | 左右分布展示散点图和柱状图 | 从后端获取统计数据 |
| Tab3AgentVolcano | Agent 场景应用火山图 | 从后端获取 Agent 统计数据 |
| AppShell | 应用外壳，Tab 导航，全局状态管理 | — |

#### 后端模块

| 模块 | 职责 | 唯一数据归属 |
|------|------|-------------|
| OpportunityService | 读取 Excel、扫描文件夹、获取成员列表、执行规则1筛选并集去重、执行规则2字段映射 | 商机基础数据（实时） |
| RiskItemService | 风险事项的读取和保存（CRUD），基于 customer_name + project_name 关联 | 风险事项持久化数据 |
| StatsService | 状态分布统计（Tab 2）、Agent 场景统计含相似名称合并（Tab 3） | 派生统计数据 |
| ExcelReader | 解析《FDE客户名单盘点.xlsx》，按行列映射为结构化数据 | — |
| FolderScanner | 扫描本地项目文件夹，提取项目名称 | — |
| WorkspaceMemberResolver | 获取当前工作空间的成员列表 | — |

### 2.3 接口摘要

| 方法 | 路径 | 用途 | 调用方向 |
|------|------|------|----------|
| GET | `/api/opportunities` | 获取规则1筛选后的重点商机列表（含风险事项） | 前端 → 后端 |
| PUT | `/api/opportunities/risk` | 保存风险事项（≤200字符） | 前端 → 后端 |
| GET | `/api/opportunities/stats/status` | 获取状态分布统计数据（散点图+柱状图） | 前端 → 后端 |
| GET | `/api/opportunities/stats/agents` | 获取 Agent 场景统计数据（火山图，含相似名称合并） | 前端 → 后端 |

> 字段级 API 契约（method/path、请求/响应字段、类型、可空性、错误码、ID 对照表）详见 `technical-contract.md`。

## 3. UI 设计基线

### 3.1 全局 UI 决策

| 维度 | 决策 | 依据 |
|------|------|------|
| 应用/业务模板 | `dashboard` | 3 个 Tab 集中展示商机指标、分布图表和明细 |
| 展示模板 | `command-center-dashboard` | 核心动作为查看指标、趋势和异常分布（Tab 2/3 图表），Tab 1 为明细表格联动 |
| 视觉风格 | Modern SaaS | 通用业务管理应用默认值；柔和中性色、细边界、少阴影、中等圆角、一个主色与状态色 |
| 组件体系 | Ant Design (`antd` + `@ant-design/icons`) | 新建 React 管理工作台默认方案 |
| 图表体系 | ECharts (`echarts` + `echarts-for-react`) | 支持散点图、柱状图、火山图（自定义系列） |
| 目标设备 | 桌面 Web | 需求未要求移动端/窄屏 |
| 应用壳 | 顶部标题栏 + Tab 导航 + 主工作区 | 3 Tab 切换，无侧栏导航 |
| 导航 | 顶部 Tab 页签 | 需求明确分为 3 个 Tab 子页签 |

### 3.2 页面布局

```
┌─────────────────────────────────────────────────────────┐
│  重点商机跟踪                                              │
│  [重点商机最新进展] [重点商机分阶段跟踪] [重点Agent场景应用]  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Tab 1: 表格区域                                          │
│  ┌──┬──────┬──────┬──────┬──────┬──────┬──────┬──────┐  │
│  │序│客户  │项目  │预算  │销售  │FDE   │总部  │当前  │  │
│  │号│名称  │名称  │范围  │对接人│对接人│FDE   │状态  │  │
│  ├──┼──────┼──────┼──────┼──────┼──────┼──────┼──────┤  │
│  │1 │...   │...   │...   │...   │...   │...   │...   │  │
│  │  │      │      │      │      │      │      │ 风险事项(可编辑)  │
│  └──┴──────┴──────┴──────┴──────┴──────┴──────┴──────┘  │
│                                                         │
│  Tab 2: 左右分布                                          │
│  ┌────────────────────┬────────────────────┐            │
│  │   散点图 (左)       │   柱状图 (右)       │            │
│  │   横轴: 状态        │   横轴: 状态        │            │
│  │   纵轴: 项目点      │   纵轴: 项目数量    │            │
│  └────────────────────┴────────────────────┘            │
│                                                         │
│  Tab 3: 火山图                                            │
│  ┌──────────────────────────────────────────┐            │
│  │   横轴: Agent/智能体名称(合并后)           │            │
│  │   纵轴: 出现次数                          │            │
│  └──────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────┘
```

### 3.3 全局状态

| 状态 | 处理 |
|------|------|
| 加载中 | 表格/图表区域显示 Ant Design `Spin` 加载指示器 |
| 空数据 | 显示"暂无重点商机数据"或"暂无统计数据"空态提示 |
| 错误 | 显示错误信息提示（Ant Design `message.error`），支持重试 |
| 保存成功 | 风险事项保存成功后显示 `message.success` 提示 |
| 保存失败 | 显示错误信息，表格编辑状态保持不丢失 |

### 3.4 Tab 1 表格交互细节

- 序号列自动生成行号，不参与排序
- 风险事项列：行内编辑（Ant Design `Typography.Paragraph` editable 或 `Input.TextArea`），限制 200 字符
- 表格支持按客户名称、当前状态列排序
- 表格支持横向滚动以适应 9 列宽度
- 预算金额范围、对接人等长文本列内容截断时提供 `Tooltip` 悬停显示全文

## 4. 数据模型与 ER 设计

### 4.1 ER 关系图

```
┌─────────────────────────────┐       ┌───────────────────────────┐
│     KeyOpportunity (商机)    │       │     RiskItem (风险事项)    │
│     [外部数据源，非持久化]    │       │     [SQLite 持久化]        │
├─────────────────────────────┤       ├───────────────────────────┤
│ customer_name    TEXT       │ 1:1   │ id              INTEGER PK │
│ project_name     TEXT       │◄─────►│ customer_name   TEXT (UK1)  │
│ budget_range     TEXT       │ 关联键:│ project_name    TEXT (UK1)  │
│ sales_contact    TEXT       │ 客户名称│ risk_content    TEXT ≤200  │
│ fde_contact      TEXT       │ +项目名│ updated_at      TEXT        │
│ hq_fde_owner     TEXT       │        └───────────────────────────┘
│ status           TEXT       │
│ agent_highlights TEXT       │
└─────────────────────────────┘
          ▲
          │ 数据来源
┌─────────┴──────────────────────────────────┐
│  DS-2: FDE客户名单盘点.xlsx (Excel读取)     │
│  DS-1: 本地项目文件夹 (文件系统扫描)         │
│  外部: 工作空间成员列表 (集成获取)            │
└────────────────────────────────────────────┘
```

### 4.2 数据库表设计

#### 表：`risk_items`（风险事项表）

风险事项为用户手工编辑保存的唯一持久化数据，以客户名称 + 项目名称作为业务唯一键关联商机。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | 自增主键 |
| `customer_name` | TEXT | NOT NULL | 客户名称，关联键组成部分 |
| `project_name` | TEXT | NOT NULL | 项目名称，关联键组成部分 |
| `risk_content` | TEXT | NOT NULL DEFAULT '' | 风险事项内容，最大 200 字符 |
| `updated_at` | TEXT | NOT NULL | 最近编辑时间（ISO 8601 格式） |

**约束：**
- `UNIQUE(customer_name, project_name)` — 每个商机（客户名称+项目名称）有且仅有一条风险事项记录
- `LENGTH(risk_content) <= 200` — 应用层校验，保存前截断或拒绝超长输入

**索引：**
- `idx_risk_items_lookup` ON `(customer_name, project_name)` — 查找和关联用唯一索引

**迁移文件：** `migrations/001_create_risk_items.sql`

```sql
CREATE TABLE IF NOT EXISTS risk_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  project_name TEXT NOT NULL,
  risk_content TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  UNIQUE(customer_name, project_name)
);
```

### 4.3 商机数据结构（非持久化）

商机数据从外部数据源实时读取，不持久化到数据库。以下为后端内存中的数据结构定义：

**KeyOpportunity（商机对象）：**

| 属性 | 类型 | 来源 | 可空 | 说明 |
|------|------|------|------|------|
| customerName | string | DS-2 | 是* | 客户名称 |
| projectName | string | DS-2 / DS-1 | 否 | 项目名称 |
| budgetRange | string | DS-2 | 是 | 预算金额范围 |
| salesContact | string | DS-2 | 是 | 机构销售对接人 |
| fdeContact | string | DS-2 | 是 | 机构FDE对接人 |
| hqFdeOwner | string | DS-2 | 是 | 总部FDE负责人 |
| status | string | DS-2 | 是 | 当前状态 |
| agentHighlights | string | DS-2 | 是 | 亮点/智能体 |
| riskContent | string | SQLite | 是 | 风险事项内容（关联查询） |

> *集合 B（文件夹来源）中不在 Excel 中的项目，customerName 等字段为空；projectName 为文件夹名称。

**去重规则：** 以 `customerName + projectName` 组合作为唯一标识。当两个来源存在相同组合时，以 DS-2（Excel）的数据为准，DS-1（文件夹）仅用于补充不在 Excel 中的项目。

### 4.4 派生统计结构

**StatusDistribution（状态分布，Tab 2）：**

| 属性 | 类型 | 说明 |
|------|------|------|
| status | string | 状态维度值 |
| count | number | 该状态下项目数量 |
| projects | Array<{customerName: string, projectName: string}> | 该状态下项目列表（散点图标注） |

**AgentStatistics（Agent 统计，Tab 3）：**

| 属性 | 类型 | 说明 |
|------|------|------|
| agentName | string | 合并后的 Agent/智能体名称 |
| count | number | 出现次数 |

### 4.5 Agent 名称相似合并规则

对"亮点/智能体"列中的名称执行以下合并步骤：

1. **拆分：** 单元格内可能包含多个 Agent 名称（以顿号、逗号、分号、换行等分隔符分隔），先拆分为独立名称。
2. **清洗：** 去除首尾空格；统一大小写为小写。
3. **后缀去除：** 去除常见后缀变体："智能体"、"agent"、"助手"、"bot"、"机器人"。
4. **精确匹配合并：** 清洗后的名称做精确匹配，相同名称合并计数。
5. **展示名称：** 合并后取首次出现的原始名称作为展示名称。

## 5. 外部集成

### 5.1 数据源集成

| 数据源 | 集成方式 | 配置 | 失败处理 |
|--------|----------|------|----------|
| 《FDE客户名单盘点.xlsx》(DS-2) | 后端使用 `exceljs` 读取 | 路径通过环境变量 `EXCEL_PATH` 配置 | 文件不存在时返回错误，前端显示数据源不可用提示 |
| 本地项目文件夹 (DS-1) | 后端使用 Node.js `fs` 扫描子目录 | 路径通过环境变量 `PROJECT_FOLDER_PATH` 配置 | 目录不存在时返回空列表，不影响 Excel 来源数据 |
| 工作空间成员列表 | 后端集成获取（WorkspaceMemberResolver） | 预留接口，可配置为本地文件或工作空间 API | 获取失败时使用空列表，仅按指定人员（张飞、李志强、齐欢欢）筛选 |

### 5.2 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3000` | 服务监听端口 |
| `DB_PATH` | `./data/key-opportunity.db` | SQLite 数据库路径 |
| `EXCEL_PATH` | — | 《FDE客户名单盘点.xlsx》路径 |
| `PROJECT_FOLDER_PATH` | — | 重点跟进项目文件夹路径 |
| `WORKSPACE_MEMBER_SOURCE` | `local` | 成员列表获取方式：`local`（本地配置）/ `api`（工作空间 API，预留） |
| `WORKSPACE_MEMBER_CONFIG` | — | 本地成员列表配置文件路径（当 `WORKSPACE_MEMBER_SOURCE=local` 时） |

### 5.3 成员匹配规则

规则1中"本空间所有成员"的获取与匹配：

1. **获取成员列表：** WorkspaceMemberResolver 根据配置获取成员名称列表。
2. **指定人员：** 固定包含「张飞」「李志强」「齐欢欢」。
3. **匹配范围：** 机构销售对接人、机构FDE对接人、总部FDE负责人三个字段中任一字段命中成员名称即纳入。
4. **匹配方式：** 精确匹配（去除首尾空格后全等比较）。

## 6. 架构决策记录

### ADR-01：Excel 数据实时读取而非持久化导入

**决策：** 商机基础数据每次请求从 Excel 实时读取，不导入数据库持久化。

**理由：** Excel 文件为权威数据源且定期更新；持久化导入会导致数据陈旧需手动同步；实时读取保证数据一致性。

**影响：** 每次请求需解析 Excel 文件，可接受（数据量在百行级别，解析延迟 <100ms）。如后续数据量增长可引入带 TTL 的内存缓存。

### ADR-02：风险事项独立持久化表

**决策：** 仅风险事项持久化到 SQLite，以 customer_name + project_name 作为业务唯一键关联商机。

**理由：** 风险事项是唯一需用户手工编辑保存的数据（规则3）；其他字段来自 Excel 实时读取，无需持久化。独立表避免与 Excel 数据冗余存储。

**影响：** Excel 中删除的项目其风险事项记录保留（孤儿数据），查询时左连接自动忽略无匹配商机的记录。可后续增加清理逻辑。

### ADR-03：CommonApp dbkit 降级为项目内 better-sqlite3

**决策：** 不使用 CommonApp dbkit 模块，改为项目内直接使用 `better-sqlite3`。

**背景：** workspace-init 初始化时，仓库已有 `README.md`（自动生成的占位文件）与脚手架模板生成的 `ReadMe.md` 发生大小写冲突（Windows 文件系统大小写不敏感），导致初始化被阻塞并回滚。该冲突属于工作区文件冲突，与 dbkit 模块可用性无关。

**降级可行性：** `better-sqlite3` 是 dbkit 的运行时依赖（`better-sqlite3: ^11.0.0 || ^12.0.0`），项目内直接使用可完全满足风险事项持久化需求（CRUD + 事务 + 迁移）。实现边界为：数据库连接管理、迁移执行和查询封装由项目内代码承担，而非 dbkit 抽象层。

**后续替换条件：** 当工作区文件冲突解决后，可在后续迭代中迁移至 dbkit 以获得统一的数据库管理抽象。
