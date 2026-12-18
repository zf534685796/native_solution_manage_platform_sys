# 验证报告

## 验证结论

blocked

## 阻塞原因

environment-unavailable

本轮后端（端口 3000）与前端（127.0.0.1:5173）均已启动并由 netstat 确认 LISTENING，但当前执行环境禁止对应用进程的本机回环访问：浏览器自动化对 http://127.0.0.1:5173/、http://localhost:5173/ 及对照 https://example.com 一律返回 preview_connection_unavailable（连 tab close 也无法执行，说明预览通道本身不可用）；node fetch、curl.exe、Invoke-WebRequest、webfetch 对 127.0.0.1:3000/api/weekly-report、127.0.0.1:5173/、localhost:3000/api/weekly-report 全部 ETIMEDOUT 或 HTTP 000，而同一时刻宿主进程端口 30001 可正常连通；当前账号非管理员（IsInRole(Administrator)=False），无法新增防火墙或回环例外规则。两次重试（直接打开、新建标签页）结果一致，按阻断处理。补充：进程内直接调用聚合逻辑可得 12 行、周范围 2026-12-14 ~ 2026-12-20，仅证明服务端聚合可运行，不作为验收通过证据。下一步：在允许本机回环访问的环境（或宿主预览面板可用时）重新执行浏览器验收，业务代码无需修改。

受影响检查: QA-01, QA-02, QA-03, QA-04, QA-05, QA-06, QA-07

后续动作: 恢复环境后正式重开 QA。

## 摘要

验证「重点项目进展：本周完成与下周计划」周报视图的 7 项验收（AC-01~AC-07）：本周时间范围与 9 列清单、机构/销售/FDE 取值、本周要点字数、风险与下周计划、灵基AI 判定、30 分钟刷新、数据源不可用降级。

变更行为：本轮未取得任何界面渲染证据，未验证变更后的用户可见行为。补充观察：进程内调用聚合逻辑得到 12 行、周范围 2026-12-14 ~ 2026-12-20（今日 2026-12-18 周五），仅说明服务端聚合可运行，不计为验收通过。

非目标：
- 不评估视觉风格细节与非需求内优化项
- 不重跑开发阶段单元测试

## 验证环境

Windows 本机（Node v26.3.1 / npm 11.16.0），本轮运行后端 :3000 与 Vite 前端 127.0.0.1:5173 工作区快照 2026-12-18（未提交源码状态）；真实数据源 D:\【04】2027年管理例行事项\2026年12月重点跟进项目（只读读取，12 个项目目录 + FDE客户名单盘点.xlsx）；为刷新/降级验证准备的等量副本已准备但未执行并已清理

## 验证检查

| 检查项 | 类型 | 状态 | 证据 |
|---|---|---|---|
| QA-01 | browser-ui | blocked | 后端 :3000 与前端 127.0.0.1:5173 均已启动，netstat 显示 LISTENING；但本轮所有客户端均无法连通：浏览器自动化 open http://127.0.0.1:5173/ 与对照 https://example.com 均返回 preview_connection_unavailable；node fetch、curl.exe、Invoke-WebRequest、webfetch 对 127.0.0.1:3000、127.0.0.1:5173、localhost:3000 全部为 ETIMEDOUT / HTTP 000，同机仅宿主进程端口 30001 可连通；当前非管理员无法调整防火墙或回环例外。未能取得页面渲染证据。 |
| QA-02 | browser-ui | blocked | 页面无法在浏览器中打开（预览通道 preview_connection_unavailable，本机回环端口对应用进程不可连通，ETIMEDOUT/000），无法读取机构、销售人员、灵基FDE对接顾问列的实际渲染值。 |
| QA-03 | browser-ui | blocked | 页面无法在浏览器中打开（同上环境阻断），无法核对本周进展要点的条数与字数是否满足 1-3 点、合计 ≤100 字。 |
| QA-04 | browser-ui | blocked | 页面无法在浏览器中打开（同上环境阻断），无法核对风险关注点与下周推进计划的渲染内容。 |
| QA-05 | browser-ui | blocked | 页面无法在浏览器中打开（同上环境阻断），无法核对「是否包括灵基AI」列的实际显示值。 |
| QA-06 | browser-ui | blocked | 刷新验收依赖可访问的页面：本轮 POST /api/test/refresh 与前端 5 分钟轮询无法通过任何客户端触发（HTTP 全部 ETIMEDOUT/000），页面本身也无法打开，因此未能观察数据源变化后的自动更新表现。 |
| QA-07 | browser-ui | blocked | 降级验收同样依赖页面与接口可达：无法在应用运行期间通过浏览器打开页面或触发刷新，未能观察数据未更新提示与缓存保留表现。 |

## 验收覆盖

| 验收项 | 结果 | 证据 |
|---|---|---|
| AC-01 | not-verified | QA-01 |
| AC-02 | not-verified | QA-02 |
| AC-03 | not-verified | QA-03 |
| AC-04 | not-verified | QA-04 |
| AC-05 | not-verified | QA-05 |
| AC-06 | not-verified | QA-06 |
| AC-07 | not-verified | QA-07 |

## 缺陷

- —

## 未执行项

- —

## 剩余风险

- 全部 7 项验收均未获得浏览器渲染证据，界面层（时间范围展示、9 列顺序、要点字数、风险与下周计划、灵基AI 判定、刷新、降级提示）尚未被确认可用
- 服务端聚合仅通过进程内函数调用观察（12 行、周范围 2026-12-14~2026-12-20），未经过真实 HTTP 响应与前端渲染链路
- 前端构建产物 frontend/dist 未生成，生产形态（后端静态托管 SPA）未验证

<!-- structured-report:v1
{"decision":"blocked","summary":{"objective":"验证「重点项目进展：本周完成与下周计划」周报视图的 7 项验收（AC-01~AC-07）：本周时间范围与 9 列清单、机构/销售/FDE 取值、本周要点字数、风险与下周计划、灵基AI 判定、30 分钟刷新、数据源不可用降级。","changedBehavior":"本轮未取得任何界面渲染证据，未验证变更后的用户可见行为。补充观察：进程内调用聚合逻辑得到 12 行、周范围 2026-12-14 ~ 2026-12-20（今日 2026-12-18 周五），仅说明服务端聚合可运行，不计为验收通过。","nonGoals":["不评估视觉风格细节与非需求内优化项","不重跑开发阶段单元测试"],"riskLabels":["runtime-verification-blocked"]},"environment":{"name":"Windows 本机（Node v26.3.1 / npm 11.16.0），本轮运行后端 :3000 与 Vite 前端 127.0.0.1:5173","version":"工作区快照 2026-12-18（未提交源码状态）","dataProfile":"真实数据源 D:\\【04】2027年管理例行事项\\2026年12月重点跟进项目（只读读取，12 个项目目录 + FDE客户名单盘点.xlsx）；为刷新/降级验证准备的等量副本已准备但未执行并已清理"},"verification":[{"checkId":"QA-01","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-01","kind":"runtime-render","action":"打开「重点项目进展：本周完成与下周计划」页面。","expected":"标题区显示当前周周一与周日日期（按系统日期计算）；列依次为 序号、项目名称、机构、是否包括灵基AI、销售人员、灵基FDE对接顾问、本周进展要点、风险关注点、下周推进计划；共 12 行，序号 1–12 连续，行序按目录序号 103→114。"}],"evidence":"后端 :3000 与前端 127.0.0.1:5173 均已启动，netstat 显示 LISTENING；但本轮所有客户端均无法连通：浏览器自动化 open http://127.0.0.1:5173/ 与对照 https://example.com 均返回 preview_connection_unavailable；node fetch、curl.exe、Invoke-WebRequest、webfetch 对 127.0.0.1:3000、127.0.0.1:5173、localhost:3000 全部为 ETIMEDOUT / HTTP 000，同机仅宿主进程端口 30001 可连通；当前非管理员无法调整防火墙或回环例外。未能取得页面渲染证据。","testStrategy":{"traits":[],"mode":"direct","maxAttempts":2}},{"checkId":"QA-02","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-02","kind":"runtime-render","action":"对照 `FDE客户名单盘点.xlsx` 抽查有记录与无记录项目各若干行。","expected":"通威＝成都／侯果／徐丹、李志强，华安＝深圳／谢义波／张飞，德通＝佛山／谭满安／李昌强、莫建华、张飞，万友＝重庆／刘宇／王金平、李志强、张飞，沈阳水务＝沈阳／孙江楠／孟月、张飞；上海远图、中国电建、蒙泰、通商银行、中顺洁柔、得捷电子的机构/销售人员显示「未匹配」且该行仍完整展示。"}],"evidence":"页面无法在浏览器中打开（预览通道 preview_connection_unavailable，本机回环端口对应用进程不可连通，ETIMEDOUT/000），无法读取机构、销售人员、灵基FDE对接顾问列的实际渲染值。","testStrategy":{"traits":[],"mode":"direct","maxAttempts":2}},{"checkId":"QA-03","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-03","kind":"runtime-render","action":"任取若干行（如通威、华安、德通、中国电建）统计要点条数与字数，并对照该项目进展说明原文；同时查看得捷电子、沈阳水务行。","expected":"每行要点 1–3 条、合计 ≤100 字，表述与原文事实一致，未混入历史周区块内容；得捷电子、沈阳水务行显示「本周未提交进展」。"}],"evidence":"页面无法在浏览器中打开（同上环境阻断），无法核对本周进展要点的条数与字数是否满足 1-3 点、合计 ≤100 字。","testStrategy":{"traits":[],"mode":"direct","maxAttempts":2}},{"checkId":"QA-04","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-04","kind":"runtime-render","action":"对照原文查看中国电建（POC 评价结果待反馈、小组评估成功概率 30%）、中顺洁柔（客户 12.24 后才有时间交流）、通威（下周 3 条计划）、上海远图（等待整体 POC 反馈结果）等行。","expected":"风险描述与原文事实一致且不新增判断；通威下周计划呈现 3 条；无风险表述的项目该列显示「未提及」；无「下周」块的项目显示「下周暂无明确计划」。"}],"evidence":"页面无法在浏览器中打开（同上环境阻断），无法核对风险关注点与下周推进计划的渲染内容。","testStrategy":{"traits":[],"mode":"direct","maxAttempts":2}},{"checkId":"QA-05","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-05","kind":"runtime-render","action":"查看上海远图（进展说明写明「本项目无AI相关需求」）与通威、中国电建、深国际等行。","expected":"上海远图＝否，通商银行＝否；通威、华安、中国电建、德通、万友、深国际＝是。"}],"evidence":"页面无法在浏览器中打开（同上环境阻断），无法核对「是否包括灵基AI」列的实际显示值。","testStrategy":{"traits":[],"mode":"direct","maxAttempts":2}},{"checkId":"QA-06","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-06","kind":"runtime-render","action":"在任一项目的进展说明「本周」块加入一句可识别内容，保持页面打开（不做手工操作），等待一个刷新周期（不超过 30 分钟）后查看该项目行。","expected":"页面显示加入后的内容；行数、行序与列结构保持不变；时间范围仍为当前周周一至周日。"}],"evidence":"刷新验收依赖可访问的页面：本轮 POST /api/test/refresh 与前端 5 分钟轮询无法通过任何客户端触发（HTTP 全部 ETIMEDOUT/000），页面本身也无法打开，因此未能观察数据源变化后的自动更新表现。","testStrategy":{"traits":["scheduled-task"],"mode":"controlled","control":"对数据源测试副本的进展说明追加可识别内容后调用 POST /api/test/refresh 触发后端重读，随后等待前端 5 分钟轮询自动拉取","reset":"恢复测试副本原文并再次触发刷新","maxAttempts":2}},{"checkId":"QA-07","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-07","kind":"runtime-render","action":"在应用运行期间使数据源目录不可读取，随后打开页面或等待一次刷新。","expected":"页面继续展示上一次的项目行与内容，并显示数据未更新提示；页面无空白、无技术错误信息。"},{"requirementId":"AC-07","kind":"error-feedback","action":"在应用运行期间使数据源目录不可读取，随后打开页面或等待一次刷新。","expected":"页面继续展示上一次的项目行与内容，并显示数据未更新提示；页面无空白、无技术错误信息。"}],"evidence":"降级验收同样依赖页面与接口可达：无法在应用运行期间通过浏览器打开页面或触发刷新，未能观察数据未更新提示与缓存保留表现。","testStrategy":{"traits":[],"mode":"controlled","control":"将数据源测试副本目录改名使其不可读，再触发刷新或重新打开页面","reset":"将副本目录名改回并再次触发刷新","maxAttempts":2}}],"coverage":{"acceptance":"AC-01: 页面显示系统当前周周一至周日的时间范围，表格按用户指定 9 列顺序展示，每个项目各占一行且序号连续。; AC-02: 匹配到名单表记录的项目，机构/销售人员/灵基FDE对接顾问与该客户记录一致；机构按合并单元格所属机构组继承；名单表无记录的项目不被剔除且对应列显示未匹配。; AC-03: 有进展项目该列为 1–3 个要点、合计不超过 100 字，内容可追溯到该项目「本周」块且仅取最靠前的本周块；无进展内容的项目显示「本周未提交进展」。; AC-04: 风险关注点呈现原文中的风险/待确认事项，未识别到时显示「未提及」；下周推进计划按「下周」块条目逐条呈现，缺失时显示「下周暂无明确计划」。; AC-05: 明确无 AI 需求的项目显示「否」，含灵基/智能体/FDE 内容的项目显示「是」。; AC-06: 数据源变化后，页面在一个刷新周期内自动反映最新内容，且无需用户操作；刷新不改变行序与列结构。; AC-07: 数据源目录不可读取时，页面保留最近一次成功数据并给出数据未更新提示，不出现空白页或错误堆栈。","mandatoryAcceptance":[{"id":"AC-01","source":"requirements.md#AC-01","surface":"user-interface","status":"not-verified","checkIds":["QA-01"],"evidenceKinds":["runtime-render"],"evidence":"浏览器预览通道不可用且应用端口对任何客户端不可连通，页面未能呈现，QA-01 记 blocked。"},{"id":"AC-02","source":"requirements.md#AC-02","surface":"user-interface","status":"not-verified","checkIds":["QA-02"],"evidenceKinds":["runtime-render"],"evidence":"页面未能呈现，QA-02 记 blocked，未获得列取值渲染证据。"},{"id":"AC-03","source":"requirements.md#AC-03","surface":"user-interface","status":"not-verified","checkIds":["QA-03"],"evidenceKinds":["runtime-render"],"evidence":"页面未能呈现，QA-03 记 blocked。"},{"id":"AC-04","source":"requirements.md#AC-04","surface":"user-interface","status":"not-verified","checkIds":["QA-04"],"evidenceKinds":["runtime-render"],"evidence":"页面未能呈现，QA-04 记 blocked。"},{"id":"AC-05","source":"requirements.md#AC-05","surface":"user-interface","status":"not-verified","checkIds":["QA-05"],"evidenceKinds":["runtime-render"],"evidence":"页面未能呈现，QA-05 记 blocked。"},{"id":"AC-06","source":"requirements.md#AC-06","surface":"user-interface","status":"not-verified","checkIds":["QA-06"],"evidenceKinds":["runtime-render"],"evidence":"无法触发刷新与观察页面自动更新，QA-06 记 blocked。"},{"id":"AC-07","source":"requirements.md#AC-07","surface":"user-interface","status":"not-verified","checkIds":["QA-07"],"evidenceKinds":["runtime-render","error-feedback"],"evidence":"无法构造数据源不可用场景并在页面观察降级提示，QA-07 记 blocked。"}],"riskLabels":[],"verificationTypes":["browser-ui"]},"defects":[],"skippedChecks":[],"residualRisks":["全部 7 项验收均未获得浏览器渲染证据，界面层（时间范围展示、9 列顺序、要点字数、风险与下周计划、灵基AI 判定、刷新、降级提示）尚未被确认可用","服务端聚合仅通过进程内函数调用观察（12 行、周范围 2026-12-14~2026-12-20），未经过真实 HTTP 响应与前端渲染链路","前端构建产物 frontend/dist 未生成，生产形态（后端静态托管 SPA）未验证"],"baselineUpdates":[],"testStrategyVersion":1,"blockedReason":{"code":"environment-unavailable","details":"本轮后端（端口 3000）与前端（127.0.0.1:5173）均已启动并由 netstat 确认 LISTENING，但当前执行环境禁止对应用进程的本机回环访问：浏览器自动化对 http://127.0.0.1:5173/、http://localhost:5173/ 及对照 https://example.com 一律返回 preview_connection_unavailable（连 tab close 也无法执行，说明预览通道本身不可用）；node fetch、curl.exe、Invoke-WebRequest、webfetch 对 127.0.0.1:3000/api/weekly-report、127.0.0.1:5173/、localhost:3000/api/weekly-report 全部 ETIMEDOUT 或 HTTP 000，而同一时刻宿主进程端口 30001 可正常连通；当前账号非管理员（IsInRole(Administrator)=False），无法新增防火墙或回环例外规则。两次重试（直接打开、新建标签页）结果一致，按阻断处理。补充：进程内直接调用聚合逻辑可得 12 行、周范围 2026-12-14 ~ 2026-12-20，仅证明服务端聚合可运行，不作为验收通过证据。下一步：在允许本机回环访问的环境（或宿主预览面板可用时）重新执行浏览器验收，业务代码无需修改。","checkIds":["QA-01","QA-02","QA-03","QA-04","QA-05","QA-06","QA-07"]}}
-->
