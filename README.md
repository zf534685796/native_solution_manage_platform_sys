# native_solution_manage_platform_sys

原生平台方案组综合管理平台系统。

## 源代码仓库

**所有源代码统一保存在 GitHub 仓库中，禁止仅在本地磁盘（如 D 盘）保存。**

- GitHub 仓库地址：<https://github.com/zf534685796/native_solution_manage_platform_sys>
- 克隆命令：`git clone https://github.com/zf534685796/native_solution_manage_platform_sys.git`

## 技术栈

| 层 | 选型 |
| --- | --- |
| 后端框架 | Hono (Node.js) |
| 前端框架 | React + Vite (SPA) |
| 语言 | TypeScript / JavaScript |
| 包管理器 | npm |

## 快速开始

### 环境要求

- Node.js >= 20
- npm

### 获取源代码

```bash
git clone https://github.com/zf534685796/native_solution_manage_platform_sys.git
cd native_solution_manage_platform_sys
npm install
```

### 开发模式

```bash
npm run dev
```

### 生产构建

```bash
npm run build
npm start
```

服务启动后访问 `http://localhost:3000`。

## .gitignore 规范

本仓库 `.gitignore` 已配置排除以下内容，确保仅将源代码提交到 GitHub：

- `node_modules/` — 依赖目录，通过 `npm install` 恢复
- `dist/` — 构建产物，通过 `npm run build` 生成
- `.temp/` — 临时文件与缓存
- `data/*.db` — 运行时数据库文件
- `config/cert.pem`、`config/key.pem` — HTTPS 证书

**禁止将上述目录或文件提交到 Git 仓库。**
