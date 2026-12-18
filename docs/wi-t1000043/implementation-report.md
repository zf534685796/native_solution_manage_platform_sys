# Bug fix / 缺陷修复

Status / 状态: fixed

服务端口统一为 8081：src/server.js 的 PORT 回退值与文件头注释改为 8081（保留 PORT 环境变量覆盖），vite.config.js 的 /api 代理 target 改为 http://localhost:8081，README 快速开始/开发模式/环境变量表三处说明及 client/src/api/client.ts 注释同步为 8081；重新构建前端并在 8081 上启动服务完成自测。因任务工作区最初缺失项目源码，先以只读方式从同仓库既有平台应用分支 kteam/39171851636711424/T1000039 导出源码作为既有项目基线，未修改其他任务目录。

## Investigation / 调查
- 任务工作区初始为空仓库（仅 README.md 两行仓库名），缺少 src/server.js、vite.config.js 与 package.json；后续以只读方式从同仓库既有平台应用分支 kteam/39171851636711424/T1000039 导出完整应用源码到本任务工作区作为既有项目基线，未修改其他任务目录。
- 缺陷点一：src/server.js 原本为 const port = parseInt(process.env.PORT || '3000', 10)。
- 缺陷点二：vite.config.js 原本开发代理 /api 的 target 为 http://localhost:3000。
- 缺陷点三：README.md 快速开始、开发模式 Hono API、环境变量表 PORT 默认值原为 3000；client/src/api/client.ts 文件头注释同样写 3000。
- 首次实施按任务快照将端口统一为 8080 并完成构建、启动与接口自测。
- 随后用户在实施过程中明确要求把端口改为 8081，本次按要求将服务默认端口、Vite 代理目标、README 三处说明与前端注释统一调整为 8081，并重新构建、重启服务。
- package.json 版本 1.0.0（native-solution-portal），start 脚本为 node src/server.js。
- 本机防火墙对 Node 进程覆盖全端口的入站拦截仍存在：命令行 curl/Invoke-WebRequest 与浏览器均无法完成对 http://localhost:8081 的访问，故前端渲染未列为通过项，改为以服务监听状态与进程内 createApp().fetch 响应作为证据。

## Root cause / 根因
端口值在服务入口、开发代理与文档中被硬编码为 3000：src/server.js 的 process.env.PORT 回退值为 3000，vite.config.js 的代理 target 指向 http://localhost:3000，README 与前端 API 注释照抄该端口，导致后端监听、前端代理与使用说明一致停留在 3000；用户要求的最终端口为 8081。

## Self-tests / 自测
- build: passed — 执行 npm run build 重新构建前端; vite v5.4.21 构建成功，54 个模块转换完成，dist/index.html 0.41 kB、dist/assets/index-D2ueMvSV.css 17.99 kB、dist/assets/index-fkUpVTnN.js 192.75 kB，退出码 0; npm run build 输出：✓ built in 907ms
- port-default-8081: passed — 以默认配置启动 node src/server.js 并检查监听端口; 启动日志显示 [server] 监听端口: 8081 与 服务已启动: http://localhost:8081；netstat 显示 0.0.0.0:8081 与 [::]:8081 LISTENING（PID 22692）; netstat -ano：TCP 0.0.0.0:8081 LISTENING 22692；服务日志：监听端口: 8081
- port-env-override: passed — 以 PORT=9091 启动第二个实例，确认环境变量覆盖仍生效; 以 PORT=9091 启动第二实例，日志与 netstat 均显示监听 9091（PID 22220），默认服务仍在 8081 不受影响；验证后已停止该实例，9091 已释放; netstat -ano：TCP 0.0.0.0:9091 LISTENING 22220；停止后 9091 无 LISTENING 记录
- api-endpoints: passed — 通过应用实例调用 /api/health、/api/dashboard/stats、/api/announcements?limit=1; /api/health 200（status=ok）；/api/dashboard/stats 200（announcement_count 3、document_count 3、kb_entry_count）；/api/announcements?limit=1 200 返回公告条目; 进程内 createApp().fetch 调用：/api/health 200 application/json、/api/dashboard/stats 200、/api/announcements?limit=1 200
- static-page: passed — 通过应用实例请求首页 / 与前端路由 /documents/123; 两者均返回 200、Content-Type 为 text/html; charset=utf-8，正文为构建产出的 doctype html 页面（SPA 路由回退正常）; app.fetch 首页与 /documents/123 响应体均以 <!doctype html> 开头
- port-residue: passed — 检索源码、配置与 README 中的旧端口残留（3000 与 8080）; src/server.js、vite.config.js、README.md、client/src/api/client.ts 中已无 8080 与 3000 端口说明；唯一 3000 命中为 Toast.tsx 第 23 行消息 3 秒自动关闭的毫秒值，与端口无关; Select-String 8080 在源码与文档中无命中；Select-String 3000 仅命中 Toast.tsx:23 setTimeout(() => dismiss(id), 3000)
- env-inbound-restriction: passed — 确认任务已知的本机入站拦截限制是否仍存在（命令行 HTTP 与浏览器访问）; curl http_code=000，Invoke-WebRequest 操作超时，浏览器此前打开 http://localhost:8081/ 返回 status=error，限制与任务描述一致；因此前端页面渲染未计入通过证据; curl -s -m 6 -o NUL -w %{http_code} 输出 http_code=000；Invoke-WebRequest -TimeoutSec 6 抛操作超时

Independent QA remains required / 仍需独立 QA。
