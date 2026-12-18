# 原生平台方案组综合管理平台

统一全栈应用 — 单端口 3999 提供商机跟踪、团队周报与平台门户的全部接口与前端静态托管。

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式（同时启动后端 3999 与前端 5173）
npm run dev

# 生产构建（前端 → dist/，后端 → dist/backend/）
npm run build

# 生产启动（端口 3999）
npm start

# 运行测试
npm test
```

## 访问地址

- 生产：`http://localhost:3999/`
- 开发前端：`http://localhost:5173/`（API 代理到 3999）
- 健康检查：`http://localhost:3999/api/health`

## 配置

| 配置项 | 环境变量 | 默认值 |
| --- | --- | --- |
| 服务端口 | `PORT` | `3999` |
| 商机 Excel 路径 | `EXCEL_PATH` | `D:\【04】2027年管理例行事项\2026年12月重点跟进项目\FDE客户名单盘点.xlsx` |
| 商机项目文件夹 | `PROJECT_FOLDER_PATH` | `D:\【04】2027年管理例行事项\2026年12月重点跟进项目` |
| 风险数据库 | `DB_PATH` | `data/key-opportunity.db` |
| 周报数据目录 | `DATA_SOURCE_DIR` | `D:\【04】2027年管理例行事项\2026年12月重点跟进项目` |
| 门户数据目录 | `PORTAL_DATA_DIR` | `data/portal` |
| 商机刷新周期 | `OPPORTUNITY_REFRESH_MS` | `300000`（5 分钟） |
| 周报刷新周期 | `REFRESH_INTERVAL_MS` | `1800000`（30 分钟） |
| 测试控制接口 | `ENABLE_TEST_CONTROLS` | 未设置（不注册测试路由） |

## 目录结构

```
backend/src/        后端源码（Hono 服务端）
frontend/           前端源码（React + Ant Design，由 T02 编写）
migrations/         SQLite 迁移脚本
data/portal/        门户 JSON 数据
tests/              后端接口测试
```
