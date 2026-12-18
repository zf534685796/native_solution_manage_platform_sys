# 系统设计

<!-- system-design: scope -->
## 1. 整体方案与设计基线

本工作项目前为空仓库（仅有 `README.md` 与 `docs/`），按新建应用设计。应用是一个商机跟踪看板，包含三个页签：「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」。

设计目标只有两点：一是「重点商机最新进展」在已有记录字段之外展示商机的「所属机构名称」，缺值时以「-」占位且不隐藏列、不隐藏记录；二是三个页签的数据由后端每 5 分钟刷新一次，前端每 5 分钟自动重新获取，页面展示的数据来自后端最近一次已完成的刷新。

### 1.1 技术栈与整体结构

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | React 18 + Vite + TypeScript，Ant Design 5（`antd`、`@ant-design/icons`） | 单页应用，三页签工作台 |
| 后端 | Node.js >= 20 + Hono（ESM） | 只读查询接口与刷新调度，同进程托管前端静态资源 |
| 持久层 | SQLite，CommonApp `dbkit` 0.2.0（`@commonapp/dbkit`，manifest sha256 `f343ad1fc6ceae6843b0c43efc72f6c59c568f826619570f0808c017ec06eec6`） | 源数据表 + 刷新快照表，版本化迁移 |
| 包管理 | npm | 新项目脚手架统一约定 |

后端是数据的唯一权威方：页面不自行计算业务数据，只渲染接口返回的刷新快照。前端不做本地持久化，也不缓存跨刷新周期的业务数据。

### 1.2 刷新与一致性模型

- 后端刷新任务固定周期 5 分钟（`300000` 毫秒），首次启动时若没有任何批次或最近批次已超过一个周期，立即刷新一次；之后按周期执行，禁止同一进程内并发重叠执行。
- 每次刷新把三个页签所需的数据重算为同一批次（`batchId` + `refreshedAt`），并在一个数据库事务内整体写入快照表；写入成功后才切换为「当前批次」，失败时保留上一批次并记录日志，页面继续展示上一批次数据。
- 三个页签的数据通过一个聚合只读接口一次返回，保证同一时刻页面上的三处数据来自同一批次，不出现批次混用。
- 接口同时返回 `refreshIntervalMs`（固定 `300000`）与 `nextRefreshAt`，前端以此作为轮询周期；前端每 5 分钟发起一次聚合请求，不使用多个接口分别轮询。
- 刷新口径沿用现有页签的数据来源与指标含义，本次设计不改变口径、指标定义与数据来源，只改变「所属机构名称」的展示与刷新频率。

### 1.3 全局 UI 基线

- 应用/业务模板：`dashboard`（指标、分布与明细一屏总览）。
- 展示模板：`command-center-dashboard`。应用壳为左侧导航 + 顶部上下文栏 + 主工作区；主工作区内用 Ant Design `Tabs` 承载三个页签，页签名称严格使用「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」。
- 视觉风格：Modern SaaS。深色侧栏、浅色内容区、细边界、少阴影、中等圆角，单一主色加状态色，动效短促且有反馈。禁止紫蓝渐变、玻璃拟态与装饰性 3D。
- 组件体系：Ant Design 5 + `@ant-design/icons`，Tab 内使用 `Table`、`Tag`、`Empty`、`Skeleton`、`Alert`、`Typography`。火山图使用项目内响应式 SVG 自绘，不引入额外图表库：每个 Agent 场景为一个数据点，横轴覆盖机构数、纵轴应用次数，按场景层级着色，坐标轴与点位按容器宽度自适应。
- 目标设备：桌面 Web。窄屏形态需求未规定，本次不作为验收范围；表格设置最小可读宽度并允许容器内横向滚动，避免挤压字段。
- 全局状态：
  - 加载中：首次加载用 `Skeleton`；后续轮询静默进行，不遮挡已有数据。
  - 空数据：该页签显示 `Empty`，其余页签不受影响。
  - 错误：顶部 `Alert` 提示刷新失败并保留上一批次数据，下一个周期自动重试，不提供手动刷新入口（需求未要求）。
  - 成功：正常渲染数据，顶部上下文栏展示「最近刷新时间」与「每 5 分钟自动刷新」说明。
- 「重点商机最新进展」列顺序：商机名称、所属机构名称、当前阶段、进展时间、进展内容、负责人。所属机构名称为普通属性列，缺值显示「-」，不隐藏列、不过滤记录。列内容过长时以省略加悬停标题展示全文。

<!-- system-design: architecture-boundaries -->
## 2. 领域责任、模块边界与接口摘要

### 2.1 分层与职责

```
浏览器 (React SPA, antd)
  └─ 每 5 分钟一次 GET /api/key-opportunities/dashboard
        └─ Hono 服务 (只读聚合查询)
              └─ 刷新调度器 (5 分钟周期 + 启动补齐 + 测试触发)
                    └─ dbkit / SQLite：源数据表 → 快照表（单事务原子切换）
```

- **前端展示层**：三个页签的渲染、字段映射（`orgName` 为空 → 「-」）、5 分钟轮询与卸载清理、加载/空/错误状态。
- **查询服务层**：直接读取当前批次的快照，组装聚合响应；不做业务计算，不修改源数据。
- **刷新调度层**：唯一写快照的角色。按周期从源数据表重算三份数据集，生成新批次并在事务内写入；失败不切换批次。
- **持久层**：源数据表（机构、商机、进展、阶段跟踪、Agent 场景应用）与快照表（批次、三份快照）。快照表只保留当前批次，源数据表由迁移种子写入演示数据。

### 2.2 CommonApp 采用

| 模块 | 版本 | 需求匹配 | 集成边界 | 限制 |
| --- | --- | --- | --- | --- |
| `dbkit` | 0.2.0 | SQLite 配置、查询、事务、迁移，支撑源数据与快照的事务写入 | `commonapp install: dbkit`，仅后端使用；通过 `createDb` / `createDbConfig` 初始化，`runMigrations` 执行版本化迁移 | 仅支持 SQLite；不支持多进程共享写 |

未选用认证、权限、审计、附件等模块：批准需求不涉及登录、角色、文件或审计能力，不引入额外边界。

### 2.3 接口摘要（字段级定义见 `technical-contract.md`）

| 接口 | 用途 | 调用方向 | 数据来源 |
| --- | --- | --- | --- |
| `GET /api/key-opportunities/dashboard` | 一次返回三个页签数据与批次元信息 | 前端 → 后端 | 当前批次的快照表 |
| `GET /api/health` | 存活与最近批次状态，供启动与验收探测 | 运维/验收 → 后端 | 刷新批次表 |
| `POST /api/_test/refresh` | 仅测试环境：对源数据做一次确定性变更并立即刷新，用于验证 5 分钟刷新与页面更新 | 验收 → 后端 | 源数据表 + 刷新调度 |

`POST /api/_test/refresh` 仅在 `ENABLE_TEST_CONTROLS=1` 时注册，否则返回 404；生产运行不暴露。该入口只服务于验收，不改变产品行为。

## 3. 数据模型与迁移

所有实体主键均为服务端生成的 UUID v4 字符串（TEXT），外键同类型，接口 JSON 与前端类型均使用字符串，不做数值转换。

### 3.1 源数据表

- `organizations`：`id`、`name`，机构档案。
- `opportunities`：`id`、`name`、`org_id`（可空，外键 `organizations.id`）、`owner_name`、`current_stage_name`、`updated_at`。`org_id` 为空表示该商机未维护所属机构。
- `opportunity_progress`：`id`、`opportunity_id`（非空外键）、`progress_at`、`summary`、`owner_name`、`created_at`。一条进展只对应一个商机。
- `opportunity_stage_tracking`：`id`、`opportunity_id`（非空外键）、`stage_code`、`stage_name`、`status`（`completed` / `in_progress` / `pending`）、`planned_at`（可空）、`completed_at`（可空）、`note`（可空）、`seq`。用于「重点商机分阶段跟踪」，本次不增加机构字段。
- `agent_scenario_applications`：`id`、`scenario_name`、`scenario_layer`、`application_count`、`covered_org_count`、`updated_at`。用于「重点Agent场景应用火山图」的点位数据；本次只做展示，不新增指标口径。

### 3.2 快照表与批次

- `refresh_batches`：`id`（批次 ID）、`refreshed_at`、`trigger`（`startup` / `schedule` / `test`）、`created_at`。保留最近 288 条（约 24 小时）用于排查，超出按时间删除。
- `latest_progress_snapshot`：`batch_id`、`progress_id`、`opportunity_id`、`opportunity_name`、`org_name`（可空）、`stage_name`、`progress_at`、`summary`、`owner_name`、`ordinal`。主键 `(batch_id, progress_id)`。
- `stage_tracking_snapshot`：`batch_id`、`tracking_id`、`opportunity_id`、`opportunity_name`、`stage_code`、`stage_name`、`status`、`planned_at`、`completed_at`、`note`、`ordinal`。主键 `(batch_id, tracking_id)`。
- `agent_volcano_snapshot`：`batch_id`、`scenario_id`、`scenario_name`、`scenario_layer`、`application_count`、`covered_org_count`、`ordinal`。主键 `(batch_id, scenario_id)`。

三张快照表只保留当前批次的数据：新批次写入与旧批次清理在同一事务内完成，提交后旧批次对读者不可见；SQLite 事务保证读者不会看到写了一半的批次。`org_name` 在刷新时通过 `opportunities.org_id → organizations.name` 解析并落库，接口不返回 `org_id`，前端只处理名称与空值。

### 3.3 迁移与种子数据

- 版本化迁移目录 `src/server/migrations/sqlite/`（相对 `app/key-opportunities`），由 `runMigrations` 按序执行，禁止 ORM 自动同步或手工改 schema。
- 迁移包含建表与演示种子：至少包含两个机构的商机、一条 `org_id` 为空的商机及其进展记录（用于 AC-01 缺值验收），以及用于分阶段跟踪与火山图展示的演示记录。演示数据仅用于可运行演示与验收，不作为业务数据源承诺。
- 数据库文件默认 `./data/application.db`，打开前创建父目录；测试通过 `DB_PATH` 指向独立文件（测试也可用 `:memory:`）。

## 4. 运行、刷新可靠性与可重复验证

- 工作区已按本设计完成初始化：`packageRoot` 为 `app/key-opportunities`（Hono + React/Vite + `dbkit`），根目录 `platform-baseline.json` 为本工作区入口地图。
- 开发运行：仓库根执行 `npm run dev`，并行启动 Vite（5173，`/api` 代理到 `http://localhost:3000`）与 Hono 服务；常规启动：仓库根 `npm start`（等同 `node --import tsx src/server/index.ts`）。
- 构建与验收：`npm run build`（类型检查 + 客户端构建）、`npm test`（`app/key-opportunities` 下的 `node --import tsx --test test/*.test.mjs`）。
- 服务监听端口由 `PORT` 配置，默认 `3000`；数据库：`DB_PATH` 可覆盖，默认 `./data/application.db`；启动时先执行迁移，再确保至少有一个当前批次。
- 刷新失败：记录错误日志、保留上一批次、不更新 `refresh_batches`，下一个周期重试；单次刷新不阻塞接口读取。
- 刷新并发：进程内使用互斥标记，周期触发与测试触发的刷新不会重叠。
- 部署边界：刷新调度器为单进程内定时器，仅适用于单实例部署；多实例会各自触发刷新（写入交错的批次），本次部署目标为单实例。该限制在后续需要水平扩展时以外置调度替换。

### 可重复验证（受 AC-02、AC-03 影响）

- 定时任务的确定性：`ENABLE_TEST_CONTROLS=1` 时调用 `POST /api/_test/refresh`，接口对源数据追加一条确定性进展记录或递增一个场景的应用次数，然后同步执行一次与周期刷新完全相同的刷新逻辑，返回新 `batchId` 与 `refreshedAt`。因此验收不需要真实等待 5 分钟即可确认「刷新后接口与页面呈现新批次数据」。
- 周期验证：保持页面打开，`dashboard` 接口返回的 `refreshIntervalMs` 为 `300000`，前端按该值轮询；观察两个 `batchId` 是否在约 5 分钟处推进，`refreshedAt` 是否更新。
- 批次一致性：任一时刻 `GET /api/key-opportunities/dashboard` 的三个数据集必须共享同一 `batchId`；同一响应内不出现混合批次。
- 恢复初态：删除测试 `DB_PATH` 数据库文件后重启应用，迁移与种子数据重建，批次从启动刷新开始。
- 测试控制入口只在测试环境启用，正常运行不注册，不影响产品行为。

## 5. 架构决策

1. **采用「服务端批次快照 + 单一聚合接口」，而不是三个接口各自实时查询。** 需求要求三处数据来自最近一次已完成的刷新，若各自实时查询，同一页面会出现不同时刻的数据；批次化写入加聚合同批读取以最小成本满足一致性。
2. **刷新调度放在应用进程内，周期固定 5 分钟。** 当前为单实例部署且无外部调度设施，进程内定时器无需新增基础设施；代价是多实例部署下需替换为外置调度，已在运行约束中记录。
3. **「所属机构名称」在刷新时解析并落库到快照，而不是前端按 `org_id` 关联。** 前端不需要机构档案接口，缺值逻辑单点收敛在刷新层，页面只做「空值 → 『-』」的展示映射。

## 6. 未决事项与残余风险

- 需求未规定的刷新失败提示文案、页面不可见时是否暂停前端轮询、窄屏展示形态，按需求标记为未规定，本次取最小实现：错误提示使用通用文案、轮询不暂停、桌面布局加表格横向滚动。
- 进程内定时器受进程休眠/重启影响，重启后立即补齐刷新，最长空窗为一个周期。