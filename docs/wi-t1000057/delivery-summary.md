# 原生平台方案组综合管理平台 — 开发摘要

## 已完成

已完成重点商机跟踪的数据模型创建：在kdtest_dnsgmp应用下创建了3张苍穹表单——AI应用场景基础资料(kdtest_ai_scenario，含场景名称/别名列表/Excel来源列名/排序号，列表已配置)、商机状态基础资料(kdtest_opp_status，含状态名称/Excel原始状态值/排序号，列表已配置)和重点商机记录单据(kdtest_key_opportunity，含11个业务字段和AI场景关联分录)。重点商机记录通过BasedataField引用两张字典表实现状态关联(一对多)和AI场景关联(多对多)，UI含3个分区和1个页签。待完成：主表列表列/搜索/过滤配置(因表单retained状态和Python环境不可用受阻)、字段属性(风险事项长度限制/数据来源默认值/实体表名)、Tab2散点图+柱状图、Tab3火山图、Agent自动录入、5分钟定时刷新。

需求范围见[需求文档](requirements.md)。

## 尚未完成

- &#124; **故事ID** &#124; US-001 &#124;：Business decision remains unresolved
- &#124; 1 &#124; 序号 &#124; `serial_number` &#124; 自动编号 &#124; ✓ &#124; 系统自动生成 &#124; — &#124; 按创建顺序自增，不重复 &#124;：Business decision remains unresolved
- &#124; 2 &#124; 客户名称 &#124; `customer_name` &#124; 文本 &#124; ✓ &#124; — &#124; — &#124; 来源：Excel 对应列 &#124;：Business decision remains unresolved
- &#124; 3 &#124; 机构名称 &#124; `organization_name` &#124; 文本 &#124; ✓ &#124; — &#124; — &#124; 来源：Excel 对应列 &#124;：Business decision remains unresolved
- &#124; 4 &#124; 项目名称 &#124; `project_name` &#124; 文本 &#124; ✓ &#124; — &#124; — &#124; 来源：Excel 对应列；与客户名称、机构名称组合去重 &#124;：Business decision remains unresolved
- &#124; 5 &#124; AI 应用场景 &#124; `ai_scenario_ids` &#124; 多选引用 &#124; — &#124; — &#124; `t_opportunity_scenario` 关联 `t_ai_scenario` &#124; 来源：Excel"亮点/智能体"列，可含多个 Agent/智能体名称（逗号/顿号分隔），拆分后逐一匹配并合并相似名称；一条记录可关联多个场景 &#124;：Business decision remains unresolved
- &#124; 6 &#124; 预算金额范围 &#124; `budget_range` &#124; 文本 &#124; — &#124; — &#124; — &#124; 来源：Excel 对应列；以文本形式存储范围描述 &#124;：Business decision remains unresolved
- &#124; 7 &#124; 机构销售对接人 &#124; `org_sales_contact` &#124; 文本 &#124; — &#124; — &#124; — &#124; 来源：Excel 对应列 &#124;：Business decision remains unresolved
- &#124; 10 &#124; 当前状态 &#124; `status_id` &#124; 引用字段 &#124; — &#124; — &#124; `t_opportunity_status.id` &#124; 来源：Excel 对应列；关联状态字典 &#124;：Business decision remains unresolved
- &#124; 11 &#124; 风险事项 &#124; `risk_notes` &#124; 文本 &#124; — &#124; 空 &#124; — &#124; 手工编辑保存，不超过 200 个字符；VARCHAR(200) &#124;：Business decision remains unresolved
- &#124; 12 &#124; 数据来源 &#124; `data_source` &#124; 枚举 &#124; ✓ &#124; `manual` &#124; — &#124; `auto_import`（Agent 录入）/ `manual`（手工新增） &#124;：Business decision remains unresolved
- &#124; 13 &#124; 录入时间 &#124; `created_at` &#124; 日期时间 &#124; ✓ &#124; 系统当前时间 &#124; — &#124; 记录创建时间 &#124;：Business decision remains unresolved
- &#124; 14 &#124; 更新时间 &#124; `updated_at` &#124; 日期时间 &#124; ✓ &#124; 系统当前时间 &#124; — &#124; 记录最后更新时间 &#124;：Business decision remains unresolved
- &#124; 15 &#124; 录入人 &#124; `created_by` &#124; 文本 &#124; ✓ &#124; 当前用户 &#124; — &#124; 记录创建人 &#124;：Business decision remains unresolved
- &#124; **故事ID** &#124; US-002 &#124;：Business decision remains unresolved
- &#124; **故事ID** &#124; US-003 &#124;：Business decision remains unresolved
- &#124; 1 &#124; `id` &#124; BIGINT &#124; — &#124; ✓ &#124; ✓ &#124; — &#124; 自增 &#124; 主键 &#124;：Business decision remains unresolved
- &#124; 2 &#124; `serial_number` &#124; VARCHAR &#124; 50 &#124; ✓ &#124; — &#124; — &#124; 自动生成 &#124; 序号，按创建顺序自增 &#124;：Business decision remains unresolved
- &#124; 3 &#124; `customer_name` &#124; VARCHAR &#124; 200 &#124; ✓ &#124; — &#124; — &#124; — &#124; 客户名称 &#124;：Business decision remains unresolved
- &#124; 4 &#124; `organization_name` &#124; VARCHAR &#124; 200 &#124; ✓ &#124; — &#124; — &#124; — &#124; 机构名称 &#124;：Business decision remains unresolved
- &#124; 5 &#124; `project_name` &#124; VARCHAR &#124; 300 &#124; ✓ &#124; — &#124; — &#124; — &#124; 项目名称 &#124;：Business decision remains unresolved
- &#124; 6 &#124; `budget_range` &#124; VARCHAR &#124; 100 &#124; — &#124; — &#124; — &#124; NULL &#124; 预算金额范围 &#124;：Business decision remains unresolved
- &#124; 7 &#124; `org_sales_contact` &#124; VARCHAR &#124; 100 &#124; — &#124; — &#124; — &#124; NULL &#124; 机构销售对接人 &#124;：Business decision remains unresolved
- &#124; 8 &#124; `org_fde_contact` &#124; VARCHAR &#124; 100 &#124; — &#124; — &#124; — &#124; NULL &#124; 机构 FDE 对接人 &#124;：Business decision remains unresolved
- &#124; 9 &#124; `hq_fde_lead` &#124; VARCHAR &#124; 100 &#124; — &#124; — &#124; — &#124; NULL &#124; 总部 FDE 负责人 &#124;：Business decision remains unresolved
- &#124; 10 &#124; `status_id` &#124; BIGINT &#124; — &#124; — &#124; — &#124; `t_opportunity_status.id` &#124; NULL &#124; 当前状态，关联字典 &#124;：Business decision remains unresolved
- &#124; 11 &#124; `risk_notes` &#124; VARCHAR &#124; 200 &#124; — &#124; — &#124; — &#124; NULL &#124; 风险事项，手工编辑，≤200 字符 &#124;：Business decision remains unresolved
- &#124; 12 &#124; `data_source` &#124; VARCHAR &#124; 20 &#124; ✓ &#124; — &#124; — &#124; `manual` &#124; 数据来源：`auto_import`/`manual` &#124;：Business decision remains unresolved
- &#124; 13 &#124; `created_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; — &#124; 当前时间 &#124; 录入时间 &#124;：Business decision remains unresolved
- &#124; 14 &#124; `updated_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; — &#124; 当前时间 &#124; 更新时间 &#124;：Business decision remains unresolved
- &#124; 15 &#124; `created_by` &#124; VARCHAR &#124; 100 &#124; ✓ &#124; — &#124; — &#124; 当前用户 &#124; 录入人 &#124;：Business decision remains unresolved
- &#124; 1 &#124; `id` &#124; BIGINT &#124; — &#124; ✓ &#124; ✓ &#124; 自增 &#124; 主键 &#124;：Business decision remains unresolved
- &#124; 2 &#124; `scenario_name` &#124; VARCHAR &#124; 200 &#124; ✓ &#124; — &#124; — &#124; 标准场景名称（相似名称合并后的统一名称） &#124;：Business decision remains unresolved
- &#124; 3 &#124; `alias_names` &#124; TEXT &#124; — &#124; — &#124; — &#124; NULL &#124; 别名列表，逗号分隔；存储与标准名称相似的原始名称 &#124;：Business decision remains unresolved
- &#124; 4 &#124; `source_column` &#124; VARCHAR &#124; 100 &#124; — &#124; — &#124; `亮点/智能体` &#124; Excel 来源列名 &#124;：Business decision remains unresolved
- &#124; 5 &#124; `sort_order` &#124; INT &#124; — &#124; — &#124; — &#124; 0 &#124; 排序号 &#124;：Business decision remains unresolved
- &#124; 6 &#124; `created_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; 当前时间 &#124; 创建时间 &#124;：Business decision remains unresolved
- &#124; 7 &#124; `updated_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; 当前时间 &#124; 更新时间 &#124;：Business decision remains unresolved
- &#124; 2 &#124; `status_name` &#124; VARCHAR &#124; 100 &#124; ✓ &#124; — &#124; — &#124; 状态名称（标准名称） &#124;：Business decision remains unresolved
- &#124; 3 &#124; `source_value` &#124; VARCHAR &#124; 100 &#124; — &#124; — &#124; NULL &#124; Excel 原始状态值（用于导入匹配） &#124;：Business decision remains unresolved
- &#124; 4 &#124; `sort_order` &#124; INT &#124; — &#124; — &#124; — &#124; 0 &#124; 排序号，决定散点图/柱状图横轴顺序 &#124;：Business decision remains unresolved
- &#124; 5 &#124; `created_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; 当前时间 &#124; 创建时间 &#124;：Business decision remains unresolved
- &#124; 6 &#124; `updated_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; 当前时间 &#124; 更新时间 &#124;：Business decision remains unresolved
- &#124; 2 &#124; `opportunity_id` &#124; BIGINT &#124; — &#124; ✓ &#124; — &#124; `t_key_opportunity.id` &#124; — &#124; 商机记录 ID &#124;：Business decision remains unresolved
- &#124; 3 &#124; `scenario_id` &#124; BIGINT &#124; — &#124; ✓ &#124; — &#124; `t_ai_scenario.id` &#124; — &#124; AI 场景字典 ID &#124;：Business decision remains unresolved
- &#124; 4 &#124; `created_at` &#124; DATETIME &#124; — &#124; ✓ &#124; — &#124; — &#124; 当前时间 &#124; 关联时间 &#124;：Business decision remains unresolved
- &#124; **FR-001** &#124; FDE 管理者**必须能够** 在列表中查看所有重点商机的最新进展信息，包含序号、客户名称、机构名称、项目名称、AI 应用场景、预算金额范围、机构销售对接人、机构 FDE 对接人、总部 FDE 负责人、当前状态、风险事项 &#124; P0 &#124;：主表列表列(11列)、快捷搜索和常用过滤未配置。model.create创建时列表验证返回LIST_REFERENCE_PROPERTY_UNRESOLVED(状态列displayProperty无法解析)，表单处于retained状态，cosmic_build写入命令返回FORM_TARGET_CONFIRMATION_REQUIRED。Python环境不可用导致无法通过CLI脚本(configure_list.py)配置列表。
- &#124; **FR-002** &#124; 用户**必须能够** 对商机记录进行新增、编辑、删除操作 &#124; P0 &#124;：列表卡片配置和操作按钮(新增/编辑/删除/查询/查看详情/Agent录入/风险事项编辑)未配置。因表单处于retained状态无法执行workspace.configureListCard和property.configure。
- &#124; **FR-003** &#124; 用户**必须能够** 手工编辑风险事项并保存，风险事项不超过 200 个字符 &#124; P0 &#124;：风险事项maxLength=200限制未配置，因表单处于retained状态无法执行property.configure setProperties。
- &#124; **FR-004** &#124; 系统**必须** 支持 Agent 从本地 Excel 文件自动录入商机数据 &#124; P0 &#124;：Agent自动录入功能需要Java插件实现本地Excel文件读取、筛选和导入。依赖待决项P-002(FDE客户名单盘点.xlsx文件不可访问)。
- &#124; **FR-005** &#124; Agent **必须** 按筛选规则（指定人员+本空间成员+目录下所有项目，取并集去重）录入数据 &#124; P0 &#124;：Agent筛选规则(指定人员+本空间成员+目录下所有项目取并集去重)需要Java插件实现。依赖P-002和P-004待决项。
- &#124; **FR-006** &#124; Agent 录入时**必须** 不覆盖已手工编辑的风险事项 &#124; P0 &#124;：Agent录入时不覆盖风险事项的保护逻辑需要Java插件实现。
- &#124; **FR-007** &#124; 系统**必须** 对 AI 应用场景进行相似名称合并 &#124; P0 &#124;：AI场景相似名称合并需要Java插件或KingScript规则实现。AI场景字典已含alias_names字段用于存储别名。
- &#124; **FR-008** &#124; 用户**必须能够** 按客户名称、机构名称、项目名称、状态、AI 场景、总部 FDE 负责人查询商机记录 &#124; P1 &#124;：主表列表查询字段(客户名称/机构名称/项目名称/当前状态/AI应用场景/总部FDE负责人)未配置。两张基础资料的列表过滤已配置完成。
- &#124; **FR-009** &#124; 用户**可以** 导出商机列表为 Excel &#124; P1 &#124;：导出商机列表为Excel功能未配置，依赖列表配置完成。
- &#124; **FR-010** &#124; 系统**必须** 在 Tab2 上半部分展示项目分阶段状态散点图 &#124; P0 &#124;：Tab2上半部分散点图未实现，需要动态表单或报表页面。
- &#124; **FR-011** &#124; 系统**必须** 在 Tab2 下半部分展示项目分阶段状态柱状图 &#124; P0 &#124;：Tab2下半部分柱状图未实现，需要动态表单或报表页面。
- &#124; **FR-012** &#124; 散点图**必须** 以状态维度为横轴，每个点代表一个项目并标注客户名称 &#124; P0 &#124;：散点图横轴(状态维度)、纵轴(每个点代表项目)、点标注(客户名称)未实现。
- &#124; **FR-013** &#124; 柱状图**必须** 以状态维度为横轴，纵轴为同一状态的项目数量 &#124; P0 &#124;：柱状图横轴(状态维度)、纵轴(项目数量)未实现。
- &#124; **FR-014** &#124; 系统**必须** 在 Tab3 展示 Agent 场景应用火山图 &#124; P0 &#124;：Tab3火山图未实现，需要动态表单或报表页面。
- &#124; **FR-015** &#124; 火山图**必须** 以合并后的 Agent/智能体名称为横轴，出现次数为纵轴 &#124; P0 &#124;：火山图横轴(Agent/智能体名称)、纵轴(出现次数)未实现。
- &#124; **FR-016** &#124; 火山图**必须** 对不同的 Agent/智能体分别统计计算 &#124; P0 &#124;：火山图对不同Agent/智能体分别统计计算未实现。数据模型已支持通过AI场景关联分录动态COUNT。
- &#124; **FR-017** &#124; 系统**必须** 每 5 分钟自动刷新 3 个 Tab 的前后端数据 &#124; P0 &#124;：3个Tab页签每5分钟自动刷新未实现，依赖Tab2和Tab3图表页面完成。
- &#124; **FR-018** &#124; 用户**可以** 手动触发刷新 &#124; P1 &#124;：手动刷新功能未实现，依赖Tab2和Tab3图表页面完成。

## 实现说明

- 环境阻塞：Python运行环境不可用(python.exe缺失)，无法执行CLI脚本(configure_list.py/cosmic_api.py)配置列表列和属性
- 表单状态阻塞：重点商机记录(kdtest_key_opportunity)因model.create列表验证LIST_REFERENCE_PROPERTY_UNRESOLVED处于retained状态，cosmic_build写入命令返回FORM_TARGET_CONFIRMATION_REQUIRED
- 需求待决项P-001已解决：用户选择kdtest_dnsgmp应用
- 需求待决项P-002(FDE客户名单盘点.xlsx)仍未解决：Agent自动录入功能依赖此文件

## 访问入口

| 页面 | 表单预览 URL | 列表预览 URL |
| --- | --- | --- |
| AI应用场景 | — | — |
| 商机状态 | — | — |
