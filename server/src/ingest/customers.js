// 客户名归一化与别名匹配
const SUFFIX_RE = /(股份有限公司|有限责任公司|有限公司|集团|控股|投资|科技|股份|公司|（[^）]*）|\([^)]*\))/g;

export function normalizeCustomer(name) {
  return String(name || '')
    .replace(/\s+/g, '')
    .replace(SUFFIX_RE, '')
    .toLowerCase();
}

// 文件夹项目名 → 已知客户核心名 别名（手工梳理，有明确对应关系）
const FOLDER_CUSTOMER_ALIASES = {
  通威: '通威股份',
  华安保险: '华安保险集团',
  中顺洁柔: '中顺洁柔股份',
  德通: '广东肇庆德通',
  万友: '万友汽车投资',
  沈阳水务: '沈阳水务集团',
  深国际: '深圳市国际控股集团',
  上海远图未来信息技术: '上海远图未来信息技术',
  中国电建: '中国电建',
  通商银行: '通商银行',
  蒙泰: '蒙泰',
  得捷电子: '得捷电子',
};

export function coreBrand(customerName) {
  return normalizeCustomer(customerName).slice(0, 6);
}

// 判断文件夹项目是否对应 Excel 客户
export function matchFolderToCustomer(folderProjectName, excelCustomers) {
  const fp = String(folderProjectName || '');
  // 1) 别名表
  for (const [alias, core] of Object.entries(FOLDER_CUSTOMER_ALIASES)) {
    if (fp.includes(alias)) {
      const hit = excelCustomers.find((c) => normalizeCustomer(c.name).startsWith(core.slice(0, 4)));
      if (hit) return hit;
    }
  }
  // 2) 核心品牌子串匹配
  for (const c of excelCustomers) {
    const core = normalizeCustomer(c.name);
    if (core.length >= 2 && fp.includes(c.name.slice(0, 2)) && c.name.slice(0, 2).length >= 2) {
      // 二次确认：客户名前 2 字出现在文件夹名
      if (fp.includes(c.name.slice(0, 2))) return c;
    }
  }
  return null;
}

export { FOLDER_CUSTOMER_ALIASES };
