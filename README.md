# 原生平台方案组综合管理平台

B/S 架构的综合信息门户，为方案组提供公告、文档、知识库和数据看板的集中展示与管理入口。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 后端框架 | Hono (Node.js) |
| 前端框架 | React + Vite (SPA) |
| 数据存储 | JSON 文件存储（项目内实现） |
| UI 框架 | Tailwind CSS |
| 包管理器 | npm |

## 目录结构

```
├── src/                      # Hono 后端源码
│   ├── server.js             # 服务入口（HTTP/HTTPS 切换）
│   ├── app.js                # Hono 应用组装（路由 + 静态托管）
│   ├── routes/               # API 路由
│   │   ├── announcements.js
│   │   ├── documents.js
│   │   ├── kb.js
│   │   └── dashboard.js
│   ├── store/                # JSON 文件存储层
│   │   ├── json-store.js
│   │   └── seed-data.js
│   └── lib/                  # 工具模块
│       ├── errors.js
│       └── validate.js
├── client/src/               # React 前端源码
│   ├── api/                  # API 客户端
│   ├── components/           # 布局与 UI 组件
│   ├── pages/                # 门户首页、公告、文档、知识库、数据看板页面
│   ├── hooks/                # 数据获取 Hook
│   ├── utils/                # 格式化与 Markdown 工具
│   ├── App.tsx               # 路由配置
│   └── main.tsx              # 前端入口
├── scripts/                  # 辅助脚本
│   ├── seed-data.js          # 种子数据生成
│   └── generate-cert.js      # 自签名证书生成
├── config/                   # HTTPS 证书配置
├── docs/                     # 项目文档
├── index.html                # Vite 入口 HTML
├── vite.config.js            # Vite 构建配置 + 开发代理
├── tsconfig.json             # TypeScript 配置
├── package.json
└── README.md
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 生产模式

```bash
npm run build    # 构建前端到 dist/
npm start        # 启动 Hono 服务，托管 dist/ 静态文件 + API
```

服务启动后访问 `http://localhost:3000`。

### 开发模式

```bash
npm run dev      # 同时启动 Vite 开发服务器 + Hono API
```

- Vite 开发服务器：`http://localhost:5173`
- Hono API：`http://localhost:3000`

## API 接口

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/api/announcements` | GET | 公告列表（支持 limit 参数，默认 20，最大 100） |
| `/api/announcements/:id` | GET | 公告详情 |
| `/api/documents` | GET | 文档列表（支持 limit 参数） |
| `/api/documents/:id` | GET | 文档详情 |
| `/api/kb/categories` | GET | 知识库分类列表 |
| `/api/kb/entries` | GET | 知识条目列表（支持 category_id 筛选、limit） |
| `/api/kb/entries/:id` | GET | 知识条目详情 |
| `/api/dashboard/stats` | GET | 看板统计数据（各模块计数 + 自定义指标） |

### 统一错误响应

```json
{ "error": { "code": "NOT_FOUND", "message": "资源不存在" } }
```

| 错误码 | HTTP 状态 | 说明 |
| --- | --- | --- |
| NOT_FOUND | 404 | 请求的资源不存在 |
| INVALID_PARAM | 400 | 请求参数格式错误或超出范围 |
| INTERNAL_ERROR | 500 | 服务端内部错误 |

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| PORT | 3000 | 服务监听端口 |
| DATA_DIR | ./data | JSON 数据目录 |
| HTTPS_CERT | — | HTTPS 证书路径（设置后启用 HTTPS） |
| HTTPS_KEY | — | HTTPS 私钥路径 |

## HTTPS 配置

### 本地与内网

```bash
npm run generate-cert
HTTPS_CERT=./config/cert.pem HTTPS_KEY=./config/key.pem npm start
```

浏览器需手动信任自签名证书。

### 对外正式访问

1. 注册域名并指向服务器公网 IP
2. 使用 Nginx 反向代理终止 SSL（监听 443，转发到应用 PORT）
3. 通过 Let's Encrypt + certbot 申请免费证书并自动续期
4. 配置防火墙开放 443 端口

## 种子数据

首次启动时自动创建数据目录并写入种子数据。手动重新生成：

```bash
npm run seed
```
