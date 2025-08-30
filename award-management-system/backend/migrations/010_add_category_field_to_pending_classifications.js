/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.alterTable('pending_enhanced_classifications', function(table) {
    // 添加extracted_category字段，用于存储从文档中提取的分类类别
    table.string('extracted_category').nullable().comment('从文档中提取的分类类别，如health_worker或administrative');
    
    // 添加final_category字段，用于存储最终确认的分类类别
    table.string('final_category').nullable().comment('最终确认的分类类别');
    
    // 为extracted_category字段添加索引以提高查询性能
    table.index('extracted_category', 'idx_pending_classifications_extracted_category');
    
    // 为final_category字段添加索引
    table.index('final_category', 'idx_pending_classifications_final_category');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.alterTable('pending_enhanced_classifications', function(table) {
    // 删除索引
    table.dropIndex('extracted_category', 'idx_pending_classifications_extracted_category');
    table.dropIndex('final_category', 'idx_pending_classifications_final_category');
    
    // 删除字段
    table.dropColumn('extracted_category');
    table.dropColumn('final_category');
  });
};