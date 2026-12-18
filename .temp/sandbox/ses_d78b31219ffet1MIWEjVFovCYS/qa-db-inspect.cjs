const Database = require('better-sqlite3');
const path = require('path');
const p = path.resolve('app/key-opportunities/data/qa-wi-t1000041.db');
const db = new Database(p, { readonly: true, fileMustExist: true });
const tables = db.prepare("select name from sqlite_master where type='table' order by name").all().map(r => r.name);
console.log('tables:', tables.join(','));
console.log('batches:', JSON.stringify(db.prepare('select id, refreshed_at, trigger from refresh_batches order by refreshed_at desc limit 3').all()));
console.log('latestProgress:', JSON.stringify(db.prepare('select opportunity_name, org_name from latest_progress_snapshot limit 20').all()));
console.log('stageTracking:', JSON.stringify(db.prepare('select opportunity_name, stage_name, status from stage_tracking_snapshot limit 10').all()));
console.log('agentVolcano:', JSON.stringify(db.prepare('select scenario_name, scenario_layer, application_count, covered_org_count from agent_volcano_snapshot limit 10').all()));
console.log('counts:', JSON.stringify({
  latestProgress: db.prepare('select count(*) c from latest_progress_snapshot').get().c,
  stageTracking: db.prepare('select count(*) c from stage_tracking_snapshot').get().c,
  agentVolcano: db.prepare('select count(*) c from agent_volcano_snapshot').get().c,
}));
db.close();
