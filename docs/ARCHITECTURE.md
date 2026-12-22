# 架构与数据口径设计

## 1. 系统架构

B/S 架构，前后端分离：

```
浏览器（React + Vite + ECharts）
        │  HTTP /api/*
        ▼
Express 后端（Node.js，端口 8787）
        │
        ├── node:sqlite（server/data/platform.db，运行时本地生成）
        ├── Agent 自动录入助手（读取本地数据源）
        └── 定时调度（商机 5 分钟 / 周报 30 分钟）
                │
                ▼
本地数据源：D:\【06】2027年管理例行事项\2026年12月重点跟进项目
        ├── FDE客户名单盘点.xlsx（sheet「原型客户名单」）
        └── 各项目文件夹（含 进展情况.txt）
```

- 前端构建产物 `web/dist` 由后端 Express 托管，单一访问入口 `http://localhost:8787`。
- 开发模式：`npm run dev:web`（Vite 5174）+ `npm run dev:server`（8787），Vite 代理 `/api`。
- 生产运行：`npm run build && npm start`。

## 2. ER 数据模型

### opportunities（重点商机）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 主键 |
| source | TEXT | 数据来源：excel / folder / excel+folder / manual |
| source_key | TEXT UNIQUE | 去重键（归一化客户名 + 项目名） |
| customer_name | TEXT | 客户名称 |
| org_name | TEXT | 机构名称 |
| project_name | TEXT | 项目名称 |
| budget_range | TEXT | 预算金额范围 |
| sales_contact | TEXT | 机构销售对接人 |
| branch_fde_contact | TEXT | 机构FDE对接人 |
| hq_fde_owner | TEXT | 总部FDE负责人 |
| current_status | TEXT | 当前状态（展示值） |
| stage | TEXT | 文件夹阶段（原始） |
| excel_status | TEXT | Excel 原始状态 |
| progress_flag | TEXT | 有进展 / 无进展 |
| project_code | TEXT | 项目编号（103…） |
| ai_scenario_raw | TEXT | 原始亮点/智能体文本 |
| risk_note | TEXT | 风险事项（手工编辑，≤200） |
| risk_updated_at | TEXT | 风险更新时间 |
| is_manual / manual_locked | INTEGER | 手工编辑保护标记 |
| created_at / updated_at | TEXT | 时间戳 |

### opportunity_scenarios（商机 ↔ AI应用场景，多值）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | |
| opportunity_id | INTEGER FK→opportunities | |
| scenario_name | TEXT | 归一化后的 Agent/智能体名称 |
| raw_label | TEXT | 原始片段 |
| UNIQUE(opportunity_id, scenario_name) | | 去重 |

### weekly_reports（团队周报）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | |
| week_start / week_end | TEXT | 周一~周日 |
| opportunity_id | INTEGER FK | 关联商机 |
| project_name | TEXT | 项目名称 |
| customer_name | TEXT | 客户名称 |
| org_name | TEXT | 机构 |
| has_lingee_ai | INTEGER | 是否包括灵基AI |
| ai_evidence | TEXT | 判定依据 |
| sales_person | TEXT | 销售人员 |
| fde_consultant | TEXT | 灵基FDE对接顾问 |
| progress_points | TEXT(JSON) | 本周进展要点（1-3 点，每点≤100字） |
| risk_focus | TEXT | 风险关注点 |
| next_plan | TEXT(JSON) | 下周推进计划 |
| source_file / source_mtime | TEXT | 来源文件 |
| UNIQUE(week_start, project_name) | | 去重 |

### sync_runs（自动录入运行记录）

kind / trigger / status / started_at / finished_at / summary / details(JSON 日志) / counts(JSON)

### app_settings / team_members

键值配置 / 团队成员（张飞、李志强、齐欢欢）。

### ER 关系图

```mermaid
erDiagram
  opportunities ||--o{ opportunity_scenarios : "1:N"
  opportunities ||--o{ weekly_reports : "1:N"
  team_members }o--|| opportunities : "hq_fde_owner"
```

## 3. Agent 自动录入规则

### 重点商机

1. **Excel 筛选**：读取 `FDE客户名单盘点.xlsx` sheet「原型客户名单」。
   - 对 `机构 / 类型 / 数量 / FDE组织 / 组织负责` 列做**合并单元格前向填充**（openpyxl data_only 不填充合并区）。
   - 筛选 `本部FDE / 机构FDE / 销售 / 组织负责` 任一字段包含本空间成员（张飞、李志强、齐欢欢）的行。
2. **文件夹扫描**：扫描目录下所有 `有进展--NNN【阶段】项目名` / `无进展--NNN【阶段】项目名` 目录。
3. **并集去重**：以 `归一化客户名 + 项目名` 为去重键，Excel 行与文件夹项目取并集；文件夹项目与 Excel 客户通过别名表 + 核心品牌子串匹配。
4. **字段映射**（规则 b）：
   - `客户名称 / 机构名称 / AI应用场景 / 预算金额范围 / 机构销售对接人 / 机构FDE对接人 / 总部FDE负责人` ← Excel 对应列。
   - `预算金额范围` ← Excel「灵基合同金额（席位+点数+交付/实施）」。
   - `AI应用场景` ← Excel「亮点/智能体」列，按 `、，；/\n+` 拆分后**归一化合并相似名称**（见 `scenarioNormalizer.js` 规则表）。
   - `项目名称 / 当前状态(stage) / 项目编号 / 有无进展` ← 文件夹项目（Excel 无「项目名称」列）。
   - `当前状态` 展示值优先取文件夹阶段（更细，如「POC验证」「招投标」），Excel 原始状态保留在 `excel_status`；Excel-only 行取 Excel 状态。
5. **风险事项**：`risk_note` 支持手工编辑保存（≤200 字），自动录入不覆盖手工编辑（`manual_locked`）。

### 团队周报

1. 读取各项目文件夹下 `进展情况.txt`（优先文件名含「进展情况」；否则取内容含 `本周【…】/下周【…】` 段落的 .txt）。
2. 按 `本周【起-止】` / `下周【起-止】` 段落解析，分隔线 `---` 之间为一个周块。
3. `本周进展要点`：提取编号要点（1、2、…），最多 3 点，每点截断到 100 字。
4. `下周推进计划`：提取下周段落要点，最多 3 点。
5. `风险关注点`：按关键词（风险/问题/阻塞/延期/待定/不确定/失败/走不通…）抽取。
6. `是否包括灵基AI`：检测 灵基/Lingee/智能体/Agent/Build/Manage/POC/大模型 等关键词；文本明确「本项目无AI相关需求」则判否。
7. `销售人员 / 灵基FDE对接顾问`：匹配到 Excel 商机时取 Excel 值，否则留空。
8. 默认展示系统本周（周一~周日）；若本周无数据，自动回退至最近一周并提示。

## 4. API 列表

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/health | 健康检查 |
| GET | /api/meta | 元信息（刷新配置、数据源状态、最近同步、团队成员） |
| GET | /api/opportunities?search&status&owner | 商机列表 |
| POST | /api/opportunities | 新增商机 |
| GET | /api/opportunities/:id | 商机详情 |
| PUT | /api/opportunities/:id | 编辑商机 |
| PATCH | /api/opportunities/:id/risk | 编辑风险事项（≤200） |
| DELETE | /api/opportunities/:id | 删除商机 |
| GET | /api/stats/stages | 阶段分布（散点+柱状） |
| GET | /api/stats/scenarios | Agent 场景火山图数据 |
| GET | /api/weekly/weeks | 周报可用周次 |
| GET | /api/weekly?week=YYYY-MM-DD | 周报数据 |
| POST | /api/agent/sync | 触发 Agent 录入（kind=opportunities\|weekly） |
| GET | /api/agent/preview | 预览扫描结果（不写入） |

## 5. 数据刷新

- 后端定时：商机 5 分钟、周报 30 分钟（`scheduler.js`），启动时先执行一次。
- 前端定时：商机菜单 5 分钟、周报菜单 30 分钟自动重新拉取，顶栏显示最近同步时间与倒计时。
- 手工触发：顶栏「Agent 助手」面板可预览扫描并立即录入。

## 6. 对外 HTTPS 访问

```bash
npm run start:public
```

启动后端并运行 Cloudflare 快速隧道（`cloudflared tunnel --url http://localhost:8787`），输出形如 `https://xxxx.trycloudflare.com` 的临时 HTTPS 地址。

若未安装 cloudflared：

```bash
winget install --id Cloudflare.cloudflared
# 或下载：https://github.com/cloudflare/cloudflared/releases/latest
cloudflared tunnel --url http://localhost:8787
```

可选访问码保护：设置环境变量 `APP_ACCESS_CODE=你的访问码` 后启动，前端访问需带 `?code=访问码`。

> 安全提示：对外暴露会公开本地业务数据，建议仅在受控范围内使用，并启用 `APP_ACCESS_CODE`。

## 7. 数据源路径说明

用户原始需求路径为 `D:\【04】2027年管理例行事项\2026年12月重点跟进项目`，实际数据位于 `D:\【06】2027年管理例行事项\2026年12月重点跟进项目`。代码已对两个路径双兜底（`config.js` 中 `SOURCE_DIR_CANDIDATES`），优先使用 `【06】`。
