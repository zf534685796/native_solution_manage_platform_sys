# 启动系统服务并返回可访问地址与方式 — 需求基线

> WorkItem: wi-t1000046 | IssueTask: T1000046 | 任务版本: 3（冻结）
> 标注约定：**用户明确提出**＝任务原文要求；**推荐基线**＝依据已建成系统实际结构补充的必要规则，可调整；**未规定**＝本次不作约束。

## 1. 目标与范围（用户明确提出）

启动「原生平台方案组综合管理平台」的系统服务，使用户能够通过浏览器和 API 访问平台的全部功能，并明确返回可访问的地址和访问方式。

**范围内：**
- 系统服务的启动方式（生产模式与开发模式）
- 启动后返回的可访问地址（本地 HTTP / HTTPS / 开发模式地址）
- API 接口的可访问性验证
- 健康检查端点的可用性

**范围外：**
- 对外域名注册、公网 IP 配置、Nginx 反向代理部署（属用户后续运维操作）
- 系统功能的业务正确性验证（已在各功能任务中验收）

## 2. 系统上下文（已建成系统实际结构）

本平台是 B/S 架构的综合信息门户，已通过前序任务完成开发实现：

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 后端框架 | Hono (Node.js) | 轻量 HTTP 服务，提供 REST API |
| 前端框架 | React + Vite (SPA) | 单页应用，客户端路由 |
| 数据存储 | JSON 文件存储 | 服务端文件持久化，首次启动自动写入种子数据 |
| UI 框架 | Tailwind CSS | 原子化 CSS |
| 包管理器 | npm | Node.js 标准包管理器 |

**已实现的功能模块：**
- 门户首页：平台名称、导航入口、最新公告与近期文档概览、看板统计卡片
- 公告管理：公告列表（按时间倒序）与详情查看
- 文档管理：文档列表与内容查看
- 知识库：分类浏览与条目内容查看
- 数据看板：各模块计数统计与自定义指标展示
- 重点商机跟踪：最新进展、分阶段状态分布、Agent 场景应用（含所属机构名称与 5 分钟自动刷新）
- 团队周报进展与计划：重点项目本周完成与下周计划汇总（30 分钟自动刷新）

**服务入口：** `src/server.js`，使用 `@hono/node-server` 启动 Hono 服务。

## 3. 服务启动方式

### 3.1 生产模式（推荐基线：正式访问使用）

启动步骤：
1. 安装依赖：`npm install`
2. 构建前端：`npm run build`（输出到 `dist/` 目录）
3. 启动服务：`npm start`（启动 Hono 服务，同时托管 `dist/` 静态文件和 API）

启动后，Hono 服务在单一端口上同时提供：
- 前端 SPA 静态文件托管（`dist/` 目录）
- 后端 REST API 接口

**监听端口：** `PORT` 环境变量，默认 `8081`

### 3.2 开发模式（推荐基线：开发调试使用）

启动命令：`npm run dev`

同时启动两个进程：
- Vite 开发服务器：端口 `5173`，提供前端热更新
- Hono API 服务：端口 `8081`（默认），提供后端 API

Vite 开发服务器通过代理将 `/api` 请求转发到 Hono API 服务（`http://localhost:8081`）。

### 3.3 HTTPS 模式（推荐基线：安全访问使用）

启动步骤：
1. 生成自签名证书：`npm run generate-cert`（输出到 `config/cert.pem` 和 `config/key.pem`）
2. 启动 HTTPS 服务：`HTTPS_CERT=./config/cert.pem HTTPS_KEY=./config/key.pem npm start`

设置 `HTTPS_CERT` 和 `HTTPS_KEY` 环境变量后，服务自动切换为 HTTPS 模式。浏览器需手动信任自签名证书。

### 3.4 环境变量（推荐基线）

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8081` | 服务监听端口 |
| `DATA_DIR` | `./data` | JSON 数据目录，启动时自动创建 |
| `HTTPS_CERT` | — | HTTPS 证书路径，设置后启用 HTTPS |
| `HTTPS_KEY` | — | HTTPS 私钥路径 |

## 4. 可访问地址与方式

### 4.1 生产模式访问地址

| 访问方式 | 地址 | 说明 |
| --- | --- | --- |
| 本地 HTTP | `http://localhost:8081` | 浏览器访问门户首页，同时提供 API |
| 本地 HTTPS | `https://localhost:8081` | 需设置 HTTPS_CERT/HTTPS_KEY 环境变量 |
| 内网访问 | `http://<本机IP>:8081` | 同一内网的其他设备可通过本机 IP 访问 |

### 4.2 开发模式访问地址

| 访问方式 | 地址 | 说明 |
| --- | --- | --- |
| 前端开发服务器 | `http://localhost:5173` | Vite 热更新前端，`/api` 请求代理到 8081 |
| 后端 API | `http://localhost:8081` | Hono API 直接访问 |

### 4.3 API 接口地址

所有 API 接口挂载在 `/api` 前缀下，基础地址为 `http://localhost:8081`（生产模式）或 `http://localhost:8081`（开发模式 API 直连）。

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/health` | GET | 健康检查，返回 `{ "status": "ok" }` |
| `/api/announcements` | GET | 公告列表（支持 `limit` 参数，默认 20，最大 100） |
| `/api/announcements/:id` | GET | 公告详情 |
| `/api/documents` | GET | 文档列表（支持 `limit` 参数） |
| `/api/documents/:id` | GET | 文档详情 |
| `/api/kb/categories` | GET | 知识库分类列表 |
| `/api/kb/entries` | GET | 知识条目列表（支持 `category_id` 筛选、`limit`） |
| `/api/kb/entries/:id` | GET | 知识条目详情 |
| `/api/dashboard/stats` | GET | 看板统计数据（各模块计数 + 自定义指标） |

### 4.4 访问方式说明

- **浏览器访问**：在浏览器地址栏输入对应地址即可访问门户首页，通过左侧导航栏进入各功能模块。
- **API 访问**：使用 HTTP 客户端（如 curl、Postman、浏览器）向上述 API 接口发起 GET 请求。
- **健康检查**：访问 `/api/health` 确认服务是否正常运行。

## 5. 验收场景

### AC-01：生产模式服务启动成功

- 验收条件：执行 `npm run build && npm start` 后，Hono 服务在默认端口 8081 上成功监听，控制台输出服务启动信息。
- 入口类型：命令行
- 验证动作：在生产模式下执行启动命令，观察控制台输出。
- 预期结果：控制台输出 `[server] 服务已启动: http://localhost:8081`（或对应端口），服务持续运行等待请求。
- 证据类型：process-exit, runtime-log

### AC-02：浏览器可访问门户首页

- 验收条件：服务启动后，通过浏览器访问 `http://localhost:8081`，能加载并展示门户首页。
- 入口类型：用户界面
- 验证动作：在浏览器地址栏输入 `http://localhost:8081`，打开平台。
- 预期结果：页面正常加载，展示平台名称"原生平台方案组综合管理平台"、左侧导航入口和核心信息概览（最新公告、近期文档、看板统计）。
- 证据类型：runtime-render

### AC-03：健康检查端点返回正常

- 验收条件：访问 `/api/health` 返回 HTTP 200 且响应体为 `{ "status": "ok" }`。
- 入口类型：API
- 验证动作：向 `http://localhost:8081/api/health` 发起 GET 请求。
- 预期结果：HTTP 状态码 200，响应体 JSON 包含 `"status": "ok"`。
- 证据类型：api-response

### AC-04：API 接口可正常访问

- 验收条件：核心 API 接口（公告、文档、知识库、看板）均返回有效数据。
- 入口类型：API
- 验证动作：依次访问 `/api/announcements`、`/api/documents`、`/api/kb/categories`、`/api/dashboard/stats`。
- 预期结果：各接口返回 HTTP 200，响应体为合法 JSON 数组或对象，包含种子数据或业务数据。
- 证据类型：api-response

### AC-05：HTTPS 模式可启用

- 验收条件：设置 `HTTPS_CERT` 和 `HTTPS_KEY` 环境变量后启动服务，服务以 HTTPS 模式运行，浏览器可通过 HTTPS 地址访问。
- 入口类型：用户界面
- 验证动作：执行 `npm run generate-cert` 生成证书后，以 HTTPS 环境变量启动服务，在浏览器中访问 `https://localhost:8081`。
- 预期结果：控制台输出 `[server] HTTPS 已启用`；浏览器显示安全连接（自签名证书需手动信任），门户首页正常加载。
- 证据类型：runtime-render, runtime-log

### AC-06：开发模式双进程启动

- 验收条件：执行 `npm run dev` 后，Vite 开发服务器和 Hono API 服务同时启动，前端可正常访问且 API 代理生效。
- 入口类型：命令行
- 验证动作：执行 `npm run dev`，访问 `http://localhost:5173` 查看前端，确认 `/api` 请求能正确代理到后端。
- 预期结果：Vite 在 5173 端口启动并输出开发服务器地址；Hono 在 8081 端口启动；浏览器访问 `http://localhost:5173` 能加载门户首页且 API 数据正常返回。
- 证据类型：runtime-render, runtime-log

## 6. 未规定事项

- 对外域名注册与公网 IP 配置：属用户运维决策，本次不约束。
- Nginx 反向代理与 Let's Encrypt 证书：对外正式 HTTPS 方案已在系统文档中设计，具体实施由用户确认后执行。
- 进程管理工具（如 PM2、systemd）：未规定使用特定进程管理方式，`npm start` 直接启动即可满足当前需求。
- 端口冲突处理：若默认端口 8081 被占用，用户可通过 `PORT` 环境变量指定其他端口。
