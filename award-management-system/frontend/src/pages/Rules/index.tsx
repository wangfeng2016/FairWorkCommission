// Rules Page Component
// Rules管理页面，显示业务规则列表并提供CRUD操作

import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Tooltip,
  Modal,
  Form,
  message,
  Popconfirm,
  Row,
  Col,
  DatePicker,
  Typography,
  Divider,
  Badge,
  Switch
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  FilterOutlined,
  ExportOutlined,
  ReloadOutlined,
  FileTextOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '@/store';
import { useRules, useDeleteRule, useUpdateRule } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Rule, RuleQueryParams } from '@/types';
import type { ColumnsType } from 'antd/es/table';
import type { TablePaginationConfig } from 'antd/es/table/interface';

const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

// ============================================================================
// Rules Filter Component
// ============================================================================

interface RulesFilterProps {
  onFilter: (filters: Partial<RuleQueryParams>) => void;
  loading?: boolean;
}

const RulesFilter: React.FC<RulesFilterProps> = ({ onFilter, loading }) => {
  const [form] = Form.useForm();
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const handleFilter = (values: any) => {
    const filters: Partial<RuleQueryParams> = {};
    
    if (values.search) {
      filters.search = values.search;
    }
    if (values.type) {
      filters.type = values.type;
    }
    if (values.status) {
      filters.status = values.status;
    }
    if (values.award_id) {
      filters.award_id = values.award_id;
    }
    if (values.dateRange && values.dateRange.length === 2) {
      filters.created_after = values.dateRange[0].format('YYYY-MM-DD');
      filters.created_before = values.dateRange[1].format('YYYY-MM-DD');
    }
    
    onFilter(filters);
  };
  
  const handleReset = () => {
    form.resetFields();
    onFilter({});
  };
  
  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFilter}
        initialValues={{}}
      >
        <Row gutter={[16, 8]}>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="search" style={{ marginBottom: 8 }}>
              <Search
                placeholder="Search rules..."
                allowClear
                onSearch={() => form.submit()}
                enterButton={<SearchOutlined />}
              />
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="type" style={{ marginBottom: 8 }}>
              <Select
                placeholder="Filter by type"
                allowClear
                onChange={() => form.submit()}
              >
                <Option value="pay_rate">Pay Rate</Option>
                <Option value="overtime">Overtime</Option>
                <Option value="penalty_rate">Penalty Rate</Option>
                <Option value="allowance">Allowance</Option>
                <Option value="leave_entitlement">Leave Entitlement</Option>
                <Option value="classification">Classification</Option>
                <Option value="other">Other</Option>
              </Select>
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="status" style={{ marginBottom: 8 }}>
              <Select
                placeholder="Filter by status"
                allowClear
                onChange={() => form.submit()}
              >
                <Option value="active">Active</Option>
                <Option value="inactive">Inactive</Option>
                <Option value="draft">Draft</Option>
              </Select>
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Space size="small" style={{ marginBottom: 8 }}>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={() => form.submit()}
                loading={loading}
              >
                Search
              </Button>
              <Button
                icon={<ReloadOutlined />}
                onClick={handleReset}
              >
                Reset
              </Button>
              <Button
                type="text"
                icon={<FilterOutlined />}
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                {showAdvanced ? 'Less' : 'More'}
              </Button>
            </Space>
          </Col>
        </Row>
        
        {showAdvanced && (
          <>
            <Divider style={{ margin: '12px 0' }} />
            <Row gutter={[16, 8]}>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="dateRange" label="Created Date Range" style={{ marginBottom: 8 }}>
                  <RangePicker
                    style={{ width: '100%' }}
                    onChange={() => form.submit()}
                  />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}
      </Form>
    </Card>
  );
};

// ============================================================================
// Main Rules Component
// ============================================================================

const Rules: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  const deleteRuleMutation = useDeleteRule();
  const updateRuleMutation = useUpdateRule();
  
  // State for filters and pagination
  const [filters, setFilters] = useState<Partial<RuleQueryParams>>({});
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  
  // Fetch rules data
  const {
    data: rulesData,
    isLoading,
    refetch
  } = useRules({
    ...filters,
    page: pagination.current,
    limit: pagination.pageSize
  });
  
  useEffect(() => {
    setCurrentPage('rules');
    setBreadcrumbs([{ title: 'Rules' }]);
    setPageTitle('Rules Management');
  }, [setCurrentPage, setBreadcrumbs, setPageTitle]);
  
  useEffect(() => {
    if (rulesData?.pagination) {
      setPagination(prev => ({
        ...prev,
        total: rulesData.pagination.total
      }));
    }
  }, [rulesData]);
  
  // Handle filter changes
  const handleFilter = (newFilters: Partial<RuleQueryParams>) => {
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, current: 1 }));
  };
  
  // Handle table pagination
  const handleTableChange = (paginationConfig: TablePaginationConfig) => {
    setPagination(prev => ({
      ...prev,
      current: paginationConfig.current || 1,
      pageSize: paginationConfig.pageSize || 10
    }));
  };
  
  // Handle delete rule
  const handleDelete = async (id: string) => {
    try {
      await deleteRuleMutation.mutateAsync(id);
      message.success('Rule deleted successfully');
      refetch();
    } catch (error) {
      message.error('Failed to delete rule');
    }
  };
  
  // Handle toggle rule status
  const handleToggleStatus = async (rule: Rule) => {
    try {
      const newStatus = rule.status === 'active' ? 'inactive' : 'active';
      await updateRuleMutation.mutateAsync({
        id: rule.id,
        data: { ...rule, status: newStatus }
      });
      message.success(`Rule ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
      refetch();
    } catch (error) {
      message.error('Failed to update rule status');
    }
  };
  
  // Get rule type color
  const getRuleTypeColor = (type: string) => {
    const typeColors = {
      pay_rate: 'blue',
      overtime: 'orange',
      penalty_rate: 'red',
      allowance: 'green',
      leave_entitlement: 'purple',
      classification: 'cyan',
      other: 'default'
    };
    return typeColors[type as keyof typeof typeColors] || 'default';
  };
  
  // Table columns configuration
  const columns: ColumnsType<Rule> = [
    {
      title: 'Rule Name',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      fixed: 'left',
      ellipsis: {
        showTitle: false
      },
      render: (name: string, record: Rule) => (
        <Tooltip title={name}>
          <Button
            type="link"
            onClick={() => navigate(`/rules/${record.id}`)}
            style={{ padding: 0, fontWeight: 'bold', textAlign: 'left' }}
          >
            {name}
          </Button>
        </Tooltip>
      )
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: string) => (
        <Tag color={getRuleTypeColor(type)}>
          {type.replace('_', ' ').toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: {
        showTitle: false
      },
      render: (description: string) => (
        <Tooltip title={description}>
          <Text type="secondary">{description}</Text>
        </Tooltip>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string, record: Rule) => (
        <Space>
          <Badge
            status={status === 'active' ? 'success' : status === 'inactive' ? 'default' : 'warning'}
            text={status.charAt(0).toUpperCase() + status.slice(1)}
          />
          <Switch
            size="small"
            checked={status === 'active'}
            onChange={() => handleToggleStatus(record)}
            loading={updateRuleMutation.isPending}
            checkedChildren={<PlayCircleOutlined />}
            unCheckedChildren={<PauseCircleOutlined />}
          />
        </Space>
      )
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (priority: number) => (
        <Tag color={priority >= 8 ? 'red' : priority >= 5 ? 'orange' : 'green'}>
          {priority}
        </Tag>
      )
    },
    {
      title: 'Effective Date',
      dataIndex: 'effective_date',
      key: 'effective_date',
      width: 120,
      render: (date: string) => date ? new Date(date).toLocaleDateString() : '-'
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (date: string) => new Date(date).toLocaleDateString()
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, record: Rule) => (
        <Space size="small">
          <Tooltip title="View Details">
            <Button
              type="text"
              icon={<EyeOutlined />}
              size="small"
              onClick={() => navigate(`/rules/${record.id}`)}
            />
          </Tooltip>
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              size="small"
              onClick={() => navigate(`/rules/${record.id}/edit`)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete Rule"
            description="Are you sure you want to delete this rule?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Tooltip title="Delete">
              <Button
                type="text"
                icon={<DeleteOutlined />}
                size="small"
                danger
                loading={deleteRuleMutation.isPending}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    }
  ];
  
  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: 24 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space align="center">
              <FileTextOutlined style={{ fontSize: '24px', color: '#52c41a' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  Rules Management
                </Title>
                <Text type="secondary">
                  Manage business rules and their configurations
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button
                icon={<ExportOutlined />}
                onClick={() => message.info('Export functionality coming soon')}
              >
                Export
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => navigate('/rules/new')}
              >
                Create Rule
              </Button>
            </Space>
          </Col>
        </Row>
      </div>
      
      {/* Filters */}
      <RulesFilter onFilter={handleFilter} loading={isLoading} />
      
      {/* Rules Table */}
      <Card>
        <Table<Rule>
          columns={columns}
          dataSource={rulesData?.data || []}
          loading={isLoading}
          rowKey="id"
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} rules`,
            pageSizeOptions: ['10', '20', '50', '100']
          }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Rules;