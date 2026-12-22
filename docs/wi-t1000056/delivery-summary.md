# 原生平台方案组综合管理平台 — 开发摘要

## 已完成

已创建原生平台方案组综合管理平台的5个苍穹业务对象：团队成员（基础资料）、项目分类（基础资料）、任务类型（基础资料）、方案项目（单据）、任务（单据）。方案项目含项目名称、项目分类、负责人、参与人、日期、描述和项目状态字段，配置了立项中/进行中/已搁置/已完成/已取消五种状态项。任务含任务名称、所属方案、任务类型、执行人、日期、优先级、任务状态和进度百分比字段，配置了待处理/进行中/已搁置/已完成/已取消五种状态项。团队成员含工号、角色、联系方式、状态、入组日期字段，角色默认成员、状态默认在职。任务优先级默认中。两张单据均配置了保存时日期范围校验（结束日期不得早于开始日期）。全部表单已配置列表视图和表单布局，DYM源码已同步。

需求范围见[需求文档](requirements.md)。

## 实现说明

- 方案项目和任务的自定义操作按钮（启动/暂停/恢复/完成/取消）及对应状态流转逻辑需要Java插件实现，尚未开发
- 任务完成时自动记录实际完成日期和设置进度为100%需要Java插件实现，尚未开发
- 进度看板/统计报表页面尚未创建，需要动态表单或报表开发
- 苍穹OpenAPI尚未发布，需要后续通过OpenAPI入口发布
- 前端SPA尚未开发，需要独立前端工程
- HTTPS部署方案尚未配置

## 访问入口

| 页面 | 表单预览 URL | 列表预览 URL |
| --- | --- | --- |
| 团队成员 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_team_member&amp;aiv=4d0a90d0](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_team_member&aiv=4d0a90d0>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_team_member&amp;aiv=3436cdfb](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_team_member&aiv=3436cdfb>) |
| 项目分类 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_projec_category&amp;aiv=fc946829](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_projec_category&aiv=fc946829>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_projec_category&amp;aiv=23b50bf3](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_projec_category&aiv=23b50bf3>) |
| 任务类型 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_task_type&amp;aiv=6c025a6e](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_task_type&aiv=6c025a6e>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_task_type&amp;aiv=a8d99b00](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_task_type&aiv=a8d99b00>) |
| 方案项目 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_solutio_project&amp;aiv=7909edaf](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_solutio_project&aiv=7909edaf>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_solutio_project&amp;aiv=ff100360](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_solutio_project&aiv=ff100360>) |
| 任务 | [https://pocshow.kingdee.com/aipaas/?formId=kdtest_task&amp;aiv=ea507be7](<https://pocshow.kingdee.com/aipaas/?formId=kdtest_task&aiv=ea507be7>) | [https://pocshow.kingdee.com/aipaas/?formId=bos_list&amp;type=list&amp;billFormId=kdtest_task&amp;aiv=2aa08674](<https://pocshow.kingdee.com/aipaas/?formId=bos_list&type=list&billFormId=kdtest_task&aiv=2aa08674>) |
