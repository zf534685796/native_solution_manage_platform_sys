/**
 * 种子数据生成模块。
 *
 * 首次启动时写入这些种子数据，确保平台有可浏览的初始内容。
 * 所有 ID 使用 UUID v4，时间戳使用 ISO 8601 格式。
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * 生成完整的种子数据集合。
 *
 * @returns {{
 *   announcements: Array,
 *   documents: Array,
 *   kbCategories: Array,
 *   kbEntries: Array,
 *   dashboardMetrics: Array
 * }}
 */
export function generateSeedData() {
  const now = new Date().toISOString();

  // --- 公告 ---
  const announcements = [
    {
      id: uuidv4(),
      title: '平台上线公告',
      content:
        '原生平台方案组综合管理平台已正式上线，欢迎大家使用。平台提供公告、文档、知识库和数据看板等功能模块。',
      created_at: now,
      updated_at: now,
    },
    {
      id: uuidv4(),
      title: '2026 年第一季度工作安排',
      content:
        '请各小组于本月底前提交第一季度工作计划，平台将用于跟踪项目进度和任务状态。',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: uuidv4(),
      title: '知识库维护通知',
      content:
        '请各团队定期维护知识库内容，确保文档的准确性和时效性。过时条目请及时更新或归档。',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ];

  // --- 文档 ---
  const documents = [
    {
      id: uuidv4(),
      title: '平台使用指南',
      content:
        '# 平台使用指南\n\n本指南介绍平台各模块的使用方法。\n\n## 公告管理\n\n查看最新公告和详情。\n\n## 文档管理\n\n浏览技术文档和规范。\n\n## 知识库\n\n按分类浏览知识条目。\n\n## 数据看板\n\n查看项目统计信息。',
      created_at: now,
      updated_at: now,
    },
    {
      id: uuidv4(),
      title: 'API 接口文档',
      content:
        '# API 接口文档\n\n平台提供以下 REST API 接口：\n\n- `GET /api/announcements` — 公告列表\n- `GET /api/documents` — 文档列表\n- `GET /api/kb/categories` — 知识库分类\n- `GET /api/kb/entries` — 知识条目\n- `GET /api/dashboard/stats` — 看板统计',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: uuidv4(),
      title: '部署运维手册',
      content:
        '# 部署运维手册\n\n## 本地启动\n\n```bash\nnpm start\n```\n\n## HTTPS 配置\n\n设置 `HTTPS_CERT` 和 `HTTPS_KEY` 环境变量启用 HTTPS。',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ];

  // --- 知识库分类 ---
  const kbCategories = [
    {
      id: uuidv4(),
      name: '技术规范',
      description: '编码规范、架构约定、代码审查标准',
      created_at: now,
    },
    {
      id: uuidv4(),
      name: '开发指南',
      description: '开发环境搭建、工具使用、常见问题解答',
      created_at: now,
    },
    {
      id: uuidv4(),
      name: '运维手册',
      description: '部署流程、监控告警、故障排查',
      created_at: now,
    },
    {
      id: uuidv4(),
      name: '最佳实践',
      description: '团队沉淀的经验和模式',
      created_at: now,
    },
  ];

  // --- 知识条目（关联分类） ---
  const [techCat, devCat, opsCat, bestCat] = kbCategories;
  const kbEntries = [
    {
      id: uuidv4(),
      category_id: techCat.id,
      title: 'JavaScript 编码规范',
      content:
        '# JavaScript 编码规范\n\n- 使用 ESLint 进行代码检查\n- 使用 Prettier 格式化代码\n- 函数命名使用小驼峰\n- 常量命名使用全大写下划线',
      created_at: now,
      updated_at: now,
    },
    {
      id: uuidv4(),
      category_id: techCat.id,
      title: 'API 设计规范',
      content:
        '# API 设计规范\n\n- RESTful 风格\n- 统一错误响应格式\n- 使用 UUID 作为资源标识\n- GET 接口保持幂等',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: uuidv4(),
      category_id: devCat.id,
      title: 'Node.js 开发环境搭建',
      content:
        '# Node.js 开发环境搭建\n\n1. 安装 Node.js 18+\n2. 安装 npm 依赖\n3. 启动开发服务器\n\n```bash\nnpm install\nnpm run dev\n```',
      created_at: now,
      updated_at: now,
    },
    {
      id: uuidv4(),
      category_id: devCat.id,
      title: 'Hono 框架使用指南',
      content:
        '# Hono 框架使用指南\n\nHono 是轻量级 HTTP 框架，支持多种运行时。\n\n## 创建路由\n\n```javascript\nimport { Hono } from "hono";\nconst app = new Hono();\napp.get("/", (c) => c.json({ hello: "world" }));\n```',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: uuidv4(),
      category_id: opsCat.id,
      title: '生产环境部署清单',
      content:
        '# 生产环境部署清单\n\n- [ ] 配置 HTTPS 证书\n- [ ] 设置环境变量\n- [ ] 构建前端资源\n- [ ] 启动 Hono 服务\n- [ ] 验证 API 响应',
      created_at: now,
      updated_at: now,
    },
    {
      id: uuidv4(),
      category_id: bestCat.id,
      title: 'Git 工作流最佳实践',
      content:
        '# Git 工作流最佳实践\n\n- 使用 feature 分支开发\n- 提交前进行代码审查\n- 保持提交历史清晰\n- 使用语义化提交消息',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  // --- 看板指标 ---
  const dashboardMetrics = [
    {
      id: uuidv4(),
      metric_key: 'project_count',
      metric_value: '12',
      metric_label: '进行中项目',
      updated_at: now,
    },
    {
      id: uuidv4(),
      metric_key: 'task_count',
      metric_value: '47',
      metric_label: '待办任务',
      updated_at: now,
    },
    {
      id: uuidv4(),
      metric_key: 'completed_task_count',
      metric_value: '128',
      metric_label: '已完成任务',
      updated_at: now,
    },
    {
      id: uuidv4(),
      metric_key: 'team_member_count',
      metric_value: '25',
      metric_label: '团队成员',
      updated_at: now,
    },
  ];

  return {
    announcements,
    documents,
    kbCategories,
    kbEntries,
    dashboardMetrics,
  };
}
