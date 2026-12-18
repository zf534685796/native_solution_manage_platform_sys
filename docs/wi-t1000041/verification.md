# 验证报告

## 验证结论

blocked

## 阻塞原因

environment-unavailable

本执行环境同时存在两项环境限制：1) 禁止本机回环 TCP——同进程 node net 连接 127.0.0.1 亦 ETIMEDOUT，curl 访问 127.0.0.1:5173、127.0.0.1:7947 与主机 IP 172.21.236.63 全部超时；2) 浏览器预览通道不可用——agent_browser 打开页面后返回 preview_connection_unavailable，标签标题停留为 URL。后端进程已正常监听并在隔离库生成启动批次（证明应用本身可启动），但无法进行任何界面或 HTTP 运行时验收。下一步：在允许本机回环访问且浏览器预览可用的环境重跑本次验证。

受影响检查: QA-01, QA-02, QA-03

后续动作: 恢复环境后正式重开 QA。

## 摘要

验证「重点商机最新进展」展示所属机构名称，以及三个页签前后端数据每 5 分钟刷新一次。

变更行为：最新进展新增所属机构名称列（缺值显示「-」）；最新进展、分阶段跟踪、Agent 场景应用火山图三处按 5 分钟周期刷新。

非目标：
- 不为分阶段跟踪与火山图新增字段
- 不调整三个页签既有口径、指标定义与数据来源

## 验证环境

Windows 隔离执行沙箱（本机回环 TCP 被禁、浏览器预览通道不可用） Node v26.3.1；Vite 5.4.21；Hono + SQLite(dbkit)；隔离 SQLite 库 app/key-opportunities/data/qa-wi-t1000041.db，迁移种子含 4 条进展（1 条 org_id 为空）、5 条阶段跟踪、5 个 Agent 场景。

## 验证检查

| 检查项 | 类型 | 状态 | 证据 |
|---|---|---|---|
| QA-01 | browser-ui | blocked | 无法取得界面渲染证据：本会话浏览器预览通道不可用（agent_browser 打开 http://localhost:5173/ 后返回 preview_connection_unavailable，标签标题停留为 URL、eval/snapshot 均失败）；同时该执行环境禁止本机回环 TCP，node/curl 访问 127.0.0.1:5173、127.0.0.1:7947 及主机 IP 172.21.236.63 均 ETIMEDOUT，同进程回环连接也超时。后端已在隔离库完成启动刷新（batch 892e6ecc-5704-4a8f-b497-606e0e02f987，latest_progress_snapshot 含 org_name 华东大区/华南大区 及 1 条 null），仅为数据层佐证，不能替代「重点商机最新进展」界面渲染。 |
| QA-02 | browser-ui | blocked | 无法执行 5 分钟自动刷新的运行观察：浏览器预览通道不可用（preview_connection_unavailable），且执行环境禁止本机回环 TCP（127.0.0.1:5173、127.0.0.1:7947、主机 IP 均 ETIMEDOUT），页面无法加载、无法停留观察一个刷新周期，也无法通过 POST /api/_test/refresh 制造数据变化后观察前端轮询更新。 |
| QA-03 | E2E/API | blocked | 无法执行后端刷新与页面取数的对照：执行环境禁止本机回环 TCP，curl/node 访问 127.0.0.1:7947、127.0.0.1:5173 与主机 IP 均 ETIMEDOUT，无法发起真实 HTTP 请求调用 /api/health、/api/key-opportunities/dashboard 与 POST /api/_test/refresh，也无法与页面展示内容比对。仅通过只读数据库确认启动批次已生成（refresh_batches 1 条 trigger=startup），不足以证明 5 分钟周期刷新与页面取数一致。 |

## 验收覆盖

| 验收项 | 结果 | 证据 |
|---|---|---|
| AC-01 | not-verified | QA-01 |
| AC-02 | not-verified | QA-02 |
| AC-03 | not-verified | QA-03 |

## 缺陷

- —

## 未执行项

- —

## 剩余风险

- 界面渲染、5 分钟自动刷新与后端周期刷新均未取得运行时证据，仅有源码与开发单元测试层面的实现依据。

<!-- structured-report:v1
{"decision":"blocked","summary":{"objective":"验证「重点商机最新进展」展示所属机构名称，以及三个页签前后端数据每 5 分钟刷新一次。","changedBehavior":"最新进展新增所属机构名称列（缺值显示「-」）；最新进展、分阶段跟踪、Agent 场景应用火山图三处按 5 分钟周期刷新。","nonGoals":["不为分阶段跟踪与火山图新增字段","不调整三个页签既有口径、指标定义与数据来源"],"riskLabels":["environment-unavailable"]},"environment":{"name":"Windows 隔离执行沙箱（本机回环 TCP 被禁、浏览器预览通道不可用）","version":"Node v26.3.1；Vite 5.4.21；Hono + SQLite(dbkit)","dataProfile":"隔离 SQLite 库 app/key-opportunities/data/qa-wi-t1000041.db，迁移种子含 4 条进展（1 条 org_id 为空）、5 条阶段跟踪、5 个 Agent 场景。"},"verification":[{"checkId":"QA-01","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-01","kind":"runtime-render","action":"打开「重点商机最新进展」页签，查看记录列表中的字段与取值；对照一条缺所属机构的商机记录查看该列表现。","expected":"列表中可见「所属机构名称」字段，有归属机构的记录显示对应机构名称，无归属机构的记录显示「-」且其余字段不受影响。"}],"evidence":"无法取得界面渲染证据：本会话浏览器预览通道不可用（agent_browser 打开 http://localhost:5173/ 后返回 preview_connection_unavailable，标签标题停留为 URL、eval/snapshot 均失败）；同时该执行环境禁止本机回环 TCP，node/curl 访问 127.0.0.1:5173、127.0.0.1:7947 及主机 IP 172.21.236.63 均 ETIMEDOUT，同进程回环连接也超时。后端已在隔离库完成启动刷新（batch 892e6ecc-5704-4a8f-b497-606e0e02f987，latest_progress_snapshot 含 org_name 华东大区/华南大区 及 1 条 null），仅为数据层佐证，不能替代「重点商机最新进展」界面渲染。"},{"checkId":"QA-02","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-02","kind":"runtime-render","action":"分别停留于「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」，在页面数据发生变化的前提下，不做任何操作，观察一个刷新周期后页面数据是否自行更新。","expected":"三个页签均在约 5 分钟周期内自动呈现刷新后的数据，全程不需要用户手动触发刷新。"},{"requirementId":"AC-02","kind":"other","action":"分别停留于「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」，在页面数据发生变化的前提下，不做任何操作，观察一个刷新周期后页面数据是否自行更新。","expected":"三个页签均在约 5 分钟周期内自动呈现刷新后的数据，全程不需要用户手动触发刷新。"}],"evidence":"无法执行 5 分钟自动刷新的运行观察：浏览器预览通道不可用（preview_connection_unavailable），且执行环境禁止本机回环 TCP（127.0.0.1:5173、127.0.0.1:7947、主机 IP 均 ETIMEDOUT），页面无法加载、无法停留观察一个刷新周期，也无法通过 POST /api/_test/refresh 制造数据变化后观察前端轮询更新。"},{"checkId":"QA-03","type":"E2E/API","status":"blocked","plan":[{"requirementId":"AC-03","action":"在数据源变化后观察后端数据刷新结果的时间推进，并在刷新完成后查看页签数据；对照后端最近一次刷新结果与页面展示内容。","expected":"后端数据刷新间隔为 5 分钟，刷新完成后页面下一次自动刷新呈现的新数据与后端最近一次刷新结果一致，不出现长期停留在旧数据的情况。"}],"evidence":"无法执行后端刷新与页面取数的对照：执行环境禁止本机回环 TCP，curl/node 访问 127.0.0.1:7947、127.0.0.1:5173 与主机 IP 均 ETIMEDOUT，无法发起真实 HTTP 请求调用 /api/health、/api/key-opportunities/dashboard 与 POST /api/_test/refresh，也无法与页面展示内容比对。仅通过只读数据库确认启动批次已生成（refresh_batches 1 条 trigger=startup），不足以证明 5 分钟周期刷新与页面取数一致。"}],"coverage":{"acceptance":"AC-01: 「重点商机最新进展」中每条进展记录都展示其商机所属机构的名称；商机未维护所属机构时该字段显示空值占位「-」，该记录仍正常展示。; AC-02: 停留在三个页签中的任一页签期间，页面数据每 5 分钟自动更新一次，无需用户手动刷新或重新进入。; AC-03: 三个页签所展示的数据在后端按每 5 分钟一次刷新，页面随后取到的是最近一次刷新后的数据。","mandatoryAcceptance":[{"id":"AC-01","source":"requirements.md#AC-01","surface":"user-interface","status":"not-verified","checkIds":["QA-01"],"evidenceKinds":["runtime-render"],"evidence":"QA-01 因浏览器预览通道不可用与本机回环 TCP 被禁而受阻，未取得「重点商机最新进展」界面渲染及所属机构名称（含缺值显示「-」）的直接证据。"},{"id":"AC-02","source":"requirements.md#AC-02","surface":"user-interface","status":"not-verified","checkIds":["QA-02"],"evidenceKinds":["runtime-render","other"],"evidence":"QA-02 受阻：无法加载页面或停留观察刷新周期，未取得三页签每 5 分钟自动更新的运行证据。"},{"id":"AC-03","source":"requirements.md#AC-03","surface":"background","status":"not-verified","checkIds":["QA-03"],"evidence":"QA-03 受阻：无法发起真实 HTTP 请求及对照页面数据，未取得后端每 5 分钟刷新与页面取数一致的运行证据。"}],"riskLabels":[],"verificationTypes":["browser-ui","E2E/API"]},"defects":[],"skippedChecks":[],"residualRisks":["界面渲染、5 分钟自动刷新与后端周期刷新均未取得运行时证据，仅有源码与开发单元测试层面的实现依据。"],"baselineUpdates":[],"testStrategyVersion":1,"blockedReason":{"code":"environment-unavailable","details":"本执行环境同时存在两项环境限制：1) 禁止本机回环 TCP——同进程 node net 连接 127.0.0.1 亦 ETIMEDOUT，curl 访问 127.0.0.1:5173、127.0.0.1:7947 与主机 IP 172.21.236.63 全部超时；2) 浏览器预览通道不可用——agent_browser 打开页面后返回 preview_connection_unavailable，标签标题停留为 URL。后端进程已正常监听并在隔离库生成启动批次（证明应用本身可启动），但无法进行任何界面或 HTTP 运行时验收。下一步：在允许本机回环访问且浏览器预览可用的环境重跑本次验证。","checkIds":["QA-01","QA-02","QA-03"]}}
-->
