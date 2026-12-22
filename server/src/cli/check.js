import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('server/data/platform.db');
console.log('状态分布:');
for (const r of db.prepare('SELECT current_status s, count(*) c FROM opportunities GROUP BY current_status ORDER BY c DESC').all()) console.log(' ', r.s, r.c);
console.log('匹配到文件夹的(含项目名):');
for (const r of db.prepare(`SELECT customer_name,project_name,current_status,source,project_code FROM opportunities WHERE project_name != '' ORDER BY project_code`).all()) console.log(' ', r.project_code, r.project_name, '|', r.current_status, '|', r.source);
console.log('周报周次:');
for (const r of db.prepare('SELECT week_start,week_end,count(*) c FROM weekly_reports GROUP BY week_start ORDER BY week_start DESC').all()) console.log(' ', r.week_start, '~', r.week_end, r.c);
console.log('场景总数:', db.prepare('SELECT count(*) c FROM opportunity_scenarios').get().c, '去重场景:', db.prepare('SELECT count(distinct scenario_name) c FROM opportunity_scenarios').get().c);
