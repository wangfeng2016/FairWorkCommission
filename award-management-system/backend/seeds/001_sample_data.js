// Sample data seeds
// 遵循Linux之父的设计哲学：提供实用的示例数据，便于开发和测试

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> } 
 */
exports.seed = async function(knex) {
  // Clear existing entries (in reverse order of dependencies)
  await knex('pay_components').del();
  await knex('leave_entitlements').del();
  await knex('employees').del();
  await knex('document_parsing_log').del();
  await knex('work_conditions').del();
  await knex('classifications').del();
  await knex('awards').del();
  
  // Insert awards
  const awards = await knex('awards').insert([
    {
      code: 'MA000003',
      title: 'Building and Construction General On-site Award 2020',
      description: 'This award covers employers in the building and construction industry and their employees engaged in on-site building work.',
      industry: 'Construction',
      effective_date: '2020-01-01',
      status: 'active',
      metadata: JSON.stringify({
        classification_structure: 'skill_based',
        minimum_engagement: '2_hours',
        overtime_threshold: 38
      })
    },
    {
      code: 'MA000020',
      title: 'Hospitality Industry (General) Award 2020',
      description: 'This award covers employers in the hospitality industry and their employees.',
      industry: 'Hospitality',
      effective_date: '2020-01-01',
      status: 'active',
      metadata: JSON.stringify({
        classification_structure: 'level_based',
        minimum_engagement: '3_hours',
        overtime_threshold: 38
      })
    },
    {
      code: 'MA000117',
      title: 'Manufacturing and Associated Industries and Occupations Award 2020',
      description: 'This award covers employers in manufacturing and associated industries and their employees.',
      industry: 'Manufacturing',
      effective_date: '2020-01-01',
      status: 'active',
      metadata: JSON.stringify({
        classification_structure: 'trade_based',
        minimum_engagement: '4_hours',
        overtime_threshold: 38
      })
    }
  ]).returning('*');
  
  // Insert classifications
  const classifications = await knex('classifications').insert([
    // Building and Construction classifications
    {
      award_id: awards[0].id,
      level: 'CW1',
      title: 'Construction Worker Level 1',
      description: 'Entry level construction worker',
      minimum_wage: 25.41,
      conditions: JSON.stringify({
        probation_period: '3_months',
        training_required: ['white_card', 'safety_induction']
      })
    },
    {
      award_id: awards[0].id,
      level: 'CW2',
      title: 'Construction Worker Level 2',
      description: 'Experienced construction worker',
      minimum_wage: 26.73,
      conditions: JSON.stringify({
        experience_required: '6_months',
        additional_skills: ['basic_tools', 'safety_procedures']
      })
    },
    {
      award_id: awards[0].id,
      level: 'CW3',
      title: 'Construction Worker Level 3',
      description: 'Skilled construction worker',
      minimum_wage: 27.91,
      conditions: JSON.stringify({
        experience_required: '2_years',
        additional_skills: ['specialized_tools', 'supervision']
      })
    },
    // Hospitality classifications
    {
      award_id: awards[1].id,
      level: 'Level 1',
      title: 'Hospitality Employee Level 1',
      description: 'Entry level hospitality employee',
      minimum_wage: 21.38,
      conditions: JSON.stringify({
        probation_period: '3_months',
        training_required: ['food_safety', 'customer_service']
      })
    },
    {
      award_id: awards[1].id,
      level: 'Level 2',
      title: 'Hospitality Employee Level 2',
      description: 'Experienced hospitality employee',
      minimum_wage: 22.13,
      conditions: JSON.stringify({
        experience_required: '6_months',
        additional_skills: ['cash_handling', 'inventory']
      })
    },
    // Manufacturing classifications
    {
      award_id: awards[2].id,
      level: 'ML1',
      title: 'Manufacturing Level 1',
      description: 'Entry level manufacturing worker',
      minimum_wage: 22.96,
      conditions: JSON.stringify({
        probation_period: '3_months',
        training_required: ['safety_induction', 'basic_machinery']
      })
    }
  ]).returning('*');
  
  // Insert work conditions
  const workConditions = await knex('work_conditions').insert([
    {
      award_id: awards[0].id,
      condition_type: 'overtime',
      title: 'Overtime Rates',
      description: 'Overtime rates for construction workers',
      parameters: JSON.stringify({
        first_2_hours: 1.5,
        after_2_hours: 2.0,
        saturday: 1.5,
        sunday: 2.0,
        public_holiday: 2.5
      })
    },
    {
      award_id: awards[0].id,
      condition_type: 'allowance',
      title: 'Tool Allowance',
      description: 'Daily tool allowance for construction workers',
      parameters: JSON.stringify({
        daily_rate: 18.62,
        conditions: ['must_provide_own_tools']
      })
    },
    {
      award_id: awards[1].id,
      condition_type: 'penalty_rate',
      title: 'Weekend Penalty Rates',
      description: 'Weekend penalty rates for hospitality workers',
      parameters: JSON.stringify({
        saturday: 1.25,
        sunday: 1.5,
        public_holiday: 2.25
      })
    }
  ]).returning('*');
  
  // Insert pay components (converted from rules)
  const payComponents = await knex('pay_components').insert([
    {
      component_id: 'construction_overtime_first_2h',
      award_id: awards[0].id,
      component_name: 'Weekday Overtime - First 2 Hours',
      component_type: 'overtime',
      description: 'Overtime rate for first 2 hours on weekdays',
      calculation_method: 'multiplier',
      base_rate: 1.5,
      conditions: JSON.stringify({
        trigger: 'hours_beyond_8_per_day_or_38_per_week',
        max_hours: 2
      }),
      is_active: true,
      effective_date: '2020-01-01'
    },
    {
      component_id: 'construction_overtime_after_2h',
      award_id: awards[0].id,
      component_name: 'Weekday Overtime - After 2 Hours',
      component_type: 'overtime',
      description: 'Overtime rate after first 2 hours on weekdays',
      calculation_method: 'multiplier',
      base_rate: 2.0,
      conditions: JSON.stringify({
        trigger: 'hours_beyond_10_per_day'
      }),
      is_active: true,
      effective_date: '2020-01-01'
    },
    {
      component_id: 'construction_tool_allowance',
      award_id: awards[0].id,
      component_name: 'Daily Tool Allowance',
      component_type: 'allowance',
      description: 'Daily allowance for providing own tools',
      calculation_method: 'fixed',
      base_rate: 18.62,
      conditions: JSON.stringify({
        requirement: 'employee_provides_own_tools'
      }),
      is_active: true,
      effective_date: '2020-01-01'
    },
    {
      component_id: 'hospitality_saturday_penalty',
      award_id: awards[1].id,
      component_name: 'Saturday Penalty Rate',
      component_type: 'penalty',
      description: 'Penalty rate for Saturday work',
      calculation_method: 'multiplier',
      base_rate: 1.25,
      conditions: JSON.stringify({
        day_of_week: 'saturday'
      }),
      is_active: true,
      effective_date: '2020-01-01'
    },
    {
      component_id: 'hospitality_sunday_penalty',
      award_id: awards[1].id,
      component_name: 'Sunday Penalty Rate',
      component_type: 'penalty',
      description: 'Penalty rate for Sunday work',
      calculation_method: 'multiplier',
      base_rate: 1.5,
      conditions: JSON.stringify({
        day_of_week: 'sunday'
      }),
      is_active: true,
      effective_date: '2020-01-01'
    }
  ]).returning('*');
  
  // Insert employees
  const employees = await knex('employees').insert([
    {
      employee_id: 'EMP001',
      first_name: 'John',
      last_name: 'Smith',
      email: 'john.smith@company.com',
      phone: '+61 400 123 456',
      classification_id: classifications[0].id,
      hire_date: '2023-01-15',
      employment_type: 'full-time',
      status: 'active'
    },
    {
      employee_id: 'EMP002',
      first_name: 'Sarah',
      last_name: 'Johnson',
      email: 'sarah.johnson@company.com',
      phone: '+61 400 234 567',
      classification_id: classifications[1].id,
      hire_date: '2022-08-20',
      employment_type: 'full-time',
      status: 'active'
    },
    {
      employee_id: 'EMP003',
      first_name: 'Mike',
      last_name: 'Wilson',
      email: 'mike.wilson@restaurant.com',
      phone: '+61 400 345 678',
      classification_id: classifications[3].id,
      hire_date: '2023-03-10',
      employment_type: 'part-time',
      status: 'active'
    }
  ]).returning('*');
  
  // Insert leave entitlements
  await knex('leave_entitlements').insert([
    {
      employee_id: employees[0].id,
      leave_type: 'annual',
      entitlement_hours: 152,
      used_hours: 24,
      balance_hours: 128,
      accrual_start_date: '2023-01-15'
    },
    {
      employee_id: employees[0].id,
      leave_type: 'sick',
      entitlement_hours: 76,
      used_hours: 8,
      balance_hours: 68,
      accrual_start_date: '2023-01-15'
    },
    {
      employee_id: employees[1].id,
      leave_type: 'annual',
      entitlement_hours: 152,
      used_hours: 40,
      balance_hours: 112,
      accrual_start_date: '2022-08-20'
    },
    {
      employee_id: employees[2].id,
      leave_type: 'annual',
      entitlement_hours: 76, // Part-time pro-rata
      used_hours: 16,
      balance_hours: 60,
      accrual_start_date: '2023-03-10'
    }
  ]);
  
  // Insert rule condition mappings
  await knex('rule_condition_mapping').insert([
    {
      rule_id: rules[0].id,
      condition_id: workConditions[0].id,
      relationship_type: 'applies_when',
      parameters: JSON.stringify({
        time_threshold: '8_hours_daily',
        weekly_threshold: '38_hours'
      })
    },
    {
      rule_id: rules[1].id,
      condition_id: workConditions[0].id,
      relationship_type: 'applies_when',
      parameters: JSON.stringify({
        time_threshold: '10_hours_daily'
      })
    },
    {
      rule_id: rules[2].id,
      condition_id: workConditions[1].id,
      relationship_type: 'applies_when',
      parameters: JSON.stringify({
        tool_requirement: 'own_tools_provided'
      })
    }
  ]);
  
  // Insert sample document parsing logs
  await knex('document_parsing_log').insert([
    {
      filename: 'building_construction_award_2020.pdf',
      file_path: '/uploads/building_construction_award_2020.pdf',
      file_size: 2048576,
      mime_type: 'application/pdf',
      title: 'Building and Construction Award 2020 - Full Document',
      description: 'Complete award document with all classifications and rules',
      award_id: awards[0].id,
      status: 'completed',
      uploaded_at: new Date('2024-01-15T10:00:00Z'),
      parsing_started_at: new Date('2024-01-15T10:01:00Z'),
      parsed_at: new Date('2024-01-15T10:05:30Z'),
      parsing_result: JSON.stringify({
        awards_found: 1,
        rules_extracted: 15,
        classifications_found: 8,
        confidence_score: 0.92,
        pages_processed: 45
      })
    },
    {
      filename: 'hospitality_award_update_2024.pdf',
      file_path: '/uploads/hospitality_award_update_2024.pdf',
      file_size: 512000,
      mime_type: 'application/pdf',
      title: 'Hospitality Award 2024 Update',
      description: 'Recent updates to hospitality award rates and conditions',
      award_id: awards[1].id,
      status: 'parsing',
      uploaded_at: new Date('2024-01-20T14:30:00Z'),
      parsing_started_at: new Date('2024-01-20T14:31:00Z')
    }
  ]);
  
  console.log('✅ Sample data seeded successfully!');
  console.log(`📊 Inserted: ${awards.length} awards, ${classifications.length} classifications, ${rules.length} rules, ${employees.length} employees`);
};