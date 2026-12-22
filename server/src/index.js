// 服务入口：Express + 托管前端构建产物 + REST API
import express from 'express';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { config } from './config.js';
import { db } from './db.js';
import { api } from './routes.js';
import { startScheduler } from './scheduler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// 可选访问码（对外 HTTPS 暴露时启用）
if (config.accessCode) {
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/health')) return next();
    const auth = req.headers['x-access-code'] || req.query.code;
    if (auth === config.accessCode) return next();
    if (req.headers.accept && req.headers.accept.includes('text/html')) {
      return res.status(401).type('text/html').send(accessGateHtml());
    }
    return res.status(401).json({ error: 'access_code_required' });
  });
}

// API
app.use('/api', api);

// 静态前端（构建产物）
const webDist = resolve(__dirname, '../../web/dist');
if (existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(join(webDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.type('text/html').send(devPlaceholderHtml());
  });
}

function accessGateHtml() {
  return `<!doctype html><meta charset="utf-8"><title>访问验证</title>
  <body style="font-family:system-ui;padding:48px"><h2>原生平台方案组综合管理平台</h2>
  <p>请输入访问码：</p>
  <input id="c" style="padding:8px;width:240px"/>
  <button onclick="location.href='/?code='+encodeURIComponent(document.getElementById('c').value)" style="padding:8px">进入</button>`;
}

function devPlaceholderHtml() {
  return `<!doctype html><meta charset="utf-8"><title>原生平台方案组综合管理平台</title>
  <body style="font-family:system-ui;padding:48px">
  <h2>后端已启动</h2>
  <p>前端构建产物未找到。请先运行 <code>npm run build</code>（或在开发模式运行 <code>npm run dev:web</code>）。</p>
  <p>API 健康检查：<a href="/api/health">/api/health</a></p>`;
}

const server = app.listen(config.port, () => {
  console.log(`\n╔══════════════════════════════════════════════╗`);
  console.log(`║  原生平台方案组综合管理平台`);
  console.log(`║  本地访问：http://localhost:${config.port}`);
  console.log(`║  数据源：${config.sourceDir}`);
  console.log(`╚══════════════════════════════════════════════╝\n`);
  startScheduler();
});

process.on('SIGINT', () => {
  server.close();
  try { db.close(); } catch {}
  process.exit(0);
});

export { app, server };
