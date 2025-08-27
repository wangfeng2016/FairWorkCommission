// Enhanced parsing structure migration
// 支持更详细的Award、Classification和PayComponent结构

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // 扩展awards表，添加更多字段
  await knex.schema.alterTable('awards', (table) => {
    table.string('award_id', 20); // MA000115格式的官方ID
    table.string('published_date', 20);
    table.text('raw_text'); // 原始PDF文本
    table.decimal('confidence_score', 5, 4); // 解析置信度
    table.integer('extracted_from_page');
    
    // 添加索引
    table.index('award_id');
    table.index('confidence_score');
  });
  
  // 扩展classifications表，支持更详细的分类结构
  await knex.schema.alterTable('classifications', (table) => {
    table.string('classification_id', 50); // 唯一标识符
    table.string('category', 100); // health_worker, administrative等
    table.integer('grade'); // 等级
    table.integer('level_number'); // 级别
    table.decimal('weekly_rate', 10, 2); // 周薪
    table.decimal('hourly_rate', 10, 2); // 时薪
    table.decimal('confidence_score', 5, 4);
    table.integer('extracted_from_page');
    table.text('raw_text');
    
    // 添加索引
    table.index('classification_id');
    table.index('category');
    table.index(['grade', 'level_number']);
  });
  
  // 创建work_condition_definitions表
  await knex.schema.createTable('work_condition_definitions', (table) => {
    table.increments('id').primary();
    table.string('condition_id', 50).notNullable().unique();
    table.enum('type', ['time_based', 'day_based', 'shift_based', 'duration_based']).notNullable();
    table.string('name', 255).notNullable();
    table.text('description');
    table.jsonb('time_range'); // {start: "18:00", end: "06:00"}
    table.enum('day_type', ['weekday', 'saturday', 'sunday', 'public_holiday']);
    table.enum('shift_type', ['evening', 'night', 'continuous_night']);
    table.jsonb('duration_condition'); // {operator: ">", value: 8, unit: "hours"}
    table.timestamps(true, true);
    
    // 索引
    table.index('type');
    table.index('name');
  });
  
  // 重构pay_components表，支持新的薪酬组成结构
  await knex.schema.dropTableIfExists('pay_components');
  await knex.schema.createTable('pay_components', (table) => {
    table.increments('id').primary();
    table.string('component_id', 50).notNullable().unique();
    table.integer('award_id').unsigned().references('id').inTable('awards').onDelete('CASCADE');
    table.integer('classification_id').unsigned().references('id').inTable('classifications').onDelete('CASCADE');
    table.enum('type', ['base_rate', 'penalty_rate', 'allowance', 'overtime']).notNullable();
    table.string('name', 255).notNullable();
    table.text('description');
    table.enum('calculation_method', ['multiplier', 'fixed_amount', 'percentage']).notNullable();
    table.decimal('calculation_value', 10, 4).notNullable();
    table.enum('base_rate_type', ['hourly', 'weekly']);
    table.boolean('applies_to_all_classifications').defaultTo(false);
    table.decimal('confidence_score', 5, 4);
    table.integer('extracted_from_page');
    table.text('raw_text');
    table.timestamps(true, true);
    
    // 索引
    table.index('component_id');
    table.index('award_id');
    table.index('classification_id');
    table.index('type');
    table.index('applies_to_all_classifications');
  });
  
  // 创建pay_component_conditions关联表
  await knex.schema.createTable('pay_component_conditions', (table) => {
    table.increments('id').primary();
    table.integer('pay_component_id').unsigned().references('id').inTable('pay_components').onDelete('CASCADE');
    table.integer('condition_id').unsigned().references('id').inTable('work_condition_definitions').onDelete('CASCADE');
    table.timestamps(true, true);
    
    // 索引和唯一约束
    table.index('pay_component_id');
    table.index('condition_id');
    table.unique(['pay_component_id', 'condition_id']);
  });
  
  // 创建enhanced_leave_entitlements表
  await knex.schema.createTable('enhanced_leave_entitlements', (table) => {
    table.increments('id').primary();
    table.integer('award_id').unsigned().references('id').inTable('awards').onDelete('CASCADE');
    table.enum('type', ['annual_leave', 'sick_leave', 'long_service_leave', 'parental_leave']).notNullable();
    table.decimal('entitlement_hours', 8, 2).notNullable();
    table.decimal('accrual_rate', 8, 4).notNullable(); // 每小时累积的休假时间
    table.text('conditions');
    table.boolean('applies_to_all_classifications').defaultTo(true);
    table.decimal('confidence_score', 5, 4);
    table.timestamps(true, true);
    
    // 索引
    table.index('award_id');
    table.index('type');
    table.index('applies_to_all_classifications');
  });
  
  // 创建leave_entitlement_classifications关联表
  await knex.schema.createTable('leave_entitlement_classifications', (table) => {
    table.increments('id').primary();
    table.integer('leave_entitlement_id').unsigned().references('id').inTable('enhanced_leave_entitlements').onDelete('CASCADE');
    table.integer('classification_id').unsigned().references('id').inTable('classifications').onDelete('CASCADE');
    table.timestamps(true, true);
    
    // 索引和唯一约束
    table.index('leave_entitlement_id');
    table.index('classification_id');
    table.unique(['leave_entitlement_id', 'classification_id']);
  });
  
  // 创建parsed_tables表，存储解析的表格数据
  await knex.schema.createTable('parsed_tables', (table) => {
    table.increments('id').primary();
    table.string('table_id', 50).notNullable().unique();
    table.integer('document_id').unsigned().references('id').inTable('document_parsing_log').onDelete('CASCADE');
    table.enum('type', ['classification_rates', 'penalty_rates', 'allowances', 'leave_entitlements', 'conditions', 'other']).notNullable();
    table.string('title', 255);
    table.jsonb('headers').notNullable(); // 表头数组
    table.jsonb('rows').notNullable(); // 表格行数据
    table.integer('page_number').notNullable();
    table.decimal('confidence', 5, 4).notNullable();
    table.jsonb('metadata'); // 包含rowCount, columnCount等元数据
    table.timestamps(true, true);
    
    // 索引
    table.index('table_id');
    table.index('document_id');
    table.index('type');
    table.index('page_number');
    table.index('confidence');
  });
  
  // 扩展document_parsing_log表
  await knex.schema.alterTable('document_parsing_log', (table) => {
    table.integer('tables_found').defaultTo(0);
    table.integer('classification_tables').defaultTo(0);
    table.integer('pay_component_tables').defaultTo(0);
    table.jsonb('warnings'); // 解析警告
  });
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
    table.integer('rule_id').unsigned().references('id').inTable('rules').onDelete('CASCADE');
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
    table.index('rule_id');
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