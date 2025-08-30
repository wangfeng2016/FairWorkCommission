# Fair Work Commission 信息模型深度分析

## 概述

基于Fair Work Commission的薪酬指南和奖励规则（Awards）体系，本文档深入分析了SaaS薪酬管理系统的核心信息模型。该模型遵循Linux之父的设计哲学，强调简洁性、可扩展性和数据完整性。

## 核心实体模型

### 1. 员工实体（Employee）

员工是薪酬计算的核心主体，包含以下关键属性：

```python
class Employee:
    def __init__(self):
        self.employee_id: str           # 员工唯一标识
        self.classification: str        # 员工分类（如普通员工、管理层）
        self.employment_type: str       # 雇佣类型（全职、兼职、临时工）
        self.award_id: str             # 适用的奖励规则ID
        self.base_rate: Decimal        # 基础时薪
        self.start_date: datetime      # 入职日期
        self.department: str           # 部门
        self.location: str             # 工作地点
        self.experience_level: int     # 经验等级
```

**设计要点：**
- 员工分类直接影响适用的薪酬规则
- 雇佣类型决定了不同的计算逻辑（如临时工的加班规则）
- 基础时薪作为所有计算的基准

### 2. 奖励规则实体（Award）

 Award是Fair Work Commission制定的行业薪酬标准，是整个系统的规则基础：

```python
class Award:
    def __init__(self):
        self.award_id: str             # 奖励规则唯一标识
        self.award_name: str           # 规则名称
        self.industry: str             # 适用行业
        self.effective_date: datetime  # 生效日期
        self.expiry_date: datetime     # 失效日期
        self.version: str              # 版本号
        self.document_url: str         # 原始文档链接
        self.classifications: List[str] # 包含的员工分类
        self.minimum_wages: Dict       # 最低工资标准
        self.allowances: Dict          # 津贴标准
        self.penalty_rates: Dict       # 罚款率（加班费率）
        self.leave_entitlements: Dict  # 休假权利
```

**设计要点：**
- Award不仅包含薪酬信息，还包括休假、津贴等完整的雇佣条件
- 版本控制确保规则变更的可追溯性
- 支持多个员工分类，体现规则的层次性

### 3. 工作条件实体（WorkCondition）

工作条件定义了影响薪酬计算的各种情境：

```python
class WorkCondition:
    def __init__(self):
        self.condition_id: str         # 条件唯一标识
        self.condition_type: str       # 条件类型（时间、地点、任务）
        self.name: str                 # 条件名称
        self.description: str          # 详细描述
        self.multiplier: Decimal       # 薪酬倍数
        self.additional_amount: Decimal # 额外金额
        self.applicable_times: Dict    # 适用时间段
        self.prerequisites: List[str]  # 前置条件
```

**常见工作条件类型：**
- **时间条件**：夜班、周末、公共假日
- **地点条件**：偏远地区、危险区域
- **任务条件**：加班、待命、培训

### 4. 休假实体（Leave）

休假是员工权利的重要组成部分，需要独立建模：

```python
class Leave:
    def __init__(self):
        self.leave_id: str             # 休假记录ID
        self.employee_id: str          # 员工ID
        self.leave_type: str           # 休假类型
        self.entitlement_hours: Decimal # 应享受小时数
        self.accrual_rate: Decimal     # 累积率
        self.used_hours: Decimal       # 已使用小时数
        self.balance: Decimal          # 余额
        self.accrual_period: str       # 累积周期
        self.carry_over_limit: Decimal # 结转限制
```

**休假类型包括：**
- 年假（Annual Leave）
- 病假（Sick Leave）
- 长期服务假（Long Service Leave）
- 产假/陪产假（Parental Leave）

### 5. 薪资组成实体（PayComponent）

薪资组成描述了薪酬的具体构成项目：

```python
class PayComponent:
    def __init__(self):
        self.component_id: str         # 组成项ID
        self.component_type: str       # 类型（基本工资、加班费、津贴等）
        self.name: str                 # 名称
        self.calculation_method: str   # 计算方法
        self.rate: Decimal            # 费率
        self.is_taxable: bool         # 是否应税
        self.is_superannuation: bool  # 是否计入养老金
        self.priority: int            # 计算优先级
```

## 核心概念区分

### Condition vs Context

这两个概念在系统设计中有明确的区别：

**Condition（条件）**：
- 在Award规则中预定义的静态条件
- 描述"如果满足X条件，则适用Y规则"
- 例如："夜班时间为晚上10点至早上6点"

**Context（上下文）**：
- 员工实际工作时的动态环境信息
- 描述员工当前的具体工作状态
- 例如："张三在2024年1月15日晚上11点工作"

```python
# Condition示例
night_shift_condition = WorkCondition(
    condition_type="time_based",
    name="夜班",
    applicable_times={"start": "22:00", "end": "06:00"},
    multiplier=1.25
)

# Context示例
work_context = {
    "employee_id": "EMP001",
    "work_date": "2024-01-15",
    "start_time": "23:00",
    "end_time": "07:00",
    "location": "Sydney",
    "is_public_holiday": False
}
```

## 规则实体设计

### Rule实体

规则是连接各个实体的核心纽带：

```python
class Rule:
    def __init__(self):
        self.rule_id: str              # 规则唯一标识
        self.award_id: str             # 所属Award
        self.rule_type: str            # 规则类型
        self.priority: int             # 优先级
        self.conditions: List[Dict]    # 触发条件
        self.actions: List[Dict]       # 执行动作
        self.effective_period: Dict    # 有效期
        self.is_active: bool           # 是否激活
```

**规则类型包括：**
- **薪酬计算规则**：基本工资、加班费、津贴计算
- **休假累积规则**：各类休假的累积和使用规则
- **资格判定规则**：员工是否符合特定条件的判定
- **异常处理规则**：特殊情况的处理逻辑

## 实体关系模型

### 核心关系

1. **Employee ↔ Award**：多对一关系
   - 一个员工适用一个Award
   - 一个Award适用于多个员工

2. **Award ↔ Rule**：一对多关系
   - 一个Award包含多个Rule
   - 每个Rule属于一个Award

3. **Employee ↔ Leave**：一对多关系
   - 一个员工有多种类型的休假记录
   - 每个休假记录属于一个员工

4. **Rule ↔ WorkCondition**：多对多关系
   - 一个规则可能涉及多个工作条件
   - 一个工作条件可能被多个规则引用

5. **PayComponent ↔ Rule**：多对多关系
   - 一个薪资组成可能被多个规则使用
   - 一个规则可能产生多个薪资组成

### 数据库设计要点

```sql
-- 核心表结构示例
CREATE TABLE employees (
    employee_id VARCHAR(50) PRIMARY KEY,
    classification VARCHAR(100),
    employment_type VARCHAR(50),
    award_id VARCHAR(50),
    base_rate DECIMAL(10,2),
    start_date DATE,
    FOREIGN KEY (award_id) REFERENCES awards(award_id)
);

CREATE TABLE awards (
    award_id VARCHAR(50) PRIMARY KEY,
    award_name VARCHAR(200),
    industry VARCHAR(100),
    effective_date DATE,
    expiry_date DATE,
    version VARCHAR(20)
);

CREATE TABLE rules (
    rule_id VARCHAR(50) PRIMARY KEY,
    award_id VARCHAR(50),
    rule_type VARCHAR(50),
    priority INTEGER,
    conditions JSON,
    actions JSON,
    is_active BOOLEAN,
    FOREIGN KEY (award_id) REFERENCES awards(award_id)
);
```

## 规则引擎设计

### 规则匹配流程

1. **上下文收集**：收集员工的工作上下文信息
2. **规则筛选**：根据员工的Award筛选适用规则
3. **条件匹配**：将工作上下文与规则条件进行匹配
4. **优先级排序**：对匹配的规则按优先级排序
5. **规则执行**：按顺序执行规则，计算薪酬组成
6. **结果聚合**：将各个薪酬组成聚合为最终薪酬

### 规则冲突处理

```python
class RuleEngine:
    def resolve_conflicts(self, matched_rules: List[Rule]) -> List[Rule]:
        """解决规则冲突的策略"""
        # 1. 按优先级排序
        sorted_rules = sorted(matched_rules, key=lambda r: r.priority)
        
        # 2. 检查互斥规则
        final_rules = []
        for rule in sorted_rules:
            if not self.conflicts_with_existing(rule, final_rules):
                final_rules.append(rule)
        
        return final_rules
```

## 设计原则总结

遵循Linux之父的设计哲学，本信息模型具有以下特点：

1. **简洁性**：每个实体职责单一，避免过度抽象
2. **可扩展性**：通过规则引擎支持新的业务逻辑
3. **数据完整性**：严格的外键约束和数据验证
4. **性能优化**：合理的索引设计和查询优化
5. **可维护性**：清晰的实体关系和文档化的业务逻辑

这个信息模型为Fair Work Commission SaaS系统提供了坚实的数据基础，能够准确处理复杂的薪酬计算需求，同时保持系统的灵活性和可扩展性。

## 数据库表总结

| 序号 | 表名 | 分类 | 用途描述 |
|------|------|------|----------|
| 1 | **awards** | 核心业务表 | 存储Fair Work Commission的各种Award规则，包括行业信息、生效日期、最低工资标准等核心数据 |
| 2 | **classifications** | 核心业务表 | 存储不同Award下的员工分类级别，包括基础时薪、分类名称和描述 |
| 3 | **employees** | 核心业务表 | 存储员工基本信息，包括雇佣类型、所属分类、薪资等级等 |
| 4 | **rules** | 核心业务表 | 存储各种薪资计算规则、休假累积规则、资格要求等业务逻辑 |
| 5 | **work_conditions** | 核心业务表 | 定义各种工作条件（如夜班、周末、节假日等）及其对应的薪酬倍数 |
| 6 | **leave_entitlements** | 核心业务表 | 管理员工的各类休假权利，包括年假、病假、长期服务假等的累积和使用 |
| 7 | **pay_components** | 核心业务表 | 定义薪资的各个组成部分，如基本工资、加班费、津贴、罚款率等 |
| 8 | **rule_condition_mapping** | 关系映射表 | 建立规则与工作条件之间的多对多关系，定义规则的适用条件 |
| 9 | **document_parsing_log** | 文档处理表 | 记录PDF文档的上传、解析状态和结果，支持文档处理流程管理 |
| 10 | **parsing_sessions** | 文档处理表 | 管理PDF解析的会话状态，支持用户预览和确认解析结果 |
| 11 | **enhanced_parsing_sessions** | 文档处理表 | 支持增强版PDF解析功能的会话管理 |
| 12 | **pending_awards** | 待确认数据表 | 存储PDF解析后待用户确认的Award数据 |
| 13 | **pending_classifications** | 待确认数据表 | 存储待确认的员工分类数据 |
| 14 | **pending_rules** | 待确认数据表 | 存储待确认的业务规则数据 |
| 15 | **pending_enhanced_awards** | 待确认数据表 | 增强版解析的待确认Award数据 |
| 16 | **pending_enhanced_classifications** | 待确认数据表 | 增强版解析的待确认分类数据 |
| 17 | **pending_enhanced_pay_components** | 待确认数据表 | 增强版解析的待确认薪资组成数据 |
| 18 | **pending_enhanced_leave_entitlements** | 待确认数据表 | 增强版解析的待确认休假权利数据 |
| 19 | **work_condition_definitions** | 配置定义表 | 定义各种工作条件的标准化描述和参数 |
| 20 | **audit_log** | 系统管理表 | 记录所有数据变更操作，提供完整的审计追踪功能 |
| 21 | **parsing_user_actions** | 系统管理表 | 记录用户在解析预览过程中的操作行为 |

### 表分类统计

| 分类 | 表数量 | 说明 |
|------|--------|------|
| 核心业务表 | 7 | 存储主要业务数据和逻辑 |
| 关系映射表 | 1 | 处理实体间的多对多关系 |
| 文档处理表 | 3 | 支持PDF文档解析流程 |
| 待确认数据表 | 6 | 解析预览和确认功能 |
| 配置定义表 | 1 | 系统配置和标准定义 |
| 系统管理表 | 2 | 审计日志和操作追踪 |
| **总计** | **21** | **完整的Award管理系统** |

### 核心业务流程

该数据库设计支持以下主要业务流程：

1. **文档处理流程**：`document_parsing_log` → `parsing_sessions` → `pending_*` 表 → 确认后写入正式表
2. **Award管理流程**：`awards` → `classifications` → `rules` → `pay_components`
3. **员工管理流程**：`employees` → `leave_entitlements` → 薪资计算
4. **审计追踪流程**：所有操作 → `audit_log` → `parsing_user_actions`

整个系统设计遵循了模块化、可扩展的原则，支持从PDF文档自动解析到最终数据确认的完整工作流程。
