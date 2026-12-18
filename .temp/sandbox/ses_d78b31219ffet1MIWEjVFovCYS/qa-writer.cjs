const fs = require('fs');
const { spawnSync } = require('child_process');
const [writer, report, updateFile] = process.argv.slice(2);
const res = spawnSync(process.execPath, [writer, report, '-'], { input: fs.readFileSync(updateFile) });
process.stdout.write(res.stdout || '');
process.stderr.write(res.stderr || '');
process.exit(res.status ?? 0);
