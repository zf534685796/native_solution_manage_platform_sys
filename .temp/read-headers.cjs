const ExcelJS = require('D:/native_solution_manage_platform_sys/.lingee-multi-repo/tasks/wi-t1000049/repos/repo_6ab1e874b3735342/node_modules/exceljs');
(async () => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile('D:/【04】2027年管理例行事项/2026年12月重点跟进项目/FDE客户名单盘点.xlsx');
  const ws = wb.worksheets[0];
  console.log('sheet:', ws.name, 'rows:', ws.rowCount, 'cols:', ws.columnCount);
  const row = ws.getRow(1);
  const heads = [];
  row.eachCell({includeEmpty:false}, (c, n) => heads.push(n + ':' + String(c.text||'').replace(/\s+/g,' ').trim()));
  console.log('HEADERS:', heads.join(' | '));
  for (let i = 2; i <= Math.min(4, ws.rowCount); i++) {
    const r = ws.getRow(i); const vals = [];
    r.eachCell({includeEmpty:false}, (c,n)=>vals.push(n+':'+String(c.text||'').trim()));
    console.log('ROW'+i+':', vals.join(' | '));
  }
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
