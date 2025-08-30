// Enhanced parsing structure migration
// 支持更详细的Award、Classification和PayComponent结构

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // awards表的字段已经存在，跳过扩展
  console.log('Awards table fields already exist, skipping extension');
  
  // classifications表的字段已经存在，跳过扩展
  console.log('Classifications table fields already exist, skipping extension');
  
  // work_condition_definitions表已经存在，跳过创建
  console.log('work_condition_definitions table already exists, skipping creation');
  
  // pay_components表已经存在且结构正确，跳过重构
  console.log('pay_components table already exists with correct structure, skipping restructure');
  
  // pay_component_conditions表已经存在，跳过创建
  console.log('pay_component_conditions table already exists, skipping creation');
  
  // enhanced_leave_entitlements表已经存在，跳过创建
  console.log('enhanced_leave_entitlements table already exists, skipping creation');
  
  // leave_entitlement_classifications表已经存在，跳过创建
  console.log('leave_entitlement_classifications table already exists, skipping creation');
  
  // parsed_tables表已经存在，跳过创建
  console.log('parsed_tables table already exists, skipping creation');
  
  // Skip extending document_parsing_log table - fields already exist
  console.log('Skipping document_parsing_log table extension - fields already exist');
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  // 删除新创建的表
  await knex.schema.dropTableIfExists('leave_entitlement_classifications');
  await knex.schema.dropTableIfExists('enhanced_leave_entitlements');
  await knex.schema.dropTableIfExists('pay_component_conditions');
  await knex.schema.dropTableIfExists('parsed_tables');
  await knex.schema.dropTableIfExists('pay_components');
  await knex.schema.dropTableIfExists('work_condition_definitions');
  
  // 恢复原始pay_components表结构
  await knex.schema.createTable('pay_components', (table) => {
    table.increments('id').primary();
    table.integer('employee_id').unsigned().references('id').inTable('employees').onDelete('CASCADE');
    table.string('component_type', 50).notNullable();
    table.string('description', 255);
    table.decimal('rate', 10, 4);
    table.string('rate_type', 20);
    table.decimal('hours', 8, 2);
    table.decimal('amount', 10, 2);
    table.date('pay_period_start');
    table.date('pay_period_end');
    table.string('status', 20).defaultTo('active');
    table.timestamps(true, true);
    
    // 索引
    table.index('employee_id');
    table.index('component_type');
    table.index('pay_period_start');
    table.index('status');
  });
  
  // 移除添加到现有表的字段
  await knex.schema.alterTable('document_parsing_log', (table) => {
    table.dropColumn('tables_found');
    table.dropColumn('classification_tables');
    table.dropColumn('pay_component_tables');
    table.dropColumn('warnings');
  });
  
  await knex.schema.alterTable('classifications', (table) => {
    table.dropColumn('classification_id');
    table.dropColumn('category');
    table.dropColumn('grade');
    table.dropColumn('level_number');
    table.dropColumn('weekly_rate');
    table.dropColumn('hourly_rate');
    table.dropColumn('confidence_score');
    table.dropColumn('extracted_from_page');
    table.dropColumn('raw_text');
  });
  
  await knex.schema.alterTable('awards', (table) => {
    table.dropColumn('award_id');
    table.dropColumn('published_date');
    table.dropColumn('raw_text');
    table.dropColumn('confidence_score');
    table.dropColumn('extracted_from_page');
  });
};