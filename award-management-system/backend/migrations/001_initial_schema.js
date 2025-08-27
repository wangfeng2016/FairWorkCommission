// Initial database schema migration
// 遵循Linux之父的设计哲学：简洁的数据结构，明确的关系定义

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // Enable UUID extension
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  
  // Create awards table
  await knex.schema.createTable('awards', (table) => {
    table.increments('id').primary();
    table.string('code', 50).notNullable().unique();
    table.string('title', 255).notNullable();
    table.text('description');
    table.string('industry', 100);
    table.date('effective_date');
    table.date('expiry_date');
    table.string('status', 20).defaultTo('active');
    table.jsonb('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index('code');
    table.index('status');
    table.index('industry');
    table.index('effective_date');
  });
  
  // Create classifications table
  await knex.schema.createTable('classifications', (table) => {
    table.increments('id').primary();
    table.integer('award_id').unsigned().references('id').inTable('awards').onDelete('CASCADE');
    table.string('level', 50).notNullable();
    table.string('title', 255).notNullable();
    table.text('description');
    table.decimal('minimum_wage', 10, 2);
    table.jsonb('conditions');
    table.timestamps(true, true);
    
    // Indexes
    table.index('award_id');
    table.index('level');
    table.index('minimum_wage');
  });
  
  // Create rules table
  await knex.schema.createTable('rules', (table) => {
    table.increments('id').primary();
    table.integer('award_id').unsigned().references('id').inTable('awards').onDelete('CASCADE');
    table.string('category', 100).notNullable();
    table.string('subcategory', 100);
    table.string('title', 255).notNullable();
    table.text('description').notNullable();
    table.text('conditions');
    table.decimal('rate', 10, 4);
    table.string('rate_type', 20); // hourly, daily, weekly, percentage, fixed
    table.string('calculation_method', 50);
    table.date('effective_date');
    table.date('expiry_date');
    table.string('status', 20).defaultTo('active');
    table.jsonb('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index('award_id');
    table.index('category');
    table.index('subcategory');
    table.index('status');
    table.index('effective_date');
  });
  
  // Create work_conditions table
  await knex.schema.createTable('work_conditions', (table) => {
    table.increments('id').primary();
    table.integer('award_id').unsigned().references('id').inTable('awards').onDelete('CASCADE');
    table.string('condition_type', 100).notNullable();
    table.string('title', 255).notNullable();
    table.text('description').notNullable();
    table.jsonb('parameters');
    table.string('status', 20).defaultTo('active');
    table.timestamps(true, true);
    
    // Indexes
    table.index('award_id');
    table.index('condition_type');
    table.index('status');
  });
  
  // Create employees table
  await knex.schema.createTable('employees', (table) => {
    table.increments('id').primary();
    table.string('employee_id', 50).notNullable().unique();
    table.string('first_name', 100).notNullable();
    table.string('last_name', 100).notNullable();
    table.string('email', 255).unique();
    table.string('phone', 20);
    table.integer('classification_id').unsigned().references('id').inTable('classifications').onDelete('SET NULL');
    table.date('hire_date');
    table.date('termination_date');
    table.string('employment_type', 50); // full-time, part-time, casual, contract
    table.string('status', 20).defaultTo('active');
    table.jsonb('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index('employee_id');
    table.index('email');
    table.index('classification_id');
    table.index('status');
    table.index('hire_date');
  });
  
  // Create leave_entitlements table
  await knex.schema.createTable('leave_entitlements', (table) => {
    table.increments('id').primary();
    table.integer('employee_id').unsigned().references('id').inTable('employees').onDelete('CASCADE');
    table.string('leave_type', 50).notNullable();
    table.decimal('entitlement_hours', 8, 2).notNullable();
    table.decimal('used_hours', 8, 2).defaultTo(0);
    table.decimal('balance_hours', 8, 2).notNullable();
    table.date('accrual_start_date');
    table.date('expiry_date');
    table.string('status', 20).defaultTo('active');
    table.timestamps(true, true);
    
    // Indexes
    table.index('employee_id');
    table.index('leave_type');
    table.index('status');
  });
  
  // Create pay_components table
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
    
    // Indexes
    table.index('employee_id');
    table.index('rule_id');
    table.index('component_type');
    table.index('pay_period_start');
    table.index('status');
  });
  
  // Create document_parsing_log table
  await knex.schema.createTable('document_parsing_log', (table) => {
    table.increments('id').primary();
    table.string('filename', 255).notNullable();
    table.string('file_path', 500).notNullable();
    table.integer('file_size').notNullable();
    table.string('mime_type', 100).notNullable();
    table.string('title', 255);
    table.text('description');
    table.integer('award_id').unsigned().references('id').inTable('awards').onDelete('SET NULL');
    table.string('status', 20).defaultTo('uploaded'); // uploaded, parsing, completed, failed
    table.timestamp('uploaded_at').notNullable();
    table.timestamp('parsing_started_at');
    table.timestamp('parsed_at');
    table.jsonb('parsing_result');
    table.text('error_message');
    table.timestamps(true, true);
    
    // Indexes
    table.index('status');
    table.index('award_id');
    table.index('uploaded_at');
    table.index('filename');
  });
  
  // Create audit_log table
  await knex.schema.createTable('audit_log', (table) => {
    table.increments('id').primary();
    table.string('table_name', 100).notNullable();
    table.integer('record_id').notNullable();
    table.string('operation', 20).notNullable(); // INSERT, UPDATE, DELETE
    table.jsonb('old_values');
    table.jsonb('new_values');
    table.string('user_id', 100);
    table.string('user_ip', 45);
    table.string('user_agent', 500);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index('table_name');
    table.index('record_id');
    table.index('operation');
    table.index('created_at');
    table.index(['table_name', 'record_id']);
  });
  
  // Create rule_condition_mapping table
  await knex.schema.createTable('rule_condition_mapping', (table) => {
    table.increments('id').primary();
    table.integer('rule_id').unsigned().references('id').inTable('rules').onDelete('CASCADE');
    table.integer('condition_id').unsigned().references('id').inTable('work_conditions').onDelete('CASCADE');
    table.string('relationship_type', 50).defaultTo('applies_when');
    table.jsonb('parameters');
    table.timestamps(true, true);
    
    // Indexes
    table.index('rule_id');
    table.index('condition_id');
    table.unique(['rule_id', 'condition_id']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  // Drop tables in reverse order to handle foreign key constraints
  await knex.schema.dropTableIfExists('rule_condition_mapping');
  await knex.schema.dropTableIfExists('audit_log');
  await knex.schema.dropTableIfExists('document_parsing_log');
  await knex.schema.dropTableIfExists('pay_components');
  await knex.schema.dropTableIfExists('leave_entitlements');
  await knex.schema.dropTableIfExists('employees');
  await knex.schema.dropTableIfExists('work_conditions');
  await knex.schema.dropTableIfExists('rules');
  await knex.schema.dropTableIfExists('classifications');
  await knex.schema.dropTableIfExists('awards');
  
  // Drop UUID extension
  await knex.raw('DROP EXTENSION IF EXISTS "uuid-ossp"');
};