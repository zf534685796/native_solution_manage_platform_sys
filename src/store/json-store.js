/**
 * JSON 文件存储层。
 *
 * - 数据目录 DATA_DIR（默认 ./data/），启动时自动创建
 * - 每个实体集合对应一个 JSON 文件
 * - 原子写入（先写 .tmp 临时文件再重命名）
 * - 首次启动写入种子数据
 * - 启动时加载到内存，写入时同步刷盘
 */

import fs from 'node:fs';
import path from 'node:path';
import { generateSeedData } from './seed-data.js';

/**
 * 实体集合配置：文件名 + 内存数组引用 + 种子数据键。
 * @typedef {Object} CollectionConfig
 * @property {string} file - JSON 文件名
 * @property {string} seedKey - 种子数据中对应的键名
 */

/** @type {Record<string, CollectionConfig>} */
const COLLECTIONS = {
  announcements: { file: 'announcements.json', seedKey: 'announcements' },
  documents: { file: 'documents.json', seedKey: 'documents' },
  kbCategories: { file: 'kb_categories.json', seedKey: 'kbCategories' },
  kbEntries: { file: 'kb_entries.json', seedKey: 'kbEntries' },
  dashboardMetrics: { file: 'dashboard_metrics.json', seedKey: 'dashboardMetrics' },
};

/**
 * JSON 文件存储实例。
 *
 * 启动时调用 init() 加载或创建数据文件，之后通过 getCollection() 读取内存数据，
 * 通过 saveCollection() 同步刷盘。
 */
export class JsonStore {
  /**
   * @param {string} [dataDir] - 数据目录路径，未指定时在 init() 时读取 DATA_DIR 环境变量，默认 ./data/
   */
  constructor(dataDir) {
    this._explicitDir = dataDir || null;
    this.dataDir = null;
    /** @type {Record<string, Array>} */
    this.data = {};
    this._initialized = false;
  }

  /**
   * 初始化存储：创建数据目录，加载或创建各集合文件。
   *
   * @returns {void}
   */
  init() {
    if (this._initialized) return;

    // 在 init 时解析数据目录，便于环境变量在运行时设置
    this.dataDir = path.resolve(
      this._explicitDir || process.env.DATA_DIR || './data',
    );

    // 确保数据目录存在
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    const seed = generateSeedData();
    let usedSeed = false;

    for (const [name, config] of Object.entries(COLLECTIONS)) {
      const filePath = path.join(this.dataDir, config.file);
      if (fs.existsSync(filePath)) {
        // 加载已有数据到内存
        try {
          const raw = fs.readFileSync(filePath, 'utf-8');
          const parsed = JSON.parse(raw);
          this.data[name] = Array.isArray(parsed) ? parsed : [];
        } catch {
          // 文件损坏时用种子数据重建
          this.data[name] = seed[config.seedKey] ?? [];
          this._writeAtomic(filePath, this.data[name]);
          usedSeed = true;
        }
      } else {
        // 首次启动：写入种子数据
        this.data[name] = seed[config.seedKey] ?? [];
        this._writeAtomic(filePath, this.data[name]);
        usedSeed = true;
      }
    }

    this._initialized = true;

    if (usedSeed) {
      console.log(`[store] 数据目录已初始化: ${this.dataDir}`);
    } else {
      console.log(`[store] 数据已加载: ${this.dataDir}`);
    }
  }

  /**
   * 获取集合的全部数据（内存引用）。
   *
   * @param {string} name - 集合名称
   * @returns {Array}
   */
  getCollection(name) {
    return this.data[name] ?? [];
  }

  /**
   * 按 ID 查找单个实体。
   *
   * @param {string} name - 集合名称
   * @param {string} id - 实体 ID
   * @returns {Object|undefined}
   */
  findById(name, id) {
    return this.getCollection(name).find((item) => item.id === id);
  }

  /**
   * 同步保存集合到磁盘（原子写入）。
   *
   * @param {string} name - 集合名称
   * @returns {void}
   */
  saveCollection(name) {
    const config = COLLECTIONS[name];
    if (!config) throw new Error(`未知集合: ${name}`);
    const filePath = path.join(this.dataDir, config.file);
    this._writeAtomic(filePath, this.data[name]);
  }

  /**
   * 原子写入：先写 .tmp 临时文件，再重命名为目标文件。
   *
   * @param {string} filePath - 目标文件路径
   * @param {*} data - 要序列化的数据
   * @returns {void}
   * @private
   */
  _writeAtomic(filePath, data) {
    const tmpPath = filePath + '.tmp';
    const content = JSON.stringify(data, null, 2) + '\n';
    fs.writeFileSync(tmpPath, content, 'utf-8');
    fs.renameSync(tmpPath, filePath);
  }
}

// 全局单例（按 DATA_DIR 环境变量初始化）
export const store = new JsonStore();
