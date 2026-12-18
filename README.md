# 重点商机跟踪 (Key Opportunity Tracker)

全栈 Web 应用，通过 3 个 Tab 页签集中展示重点商机的最新进展、分阶段状态分布和 Agent 场景应用需求。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React + Vite + Ant Design + ECharts |
| 后端 | Hono (Node.js) |
| 数据库 | SQLite (better-sqlite3) |
| Excel 解析 | exceljs |

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3000` | 服务监听端口 |
| `DB_PATH` | `./data/key-opportunity.db` | SQLite 数据库路径 |
| `EXCEL_PATH` | — | 《FDE客户名单盘点.xlsx》路径 |
| `PROJECT_FOLDER_PATH` | — | 重点跟进项目文件夹路径 |
| `WORKSPACE_MEMBER_SOURCE` | `local` | 成员列表获取方式 |
| `WORKSPACE_MEMBER_CONFIG` | — | 本地成员列表配置文件路径 |

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式（前端 Vite + 后端 tsx watch）
npm run dev

# 构建（前端 + 后端）
npm run build

# 生产启动
npm start

# 运行测试
npm test
```

## 项目结构

```
├── backend/           后端源码（Hono 服务）
│   └── src/
│       ├── index.ts           应用入口
│       ├── routes/            API 路由
│       ├── services/          业务服务
│       ├── readers/           数据读取器
│       ├── db/                数据库管理
│       └── types.ts           类型定义
├── migrations/        数据库迁移
├── scripts/           测试脚本
├── docs/              设计文档
├── package.json       项目配置（宿主职责）
├── tsconfig.json      TypeScript 配置
└── vite.config.ts     Vite 配置（前端任务管理）
```

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/opportunities` | 获取规则1筛选后的重点商机列表 |
| PUT | `/api/opportunities/risk` | 保存风险事项（≤200字符） |
| GET | `/api/opportunities/stats/status` | 状态分布统计 |
| GET | `/api/opportunities/stats/agents` | Agent 统计（含相似名称合并） |
