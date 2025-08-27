// 解析预览测试数据
// 创建示例解析会话和待确认数据，用于测试预览功能

const { v4: uuidv4 } = require('uuid');

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> } 
 */
exports.seed = async function(knex) {
  // 清理现有的解析预览数据
  await knex('pending_rules').del();
  await knex('pending_classifications').del();
  await knex('pending_awards').del();
  await knex('parsing_sessions').del();
  
  // 获取一个现有的文档ID
  const document = await knex('document_parsing_log').first();
  if (!document) {
    console.log('No documents found, creating a test document first...');
    const [newDoc] = await knex('document_parsing_log').insert({
      filename: 'test-award-document.pdf',
      original_filename: 'Test Award Document.pdf',
      file_path: '/uploads/test-award-document.pdf',
      file_size: 1024000,
      status: 'completed',
      uploaded_at: new Date(),
      parsed_at: new Date()
    }).returning('*');
    document = newDoc;
  }
  
  // 创建解析会话
  const sessionToken = uuidv4();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期
  
  const [session] = await knex('parsing_sessions').insert({
    document_id: document.id,
    session_token: sessionToken,
    status: 'pending',
    parsing_metadata: JSON.stringify({
      totalPages: 15,
      overallConfidence: 0.85,
      processingTime: 12500,
      itemCounts: {
        awards: 2,
        rules: 4,
        classifications: 3
      }
    }),
    expires_at: expiresAt
  }).returning('*');
  
  // 插入待确认的Awards
  const [award1, award2] = await knex('pending_awards').insert([
    {
      session_id: session.id,
      extracted_code: 'MA000123',
      extracted_title: 'Construction Industry Award 2024',
      extracted_description: 'This award covers employers in the construction industry and their employees engaged in construction work.',
      extracted_industry: 'Construction',
      extracted_effective_date: '2024-01-01',
      confidence_score: 0.92,
      source_context: 'PART 1—APPLICATION AND OPERATION\n\nConstruction Industry Award 2024\n\nThis award covers employers in the construction industry and their employees engaged in construction work including but not limited to building, civil engineering, and related activities.',
      source_location: JSON.stringify({ pageNumber: 1, coordinates: { x: 100, y: 200 } }),
      status: 'pending'
    },
    {
      session_id: session.id,
      extracted_code: 'MA000456',
      extracted_title: 'Hospitality Industry Award 2024',
      extracted_description: 'This award covers employers in the hospitality industry including restaurants, cafes, hotels, and catering services.',
      extracted_industry: 'Hospitality',
      extracted_effective_date: '2024-01-01',
      confidence_score: 0.88,
      source_context: 'HOSPITALITY INDUSTRY AWARD 2024\n\nThis award covers employers in the hospitality industry including restaurants, cafes, hotels, and catering services and their employees.',
      source_location: JSON.stringify({ pageNumber: 3, coordinates: { x: 150, y: 300 } }),
      status: 'pending'
    }
  ]).returning('*');
  
  // 插入待确认的Classifications
  await knex('pending_classifications').insert([
    {
      session_id: session.id,
      pending_award_id: award1.id,
      extracted_level: 'Level 1',
      extracted_title: 'Construction Worker - General',
      extracted_description: 'General construction worker engaged in basic construction activities',
      extracted_minimum_wage: 25.50,
      confidence_score: 0.89,
      source_context: 'Level 1 - Construction Worker - General\nGeneral construction worker engaged in basic construction activities\nMinimum wage: $25.50 per hour',
      source_location: JSON.stringify({ pageNumber: 5, coordinates: { x: 120, y: 400 } }),
      status: 'pending'
    },
    {
      session_id: session.id,
      pending_award_id: award1.id,
      extracted_level: 'Level 2',
      extracted_title: 'Construction Worker - Skilled',
      extracted_description: 'Skilled construction worker with specialized training',
      extracted_minimum_wage: 28.75,
      confidence_score: 0.91,
      source_context: 'Level 2 - Construction Worker - Skilled\nSkilled construction worker with specialized training\nMinimum wage: $28.75 per hour',
      source_location: JSON.stringify({ pageNumber: 5, coordinates: { x: 120, y: 450 } }),
      status: 'pending'
    },
    {
      session_id: session.id,
      pending_award_id: award2.id,
      extracted_level: 'Level 1',
      extracted_title: 'Food Service Worker',
      extracted_description: 'General food service worker in hospitality establishments',
      extracted_minimum_wage: 22.80,
      confidence_score: 0.86,
      source_context: 'Level 1 - Food Service Worker\nGeneral food service worker in hospitality establishments\nMinimum wage: $22.80 per hour',
      source_location: JSON.stringify({ pageNumber: 8, coordinates: { x: 110, y: 350 } }),
      status: 'pending'
    }
  ]);
  
  // 插入待确认的Rules
  await knex('pending_rules').insert([
    {
      session_id: session.id,
      pending_award_id: award1.id,
      extracted_category: 'overtime',
      extracted_subcategory: 'weekday',
      extracted_title: 'Weekday Overtime',
      extracted_description: 'Overtime rates for work performed on weekdays after normal hours',
      extracted_conditions: 'Work performed after 8 hours on weekdays',
      extracted_rate: 1.5,
      extracted_rate_type: 'multiplier',
      confidence_score: 0.94,
      source_context: 'Weekday Overtime\nOvertime rates for work performed on weekdays after normal hours\nRate: 1.5 times ordinary hourly rate\nConditions: Work performed after 8 hours on weekdays',
      source_location: JSON.stringify({ pageNumber: 10, coordinates: { x: 100, y: 500 } }),
      status: 'pending'
    },
    {
      session_id: session.id,
      pending_award_id: award1.id,
      extracted_category: 'overtime',
      extracted_subcategory: 'weekend',
      extracted_title: 'Weekend Overtime',
      extracted_description: 'Overtime rates for work performed on weekends',
      extracted_conditions: 'Work performed on Saturday or Sunday',
      extracted_rate: 2.0,
      extracted_rate_type: 'multiplier',
      confidence_score: 0.90,
      source_context: 'Weekend Overtime\nOvertime rates for work performed on weekends\nRate: 2.0 times ordinary hourly rate\nConditions: Work performed on Saturday or Sunday',
      source_location: JSON.stringify({ pageNumber: 10, coordinates: { x: 100, y: 550 } }),
      status: 'pending'
    },
    {
      session_id: session.id,
      pending_award_id: award2.id,
      extracted_category: 'allowance',
      extracted_subcategory: 'meal',
      extracted_title: 'Meal Allowance',
      extracted_description: 'Allowance for meals during extended shifts',
      extracted_conditions: 'Shifts longer than 6 hours without meal break',
      extracted_rate: 15.50,
      extracted_rate_type: 'fixed',
      confidence_score: 0.87,
      source_context: 'Meal Allowance\nAllowance for meals during extended shifts\nRate: $15.50 per shift\nConditions: Shifts longer than 6 hours without meal break',
      source_location: JSON.stringify({ pageNumber: 12, coordinates: { x: 130, y: 300 } }),
      status: 'pending'
    },
    {
      session_id: session.id,
      pending_award_id: award2.id,
      extracted_category: 'penalty',
      extracted_subcategory: 'public_holiday',
      extracted_title: 'Public Holiday Penalty',
      extracted_description: 'Penalty rates for work performed on public holidays',
      extracted_conditions: 'Work performed on gazetted public holidays',
      extracted_rate: 2.5,
      extracted_rate_type: 'multiplier',
      confidence_score: 0.93,
      source_context: 'Public Holiday Penalty\nPenalty rates for work performed on public holidays\nRate: 2.5 times ordinary hourly rate\nConditions: Work performed on gazetted public holidays',
      source_location: JSON.stringify({ pageNumber: 13, coordinates: { x: 140, y: 400 } }),
      status: 'pending'
    }
  ]);
  
  console.log(`✅ Created parsing preview test data:`);
  console.log(`📄 Session Token: ${sessionToken}`);
  console.log(`🏆 Awards: 2`);
  console.log(`📋 Classifications: 3`);
  console.log(`📏 Rules: 4`);
  console.log(`\n🔗 Preview URL: http://localhost:3000/parsing-preview/${sessionToken}`);
};