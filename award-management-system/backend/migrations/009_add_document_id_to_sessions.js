/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.alterTable('enhanced_parsing_sessions', function(table) {
    table.integer('document_id').unsigned().nullable();
    table.foreign('document_id').references('id').inTable('document_parsing_log').onDelete('CASCADE');
    table.index('document_id');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.alterTable('enhanced_parsing_sessions', function(table) {
    table.dropForeign('document_id');
    table.dropIndex('document_id');
    table.dropColumn('document_id');
  });
};