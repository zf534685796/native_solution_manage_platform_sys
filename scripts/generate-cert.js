/**
 * 自签名证书生成脚本。
 *
 * 用法: node scripts/generate-cert.js [--output ./config] [--days 365]
 *
 * 生成 cert.pem 和 key.pem，用于本地和内网 HTTPS 访问。
 * 生成的证书为自签名，浏览器需手动信任。
 *
 * 前置条件：系统已安装 openssl 命令行工具。
 *
 * 生成后设置环境变量启用 HTTPS:
 *   HTTPS_CERT=./config/cert.pem HTTPS_KEY=./config/key.pem npm start
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
let outputDir = './config';
let days = 365;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--output' && args[i + 1]) {
    outputDir = args[i + 1];
    i++;
  } else if (args[i] === '--days' && args[i + 1]) {
    days = parseInt(args[i + 1], 10);
    i++;
  }
}

outputDir = path.resolve(outputDir);

// 检查 openssl 是否可用
try {
  execSync('openssl version', { stdio: 'pipe' });
} catch {
  console.error('[generate-cert] 错误: 系统未安装 openssl 命令行工具');
  console.error('[generate-cert] 请先安装 openssl 后重试');
  process.exit(1);
}

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const certPath = path.join(outputDir, 'cert.pem');
const keyPath = path.join(outputDir, 'key.pem');

console.log(`[generate-cert] 生成自签名证书到: ${outputDir}`);
console.log(`[generate-cert] 有效期: ${days} 天`);

// 使用 openssl 生成自签名证书
const subject = '/CN=localhost';
const command = `openssl req -x509 -newkey rsa:2048 -keyout "${keyPath}" -out "${certPath}" -days ${days} -nodes -subj "${subject}"`;

try {
  execSync(command, { stdio: 'inherit' });
  console.log('');
  console.log('[generate-cert] 证书生成完成');
  console.log('');
  console.log('启用 HTTPS:');
  console.log(`  HTTPS_CERT=${certPath} HTTPS_KEY=${keyPath} npm start`);
  console.log('');
  console.log('注意: 自签名证书不受浏览器信任，首次访问需手动信任。');
} catch (err) {
  console.error('[generate-cert] 证书生成失败:', err.message);
  process.exit(1);
}
