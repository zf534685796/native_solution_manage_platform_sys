# 验证报告

## 验证结论

blocked

## 阻塞原因

environment-unavailable

本轮环境无可用浏览器通道：预览浏览器对 http://127.0.0.1:4320/、http://localhost:4320/、https://example.com 一律返回 preview_connection_unavailable 且标签页持续 loading，已确认与具体应用无关；沙箱内对自建本地端口亦不可达（同会话 5055 自测 ETIMEDOUT，平台 4096 可访问）。服务已修复并保持运行（node dist/backend/src/index.js，0.0.0.0:4320 LISTENING），但 4 项 UI 验收无法执行。下一步：在具备浏览器预览能力的环境重跑 QA-01 至 QA-04；应用层回归可直接执行 node tests/api-verification.mjs（需设置 EXCEL_PATH、PROJECT_FOLDER_PATH 指向真实数据源）。

受影响检查: QA-01, QA-02, QA-03, QA-04

后续动作: 恢复环境后正式重开 QA。

## 摘要

验证「重点商机跟踪」AC-01 至 AC-04 在真实本地数据源下的运行时表现，并复验修复后的服务可用性

变更行为：修复后：后端持久化改用 Node 内置 node:sqlite，服务可启动；Excel 列映射支持真实《FDE客户名单盘点.xlsx》的「销售/机构FDE/本部FDE/灵基合同金额」表头与富文本标题，规则1集合A恢复命中

非目标：
- 不评估视觉审美与布局偏好
- 不重复执行开发单元测试与集成脚本

## 验证环境

Windows 10.0.19044 本地开发机 Node v26.3.1 / npm 11.16.0 / vite 6.4.6 / node:sqlite；真实数据源：D:\【04】2027年管理例行事项\2026年12月重点跟进项目（《FDE客户名单盘点.xlsx》199 行数据 + 12 个项目子文件夹），DB 使用独立文件，服务端口 4320

## 验证检查

| 检查项 | 类型 | 状态 | 证据 |
|---|---|---|---|
| QA-01 | browser-ui | blocked | UI 验收无法执行：预览浏览器通道不可用——打开 http://127.0.0.1:4320/、http://localhost:4320/、https://example.com 均返回 preview_connection_unavailable，标签页持续 loading；同时沙箱内对本地端口不可达（同会话自建 5055 服务自测 ETIMEDOUT，平台 4096 正常），无法取得页面渲染证据。服务本身已修好并可运行：node dist/backend/src/index.js 保持运行且 0.0.0.0:4320 LISTENING。应用层替代证据（非 UI）：真实数据源下 29 条商机（集合A 16 条 + 文件夹 12 条，去重后 29）、9 字段齐全、客户名称+项目名称无重复，见 tests/api-verification.mjs 22/22 通过。 |
| QA-02 | browser-ui | blocked | UI 验收无法执行（浏览器通道 preview_connection_unavailable）。应用层替代证据：真实 SQLite 文件下 PUT /api/opportunities/risk 返回 200 且回显一致，重新加载与重连数据库后均可读回保存内容，超过 200 字符返回 400 RISK_CONTENT_TOO_LONG，恰好 200 字符可保存，缺 customerName 返回 400 MISSING_REQUIRED_FIELD；行内编辑控件与保存提示的界面表现未观察。 |
| QA-03 | browser-ui | blocked | UI 验收无法执行（浏览器通道 preview_connection_unavailable）。应用层替代证据：GET /api/opportunities/stats/status 返回 4 个状态桶（意向洽谈中 15、元旦前后签约 1、招投标阶段 1、(未设置) 12），count 之和 29 等于商机总数，每个 projects 数量与 count 一致，状态取值均来自 Excel 状态列；散点图标注与柱状图的实际渲染未观察。 |
| QA-04 | browser-ui | blocked | UI 验收无法执行（浏览器通道 preview_connection_unavailable）。应用层替代证据：GET /api/opportunities/stats/agents 返回 50 个 Agent 名称（最高频 3 次），名称无重复（已合并相似写法），次数不超过项目总数；火山图渲染与名称标注未观察，且名称质量存在数据风险（见残余风险）。 |

## 验收覆盖

| 验收项 | 结果 | 证据 |
|---|---|---|
| AC-01 | not-verified | QA-01 |
| AC-02 | not-verified | QA-02 |
| AC-03 | not-verified | QA-03 |
| AC-04 | not-verified | QA-04 |

## 缺陷

- —

## 未执行项

- —

## 剩余风险

- 真实《FDE客户名单盘点.xlsx》没有「项目名称」列，当前以客户名称回填项目名称（backend/src/readers/ExcelReader.ts 回填逻辑），Tab 1 两列会显示相同值，需业务确认项目名称的真实来源。
- 「亮点/智能体」列大量为描述性长句（如“集团规划全域AI应用场景”“金蝶切入点在于使用金蝶系统的领域：财务域经营分析”），拆分后产生 50 个多为 1 次的“名称”，火山图信息密度低，建议先做场景名词归一化。
- 前端开发模式默认走 Mock 数据（frontend/config.ts:6-8，USE_MOCK = import.meta.env.DEV），npm run dev 不会读取真实 Excel，演示时易误判为数据正确。
- 「本空间所有成员」仍取本地配置来源（WorkspaceMemberResolver local 模式），未接入真实空间成员，本次验证仅覆盖固定三人张飞/李志强/齐欢欢口径。
- 界面渲染、图表标注、编辑控件等 UI 表现未在任何浏览器中确认，需在具备浏览器通道的环境复验。

<!-- structured-report:v1
{"decision":"blocked","summary":{"objective":"验证「重点商机跟踪」AC-01 至 AC-04 在真实本地数据源下的运行时表现，并复验修复后的服务可用性","changedBehavior":"修复后：后端持久化改用 Node 内置 node:sqlite，服务可启动；Excel 列映射支持真实《FDE客户名单盘点.xlsx》的「销售/机构FDE/本部FDE/灵基合同金额」表头与富文本标题，规则1集合A恢复命中","nonGoals":["不评估视觉审美与布局偏好","不重复执行开发单元测试与集成脚本"],"riskLabels":["浏览器通道不可用","真实数据源缺少项目名称列"]},"environment":{"name":"Windows 10.0.19044 本地开发机","version":"Node v26.3.1 / npm 11.16.0 / vite 6.4.6 / node:sqlite","dataProfile":"真实数据源：D:\\【04】2027年管理例行事项\\2026年12月重点跟进项目（《FDE客户名单盘点.xlsx》199 行数据 + 12 个项目子文件夹），DB 使用独立文件，服务端口 4320"},"verification":[{"checkId":"QA-01","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-01","kind":"runtime-render","action":"打开重点商机跟踪页面，切换到「重点商机最新进展」Tab。","expected":"表格展示经规则1 筛选后的项目列表（集合 A 与集合 B 的并集去重）；每行包含序号、客户名称、项目名称、预算金额范围、机构销售对接人、机构FDE对接人、总部FDE负责人、当前状态、风险事项 9 个字段；其中客户名称至当前状态 7 个字段取自《FDE客户名单盘点.xlsx》对应行数据；同一项目（客户名称+项目名称）不重复出现。"}],"evidence":"UI 验收无法执行：预览浏览器通道不可用——打开 http://127.0.0.1:4320/、http://localhost:4320/、https://example.com 均返回 preview_connection_unavailable，标签页持续 loading；同时沙箱内对本地端口不可达（同会话自建 5055 服务自测 ETIMEDOUT，平台 4096 正常），无法取得页面渲染证据。服务本身已修好并可运行：node dist/backend/src/index.js 保持运行且 0.0.0.0:4320 LISTENING。应用层替代证据（非 UI）：真实数据源下 29 条商机（集合A 16 条 + 文件夹 12 条，去重后 29）、9 字段齐全、客户名称+项目名称无重复，见 tests/api-verification.mjs 22/22 通过。"},{"checkId":"QA-02","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-02","kind":"interaction","action":"在 Tab 1 表格中选取某一项目行的风险事项字段，输入不超过 200 个字符的文本并保存。","expected":"保存成功后，刷新或重新加载页面，该项目的风险事项字段显示为已保存的文本内容；输入超过 200 个字符时给出限制提示。"},{"requirementId":"AC-02","kind":"session-persistence","action":"在 Tab 1 表格中选取某一项目行的风险事项字段，输入不超过 200 个字符的文本并保存。","expected":"保存成功后，刷新或重新加载页面，该项目的风险事项字段显示为已保存的文本内容；输入超过 200 个字符时给出限制提示。"}],"evidence":"UI 验收无法执行（浏览器通道 preview_connection_unavailable）。应用层替代证据：真实 SQLite 文件下 PUT /api/opportunities/risk 返回 200 且回显一致，重新加载与重连数据库后均可读回保存内容，超过 200 字符返回 400 RISK_CONTENT_TOO_LONG，恰好 200 字符可保存，缺 customerName 返回 400 MISSING_REQUIRED_FIELD；行内编辑控件与保存提示的界面表现未观察。"},{"checkId":"QA-03","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-03","kind":"runtime-render","action":"切换到「重点商机分阶段跟踪」Tab。","expected":"左侧散点图横轴为\"状态\"列维度值，每个点代表一个项目并标注客户名称，同一状态多个项目垂直排列；右侧柱状图横轴为\"状态\"列维度值，纵轴为各状态对应项目数量；两个图表的项目集合与 Tab 1 表格数据一致。"}],"evidence":"UI 验收无法执行（浏览器通道 preview_connection_unavailable）。应用层替代证据：GET /api/opportunities/stats/status 返回 4 个状态桶（意向洽谈中 15、元旦前后签约 1、招投标阶段 1、(未设置) 12），count 之和 29 等于商机总数，每个 projects 数量与 count 一致，状态取值均来自 Excel 状态列；散点图标注与柱状图的实际渲染未观察。"},{"checkId":"QA-04","type":"browser-ui","status":"blocked","plan":[{"requirementId":"AC-04","kind":"runtime-render","action":"切换到「重点 Agent 场景应用火山图」Tab。","expected":"火山图横轴为\"亮点/智能体\"列中的 Agent/智能体名称（相似名称合并后），纵轴为各名称出现次数；数据范围与 Tab 1 筛选出的项目集合一致。"}],"evidence":"UI 验收无法执行（浏览器通道 preview_connection_unavailable）。应用层替代证据：GET /api/opportunities/stats/agents 返回 50 个 Agent 名称（最高频 3 次），名称无重复（已合并相似写法），次数不超过项目总数；火山图渲染与名称标注未观察，且名称质量存在数据风险（见残余风险）。"}],"coverage":{"acceptance":"AC-01: Tab 1 表格按规则1 筛选并展示重点商机，包含全部 9 个字段，数据来源正确。; AC-02: 用户可在表格中编辑风险事项字段并保存，保存后可读回。; AC-03: Tab 2 左右分布展示散点图和柱状图，数据与 Tab 1 筛选结果一致。; AC-04: Tab 3 展示 Agent/智能体名称出现次数的火山图，相似名称已合并。","mandatoryAcceptance":[{"id":"AC-01","source":"requirements.md#AC-01","surface":"user-interface","status":"not-verified","checkIds":["QA-01"],"evidenceKinds":["runtime-render"],"evidence":"浏览器不可用（QA-01 blocked），未取得页面渲染证据；应用层已确认筛选与字段取值在真实数据源下成立，但 UI 展示未验证。"},{"id":"AC-02","source":"requirements.md#AC-02","surface":"user-interface","status":"not-verified","checkIds":["QA-02"],"evidenceKinds":["interaction","session-persistence"],"evidence":"浏览器不可用（QA-02 blocked），未取得界面交互与刷新读回证据；保存与持久化已在应用层验证。"},{"id":"AC-03","source":"requirements.md#AC-03","surface":"user-interface","status":"not-verified","checkIds":["QA-03"],"evidenceKinds":["runtime-render"],"evidence":"浏览器不可用（QA-03 blocked），散点图与柱状图未观察；统计接口数据已在应用层验证。"},{"id":"AC-04","source":"requirements.md#AC-04","surface":"user-interface","status":"not-verified","checkIds":["QA-04"],"evidenceKinds":["runtime-render"],"evidence":"浏览器不可用（QA-04 blocked），火山图未观察；Agent 统计接口数据已在应用层验证。"}],"riskLabels":[],"verificationTypes":["browser-ui"]},"defects":[],"skippedChecks":[],"residualRisks":["真实《FDE客户名单盘点.xlsx》没有「项目名称」列，当前以客户名称回填项目名称（backend/src/readers/ExcelReader.ts 回填逻辑），Tab 1 两列会显示相同值，需业务确认项目名称的真实来源。","「亮点/智能体」列大量为描述性长句（如“集团规划全域AI应用场景”“金蝶切入点在于使用金蝶系统的领域：财务域经营分析”），拆分后产生 50 个多为 1 次的“名称”，火山图信息密度低，建议先做场景名词归一化。","前端开发模式默认走 Mock 数据（frontend/config.ts:6-8，USE_MOCK = import.meta.env.DEV），npm run dev 不会读取真实 Excel，演示时易误判为数据正确。","「本空间所有成员」仍取本地配置来源（WorkspaceMemberResolver local 模式），未接入真实空间成员，本次验证仅覆盖固定三人张飞/李志强/齐欢欢口径。","界面渲染、图表标注、编辑控件等 UI 表现未在任何浏览器中确认，需在具备浏览器通道的环境复验。"],"baselineUpdates":[],"testStrategyVersion":1,"blockedReason":{"code":"environment-unavailable","details":"本轮环境无可用浏览器通道：预览浏览器对 http://127.0.0.1:4320/、http://localhost:4320/、https://example.com 一律返回 preview_connection_unavailable 且标签页持续 loading，已确认与具体应用无关；沙箱内对自建本地端口亦不可达（同会话 5055 自测 ETIMEDOUT，平台 4096 可访问）。服务已修复并保持运行（node dist/backend/src/index.js，0.0.0.0:4320 LISTENING），但 4 项 UI 验收无法执行。下一步：在具备浏览器预览能力的环境重跑 QA-01 至 QA-04；应用层回归可直接执行 node tests/api-verification.mjs（需设置 EXCEL_PATH、PROJECT_FOLDER_PATH 指向真实数据源）。","checkIds":["QA-01","QA-02","QA-03","QA-04"]}}
-->
