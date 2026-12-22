// 启动后端并尝试通过 Cloudflare 快速隧道对外暴露 HTTPS
import { spawn } from 'node:child_process';
import { config } from '../config.js';
import { startScheduler } from '../scheduler.js';
import { app } from '../index.js';

// index.js 已启动 HTTP 服务，这里仅启动隧道
function startTunnel() {
  const url = 'http://localhost:' + config.port;
  console.log('[tunnel] 正在启动 Cloudflare 快速隧道...');
  const child = spawn('cloudflared', ['tunnel', '--url', url], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
  });
  let captured = '';
  child.stdout.on('data', (d) => {
    const s = d.toString();
    process.stdout.write('[cloudflared] ' + s);
    captured += s;
    const m = captured.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (m && !reported) {
      reported = true;
      console.log('\n╔══════════════════════════════════════════════════╗');
      console.log('║  对外 HTTPS 地址（复制到浏览器）：');
      console.log(`║  ${m[0]}`);
      console.log('╚══════════════════════════════════════════════════╝\n');
    }
  });
  child.stderr.on('data', (d) => process.stderr.write('[cloudflared] ' + d.toString()));
  child.on('exit', (code) => {
    console.log('[tunnel] cloudflared 退出，code=', code);
    if (code !== 0) {
      console.log('[tunnel] 未检测到 cloudflared。请安装：');
      console.log('  Windows:  winget install --id Cloudflare.cloudflared');
      console.log('  或下载：   https://github.com/cloudflare/cloudflared/releases/latest');
      console.log('  然后运行： cloudflared tunnel --url http://localhost:' + config.port);
    }
    process.exit(code || 0);
  });
}

let reported = false;
startTunnel();
