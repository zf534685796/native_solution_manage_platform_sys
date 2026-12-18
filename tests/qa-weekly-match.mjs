import ExcelJS from "exceljs";
const EXCEL = String.raw`D:\【04】2027年管理例行事项\2026年12月重点跟进项目\FDE客户名单盘点.xlsx`;
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(EXCEL);
const ws = wb.getWorksheet("Sheet1") ?? wb.worksheets[0];
const header = ws.getRow(1).values.slice(1).map(v => String(v ?? "").replace(/\s/g,""));
const idx = n => header.findIndex(h => h === n) + 1;
const cOrg = idx("机构"), cCust = idx("客户名称"), cSales = idx("销售"), cFde = idx("机构FDE");
const rows = [];
let org = "";
for (let r = 2; r <= ws.rowCount; r++) {
  const row = ws.getRow(r);
  const cellOrg = String(row.getCell(cOrg).value ?? "").trim();
  if (cellOrg) org = cellOrg;
  const cust = String(row.getCell(cCust).value ?? "").trim();
  if (!cust) continue;
  rows.push({ cust, org, sales: String(row.getCell(cSales).value ?? "").trim(), fde: String(row.getCell(cFde).value ?? "").trim() });
}
const weekly = await (await fetch("http://localhost:3999/api/weekly-report")).json();
const out = [];
for (const it of weekly.items) {
  const name = it.projectName;
  const tokens = [name.slice(0,2), name.slice(0,3), name.slice(0,4)].filter(Boolean);
  const hit = rows.find(r => tokens.some(t => r.cust.includes(t)));
  out.push({ project: name, apiOrg: it.organization, apiSales: it.salesPerson, apiFde: it.fdeConsultants, excelMatch: hit ? { cust: hit.cust, org: hit.org, sales: hit.sales, fde: hit.fde } : null });
}
console.log(JSON.stringify(out, null, 2));
