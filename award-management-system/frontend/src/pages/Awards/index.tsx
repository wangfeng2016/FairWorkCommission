// Awards Page Component
// Awards管理页面，显示Awards列表并提供CRUD操作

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
  Badge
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
  TrophyOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '@/store';
import { useAwards, useDeleteAward } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Award, AwardQueryParams } from '@/types';
import type { ColumnsType } from 'antd/es/table';
import type { TablePaginationConfig } from 'antd/es/table/interface';

const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

// ============================================================================
// Awards Filter Component
// ============================================================================

interface AwardsFilterProps {
  onFilter: (filters: Partial<AwardQueryParams>) => void;
  loading?: boolean;
}

const AwardsFilter: React.FC<AwardsFilterProps> = ({ onFilter, loading }) => {
  const [form] = Form.useForm();
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const handleFilter = (values: any) => {
    const filters: Partial<AwardQueryParams> = {};
    
    if (values.search) {
      filters.search = values.search;
    }
    if (values.status) {
      filters.status = values.status;
    }
    if (values.industry) {
      filters.industry = values.industry;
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
                placeholder="Search awards..."
                allowClear
                onSearch={() => form.submit()}
                enterButton={<SearchOutlined />}
              />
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
                <Option value="draft">Draft</Option>
                <Option value="archived">Archived</Option>
              </Select>
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="industry" style={{ marginBottom: 8 }}>
              <Select
                placeholder="Filter by industry"
                allowClear
                onChange={() => form.submit()}
              >
                <Option value="retail">Retail</Option>
                <Option value="hospitality">Hospitality</Option>
                <Option value="healthcare">Healthcare</Option>
                <Option value="manufacturing">Manufacturing</Option>
                <Option value="construction">Construction</Option>
                <Option value="education">Education</Option>
                <Option value="transport">Transport</Option>
                <Option value="other">Other</Option>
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
// Main Awards Component
// ============================================================================

const Awards: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  const deleteAwardMutation = useDeleteAward();
  
  // State for filters and pagination
  const [filters, setFilters] = useState<Partial<AwardQueryParams>>({});
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  
  // Fetch awards data
  const {
    data: awardsData,
    isLoading,
    refetch
  } = useAwards({
    ...filters,
    page: pagination.current,
    limit: pagination.pageSize
  });
  
  useEffect(() => {
    setCurrentPage('awards');
    setBreadcrumbs([{ title: 'Awards' }]);
    setPageTitle('Awards Management');
  }, [setCurrentPage, setBreadcrumbs, setPageTitle]);
  
  useEffect(() => {
    if (awardsData?.pagination) {
      setPagination(prev => ({
        ...prev,
        total: awardsData.pagination.total
      }));
    }
  }, [awardsData]);
  
  // Handle filter changes
  const handleFilter = (newFilters: Partial<AwardQueryParams>) => {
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
  
  // Handle delete award
  const handleDelete = async (id: string) => {
    try {
      await deleteAwardMutation.mutateAsync(id);
      message.success('Award deleted successfully');
      refetch();
    } catch (error) {
      message.error('Failed to delete award');
    }
  };
  
  // Table columns configuration
  const columns: ColumnsType<Award> = [
    {
      title: 'Award Code',
      dataIndex: 'code',
      key: 'code',
      width: 120,
      fixed: 'left',
      render: (code: string, record: Award) => (
        <Button
          type="link"
          onClick={() => navigate(`/awards/${record.id}`)}
          style={{ padding: 0, fontWeight: 'bold' }}
        >
          {code}
        </Button>
      )
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: {
        showTitle: false
      },
      render: (title: string) => (
        <Tooltip title={title}>
          <Text strong>{title}</Text>
        </Tooltip>
      )
    },
    {
      title: 'Industry',
      dataIndex: 'industry',
      key: 'industry',
      width: 120,
      render: (industry: string) => (
        <Tag color="blue">{industry}</Tag>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const statusConfig = {
          active: { color: 'success', text: 'Active' },
          draft: { color: 'warning', text: 'Draft' },
          archived: { color: 'default', text: 'Archived' }
        };
        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
        return <Badge status={config.color as any} text={config.text} />;
      }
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
      render: (_, record: Award) => (
        <Space size="small">
          <Tooltip title="View Details">
            <Button
              type="text"
              icon={<EyeOutlined />}
              size="small"
              onClick={() => navigate(`/awards/${record.id}`)}
            />
          </Tooltip>
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              size="small"
              onClick={() => navigate(`/awards/${record.id}/edit`)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete Award"
            description="Are you sure you want to delete this award?"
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
                loading={deleteAwardMutation.isPending}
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
              <TrophyOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  Awards Management
                </Title>
                <Text type="secondary">
                  Manage and monitor all awards in the system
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
                onClick={() => navigate('/awards/new')}
              >
                Create Award
              </Button>
            </Space>
          </Col>
        </Row>
      </div>
      
      {/* Filters */}
      <AwardsFilter onFilter={handleFilter} loading={isLoading} />
      
      {/* Awards Table */}
      <Card>
        <Table<Award>
          columns={columns}
          dataSource={awardsData?.data || []}
          loading={isLoading}
          rowKey="id"
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} awards`,
            pageSizeOptions: ['10', '20', '50', '100']
          }}
          onChange={handleTableChange}
          scroll={{ x: 1000 }}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Awards;