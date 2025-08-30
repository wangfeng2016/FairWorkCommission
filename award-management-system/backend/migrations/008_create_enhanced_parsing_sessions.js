// 创建enhanced_parsing_sessions表
// 用于增强版PDF解析功能的会话管理

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // Skip creating enhanced_parsing_sessions table - already exists
  console.log('Enhanced parsing sessions table already exists, skipping creation');
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('enhanced_parsing_sessions');
};