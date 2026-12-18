# 技术契约

## 1. ID 类型对照表

| 实体 | 生成方 | 存储键 | 引用键 | API JSON 类型 | 前端类型 | 转换/校验位置 |
| --- | --- | --- | --- | --- | --- | --- |
| Announcement | 服务端 (UUID v4) | id (JSON 字段) | — | string | string | 无需转换，服务端生成后原样传递 |
| Document | 服务端 (UUID v4) | id (JSON 字段) | — | string | string | 无需转换 |
| KbCategory | 服务端 (UUID v4) | id (JSON 字段) | — | string | string | 无需转换 |
| KbEntry | 服务端 (UUID v4) | id (JSON 字段) | category_id (JSON 字段) | string | string | category_id 在服务端校验引用存在性 |
| DashboardMetric | 服务端 (UUID v4) | id (JSON 字段) | — | string | string | 无需转换 |

所有 ID 使用 UUID v4 字符串，从 JSON 存储到 API 到前端保持一致，无类型转换。

## 2. API 接口定义

### 2.1 GET /api/announcements

获取公告列表，按 `created_at` 倒序排列。

**查询参数：**

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| limit | number | 否 | 返回条数上限，默认 20，最大 100 |

**响应 200：**

```json
{
  "items": [
    {
      "id": "uuid-string",
      "title": "公告标题",
      "content": "公告正文（Markdown）",
      "created_at": "2026-01-01T00:00:00.000Z",
      "updated_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

**错误：**

| 状态码 | 说明 |
| --- | --- |
| 400 | limit 参数非数字或超出范围 |

### 2.2 GET /api/announcements/:id

获取单个公告详情。

**路径参数：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| id | string (UUID) | 公告 ID |

**响应 200：**

```json
{
  "id": "uuid-string",
  "title": "公告标题",
  "content": "公告正文（Markdown）",
  "created_at": "2026-01-01T00:00:00.000Z",
  "updated_at": "2026-01-01T00:00:00.000Z"
}
```

**错误：**

| 状态码 | 说明 |
| --- | --- |
| 404 | 公告不存在 |

### 2.3 GET /api/documents

获取文档列表，按 `created_at` 倒序排列。

**查询参数：**

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| limit | number | 否 | 返回条数上限，默认 20，最大 100 |

**响应 200：**

```json
{
  "items": [
    {
      "id": "uuid-string",
      "title": "文档标题",
      "content": "文档正文（Markdown）",
      "created_at": "2026-01-01T00:00:00.000Z",
      "updated_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

**错误：**

| 状态码 | 说明 |
| --- | --- |
| 400 | limit 参数非数字或超出范围 |

### 2.4 GET /api/documents/:id

获取单个文档详情。

**路径参数：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| id | string (UUID) | 文档 ID |

**响应 200：**

```json
{
  "id": "uuid-string",
  "title": "文档标题",
  "content": "文档正文（Markdown）",
  "created_at": "2026-01-01T00:00:00.000Z",
  "updated_at": "2026-01-01T00:00:00.000Z"
}
```

**错误：**

| 状态码 | 说明 |
| --- | --- |
| 404 | 文档不存在 |

### 2.5 GET /api/kb/categories

获取知识库分类列表。

**响应 200：**

```json
{
  "items": [
    {
      "id": "uuid-string",
      "name": "分类名称",
      "description": "分类描述",
      "created_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

### 2.6 GET /api/kb/entries

获取知识条目列表，按 `created_at` 倒序排列。

**查询参数：**

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| category_id | string (UUID) | 否 | 按分类筛选 |
| limit | number | 否 | 返回条数上限，默认 20，最大 100 |

**响应 200：**

```json
{
  "items": [
    {
      "id": "uuid-string",
      "category_id": "uuid-string",
      "title": "条目标题",
      "content": "条目正文（Markdown）",
      "created_at": "2026-01-01T00:00:00.000Z",
      "updated_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

**错误：**

| 状态码 | 说明 |
| --- | --- |
| 400 | limit 参数非数字或超出范围；category_id 格式不合法 |

### 2.7 GET /api/kb/entries/:id

获取单个知识条目详情。

**路径参数：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| id | string (UUID) | 条目 ID |

**响应 200：**

```json
{
  "id": "uuid-string",
  "category_id": "uuid-string",
  "title": "条目标题",
  "content": "条目正文（Markdown）",
  "created_at": "2026-01-01T00:00:00.000Z",
  "updated_at": "2026-01-01T00:00:00.000Z"
}
```

**错误：**

| 状态码 | 说明 |
| --- | --- |
| 404 | 条目不存在 |

### 2.8 GET /api/dashboard/stats

获取数据看板统计数据。聚合各模块计数和自定义指标。

**响应 200：**

```json
{
  "summary": {
    "announcement_count": 10,
    "document_count": 5,
    "kb_entry_count": 20,
    "kb_category_count": 4
  },
  "metrics": [
    {
      "id": "uuid-string",
      "metric_key": "project_count",
      "metric_value": "12",
      "metric_label": "进行中项目",
      "updated_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

## 3. 通用错误响应格式

所有错误响应使用统一 JSON 结构：

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "人类可读的错误描述"
  }
}
```

**错误码表：**

| 错误码 | HTTP 状态 | 说明 |
| --- | --- | --- |
| NOT_FOUND | 404 | 请求的资源不存在 |
| INVALID_PARAM | 400 | 请求参数格式错误或超出范围 |
| INTERNAL_ERROR | 500 | 服务端内部错误 |

## 4. 幂等性与授权

- 所有接口均为 GET 只读查询，天然幂等。
- 当前阶段不要求认证和授权，所有接口公开可访问。
- 后续接入 authkit 时，在 Hono 中间件层统一添加 Bearer 认证，不影响接口契约。

## 5. 数据存储约定

- 数据以 JSON 文件存储在 `DATA_DIR`（默认 `./data/`）目录下。
- 每个实体集合对应一个 JSON 文件（如 `announcements.json`）。
- 写入时使用原子操作：先写入临时文件（`.tmp` 后缀），再重命名为目标文件。
- 应用启动时加载所有数据文件到内存；若文件不存在，自动创建空集合。
- 不使用数据库迁移；数据结构由代码中的 TypeScript 类型定义约束。
