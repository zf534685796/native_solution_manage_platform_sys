# 开发任务编排

<!-- sourcePlanId: plan:eafee524-07df-443a-99d0-5a5e65c0e1be | rendererVersion: 4 -->

## 任务

| 任务 | 一句话目标 | 执行模式 | 依赖 | 能力 |
| --- | --- | --- | --- | --- |
| T01 | Hono HTTP 服务、启动入口与项目脚手架 | spawn_task | - | engineering.implementation |
| T02 | React SPA 服务状态展示页面 | spawn_task | - | engineering.implementation |

## 依赖执行图

```mermaid
flowchart LR
  start(["开始"])
  task0["T01<br/>Hono HTTP 服务、启动入口与项目脚手架<br/>spawn_task"]
  task1["T02<br/>React SPA 服务状态展示页面<br/>spawn_task"]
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

实现后端 HTTP 服务与项目脚手架，使 `npm start` 能启动系统服务并在控制台输出可访问地址和访问方式。

## 实现范围

### 项目脚手架（本任务独占共享配置）
- 初始化 `package.json`：声明依赖（hono、@hono/node-server、react、react-dom、vite、@vitejs/plugin-react、typescript）、脚本（start、dev、build）
- 初始化 `tsconfig.json`：Node.js + 浏览器双配置
- 初始化 `vite.config.ts`：React 插件，构建输出到 `dist/public`

### 后端服务（`src/server/`）
- `src/server/index.ts`：读取端口配置（`PORT` 环境变量，默认 `3000`），启动 Hono HTTP 服务
- 路由实现：
  - `GET /` — 返回前端 SPA 入口（托管 `dist/public` 静态资源）
  - `GET /api/status` — 返回服务状态 JSON（status、url、protocol、port、basePath）
  - `GET /health` — 返回 `{"status":"ok"}`
- 启动控制台输出：按技术契约格式输出启动中、成功/失败、可访问地址和访问方式
- 启动失败时输出失败原因（如端口占用）

## 验证

- TypeScript 类型检查通过
- `npm run build` 成功产出 `dist/public`
- `npm start` 启动后控制台输出符合契约格式的地址信息
- `GET /api/status` 返回符合技术契约的 JSON

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01

**输入**

- docs/wi-t1000047/technical-contract.md
- docs/wi-t1000047/architecture-baseline.md
- docs/wi-t1000047/requirements.md

**产物**

- src/server/

**可写范围**

- src/server/
- package.json
- tsconfig.json
- vite.config.ts
- README.md

**阻塞码**

- （无）

### T02

**目标**

## 目标

实现前端 React SPA，展示服务运行状态、可访问 URL、协议类型、端口和基础访问路径。

## 实现范围

### 前端应用（`src/client/`）
- `src/client/index.html`：SPA 入口 HTML
- `src/client/main.tsx`：React 应用挂载入口
- `src/client/App.tsx`：主应用组件，saas-ops-console 风格应用壳
  - 顶部上下文栏（系统名称 + 服务状态指示）
  - 主工作区：服务状态总览页面
- `src/client/components/StatusOverview.tsx`：服务状态总览组件
  - 调用 `GET /api/status` 获取服务状态
  - 展示：服务运行状态、可访问 URL、协议类型（HTTP）、端口、基础访问路径
  - 加载态：启动进度提示
  - 成功态：展示地址和访问方式
  - 错误态：展示失败原因
- `src/client/styles/`：Modern SaaS 视觉风格样式
- 使用 Lucide 图标

## 数据契约

- 前端调用 `GET /api/status`，响应类型按技术契约定义：`{status, url, protocol, port, basePath}`
- 前端不自行发明 API 行为，使用契约类型

## 验证

- TypeScript 类型检查通过
- Vite 构建（`npm run build`）成功
- 页面正确调用 `/api/status` 并渲染状态信息

**角色:** general-app-development-expert  \  **失败策略:** block

**需求**

- AC-01

**输入**

- docs/wi-t1000047/technical-contract.md
- docs/wi-t1000047/architecture-baseline.md
- docs/wi-t1000047/requirements.md

**产物**

- src/client/

**可写范围**

- src/client/

**阻塞码**

- （无）
