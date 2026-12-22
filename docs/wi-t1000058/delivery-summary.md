# 原生平台方案组综合管理平台 — 开发摘要

## 已完成

已完成团队周报进展与计划功能的核心数据模型建设。创建了项目主数据（基础资料）和周报批次（单据）两张表单：项目主数据维护项目编号、名称、阶段、机构、是否含灵基AI、销售人员、FDE对接顾问等信息；周报批次包含周报时间范围、统计指标和刷新时间等表头字段，下设两个分录——周报项目进展记录（关联项目并带出项目编号、名称、机构、AI、销售、FDE六个属性，同时记录本周进展要点、风险关注点、下周推进计划、数据来源和源文件路径）和补充跟进事项（记录标题、描述、高亮标注和来源）。表单列表视图已配置，DYM源码已同步。

需求范围见[需求文档](requirements.md)。

## 尚未完成

- 编号: TD-01<br>待决项: 目标苍穹应用未指定<br>影响: 阻塞开发写入<br>说明: work-item 中 applicationId 为默认值 "application"，需确认目标苍穹应用名称或编码：Business decision remains unresolved
- 编号: TD-02<br>待决项: 功能分组（BizUnit）未确认<br>影响: 阻塞表单创建<br>说明: 需确认周报页面所属功能分组：Business decision remains unresolved
- 编号: TD-03<br>待决项: 「进展情况.txt」实际格式未确认<br>影响: 影响 Agent 解析逻辑<br>说明: 数据源目录在当前环境不存在，§4.5 格式基于已有周报产物推断；需在数据源可用后确认实际文件格式：Business decision remains unresolved
- 编号: TD-04<br>待决项: 《FDE客户名单盘点.xlsx》路径与格式未确认<br>影响: 影响项目主数据中机构/销售/FDE字段的自动录入<br>说明: 需确认该文件路径及字段结构：Business decision remains unresolved
- 编号: TD-05<br>待决项: 下周时间范围计算口径<br>影响: 影响前端显示<br>说明: 需确认"下周"是否固定为本周一+7天，还是另行定义：Business decision remains unresolved
- 编号: TD-06<br>待决项: 项目主数据与补充事项的录入机制未确认<br>影响: 影响机构/销售/FDE等字段的数据维护<br>说明: pm_project（机构、销售、FDE、AI场景描述）与 pm_supplement_item 的数据当前无明确录入来源，可能为人工录入或导入；Agent 仅负责「进展情况.txt」取数，不覆盖这些字段：Business decision remains unresolved

## 实现说明

- 30分钟定时刷新机制和本地文件取数Agent需要Java插件实现，尚未开发，属于剩余后端实现工作
- 前端展现页面（统计卡片、9列表格交互、补充事项卡片布局、数据说明区块）需要动态表单或自定义页面实现，当前仅完成数据底座
- 功能分组使用了已有的'首页'分组，需求中期望的'项目周报'分组因环境Python限制未能通过CLI创建，可在苍穹开发平台控制台手动创建后移动表单
- 数据源目录D:\【04】2027年管理例行事项\2026年12月重点跟进项目在当前环境不存在（TD-03），Agent取数逻辑需在数据源可用后验证
- 「进展情况.txt」实际格式未确认（TD-03），当前按需求推断的格式设计
- 《FDE客户名单盘点.xlsx》路径与格式未确认（TD-04），项目主数据中机构/销售/FDE字段暂需手工录入

## 访问入口

| 页面 | 表单预览 URL | 列表预览 URL |
| --- | --- | --- |
| 项目主数据 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_pm_project&amp;aiv=87a7cfc6](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_pm_project&aiv=87a7cfc6>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_pm_project&amp;aiv=0f273e79](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_pm_project&aiv=0f273e79>) |
| 周报批次 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_pm_weekl_report&amp;aiv=b42e7cc7](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_pm_weekl_report&aiv=b42e7cc7>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_pm_weekl_report&amp;aiv=89029b8f](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_pm_weekl_report&aiv=89029b8f>) |
