import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const writerScript = String.raw`C:\Users\kingdee\.lingeebuild\profiles\v1\125701878e42f3a0ff0d6216850004aa1a2c1cb549be64abce75b3cc8e4e71de\config\experts\general-application-development\experts\general-app-qa-expert\tools\quality-report-write.mjs`;
const reportPath = String.raw`D:\native_solution_manage_platform_sys\.lingee-multi-repo\tasks\wi-t1000047\repos\repo_6ab1e874b3735342\docs\wi-t1000047\verification.json`;
const updatePath = String.raw`D:\native_solution_manage_platform_sys\.lingee-multi-repo\tasks\wi-t1000047\repos\repo_6ab1e874b3735342\tests\update-qa01.json`;

const update = readFileSync(updatePath, 'utf-8');
const result = execFileSync(process.execPath, [writerScript, reportPath, '-'], {
  input: update,
  encoding: 'utf-8',
  cwd: String.raw`D:\native_solution_manage_platform_sys\.lingee-multi-repo\tasks\wi-t1000047\repos\repo_6ab1e874b3735342`,
});
console.log(result);
