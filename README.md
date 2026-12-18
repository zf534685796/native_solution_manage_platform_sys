# native_solution_manage_platform_sys

系统服务管理平台——基于 Hono 后端 + React/Vite 前端的单页应用。

## 快速开始

### 环境要求

- Node.js >= 20
- npm

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

并发启动后端开发服务（端口 3000）和 Vite 前端开发服务器。

### 构建产物

```bash
npm run build
```

执行 TypeScript 类型检查并将前端构建到 `dist/public`。

### 启动服务

```bash
npm start
```

启动后端 Hono HTTP 服务并托管 `dist/public` 静态资源。控制台输出示例：

```
[启动中] 正在启动系统服务...
[启动中] 端口: 3000
[成功] 系统服务已启动
可访问地址: http://localhost:3000
访问方式: HTTP 协议, 端口 3000, 基础路径 /
```

### 端口配置

通过 `PORT` 环境变量配置，默认 `3000`：

```bash
PORT=4000 npm start
```

## API 端点

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 返回前端 SPA 入口页面 |
| GET | `/api/status` | 返回服务运行状态和可访问地址信息 |
| GET | `/health` | 健康检查 |

## 技术栈

- **后端**：Hono + @hono/node-server
- **前端**：React 18 + Vite 5
- **语言**：TypeScript 5
