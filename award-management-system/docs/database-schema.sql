-- Award Management System Database Schema
-- 基于Fair Work Commission信息模型设计

-- 创建数据库
CREATE DATABASE award_management;

-- 使用数据库
\c award_management;

-- 启用UUID扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Awards表 - 奖励规则主表
CREATE TABLE awards (
    award_id VARCHAR(50) PRIMARY KEY,
    award_name VARCHAR(255) NOT NULL,
    industry VARCHAR(100) NOT NULL,
    effective_date DATE NOT NULL,
    expiry_date DATE,
    version VARCHAR(20) NOT NULL,
    document_url TEXT,
    document_hash VARCHAR(64), -- PDF文件hash，用于检测重复
    status VARCHAR(20) DEFAULT 'active', -- active, inactive, draft
    minimum_wages JSONB, -- 最低工资标准
    allowances JSONB, -- 津贴标准
    penalty_rates JSONB, -- 罚款率（加班费率）
    leave_entitlements JSONB, -- 休假权利
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50),
    updated_by VARCHAR(50)
);

-- 2. Classifications表 - 员工分类
CREATE TABLE classifications (
    classification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    award_id VARCHAR(50) REFERENCES awards(award_id) ON DELETE CASCADE,
    classification_name VARCHAR(100) NOT NULL,
    classification_level VARCHAR(20), -- Level 1, Level 2, etc.
    description TEXT,
    base_rate DECIMAL(10,2), -- 基础时薪
    is_junior BOOLEAN DEFAULT FALSE, -- 是否为junior员工
    junior_percentage DECIMAL(5,2), -- junior员工百分比
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Rules表 - 规则引擎核心
CREATE TABLE rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    award_id VARCHAR(50) REFERENCES awards(award_id) ON DELETE CASCADE,
    rule_type VARCHAR(50) NOT NULL, -- pay_calculation, leave_accrual, qualification, exception
    rule_name VARCHAR(200) NOT NULL,
    priority INTEGER DEFAULT 0, -- 优先级，数字越大优先级越高
    conditions JSONB NOT NULL, -- 触发条件
    actions JSONB NOT NULL, -- 执行动作
    effective_date DATE NOT NULL,
    expiry_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Work_Conditions表 - 工作条件
CREATE TABLE work_conditions (
    condition_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    condition_type VARCHAR(50) NOT NULL, -- time_of_day, day_of_week, holiday_type, shift_length, work_location, work_environment
    condition_name VARCHAR(100) NOT NULL,
    description TEXT,
    multiplier DECIMAL(5,2), -- 薪酬倍数
    additional_amount DECIMAL(10,2), -- 额外金额
    applicable_times JSONB, -- 适用时间段
    prerequisites JSONB, -- 前置条件
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Employees表 - 员工信息
CREATE TABLE employees (
    employee_id VARCHAR(50) PRIMARY KEY,
    classification_id UUID REFERENCES classifications(classification_id),
    award_id VARCHAR(50) REFERENCES awards(award_id),
    employment_type VARCHAR(50) NOT NULL, -- full_time, part_time, casual
    base_rate DECIMAL(10,2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    department VARCHAR(100),
    location VARCHAR(100),
    experience_level INTEGER DEFAULT 0,
    age INTEGER, -- 影响junior rates
    qualifications JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Leave_Entitlements表 - 休假权利
CREATE TABLE leave_entitlements (
    entitlement_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id VARCHAR(50) REFERENCES employees(employee_id) ON DELETE CASCADE,
    leave_type VARCHAR(50) NOT NULL, -- annual_leave, sick_leave, personal_carer_leave, long_service_leave, parental_leave
    entitlement_hours DECIMAL(8,2) NOT NULL, -- 应享受小时数
    accrual_rate DECIMAL(8,4) NOT NULL, -- 累积率（每小时工作累积的休假小时数）
    used_hours DECIMAL(8,2) DEFAULT 0, -- 已使用小时数
    balance DECIMAL(8,2) GENERATED ALWAYS AS (entitlement_hours - used_hours) STORED, -- 余额
    accrual_period VARCHAR(20) DEFAULT 'weekly', -- 累积周期
    carry_over_limit DECIMAL(8,2), -- 结转限制
    cash_out_allowed BOOLEAN DEFAULT FALSE,
    effective_date DATE NOT NULL,
    expiry_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Pay_Components表 - 薪资组成
CREATE TABLE pay_components (
    component_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    component_type VARCHAR(50) NOT NULL, -- base_wage, overtime, penalty_rate, allowance, loading
    component_name VARCHAR(100) NOT NULL,
    calculation_method VARCHAR(50) NOT NULL, -- fixed, hourly_rate, percentage, multiplier
    rate DECIMAL(10,4), -- 费率
    is_taxable BOOLEAN DEFAULT TRUE, -- 是否应税
    is_superannuation BOOLEAN DEFAULT TRUE, -- 是否计入养老金
    priority INTEGER DEFAULT 0, -- 计算优先级
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Document_Parsing_Log表 - 文档解析日志
CREATE TABLE document_parsing_log (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_name VARCHAR(255) NOT NULL,
    document_hash VARCHAR(64) NOT NULL,
    file_size BIGINT,
    parsing_status VARCHAR(20) NOT NULL, -- pending, processing, completed, failed
    parsing_result JSONB, -- 解析结果
    error_message TEXT,
    parsed_awards_count INTEGER DEFAULT 0,
    parsed_rules_count INTEGER DEFAULT 0,
    processing_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50)
);

-- 9. Audit_Log表 - 审计日志
CREATE TABLE audit_log (
    audit_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name VARCHAR(50) NOT NULL,
    record_id VARCHAR(50) NOT NULL,
    operation VARCHAR(10) NOT NULL, -- INSERT, UPDATE, DELETE
    old_values JSONB,
    new_values JSONB,
    changed_by VARCHAR(50) NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    change_reason TEXT
);

-- 10. Rule_Condition_Mapping表 - 规则与工作条件的多对多关系
CREATE TABLE rule_condition_mapping (
    mapping_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_id UUID REFERENCES rules(rule_id) ON DELETE CASCADE,
    condition_id UUID REFERENCES work_conditions(condition_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(rule_id, condition_id)
);

-- 创建索引以提高查询性能
CREATE INDEX idx_awards_industry ON awards(industry);
CREATE INDEX idx_awards_status ON awards(status);
CREATE INDEX idx_awards_effective_date ON awards(effective_date);
CREATE INDEX idx_classifications_award_id ON classifications(award_id);
CREATE INDEX idx_rules_award_id ON rules(award_id);
CREATE INDEX idx_rules_type_active ON rules(rule_type, is_active);
CREATE INDEX idx_employees_award_id ON employees(award_id);
CREATE INDEX idx_employees_active ON employees(is_active);
CREATE INDEX idx_leave_entitlements_employee_id ON leave_entitlements(employee_id);
CREATE INDEX idx_leave_entitlements_type ON leave_entitlements(leave_type);
CREATE INDEX idx_document_parsing_log_status ON document_parsing_log(parsing_status);
CREATE INDEX idx_document_parsing_log_hash ON document_parsing_log(document_hash);
CREATE INDEX idx_audit_log_table_record ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_log_changed_at ON audit_log(changed_at);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表创建更新时间触发器
CREATE TRIGGER update_awards_updated_at BEFORE UPDATE ON awards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_classifications_updated_at BEFORE UPDATE ON classifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rules_updated_at BEFORE UPDATE ON rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_work_conditions_updated_at BEFORE UPDATE ON work_conditions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leave_entitlements_updated_at BEFORE UPDATE ON leave_entitlements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_pay_components_updated_at BEFORE UPDATE ON pay_components FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_document_parsing_log_updated_at BEFORE UPDATE ON document_parsing_log FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 创建审计触发器函数
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (table_name, record_id, operation, old_values, changed_by)
        VALUES (TG_TABLE_NAME, OLD.award_id::text, TG_OP, row_to_json(OLD), current_user);
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_log (table_name, record_id, operation, old_values, new_values, changed_by)
        VALUES (TG_TABLE_NAME, NEW.award_id::text, TG_OP, row_to_json(OLD), row_to_json(NEW), current_user);
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO audit_log (table_name, record_id, operation, new_values, changed_by)
        VALUES (TG_TABLE_NAME, NEW.award_id::text, TG_OP, row_to_json(NEW), current_user);
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 为核心表创建审计触发器
CREATE TRIGGER audit_awards AFTER INSERT OR UPDATE OR DELETE ON awards FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
CREATE TRIGGER audit_rules AFTER INSERT OR UPDATE OR DELETE ON rules FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- 插入一些示例数据
INSERT INTO awards (award_id, award_name, industry, effective_date, version, status) VALUES
('MA000009', 'Hospitality Industry (General) Award 2020', 'Hospitality', '2020-01-01', '2024.1', 'active'),
('MA000020', 'Fast Food Industry Award 2020', 'Fast Food', '2020-01-01', '2024.1', 'active'),
('MA000003', 'Building and Construction General On-site Award 2020', 'Construction', '2020-01-01', '2024.1', 'active');

INSERT INTO work_conditions (condition_type, condition_name, description, multiplier) VALUES
('time_of_day', '夜班', '晚上10点至早上6点工作', 1.25),
('day_of_week', '周六工作', '周六工作加班费', 1.50),
('day_of_week', '周日工作', '周日工作加班费', 2.00),
('holiday_type', '公共假日', '公共假日工作', 2.50),
('shift_length', '加班', '超过8小时的工作', 1.50);

INSERT INTO pay_components (component_type, component_name, calculation_method, rate, priority) VALUES
('base_wage', '基本工资', 'hourly_rate', 25.00, 1),
('overtime', '加班费', 'multiplier', 1.50, 2),
('penalty_rate', '周末加班费', 'multiplier', 2.00, 3),
('allowance', '交通津贴', 'fixed', 15.00, 4),
('loading', '临时工加班费', 'percentage', 0.25, 5);