// 项目目录扫描器
// 扫描数据源根目录，识别项目子文件夹，提取序号与项目名称
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
// 匹配 "有进展--NNN【阶段描述】项目名称" 或 "无进展--NNN【阶段描述】项目名称"
const DIR_PATTERN = /^(?:有进展|无进展)--(\d{3})【.*?】(.+)$/;
/**
 * 扫描数据源根目录，识别项目子文件夹。
 * - 识别以 "有进展--" 或 "无进展--" + 三位序号开头的文件夹
 * - 提取序号与项目名称（去掉前缀与【】阶段描述）
 * - 按目录序号升序排列
 */
export function scanProjectDirectories(rootDir) {
    const entries = readdirSync(rootDir);
    const projects = [];
    for (const name of entries) {
        const fullPath = path.join(rootDir, name);
        try {
            const stat = statSync(fullPath);
            if (!stat.isDirectory())
                continue;
        }
        catch {
            continue;
        }
        const match = name.match(DIR_PATTERN);
        if (!match)
            continue;
        const dirSeq = parseInt(match[1], 10);
        const projectName = match[2];
        projects.push({
            dirSeq,
            rawDirName: name,
            projectName,
            dirPath: fullPath,
        });
    }
    // 按目录序号升序排列
    projects.sort((a, b) => a.dirSeq - b.dirSeq);
    return projects;
}
//# sourceMappingURL=projectScanner.js.map