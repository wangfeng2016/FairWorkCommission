// Classifications预览标签页组件
// 展示和管理待确认的Classifications项目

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
  DollarOutlined
} from '@ant-design/icons';
import { PendingClassification } from '../../../types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

interface ClassificationsPreviewTabProps {
  classifications: PendingClassification[];
  selectedItems: number[];
  onSelectionChange: (selected: number[]) => void;
  onUpdateItem: (id: number, data: Partial<PendingClassification>) => void;
  confidenceFilter: number;
  statusFilter: string;
}

export const ClassificationsPreviewTab: React.FC<ClassificationsPreviewTabProps> = ({
  classifications,
  selectedItems,
  onSelectionChange,
  onUpdateItem,
  confidenceFilter,
  statusFilter
}) => {
  const [editingItem, setEditingItem] = useState<PendingClassification | null>(null);
  const [viewingContext, setViewingContext] = useState<PendingClassification | null>(null);
  const [form] = Form.useForm();

  // 过滤数据
  const filteredClassifications = useMemo(() => {
    return classifications.filter(classification => {
      const confidenceMatch = classification.confidence_score >= confidenceFilter;
      const statusMatch = statusFilter === 'all' || classification.status === statusFilter;
      return confidenceMatch && statusMatch;
    });
  }, [classifications, confidenceFilter, statusFilter]);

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

  // 获取置信度颜色
  const getConfidenceColor = (score: number) => {
    if (score >= 80) return '#52c41a';
    if (score >= 60) return '#faad14';
    return '#ff4d4f';
  };

  // 格式化工资
  const formatWage = (wage?: number) => {
    if (!wage) return '-';
    return `$${wage.toFixed(2)}`;
  };

  // 处理编辑
  const handleEdit = (classification: PendingClassification) => {
    setEditingItem(classification);
    form.setFieldsValue({
      extracted_level: classification.final_level || classification.extracted_level,
      extracted_title: classification.final_title || classification.extracted_title,
      extracted_wage: classification.final_wage || classification.extracted_wage,
      extracted_description: classification.final_description || classification.extracted_description
    });
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await onUpdateItem(editingItem.id, {
          final_level: values.extracted_level,
          final_title: values.extracted_title,
          final_wage: values.extracted_wage,
          final_description: values.extracted_description,
          user_edited: true
        });
        setEditingItem(null);
      }
    } catch (error) {
      console.error('保存失败:', error);
    }
  };

  // 快速操作
  const handleQuickAction = async (classification: PendingClassification, action: 'confirm' | 'reject') => {
    await onUpdateItem(classification.id, { status: action === 'confirm' ? 'confirmed' : 'rejected' });
  };

  // 查看上下文
  const handleViewContext = (classification: PendingClassification) => {
    setViewingContext(classification);
  };

  const columns = [
    {
      title: '级别',
      dataIndex: 'extracted_level',
      key: 'level',
      width: 100,
      render: (text: string, record: PendingClassification) => (
        <Text strong>{record.final_level || text}</Text>
      )
    },
    {
      title: '标题',
      dataIndex: 'extracted_title',
      key: 'title',
      width: 200,
      render: (text: string, record: PendingClassification) => (
        <div>
          <Text>{record.final_title || text}</Text>
          {record.user_edited && (
            <Tag size="small" color="blue" style={{ marginLeft: 8 }}>已编辑</Tag>
          )}
        </div>
      )
    },
    {
      title: '最低工资',
      dataIndex: 'extracted_wage',
      key: 'wage',
      width: 120,
      render: (wage: number, record: PendingClassification) => (
        <Text>
          <DollarOutlined style={{ color: '#52c41a', marginRight: 4 }} />
          {formatWage(record.final_wage || wage)}
        </Text>
      ),
      sorter: (a: PendingClassification, b: PendingClassification) => {
        const wageA = a.final_wage || a.extracted_wage || 0;
        const wageB = b.final_wage || b.extracted_wage || 0;
        return wageA - wageB;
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
      sorter: (a: PendingClassification, b: PendingClassification) => a.confidence_score - b.confidence_score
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
      onFilter: (value: any, record: PendingClassification) => record.status === value
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record: PendingClassification) => (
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
    getCheckboxProps: (record: PendingClassification) => ({
      disabled: record.status === 'confirmed' || record.status === 'rejected'
    })
  };

  return (
    <div>
      <Table
        columns={columns}
        dataSource={filteredClassifications}
        rowKey="id"
        rowSelection={rowSelection}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`
        }}
        scroll={{ x: 1000 }}
      />

      {/* 编辑模态框 */}
      <Modal
        title="编辑 Classification"
        open={!!editingItem}
        onOk={handleSaveEdit}
        onCancel={() => setEditingItem(null)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="extracted_level"
                label="级别"
                rules={[{ required: true, message: '请输入级别' }]}
              >
                <Input placeholder="请输入分类级别" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="extracted_wage"
                label="最低工资 ($)"
                rules={[{ type: 'number', min: 0, message: '工资必须大于等于0' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="请输入最低工资"
                  precision={2}
                  min={0}
                  formatter={value => `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={value => value!.replace(/\$\s?|(,*)/g, '')}
                />
              </Form.Item>
            </Col>
          </Row>
          
          <Form.Item
            name="extracted_title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="请输入分类标题" />
          </Form.Item>
          
          <Form.Item name="extracted_description" label="描述">
            <TextArea rows={3} placeholder="请输入描述" />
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
              <Text strong>级别:</Text> {viewingContext.extracted_level}<br/>
              <Text strong>标题:</Text> {viewingContext.extracted_title}<br/>
              {viewingContext.extracted_wage && (
                <><Text strong>最低工资:</Text> {formatWage(viewingContext.extracted_wage)}<br/></>
              )}
              {viewingContext.extracted_description && (
                <><Text strong>描述:</Text> {viewingContext.extracted_description}</>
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

export default ClassificationsPreviewTab;