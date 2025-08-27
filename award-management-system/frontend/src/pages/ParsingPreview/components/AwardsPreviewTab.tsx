// Awards预览标签页组件
// 展示和管理待确认的Awards项目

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
  InfoCircleOutlined
} from '@ant-design/icons';
import { PendingAward } from '../../../types';
import { INDUSTRIES } from '../../../types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

interface AwardsPreviewTabProps {
  awards: PendingAward[];
  selectedItems: number[];
  onSelectionChange: (selected: number[]) => void;
  onUpdateItem: (id: number, data: Partial<PendingAward>) => void;
  confidenceFilter: number;
  statusFilter: string;
}

export const AwardsPreviewTab: React.FC<AwardsPreviewTabProps> = ({
  awards,
  selectedItems,
  onSelectionChange,
  onUpdateItem,
  confidenceFilter,
  statusFilter
}) => {
  const [editingItem, setEditingItem] = useState<PendingAward | null>(null);
  const [viewingContext, setViewingContext] = useState<PendingAward | null>(null);
  const [form] = Form.useForm();

  // 过滤数据
  const filteredAwards = useMemo(() => {
    return awards.filter(award => {
      const confidenceMatch = award.confidence_score >= confidenceFilter;
      const statusMatch = statusFilter === 'all' || award.status === statusFilter;
      return confidenceMatch && statusMatch;
    });
  }, [awards, confidenceFilter, statusFilter]);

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

  // 处理编辑
  const handleEdit = (award: PendingAward) => {
    setEditingItem(award);
    form.setFieldsValue({
      extracted_code: award.final_code || award.extracted_code,
      extracted_title: award.final_title || award.extracted_title,
      extracted_description: award.final_description || award.extracted_description,
      extracted_industry: award.final_industry || award.extracted_industry
    });
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await onUpdateItem(editingItem.id, {
          final_code: values.extracted_code,
          final_title: values.extracted_title,
          final_description: values.extracted_description,
          final_industry: values.extracted_industry,
          user_edited: true
        });
        setEditingItem(null);
      }
    } catch (error) {
      console.error('保存失败:', error);
    }
  };

  // 快速操作
  const handleQuickAction = async (award: PendingAward, action: 'confirm' | 'reject') => {
    await onUpdateItem(award.id, { status: action === 'confirm' ? 'confirmed' : 'rejected' });
  };

  // 查看上下文
  const handleViewContext = (award: PendingAward) => {
    setViewingContext(award);
  };

  const columns = [
    {
      title: '代码',
      dataIndex: 'extracted_code',
      key: 'code',
      width: 120,
      render: (text: string, record: PendingAward) => (
        <Text strong>{record.final_code || text}</Text>
      )
    },
    {
      title: '标题',
      dataIndex: 'extracted_title',
      key: 'title',
      width: 200,
      render: (text: string, record: PendingAward) => (
        <div>
          <Text>{record.final_title || text}</Text>
          {record.user_edited && (
            <Tag size="small" color="blue" style={{ marginLeft: 8 }}>已编辑</Tag>
          )}
        </div>
      )
    },
    {
      title: '行业',
      dataIndex: 'extracted_industry',
      key: 'industry',
      width: 100,
      render: (text: string, record: PendingAward) => (
        <Text>{record.final_industry || text || '-'}</Text>
      )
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
      sorter: (a: PendingAward, b: PendingAward) => a.confidence_score - b.confidence_score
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
      onFilter: (value: any, record: PendingAward) => record.status === value
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record: PendingAward) => (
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
    getCheckboxProps: (record: PendingAward) => ({
      disabled: record.status === 'confirmed' || record.status === 'rejected'
    })
  };

  return (
    <div>
      <Table
        columns={columns}
        dataSource={filteredAwards}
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
        title="编辑 Award"
        open={!!editingItem}
        onOk={handleSaveEdit}
        onCancel={() => setEditingItem(null)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="extracted_code"
            label="代码"
            rules={[{ required: true, message: '请输入代码' }]}
          >
            <Input placeholder="请输入Award代码" />
          </Form.Item>
          
          <Form.Item
            name="extracted_title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="请输入Award标题" />
          </Form.Item>
          
          <Form.Item name="extracted_description" label="描述">
            <TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          
          <Form.Item name="extracted_industry" label="行业">
            <Select placeholder="请选择行业" allowClear>
              {INDUSTRIES.map(industry => (
                <Select.Option key={industry.value} value={industry.value}>
                  {industry.label}
                </Select.Option>
              ))}
            </Select>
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
              <Text strong>代码:</Text> {viewingContext.extracted_code}<br/>
              <Text strong>标题:</Text> {viewingContext.extracted_title}<br/>
              {viewingContext.extracted_industry && (
                <><Text strong>行业:</Text> {viewingContext.extracted_industry}<br/></>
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

export default AwardsPreviewTab;