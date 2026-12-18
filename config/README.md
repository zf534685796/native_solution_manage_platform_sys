# HTTPS 证书配置

本目录用于存放 HTTPS 自签名证书。

## 生成自签名证书

```bash
npm run generate-cert
```

或指定输出目录和有效期：

```bash
node scripts/generate-cert.js --output ./config --days 365
```

生成的文件：
- `cert.pem` — 证书文件
- `key.pem` — 私钥文件

## 启用 HTTPS

设置环境变量后启动服务：

```bash
HTTPS_CERT=./config/cert.pem HTTPS_KEY=./config/key.pem npm start
```

## 注意事项

- 自签名证书不受浏览器默认信任，首次访问需在浏览器中手动信任
- 本地开发使用自签名证书即可满足内网访问需求
- 对外正式访问建议注册域名后通过 Let's Encrypt 申请免费证书，或使用 Nginx 反向代理终止 SSL
