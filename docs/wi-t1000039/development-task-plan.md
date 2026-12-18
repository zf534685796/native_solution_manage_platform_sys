# 开发任务编排

<!-- sourcePlanId: plan:5db30a81-7b67-46ec-b8da-91a88a259e58 | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | 前端 React SPA 实现：门户首页、公告、文档、知识库、数据看板五模块页面与 API 客户端 | spawn_task | - | engineering.implementation |
| T02 | 后端 Hono REST API + JSON 文件存储层实现：8 个 GET 接口、种子数据、HTTPS 支持 | spawn_task | - | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>前端 React SPA 实现：门户首页、公告、文档、知识库、数据看板五模块页面与 API 客户端<br/>spawn_task"]
  task1["T02<br/>后端 Hono REST API + JSON 文件存储层实现：8 个 GET 接口、种子数据、HTTPS 支持<br/>spawn_task"]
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

基于已批准的技术契约（technical-contract.md）实现原生平台方案组综合管理平台的前端 React SPA，覆盖门户首页、公告管理、文档管理、知识库、数据看板五个模块页面。

## 范围

- 搭建 React + Vite + Tailwind CSS 前端工程（`client/` 目录），包含 `index.html`、`vite.config.js`、入口文件和路由配置
- 实现 SaaS 运营台布局壳：左侧固定导航栏（平台名称 + 模块入口）、顶部上下文栏（当前模块标题）、右侧主工作区
- 实现五个模块页面：
  - 门户首页：展示平台名称、导航入口、最新公告（limit=5）和近期文档（limit=5）概览、看板统计数据卡片
  - 公告管理：公告列表（按时间倒序）+ 公告详情查看
  - 文档管理：文档列表 + 文档内容查看
  - 知识库：分类浏览 + 知识条目列表（支持 category_id 筛选）+ 条目详情查看
  - 数据看板：统计数据卡片 + 自定义指标展示
- 实现前端 API 客户端层（`client/src/api/`），按技术契约定义的 8 个 GET 接口封装请求，返回 TypeScript 类型化结果
- 实现全局状态处理：加载中骨架屏、空数据空态插图、错误提示条 + 重试、成功 toast 反馈
- 使用契约中定义的 UUID string 类型作为所有实体 ID 类型，无类型转换
- `vite.config.js` 配置开发代理：`/api` 请求代理到 `http://localhost:3000`（Hono 后端）

## 写入范围

- `client/` 目录下所有前端源码、组件、页面、API 客户端、样式
- `index.html`（Vite 入口 HTML）
- `vite.config.js`（Vite 构建配置 + 开发代理）
- `tsconfig.json`（前端 TypeScript 配置）

## 验证

- 运行 `npm run build`（Vite 构建）通过，无 TypeScript 类型错误
- 构建产物输出到 `dist/` 目录
- 前端使用契约类型/mock 数据，不自行发明 API 行为

## 验收标准贡献

- AC-01：门户首页展示平台名称、导航入口和核心信息概览
- AC-02：导航入口可进入公告、文档、知识库、数据看板模块
- AC-03：通过 localhost 在本地完整访问平台前端

## 交叉任务协作

- package.json 和 package-lock.json 由后端任务 T02 统一持有；本任务所需前端依赖（react、react-dom、react-router-dom、vite、@vitejs/plugin-react、tailwindcss 等）在 objective 中声明，由 T02 纳入根 package.json
- 最终 E2E 集成和合并构建验证由后续 QA 阶段负责

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- （无）

**输入**

- docs/wi-t1000039/technical-contract.md
- docs/wi-t1000039/architecture-baseline.md
- docs/wi-t1000039/requirements.md

**产物**

- client/
- index.html
- vite.config.js
- tsconfig.json

**可写范围**

- client/
- index.html
- vite.config.js
- tsconfig.json

**阻塞码**

- （无）

### T02

**目标**

## 目标

基于已批准的技术契约（technical-contract.md）和架构基线实现原生平台方案组综合管理平台的后端服务，提供全部 REST API 和 JSON 文件存储层。

## 范围

- 搭建 Hono (Node.js) 后端工程（`src/` 目录），包含服务入口 `src/server.js`、路由层 `src/routes/`、存储层 `src/store/`
- 实现技术契约定义的 8 个 GET 接口：
  - `GET /api/announcements`（支持 limit 参数，默认 20，最大 100）
  - `GET /api/announcements/:id`
  - `GET /api/documents`（支持 limit 参数）
  - `GET /api/documents/:id`
  - `GET /api/kb/categories`
  - `GET /api/kb/entries`（支持 category_id 筛选、limit 参数）
  - `GET /api/kb/entries/:id`
  - `GET /api/dashboard/stats`（聚合各模块计数 + 自定义指标）
- 实现 JSON 文件存储层（`src/store/`）：
  - 数据目录 `DATA_DIR`（默认 `./data/`），启动时自动创建
  - 5 个实体集合文件：announcements.json、documents.json、kb_categories.json、kb_entries.json、dashboard_metrics.json
  - 原子写入（先写 `.tmp` 临时文件再重命名）
  - 首次启动写入种子数据
  - 启动时加载到内存，写入时同步刷盘
- 实现统一错误响应格式（`{ error: { code, message } }`）和错误码（NOT_FOUND 404、INVALID_PARAM 400、INTERNAL_ERROR 500）
- ID 使用 UUID v4，服务端生成
- 配置 `package.json`：后端依赖（hono、@hono/node-server、uuid）+ 前端依赖（react、react-dom、react-router-dom、vite、@vitejs/plugin-react、tailwindcss）+ scripts（start、dev、build）
- 实现 HTTPS 支持：读取 `HTTPS_CERT` 和 `HTTPS_KEY` 环境变量，传入证书路径时启用 HTTPS
- 生产模式 `npm start` 启动 Hono 服务并托管 `dist/` 静态文件；开发模式 `npm run dev` 启动 Vite 开发服务器 + Hono API
- 监听端口 `PORT` 环境变量，默认 3000

## 写入范围

- `src/` 目录下所有后端源码
- `package.json`、`package-lock.json`（根清单，统一持有前后端依赖）
- `scripts/` 目录（种子数据生成、证书生成脚本）
- `config/` 目录（HTTPS 证书配置）
- `README.md`（项目说明与运行指南）

## 验证

- 运行后端 API 测试：启动服务后用 curl 验证 8 个 GET 接口返回正确结构和状态码
- 验证 limit 参数校验（非数字、超范围返回 400 INVALID_PARAM）
- 验证不存在的 ID 返回 404 NOT_FOUND
- 验证首次启动自动创建数据目录和种子数据
- 运行 `npm start` 确认服务正常监听

## 验收标准贡献

- AC-03：通过 localhost 在本地完整访问平台后端 API
- AC-04：平台支持对外 HTTPS 访问（HTTPS_CERT/HTTPS_KEY 环境变量方案）
- AC-05：HTTPS 访问方案已设计并包含可执行步骤

## 交叉任务协作

- 统一持有 package.json 和 package-lock.json，将前端任务 T01 声明的依赖纳入根清单
- vite.config.js 由前端任务 T01 持有，后端在 `npm start` 时托管 T01 构建产出的 `dist/` 目录
- 最终 E2E 集成和合并构建验证由后续 QA 阶段负责

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- （无）

**输入**

- docs/wi-t1000039/technical-contract.md
- docs/wi-t1000039/architecture-baseline.md
- docs/wi-t1000039/requirements.md

**产物**

- src/
- package.json
- package-lock.json
- README.md

**可写范围**

- src/
- package.json
- package-lock.json
- README.md
- scripts/generate-cert.js
- scripts/seed-data.js
- scripts/
- config/

**阻塞码**

- （无）
