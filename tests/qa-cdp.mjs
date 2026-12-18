// QA 浏览器验收脚本：通过 CDP 直连无界面 Edge，读取真实渲染结果
// 仅用于验证阶段，不修改应用实现

import { writeFileSync, mkdirSync } from 'node:fs';

const CDP_PORT = process.env.CDP_PORT || '9223';
const APP_URL = process.env.APP_URL || 'http://localhost:3999/';
const ART_DIR = process.env.ART_DIR || 'tests/qa-artifacts';
const Stage = process.env.QA_STAGE || 'main';

mkdirSync(ART_DIR, { recursive: true });

const out = { appUrl: APP_URL, stage: Stage, facts: {}, errors: [] };

async function httpJson(url, method = 'GET') {
  const res = await fetch(url, { method });
  return res.json();
}

class Page {
  constructor(ws) {
    this.ws = ws;
    this.seq = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) {
      throw new Error(
        `${r.exceptionDetails.text} ${r.exceptionDetails.exception?.description || ''}`.trim(),
      );
    }
    return r.result.value;
  }
  async shot(name) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    const file = `${ART_DIR}/${name}.png`;
    writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  }
}

async function openPage(url) {
  const target = await httpJson(`http://127.0.0.1:${CDP_PORT}/json/new?url=${encodeURIComponent(url)}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const page = new Page(ws);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  return page;
}

async function waitFor(page, expr, timeoutMs = 30000, label = '') {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const ok = await page.eval(`(() => { try { return Boolean(${expr}); } catch { return false; } })()`);
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`等待超时${label ? `(${label})` : ''}: ${expr}`);
}

const READ_MAIN = `(() => {
  const menu = [...document.querySelectorAll('.ant-menu-item')].map((el) => ({
    text: el.innerText.trim(),
    selected: el.classList.contains('ant-menu-item-selected'),
  }));
  const tabs = [...document.querySelectorAll('[role=tab]')].map((el) => el.innerText.trim());
  const headers = [...document.querySelectorAll('.ant-table-thead th')].map((el) => el.innerText.trim());
  const rows = [...document.querySelectorAll('.ant-table-tbody tr.ant-table-row')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\\n/g, ' ')),
  );
  const refresh = [...document.querySelectorAll('span')]
    .map((el) => el.innerText.trim())
    .find((t) => t.startsWith('最近刷新')) || null;
  const body = document.body.innerText;
  return {
    brand: document.querySelector('header > div')?.innerText.trim() || null,
    title: document.title,
    menu, tabs, headers, rows, refresh,
    hasCanvas: document.querySelectorAll('canvas').length,
    alertTexts: [...document.querySelectorAll('.ant-alert')].map((e) => e.innerText.trim()),
    bodyStart: body.slice(0, 600),
  };
})()`;

const clickByText = (selector, text) => `(() => {
  const el = [...document.querySelectorAll(${JSON.stringify(selector)})]
    .find((e) => e.innerText && e.innerText.trim() === ${JSON.stringify(text)});
  if (!el) return false;
  el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  el.click();
  return true;
})()`;

async function main() {
  const page = await openPage('about:blank');
  await page.send('Page.navigate', { url: APP_URL });
  await waitFor(page, `document.querySelectorAll('.ant-table-thead th').length > 0`, 60000, '首屏表格');
  await new Promise((r) => setTimeout(r, 1200));

  // AC-01 / AC-03 页签名称与默认页
  out.facts.initial = await page.eval(READ_MAIN);
  out.facts.shotTab1 = await page.shot('tab1-initial');

  // AC-03 切换页签
  await page.eval(clickByText('[role=tab]', '重点商机分阶段跟踪'));
  await waitFor(page, `document.querySelectorAll('canvas').length >= 2`, 30000, '状态图表');
  await new Promise((r) => setTimeout(r, 1500));
  out.facts.tab2 = await page.eval(`(() => ({
    tabs: [...document.querySelectorAll('[role=tab]')].map((e) => ({ text: e.innerText.trim(), selected: e.getAttribute('aria-selected') })),
    canvases: document.querySelectorAll('canvas').length,
    paneText: [...document.querySelectorAll('.ant-tabs-tabpane')].filter((e) => e.offsetParent !== null).map((e) => e.innerText.trim().slice(0, 300)),
    menuSelected: [...document.querySelectorAll('.ant-menu-item')].filter((e) => e.classList.contains('ant-menu-item-selected')).map((e) => e.innerText.trim()),
    alerts: [...document.querySelectorAll('.ant-alert')].map((e) => e.innerText.trim()),
  }))()`);
  out.facts.shotTab2 = await page.shot('tab2-status');

  await page.eval(clickByText('[role=tab]', '重点Agent场景应用火山图'));
  await waitFor(page, `document.querySelectorAll('.ant-tabs-tabpane-active canvas').length >= 1`, 30000, '火山图');
  await new Promise((r) => setTimeout(r, 1500));
  out.facts.tab3 = await page.eval(`(() => ({
    selectedTab: [...document.querySelectorAll('[role=tab]')].find((e) => e.getAttribute('aria-selected') === 'true')?.innerText.trim(),
    canvases: document.querySelectorAll('canvas').length,
    activePaneText: document.querySelector('.ant-tabs-tabpane-active')?.innerText.trim().slice(0, 200) || '',
    alerts: [...document.querySelectorAll('.ant-alert')].map((e) => e.innerText.trim()),
  }))()`);
  out.facts.shotTab3 = await page.shot('tab3-volcano');

  // AC-02 菜单切换 + 切回保留页签
  await page.eval(clickByText('.ant-menu-item', '团队周报进展与计划'));
  await waitFor(page, `document.querySelectorAll('.ant-table-thead th').length > 0 || document.body.innerText.includes('周报')`, 30000, '周报');
  await new Promise((r) => setTimeout(r, 1200));
  out.facts.weekly = await page.eval(`(() => {
    const headers = [...document.querySelectorAll('.ant-table-thead th')].map((e) => e.innerText.trim());
    const rows = [...document.querySelectorAll('.ant-table-tbody tr.ant-table-row')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\\n/g, ' ')));
    return {
      menuSelected: [...document.querySelectorAll('.ant-menu-item')].filter((e) => e.classList.contains('ant-menu-item-selected')).map((e) => e.innerText.trim()),
      heading: document.querySelector('h2')?.innerText.trim() || null,
      updatedText: [...document.querySelectorAll('span')].map((e) => e.innerText.trim()).find((t) => t.startsWith('数据更新时间')) || null,
      headers, rowCount: rows.length, rows,
      alerts: [...document.querySelectorAll('.ant-alert')].map((e) => e.innerText.trim()),
      bodyStart: document.body.innerText.slice(0, 400),
    };
  })()`);
  out.facts.shotWeekly = await page.shot('weekly');

  await page.eval(clickByText('.ant-menu-item', '平台门户'));
  await waitFor(page, `[...document.querySelectorAll('[role=tab]')].some((e) => e.innerText.trim() === '数据看板')`, 30000, '门户');
  await new Promise((r) => setTimeout(r, 1200));
  out.facts.portalHome = await page.eval(`(() => ({
    menuSelected: [...document.querySelectorAll('.ant-menu-item')].filter((e) => e.classList.contains('ant-menu-item-selected')).map((e) => e.innerText.trim()),
    tabs: [...document.querySelectorAll('[role=tab]')].map((e) => e.innerText.trim()),
    bodyText: document.body.innerText.slice(0, 800),
  }))()`);
  out.facts.shotPortalHome = await page.shot('portal-home');

  // 公告管理 + 详情
  await page.eval(clickByText('[role=tab]', '公告管理'));
  await new Promise((r) => setTimeout(r, 1200));
  out.facts.announcements = await page.eval(`(() => {
    const rows = [...document.querySelectorAll('.ant-table-tbody tr.ant-table-row')].map((tr) => tr.innerText.trim().replace(/\\n/g, ' '));
    return { headers: [...document.querySelectorAll('.ant-table-thead th')].map((e) => e.innerText.trim()), rowCount: rows.length, rows };
  })()`);
  out.facts.shotAnnouncements = await page.shot('portal-announcements');
  const openedAnn = await page.eval(`(() => {
    const row = document.querySelector('.ant-table-tbody tr.ant-table-row');
    if (!row) return false;
    const cell = row.querySelector('td');
    (cell || row).click();
    return true;
  })()`);
  if (openedAnn) {
    await new Promise((r) => setTimeout(r, 1000));
    out.facts.announcementDetail = await page.eval(`document.body.innerText.slice(0, 700)`);
    out.facts.shotAnnouncementDetail = await page.shot('portal-announcement-detail');
    await page.eval(`(() => { const b = [...document.querySelectorAll('button')].find((e) => e.innerText.trim() === '返回'); if (b) { b.click(); return true; } return false; })()`);
    await new Promise((r) => setTimeout(r, 800));
  }

  // 文档管理 + 详情
  await page.eval(clickByText('[role=tab]', '文档管理'));
  await new Promise((r) => setTimeout(r, 1200));
  out.facts.documents = await page.eval(`(() => {
    const rows = [...document.querySelectorAll('.ant-table-tbody tr.ant-table-row')].map((tr) => tr.innerText.trim().replace(/\\n/g, ' '));
    return { headers: [...document.querySelectorAll('.ant-table-thead th')].map((e) => e.innerText.trim()), rowCount: rows.length, rows };
  })()`);
  await page.eval(`(() => { const row = document.querySelector('.ant-table-tbody tr.ant-table-row'); if (!row) return false; (row.querySelector('td') || row).click(); return true; })()`);
  await new Promise((r) => setTimeout(r, 1000));
  out.facts.documentDetail = await page.eval(`document.body.innerText.slice(0, 700)`);
  out.facts.shotDocumentDetail = await page.shot('portal-document-detail');
  await page.eval(`(() => { const b = [...document.querySelectorAll('button')].find((e) => e.innerText.trim() === '返回'); if (b) { b.click(); return true; } return false; })()`);
  await new Promise((r) => setTimeout(r, 800));

  // 知识库
  await page.eval(clickByText('[role=tab]', '知识库'));
  await new Promise((r) => setTimeout(r, 1500));
  out.facts.kb = await page.eval(`(() => ({
    headers: [...document.querySelectorAll('.ant-table-thead th')].map((e) => e.innerText.trim()),
    rows: [...document.querySelectorAll('.ant-table-tbody tr.ant-table-row')].map((tr) => tr.innerText.trim().replace(/\\n/g, ' ')),
    bodyStart: document.body.innerText.slice(0, 700),
  }))()`);
  out.facts.shotKb = await page.shot('portal-kb');

  // 数据看板
  await page.eval(clickByText('[role=tab]', '数据看板'));
  await new Promise((r) => setTimeout(r, 1500));
  out.facts.dashboard = await page.eval(`(() => ({
    bodyText: document.body.innerText.slice(0, 900),
    cardCount: document.querySelectorAll('.ant-card').length,
  }))()`);
  out.facts.shotDashboard = await page.shot('portal-dashboard');

  // AC-02 切回菜单1，检查是否保留上次页签（上次停留在 Tab3）
  await page.eval(clickByText('.ant-menu-item', '重点商机跟踪'));
  await new Promise((r) => setTimeout(r, 2500));
  out.facts.backToMenu1 = await page.eval(`(() => ({
    menuSelected: [...document.querySelectorAll('.ant-menu-item')].filter((e) => e.classList.contains('ant-menu-item-selected')).map((e) => e.innerText.trim()),
    tabs: [...document.querySelectorAll('[role=tab]')].map((e) => ({ text: e.innerText.trim(), selected: e.getAttribute('aria-selected') })),
    tableHeaders: [...document.querySelectorAll('.ant-table-thead th')].map((e) => e.innerText.trim()),
  }))()`);
  out.facts.shotBackMenu1 = await page.shot('back-menu1');

  // AC-05 风险事项编辑保存 + 重新加载读回
  const riskText = `QA验收-风险事项-${Date.now()}`;
  out.facts.riskAttempt = { text: riskText };
  const started = await page.eval(`(() => {
    const row = document.querySelector('.ant-table-tbody tr.ant-table-row');
    if (!row) return { ok: false, reason: 'no rows' };
    const btn = [...row.querySelectorAll('button')].find((b) => b.innerText.trim() === '编辑');
    if (!btn) return { ok: false, reason: 'no edit button' };
    btn.click();
    return { ok: true, rowTextBefore: row.innerText.trim().replace(/\\n/g, ' ') };
  })()`);
  out.facts.riskAttempt.start = started;
  if (started.ok) {
    await waitFor(page, `document.querySelector('textarea')`, 10000, '风险编辑框');
    const maxLen = await page.eval(`document.querySelector('textarea')?.getAttribute('maxlength')`);
    out.facts.riskAttempt.maxLength = maxLen;
    await page.eval(`(() => {
      const ta = document.querySelector('textarea');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ta, ${JSON.stringify(riskText)});
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return ta.value;
    })()`);
    await page.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === '保存');
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    await new Promise((r) => setTimeout(r, 2500));
    out.facts.riskAttempt.afterSave = await page.eval(`(() => ({
      toast: [...document.querySelectorAll('.ant-message-notice, .ant-message')].map((e) => e.innerText.trim()),
      firstRow: document.querySelector('.ant-table-tbody tr.ant-table-row')?.innerText.trim().replace(/\\n/g, ' '),
    }))()`);
    out.facts.shotRiskSaved = await page.shot('tab1-risk-saved');

    // 重新加载页面，检查读回
    await page.send('Page.navigate', { url: APP_URL });
    await waitFor(page, `document.querySelectorAll('.ant-table-thead th').length > 0`, 60000, '重载表格');
    await new Promise((r) => setTimeout(r, 1500));
    out.facts.riskAttempt.afterReload = await page.eval(`(() => ({
      firstRow: document.querySelector('.ant-table-tbody tr.ant-table-row')?.innerText.trim().replace(/\\n/g, ' '),
      containsRiskText: document.body.innerText.includes(${JSON.stringify(riskText)}),
    }))()`);
    out.facts.shotAfterReload = await page.shot('tab1-after-reload');
  }

  // AC-04 机构列抽查：统计 '-' 与非 '-' 行
  out.facts.orgSample = await page.eval(`(() => {
    const rows = [...document.querySelectorAll('.ant-table-tbody tr.ant-table-row')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => td.innerText.trim()));
    const orgIdx = 7;
    const values = rows.map((r) => r[orgIdx]);
    return {
      rowCount: rows.length,
      columnCounts: rows.map((r) => r.length),
      orgValues: values,
      dashCount: values.filter((v) => v === '-').length,
      nonDashCount: values.filter((v) => v !== '-').length,
    };
  })()`);

  writeFileSync(`${ART_DIR}/${Stage}.json`, JSON.stringify(out, null, 2), 'utf8');
  console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}

main().catch(async (err) => {
  out.errors.push(String(err && err.stack ? err.stack : err));
  try {
    writeFileSync(`${ART_DIR}/${Stage}.json`, JSON.stringify(out, null, 2), 'utf8');
  } catch {}
  console.log(JSON.stringify(out, null, 2));
  process.exit(1);
});