# 技术契约

## API 契约

### GET /api/status

返回服务运行状态和可访问地址信息。

**响应**：`200 OK`

```json
{
  "status": "running",
  "url": "http://localhost:3000",
  "protocol": "HTTP",
  "port": 3000,
  "basePath": "/"
}
```

| 字段 | 类型 | 可空 | 说明 |
| --- | --- | --- | --- |
| status | string | 否 | 服务运行状态，枚举值：`running`、`failed` |
| url | string | 否 | 完整服务访问 URL（协议 + 主机 + 端口） |
| protocol | string | 否 | 协议类型，固定值 `HTTP` |
| port | number | 否 | 服务监听端口 |
| basePath | string | 否 | 基础访问路径，默认 `/` |

**错误**：服务未就绪时返回 `503 Service Unavailable`。

### GET /health

健康检查端点。

**响应**：`200 OK`

```json
{
  "status": "ok"
}
```

### GET /

返回前端 SPA 入口页面（`Content-Type: text/html`）。

## 启动输出契约

启动入口 `npm start` 执行后，控制台输出格式：

```
[启动中] 正在启动系统服务...
[启动中] 端口: 3000
[成功] 系统服务已启动
可访问地址: http://localhost:3000
访问方式: HTTP 协议, 端口 3000, 基础路径 /
```

启动失败时：

```
[启动中] 正在启动系统服务...
[启动中] 端口: 3000
[失败] 系统服务启动失败
失败原因: {错误信息}
```
