# 本地运行与对外访问脚本

# 1. 安装依赖
npm run install:all

# 2. 构建前端
npm run build

# 3. 启动后端（同时托管前端）
npm start
# 访问 http://localhost:8787

# ---- 对外 HTTPS（可选）----
# 方式A：使用内置脚本（自动启动 cloudflared 快速隧道）
npm run start:public

# 方式B：手动
# 终端1：npm start
# 终端2：cloudflared tunnel --url http://localhost:8787

# ---- 开发模式 ----
# 终端1：npm run dev:server
# 终端2：npm run dev:web   # http://localhost:5174

# ---- 手动触发一次数据同步 ----
npm run sync
