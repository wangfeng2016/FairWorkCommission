// 解析预览表的占位迁移文件
// 此文件用于保持迁移序列的完整性

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // 此迁移文件为占位符，用于保持迁移序列完整性
  // 实际的解析预览表结构已在其他迁移文件中定义
  console.log('Parsing preview tables migration placeholder - no changes needed');
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  // 回滚操作 - 无需操作
  console.log('Parsing preview tables migration rollback placeholder - no changes needed');
};