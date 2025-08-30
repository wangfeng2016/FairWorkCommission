// 创建缺失的 pending_enhanced_tables 表
// 用于存储增强版PDF解析的原始表格数据

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // 创建 pending_enhanced_tables 表
  await knex.schema.createTable('pending_enhanced_tables', (table) => {
    table.increments('id').primary();
    table.integer('session_id').unsigned().references('id').inTable('enhanced_parsing_sessions').onDelete('CASCADE');
    table.string('extracted_id', 255);
    table.string('extracted_type', 100); // classification_rates, penalty_rates, allowances, leave_entitlements, other
    table.text('extracted_title');
    table.integer('extracted_page_number');
    table.integer('extracted_row_count');
    table.integer('extracted_column_count');
    table.text('extracted_headers'); // JSON字符串
    table.text('extracted_data'); // JSON字符串
    table.text('extracted_metadata'); // JSON字符串
    
    // final_ 字段用于用户编辑后的最终数据
    table.string('final_type', 100);
    table.text('final_title');
    table.text('final_headers'); // JSON字符串
    table.text('final_data'); // JSON字符串
    
    // 通用字段
    table.decimal('confidence_score', 5, 4).notNullable();
    table.text('source_context');
    table.jsonb('source_location'); // 位置信息
    table.text('raw_text');
    table.integer('extracted_from_page');
    table.string('status', 20).defaultTo('pending'); // pending, confirmed, rejected, edited
    table.boolean('user_edited').defaultTo(false);
    table.timestamps(true, true);
    
    // 索引
    table.index('session_id');
    table.index('extracted_type');
    table.index('status');
    table.index('confidence_score');
    table.index('extracted_page_number');
  });
  
  console.log('pending_enhanced_tables table created successfully');
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('pending_enhanced_tables');
};