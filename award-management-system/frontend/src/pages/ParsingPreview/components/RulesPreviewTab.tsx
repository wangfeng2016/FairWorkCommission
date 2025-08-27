// Rules预览标签页组件
// 展示和管理待确认的Rules项目

import React, { useState, useMemo } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Progress,
  Tooltip,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Card,
  Typography,
  Divider,
  Row,
  Col
} from 'antd';
import {
  EditOutlined,
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  PercentageOutlined
} from '@ant-design/icons';
import { PendingRule } from '../../../types';
import { RULE_CATEGORIES, RATE_TYPES } from '../../../types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

interface RulesPreviewTabProps {
  rules: PendingRule[];
  selectedItems: number[];
  onSelectionChange: (selected: number[]) => void;
  onUpdateItem: (id: number, data: Partial<PendingRule>) => void;
  confidenceFilter: number;
  statusFilter: string;
}

export const RulesPreviewTab: React.FC<RulesPreviewTabProps> = ({
  rules,
  selectedItems,
  onSelectionChange,
  onUpdateItem,
  confidenceFilter,
  statusFilter
}) => {
  const [editingItem, setEditingItem] = useState<PendingRule | null>(null);
  const [viewingContext, setViewingContext] = useState<PendingRule | null>(null);
  const [form] = Form.useForm();

  // 过滤数据
  const filteredRules = useMemo(() => {
    return rules.filter(rule => {
      const confidenceMatch = rule.confidence_score >= confidenceFilter;
      const statusMatch = statusFilter === 'all' || rule.status === statusFilter;
      return confidenceMatch && statusMatch;
    });
  }, [rules, confidenceFilter, statusFilter]);

  // 获取状态标签
  const getStatusTag = (status: string) => {
    const statusConfig = {
      pending: { color: 'orange', text: '待确认' },
      confirmed: { color: 'green', text: '已确认' },
      rejected: { color: 'red', text: '已拒绝' },
      merged: { color: 'blue', text: '已合并' }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  // 获取分类标签颜色
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      overtime: 'red',
      penalty_rate: 'orange',
      allowance: 'green',
      loading: 'blue',
      shift_differential: 'purple'
    };
    return colors[category] || 'default';
  };

  // 获取置信度颜色
  const getConfidenceColor = (score: number) => {
    if (score >= 80) return '#52c41a';
    if (score >= 60) return '#faad14';
    return '#ff4d4f';
  };

  // 格式化费率
  const formatRate = (rate?: number, rateType?: string) => {
    if (!rate) return '-';
    
    switch (rateType) {
      case 'percentage':
        return `${rate}%`;
      case 'hourly':
      case 'daily':
      case 'weekly':
      case 'fixed':
        return `$${rate.toFixed(2)}`;
      default:
        return rate.toString();
    }
  };

  // 处理编辑
  const handleEdit = (rule: PendingRule) => {
    setEditingItem(rule);
    form.setFieldsValue({
      extracted_category: rule.final_category || rule.extracted_category,
      extracted_subcategory: rule.final_subcategory || rule.extracted_subcategory,
      extracted_title: rule.final_title || rule.extracted_title,
      extracted_description: rule.final_description || rule.extracted_description,
      extracted_rate: rule.final_rate || rule.extracted_rate,
      extracted_rate_type: rule.final_rate_type || rule.extracted_rate_type,
      extracted_conditions: rule.final_conditions || rule.extracted_conditions
    });
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await onUpdateItem(editingItem.id, {
          final_category: values.extracted_category,
          final_subcategory: values.extracted_subcategory,
          final_title: values.extracted_title,
          final_description: values.extracted_description,
          final_rate: values.extracted_rate,
          final_rate_type: values.extracted_rate_type,
          final_conditions: values.extracted_conditions,
          user_edited: true
        });
        setEditingItem(null);
      }
    } catch (error) {
      console.error('保存失败:', error);
    }
  };

  // 快速操作
  const handleQuickAction = async (rule: PendingRule, action: 'confirm' | 'reject') => {
    await onUpdateItem(rule.id, { status: action === 'confirm' ? 'confirmed' : 'rejected' });
  };

  // 查看上下文
  const handleViewContext = (rule: PendingRule) => {
    setViewingContext(rule);
  };

  const columns = [
    {
      title: '分类',
      dataIndex: 'extracted_category',
      key: 'category',
      width: 120,
      render: (category: string, record: PendingRule) => (
        <Tag color={getCategoryColor(record.final_category || category)}>
          {record.final_category || category}
        </Tag>
      ),
      filters: RULE_CATEGORIES.map(cat => ({ text: cat.label, value: cat.value })),
      onFilter: (value: any, record: PendingRule) => {
        const category = record.final_category || record.extracted_category;
        return category === value;
      }
    },
    {
      title: '标题',
      dataIndex: 'extracted_title',
      key: 'title',
      width: 200,
      render: (text: string, record: PendingRule) => (
        <div>
          <Text>{record.final_title || text}</Text>
          {record.user_edited && (
            <Tag size="small" color="blue" style={{ marginLeft: 8 }}>已编辑</Tag>
          )}
          {record.final_subcategory || record.extracted_subcategory && (
            <div>
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {record.final_subcategory || record.extracted_subcategory}
              </Text>
            </div>
          )}
        </div>
      )
    },
    {
      title: '费率',
      key: 'rate',
      width: 120,
      render: (_, record: PendingRule) => {
        const rate = record.final_rate || record.extracted_rate;
        const rateType = record.final_rate_type || record.extracted_rate_type;
        return (
          <Text>
            <PercentageOutlined style={{ color: '#1890ff', marginRight: 4 }} />
            {formatRate(rate, rateType)}
          </Text>
        );
      },
      sorter: (a: PendingRule, b: PendingRule) => {
        const rateA = a.final_rate || a.extracted_rate || 0;
        const rateB = b.final_rate || b.extracted_rate || 0;
        return rateA - rateB;
      }
    },
    {
      title: '费率类型',
      key: 'rate_type',
      width: 100,
      render: (_, record: PendingRule) => {
        const rateType = record.final_rate_type || record.extracted_rate_type;
        if (!rateType) return '-';
        
        const typeConfig: Record<string, { color: string; text: string }> = {
          hourly: { color: 'blue', text: '小时' },
          daily: { color: 'green', text: '日' },
          weekly: { color: 'orange', text: '周' },
          percentage: { color: 'purple', text: '百分比' },
          fixed: { color: 'cyan', text: '固定' }
        };
        
        const config = typeConfig[rateType] || { color: 'default', text: rateType };
        return <Tag color={config.color}>{config.text}</Tag>;
      }
    },
    {
      title: '置信度',
      dataIndex: 'confidence_score',
      key: 'confidence',
      width: 120,
      render: (score: number) => (
        <Progress
          percent={score}
          size="small"
          strokeColor={getConfidenceColor(score)}
          format={(percent) => `${percent}%`}
        />
      ),
      sorter: (a: PendingRule, b: PendingRule) => a.confidence_score - b.confidence_score
    },
    {
      title: '页码',
      dataIndex: 'source_location',
      key: 'source_location',
      width: 80,
      render: (location: { pageNumber: number }) => <Text type="secondary">第{location?.pageNumber || 1}页</Text>
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => getStatusTag(status),
      filters: [
        { text: '待确认', value: 'pending' },
        { text: '已确认', value: 'confirmed' },
        { text: '已拒绝', value: 'rejected' },
        { text: '已合并', value: 'merged' }
      ],
      onFilter: (value: any, record: PendingRule) => record.status === value
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record: PendingRule) => (
        <Space size="small">
          <Tooltip title="查看上下文">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleViewContext(record)}
            />
          </Tooltip>
          <Tooltip title="编辑">
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
          </Tooltip>
          {record.status === 'pending' && (
            <>
              <Tooltip title="确认">
                <Button
                  size="small"
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={() => handleQuickAction(record, 'confirm')}
                />
              </Tooltip>
              <Tooltip title="拒绝">
                <Button
                  size="small"
                  danger
                  icon={<CloseOutlined />}
                  onClick={() => handleQuickAction(record, 'reject')}
                />
              </Tooltip>
            </>
          )}
        </Space>
      )
    }
  ];

  const rowSelection = {
    selectedRowKeys: selectedItems,
    onChange: onSelectionChange,
    getCheckboxProps: (record: PendingRule) => ({
      disabled: record.status === 'confirmed' || record.status === 'rejected'
    })
  };

  return (
    <div>
      <Table
        columns={columns}
        dataSource={filteredRules}
        rowKey="id"
        rowSelection={rowSelection}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`
        }}
        scroll={{ x: 1200 }}
      />

      {/* 编辑模态框 */}
      <Modal
        title="编辑 Rule"
        open={!!editingItem}
        onOk={handleSaveEdit}
        onCancel={() => setEditingItem(null)}
        width={800}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="extracted_category"
                label="分类"
                rules={[{ required: true, message: '请选择分类' }]}
              >
                <Select placeholder="请选择规则分类">
                  {RULE_CATEGORIES.map(category => (
                    <Select.Option key={category.value} value={category.value}>
                      {category.label}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="extracted_subcategory" label="子分类">
                <Input placeholder="请输入子分类（可选）" />
              </Form.Item>
            </Col>
          </Row>
          
          <Form.Item
            name="extracted_title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="请输入规则标题" />
          </Form.Item>
          
          <Form.Item
            name="extracted_description"
            label="描述"
            rules={[{ required: true, message: '请输入描述' }]}
          >
            <TextArea rows={3} placeholder="请输入规则描述" />
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="extracted_rate"
                label="费率"
                rules={[{ type: 'number', min: 0, message: '费率必须大于等于0' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="请输入费率"
                  precision={2}
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="extracted_rate_type" label="费率类型">
                <Select placeholder="请选择费率类型" allowClear>
                  {RATE_TYPES.map(type => (
                    <Select.Option key={type.value} value={type.value}>
                      {type.label}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          
          <Form.Item name="extracted_conditions" label="适用条件">
            <TextArea rows={2} placeholder="请输入适用条件（可选）" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 上下文查看模态框 */}
      <Modal
        title="原文上下文"
        open={!!viewingContext}
        onCancel={() => setViewingContext(null)}
        footer={[
          <Button key="close" onClick={() => setViewingContext(null)}>
            关闭
          </Button>
        ]}
        width={800}
      >
        {viewingContext && (
          <div>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Row gutter={16}>
                <Col span={12}>
                  <Text strong>页码:</Text> 第{viewingContext.source_location?.pageNumber || 1}页
                </Col>
                <Col span={12}>
                  <Text strong>置信度:</Text> {viewingContext.confidence_score}%
                </Col>
              </Row>
            </Card>
            
            <Divider orientation="left">提取内容</Divider>
            <Card size="small" style={{ backgroundColor: '#f6ffed', marginBottom: 16 }}>
              <Text strong>分类:</Text> {viewingContext.extracted_category}<br/>
              {viewingContext.extracted_subcategory && (
                <><Text strong>子分类:</Text> {viewingContext.extracted_subcategory}<br/></>
              )}
              <Text strong>标题:</Text> {viewingContext.extracted_title}<br/>
              <Text strong>描述:</Text> {viewingContext.extracted_description}<br/>
              {viewingContext.extracted_rate && (
                <><Text strong>费率:</Text> {formatRate(viewingContext.extracted_rate, viewingContext.extracted_rate_type)}<br/></>
              )}
              {viewingContext.extracted_conditions && (
                <><Text strong>条件:</Text> {viewingContext.extracted_conditions}</>
              )}
            </Card>
            
            <Divider orientation="left">原文上下文</Divider>
            <div style={{ backgroundColor: '#fafafa', padding: 16, borderRadius: 6 }}>
              <Paragraph>
                <Text type="secondary">{viewingContext.source_context}</Text>
              </Paragraph>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default RulesPreviewTab;