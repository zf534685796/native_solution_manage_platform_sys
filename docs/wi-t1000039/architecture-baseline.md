# 系统设计

<!-- system-design: scope -->
## 1. 整体方案与设计基线

### 1.1 系统定位

原生平台方案组综合管理平台是一个 B/S 架构的综合信息门户，为方案组提供公告、文档、知识库和数据看板的集中展示与管理入口。平台支持本地 `localhost` 访问和对外 HTTPS 访问。

### 1.2 技术栈

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 后端框架 | Hono (Node.js) | 轻量 HTTP 服务，提供 REST API |
| 前端框架 | React + Vite (SPA) | 单页应用，客户端路由 |
| 数据存储 | JSON 文件存储（项目内实现） | 服务端文件持久化，适合团队级门户 |
| UI 框架 | Tailwind CSS | 原子化 CSS，配合组件体系 |
| 包管理器 | npm | Node.js 标准包管理器 |

### 1.3 CommonApp 模块评估与降级

**dbkit 评估结果：** catalog 与 manifest 核查通过，模块状态为 `ready`（@commonapp/dbkit 0.2.0，manifest SHA-256: f343ad1fc6ceae6843b0c43efc72f6c59c568f826619570f0808c017ec06eec6）。dbkit 自身功能正常（dbkit 启动测试通过），但 workspace-init 的平台 HTTP 测试因环境防火墙阻止 `127.0.0.1` 本地连接而全部 ETIMEDOUT 超时，导致初始化失败并回滚。

**降级决定：** 当前环境无法为 Node.js 添加防火墙入站规则（无管理员权限），任何 workspace-init 初始化都会因平台测试失败而阻塞。需求不强制依赖 dbkit/SQLite——团队级门户的持久化可由服务端 JSON 文件存储承担。因此降级为项目内实现，不再使用 dbkit，不执行 workspace-init，不生成 bootstrap。

**降级边界与后续替换条件：**
- 项目内 JSON 文件存储支持完整的 CRUD 读写，数据持久化在服务端文件系统中。
- 不支持 SQL 查询、事务和关联查询；对于本门户的简单 CRUD 场景足够。
- 后续若环境防火墙问题解决且需要 SQL 查询/事务能力，可重新评估引入 dbkit。

**未选模块及理由：**
- authkit / userkit：需求未规定认证方式和用户角色，当前阶段不引入身份模块，预留后续接入扩展点。
- attachment：文档模块为文本内容管理，不涉及文件上传下载。
- permissionkit / auditkit：需求未规定权限体系和审计要求。

### 1.4 数据归属

服务端 JSON 文件为唯一权威数据源，数据目录默认路径 `./data/`。所有业务数据（公告、文档、知识库、看板指标）以 JSON 文件持久化在服务端，跨用户、跨设备共享同一份数据。应用启动时加载，写入时同步刷盘。

### 1.5 UI 全局基线

- **应用/业务模板**：`dashboard` — 综合管理门户，多模块信息聚合。
- **展示模板**：`saas-ops-console` — 左侧导航 + 顶部上下文栏 + 主工作区。适配公告列表、文档列表、知识库分类浏览等以表格/列表为主的工作流。
- **视觉风格**：Modern SaaS — 柔和中性色、细边界、少阴影、中等圆角、清晰字体、一个主色与状态色、短且有反馈作用的动效。
- **组件体系**：Tailwind CSS 原子化样式 + 项目内 React 组件，沿用 saas-ops-console 实现资源。
- **应用壳**：左侧固定导航栏（平台名称 + 模块入口），顶部上下文栏（当前模块标题），右侧主工作区。
- **目标设备**：桌面 Web（最小宽度 1024px）。
- **全局状态**：
  - 加载中：骨架屏或加载指示器。
  - 空数据：空态插图 + 提示文案。
  - 错误：错误提示条 + 重试操作。
  - 成功：轻量 toast 反馈。
- **选择依据**：需求 3.1-3.5 定义了门户首页、公告管理、文档管理、知识库、数据看板五个模块，核心动作为浏览信息，信息密度中等偏高，适合 SaaS 运营台布局。

### 1.6 运行约定

| 项目 | 说明 |
| --- | --- |
| 常规启动 | `npm start` — 启动 Hono 生产服务 |
| 开发模式 | `npm run dev` — Vite 开发服务器 + Hono API |
| 监听端口 | `PORT` 环境变量，默认 `3000` |
| 数据目录 | `DATA_DIR` 环境变量，默认 `./data/`；启动时自动创建 |
| 测试数据 | 验收脚本通过 `DATA_DIR` 指定临时目录，使用空闲端口，等待真实监听就绪后执行 |

### 1.7 HTTPS 访问方案

**第一阶段 — 本地与内网：**
- 使用 `openssl` 生成自签名证书（`cert.pem` + `key.pem`）
- Hono 服务或开发代理启用 HTTPS，监听 `localhost` 和内网 IP
- 浏览器需手动信任自签名证书

**第二阶段 — 对外正式访问：**
- 用户注册域名并指向服务器公网 IP
- 使用 Nginx 反向代理终止 SSL：监听 443 端口，转发到应用 `PORT`
- 通过 Let's Encrypt + certbot 申请免费 SSL/TLS 证书，自动续期
- 配置防火墙开放 443 端口

> 域名注册、公网 IP 和证书管理由用户确认后实施。架构基线在应用侧预留 `HTTPS_CERT` 和 `HTTPS_KEY` 环境变量，传入证书路径即可启用 HTTPS。

<!-- system-design: architecture-boundaries -->
## 2. 领域责任、模块边界与接口摘要

### 2.1 系统分层

```
┌─────────────────────────────────┐
│        浏览器 (React SPA)        │
│   路由 / UI / 用户交互           │
└───────────────┬─────────────────┘
                │ HTTP REST API
┌───────────────▼─────────────────┐
│      Hono 服务 (Node.js)         │
│   路由 / 业务逻辑 / API          │
└───────────────┬─────────────────┘
                │ fs read/write
┌───────────────▼─────────────────┐
│     JSON 文件存储 (data/)        │
│   公告 / 文档 / 知识库 / 指标    │
└─────────────────────────────────┘
```

### 2.2 前端模块

| 模块 | 职责 | 数据来源 |
| --- | --- | --- |
| 门户首页 | 展示平台名称、导航入口、最新公告和近期文档概览 | GET /api/announcements (limit=5), GET /api/documents (limit=5), GET /api/dashboard/stats |
| 公告管理 | 公告列表（按时间倒序）和详情查看 | GET /api/announcements, GET /api/announcements/:id |
| 文档管理 | 文档列表和内容查看 | GET /api/documents, GET /api/documents/:id |
| 知识库 | 分类浏览和条目内容查看 | GET /api/kb/categories, GET /api/kb/entries, GET /api/kb/entries/:id |
| 数据看板 | 项目数量、任务进度等统计信息，图表/卡片展示 | GET /api/dashboard/stats |

### 2.3 后端 API 摘要

| 接口 | 方法 | 用途 |
| --- | --- | --- |
| /api/announcements | GET | 获取公告列表（支持 limit 参数） |
| /api/announcements/:id | GET | 获取公告详情 |
| /api/documents | GET | 获取文档列表（支持 limit 参数） |
| /api/documents/:id | GET | 获取文档详情 |
| /api/kb/categories | GET | 获取知识库分类列表 |
| /api/kb/entries | GET | 获取知识条目列表（支持 category_id 筛选） |
| /api/kb/entries/:id | GET | 获取知识条目详情 |
| /api/dashboard/stats | GET | 获取看板统计数据 |

> 字段级定义、请求/响应结构、ID 类型对照和错误码详见 `technical-contract.md`。

### 2.4 数据模型

数据以 JSON 文件存储在 `data/` 目录下，每个文件对应一个集合。应用启动时加载到内存，写入时同步刷盘。

**data/announcements.json**
```json
[{ "id": "uuid", "title": "标题", "content": "正文(Markdown)", "created_at": "ISO8601", "updated_at": "ISO8601" }]
```

**data/documents.json**
```json
[{ "id": "uuid", "title": "标题", "content": "正文(Markdown)", "created_at": "ISO8601", "updated_at": "ISO8601" }]
```

**data/kb_categories.json**
```json
[{ "id": "uuid", "name": "分类名称", "description": "描述(可空)", "created_at": "ISO8601" }]
```

**data/kb_entries.json**
```json
[{ "id": "uuid", "category_id": "uuid", "title": "标题", "content": "正文(Markdown)", "created_at": "ISO8601", "updated_at": "ISO8601" }]
```

**data/dashboard_metrics.json**
```json
[{ "id": "uuid", "metric_key": "project_count", "metric_value": "12", "metric_label": "进行中项目", "updated_at": "ISO8601" }]
```

所有 ID 使用 UUID v4 字符串，由服务端生成。数据文件通过原子写入（先写临时文件再重命名）保证一致性。应用首次启动时若数据文件不存在，自动创建空集合并写入种子数据。

### 2.5 项目结构

```
native-solution-portal/
├── src/                      # Hono 后端源码
│   ├── server.js             # 服务入口
│   ├── routes/               # API 路由
│   └── store/                # JSON 文件存储层
├── client/                   # React Vite 前端
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   └── index.html
├── package.json
├── vite.config.js
├── docs/                     # 项目文档
└── data/                     # JSON 数据文件（运行时生成）
    ├── announcements.json
    ├── documents.json
    ├── kb_categories.json
    ├── kb_entries.json
    └── dashboard_metrics.json
```
