// PDF解析预览功能相关表
// 用于存储待确认的解析结果，支持用户预览、编辑、确认后再插入正式表

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // 创建解析会话表 - 管理每次PDF解析的会话
  await knex.schema.createTable('parsing_sessions', (table) => {
    table.increments('id').primary();
    table.integer('document_id').unsigned().references('id').inTable('document_parsing_log').onDelete('CASCADE');
    table.string('session_token', 100).notNullable().unique(); // 用于前端识别会话
    table.string('status', 20).defaultTo('pending'); // pending, confirmed, cancelled
    table.jsonb('parsing_metadata'); // 解析元数据（总体置信度、处理时间等）
    table.timestamp('expires_at').notNullable(); // 会话过期时间
    table.timestamps(true, true);
    
    // 索引
    table.index('session_token');
    table.index('status');
    table.index('document_id');
    table.index('expires_at');
  });
  
  // 创建待确认Awards表
  await knex.schema.createTable('pending_awards', (table) => {
    table.increments('id').primary();
    table.integer('session_id').unsigned().references('id').inTable('parsing_sessions').onDelete('CASCADE');
    table.string('extracted_code', 50); // 提取的award代码
    table.string('extracted_title', 255).notNullable(); // 提取的标题
    table.text('extracted_description'); // 提取的描述
    table.string('extracted_industry', 100); // 提取的行业
    table.date('extracted_effective_date'); // 提取的生效日期
    table.decimal('confidence_score', 5, 4).notNullable(); // 置信度 0-1
    table.text('source_context'); // 原文上下文
    table.jsonb('source_location'); // 在PDF中的位置信息（页码、坐标等）
    table.string('status', 20).defaultTo('pending'); // pending, confirmed, rejected, edited
    table.jsonb('user_edits'); // 用户编辑的内容
    table.timestamps(true, true);
    
    // 索引
    table.index('session_id');
    table.index('status');
    table.index('confidence_score');
  });
  
  // 创建待确认Classifications表
  await knex.schema.createTable('pending_classifications', (table) => {
    table.increments('id').primary();
    table.integer('session_id').unsigned().references('id').inTable('parsing_sessions').onDelete('CASCADE');
    table.integer('pending_award_id').unsigned().references('id').inTable('pending_awards').onDelete('CASCADE');
    table.string('extracted_level', 50).notNullable(); // 提取的级别
    table.string('extracted_title', 255).notNullable(); // 提取的标题
    table.text('extracted_description'); // 提取的描述
    table.decimal('extracted_minimum_wage', 10, 2); // 提取的最低工资
    table.decimal('confidence_score', 5, 4).notNullable(); // 置信度
    table.text('source_context'); // 原文上下文
    table.jsonb('source_location'); // 位置信息
    table.string('status', 20).defaultTo('pending'); // pending, confirmed, rejected, edited
    table.jsonb('user_edits'); // 用户编辑内容
    table.timestamps(true, true);
    
    // 索引
    table.index('session_id');
    table.index('pending_award_id');
    table.index('status');
    table.index('confidence_score');
  });
  
  // 创建待确认Rules表
  await knex.schema.createTable('pending_rules', (table) => {
    table.increments('id').primary();
    table.integer('session_id').unsigned().references('id').inTable('parsing_sessions').onDelete('CASCADE');
    table.integer('pending_award_id').unsigned().references('id').inTable('pending_awards').onDelete('CASCADE');
    table.string('extracted_category', 100).notNullable(); // 提取的类别
    table.string('extracted_subcategory', 100); // 提取的子类别
    table.string('extracted_title', 255).notNullable(); // 提取的标题
    table.text('extracted_description').notNullable(); // 提取的描述
    table.text('extracted_conditions'); // 提取的条件
    table.decimal('extracted_rate', 10, 4); // 提取的费率
    table.string('extracted_rate_type', 20); // 费率类型
    table.string('extracted_calculation_method', 50); // 计算方法
    table.decimal('confidence_score', 5, 4).notNullable(); // 置信度
    table.text('source_context'); // 原文上下文
    table.jsonb('source_location'); // 位置信息
    table.string('status', 20).defaultTo('pending'); // pending, confirmed, rejected, edited
    table.jsonb('user_edits'); // 用户编辑内容
    table.timestamps(true, true);
    
    // 索引
    table.index('session_id');
    table.index('pending_award_id');
    table.index('extracted_category');
    table.index('status');
    table.index('confidence_score');
  });
  
  // 创建用户操作日志表
  await knex.schema.createTable('parsing_user_actions', (table) => {
    table.increments('id').primary();
    table.integer('session_id').unsigned().references('id').inTable('parsing_sessions').onDelete('CASCADE');
    table.string('action_type', 50).notNullable(); // edit, delete, merge, confirm, reject
    table.string('target_type', 50).notNullable(); // award, classification, rule
    table.integer('target_id').notNullable(); // 目标记录ID
    table.jsonb('action_data'); // 操作数据
    table.string('user_id', 100); // 操作用户
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // 索引
    table.index('session_id');
    table.index('action_type');
    table.index('target_type');
    table.index('created_at');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  // 按依赖关系逆序删除表
  await knex.schema.dropTableIfExists('parsing_user_actions');
  await knex.schema.dropTableIfExists('pending_rules');
  await knex.schema.dropTableIfExists('pending_classifications');
  await knex.schema.dropTableIfExists('pending_awards');
  await knex.schema.dropTableIfExists('parsing_sessions');
};