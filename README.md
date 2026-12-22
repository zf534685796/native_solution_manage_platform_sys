# 原生平台方案组综合管理平台

基于 Team 职责目标的本地可访问、动态更新的 B/S 综合管理平台，实现重点商机跟进、分阶段跟踪、Agent 场景分析与团队周报进展。

- 前后端分离：Node.js（Express）后端 + React（Vite）前端
- 本地数据源：自动从 `D:\【06】2027年管理例行事项\2026年12月重点跟进项目` 录入（Excel + 项目文件夹）
- 自动刷新：重点商机 5 分钟、团队周报 30 分钟
- 内置 Agent 自动录入助手：扫描本地文件、并集去重、增量入库

## 目录结构

```
native_solution_manage_platform_sys/
├── server/                后端（Express + node:sqlite）
│   └── src/
│       ├── index.js              服务入口
│       ├── config.js             配置与数据源路径
│       ├── db.js                 SQLite 连接与 Schema
│       ├── schema.sql
│       ├── ingest/               本地数据采集与归一
│       ├── agent/                Agent 自动录入助手
│       ├── services/             业务服务（商机/周报/统计）
│       ├── scheduler.js          定时刷新
│       └── routes.js             REST API
├── web/                  前端（React + Vite + ECharts）
│   └── src/
│       ├── App.tsx
│       ├── api.ts
│       ├── components/
│       └── charts/
├── scripts/              启动与对外 HTTPS 隧道脚本
└── docs/                 架构与 ER 设计
```

## 本地运行

```bash
npm run install:all
npm run build            # 构建前端
npm start                # 启动后端（同时托管前端构建产物）
# 访问 http://localhost:8787
```

开发模式：

```bash
npm run dev:server       # 后端热重启
npm run dev:web          # 前端 Vite 开发服务器
```

## 数据源

- Excel：`《FDE客户名单盘点.xlsx》`（sheet「原型客户名单」），筛选本空间成员（张飞、李志强、齐欢欢）相关项目。
- 项目文件夹：目录下所有项目子目录（`有进展--NNN【阶段】项目名` / `无进展--NNN【阶段】项目名`）。
- 团队周报：各项目文件夹下的 `进展情况.txt`。

详见 `docs/ARCHITECTURE.md`。

## 对外 HTTPS 访问

```bash
npm run start:public     # 启动服务并使用 Cloudflare 快速隧道暴露 HTTPS
```

详见 `docs/ARCHITECTURE.md`「对外访问」一节。

## 源代码仓库

全部源代码统一托管于 GitHub：
https://github.com/zf534685796/native_solution_manage_platform_sys
