// Employees Page Component
// Employees管理页面，显示员工列表并提供CRUD操作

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
  Avatar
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
  TeamOutlined,
  UserOutlined,
  MailOutlined,
  PhoneOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '@/store';
import { useEmployees, useDeleteEmployee } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Employee, EmployeeQueryParams } from '@/types';
import type { ColumnsType } from 'antd/es/table';
import type { TablePaginationConfig } from 'antd/es/table/interface';

const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

// ============================================================================
// Employees Filter Component
// ============================================================================

interface EmployeesFilterProps {
  onFilter: (filters: Partial<EmployeeQueryParams>) => void;
  loading?: boolean;
}

const EmployeesFilter: React.FC<EmployeesFilterProps> = ({ onFilter, loading }) => {
  const [form] = Form.useForm();
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const handleFilter = (values: any) => {
    const filters: Partial<EmployeeQueryParams> = {};
    
    if (values.search) {
      filters.search = values.search;
    }
    if (values.status) {
      filters.status = values.status;
    }
    if (values.department) {
      filters.department = values.department;
    }
    if (values.employment_type) {
      filters.employment_type = values.employment_type;
    }
    if (values.dateRange && values.dateRange.length === 2) {
      filters.hired_after = values.dateRange[0].format('YYYY-MM-DD');
      filters.hired_before = values.dateRange[1].format('YYYY-MM-DD');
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
                placeholder="Search employees..."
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
                <Option value="inactive">Inactive</Option>
                <Option value="terminated">Terminated</Option>
              </Select>
            </Form.Item>
          </Col>
          
          <Col xs={24} sm={12} md={8} lg={6}>
            <Form.Item name="employment_type" style={{ marginBottom: 8 }}>
              <Select
                placeholder="Filter by employment type"
                allowClear
                onChange={() => form.submit()}
              >
                <Option value="full_time">Full Time</Option>
                <Option value="part_time">Part Time</Option>
                <Option value="casual">Casual</Option>
                <Option value="contract">Contract</Option>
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
                <Form.Item name="department" label="Department" style={{ marginBottom: 8 }}>
                  <Select
                    placeholder="Filter by department"
                    allowClear
                    onChange={() => form.submit()}
                  >
                    <Option value="hr">Human Resources</Option>
                    <Option value="finance">Finance</Option>
                    <Option value="operations">Operations</Option>
                    <Option value="sales">Sales</Option>
                    <Option value="marketing">Marketing</Option>
                    <Option value="it">Information Technology</Option>
                    <Option value="legal">Legal</Option>
                    <Option value="other">Other</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="dateRange" label="Hire Date Range" style={{ marginBottom: 8 }}>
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
// Main Employees Component
// ============================================================================

const Employees: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  const deleteEmployeeMutation = useDeleteEmployee();
  
  // State for filters and pagination
  const [filters, setFilters] = useState<Partial<EmployeeQueryParams>>({});
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  
  // Fetch employees data
  const {
    data: employeesData,
    isLoading,
    refetch
  } = useEmployees({
    ...filters,
    page: pagination.current,
    limit: pagination.pageSize
  });
  
  useEffect(() => {
    setCurrentPage('employees');
    setBreadcrumbs([{ title: 'Employees' }]);
    setPageTitle('Employees Management');
  }, [setCurrentPage, setBreadcrumbs, setPageTitle]);
  
  useEffect(() => {
    if (employeesData?.pagination) {
      setPagination(prev => ({
        ...prev,
        total: employeesData.pagination.total
      }));
    }
  }, [employeesData]);
  
  // Handle filter changes
  const handleFilter = (newFilters: Partial<EmployeeQueryParams>) => {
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
  
  // Handle delete employee
  const handleDelete = async (id: string) => {
    try {
      await deleteEmployeeMutation.mutateAsync(id);
      message.success('Employee deleted successfully');
      refetch();
    } catch (error) {
      message.error('Failed to delete employee');
    }
  };
  
  // Get employment type color
  const getEmploymentTypeColor = (type: string) => {
    const typeColors = {
      full_time: 'blue',
      part_time: 'green',
      casual: 'orange',
      contract: 'purple'
    };
    return typeColors[type as keyof typeof typeColors] || 'default';
  };
  
  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'warning';
      case 'terminated':
        return 'error';
      default:
        return 'default';
    }
  };
  
  // Table columns configuration
  const columns: ColumnsType<Employee> = [
    {
      title: 'Employee',
      key: 'employee',
      width: 200,
      fixed: 'left',
      render: (_, record: Employee) => (
        <Space>
          <Avatar
            size="small"
            icon={<UserOutlined />}
            style={{ backgroundColor: '#1890ff' }}
          >
            {record.first_name?.[0]}{record.last_name?.[0]}
          </Avatar>
          <div>
            <Button
              type="link"
              onClick={() => navigate(`/employees/${record.id}`)}
              style={{ padding: 0, fontWeight: 'bold', height: 'auto' }}
            >
              {record.first_name} {record.last_name}
            </Button>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>
              ID: {record.employee_id}
            </Text>
          </div>
        </Space>
      )
    },
    {
      title: 'Contact',
      key: 'contact',
      width: 200,
      render: (_, record: Employee) => (
        <Space direction="vertical" size={0}>
          {record.email && (
            <Space size="small">
              <MailOutlined style={{ color: '#1890ff' }} />
              <Text style={{ fontSize: '12px' }}>{record.email}</Text>
            </Space>
          )}
          {record.phone && (
            <Space size="small">
              <PhoneOutlined style={{ color: '#52c41a' }} />
              <Text style={{ fontSize: '12px' }}>{record.phone}</Text>
            </Space>
          )}
        </Space>
      )
    },
    {
      title: 'Position',
      dataIndex: 'position',
      key: 'position',
      width: 150,
      ellipsis: {
        showTitle: false
      },
      render: (position: string) => (
        <Tooltip title={position}>
          <Text>{position}</Text>
        </Tooltip>
      )
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      width: 120,
      render: (department: string) => (
        <Tag color="cyan">{department?.toUpperCase()}</Tag>
      )
    },
    {
      title: 'Employment Type',
      dataIndex: 'employment_type',
      key: 'employment_type',
      width: 130,
      render: (type: string) => (
        <Tag color={getEmploymentTypeColor(type)}>
          {type?.replace('_', ' ').toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Badge
          status={getStatusColor(status) as any}
          text={status?.charAt(0).toUpperCase() + status?.slice(1)}
        />
      )
    },
    {
      title: 'Hire Date',
      dataIndex: 'hire_date',
      key: 'hire_date',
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
      render: (_, record: Employee) => (
        <Space size="small">
          <Tooltip title="View Details">
            <Button
              type="text"
              icon={<EyeOutlined />}
              size="small"
              onClick={() => navigate(`/employees/${record.id}`)}
            />
          </Tooltip>
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              size="small"
              onClick={() => navigate(`/employees/${record.id}/edit`)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete Employee"
            description="Are you sure you want to delete this employee?"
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
                loading={deleteEmployeeMutation.isPending}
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
              <TeamOutlined style={{ fontSize: '24px', color: '#722ed1' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  Employees Management
                </Title>
                <Text type="secondary">
                  Manage employee information and records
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
                onClick={() => navigate('/employees/new')}
              >
                Add Employee
              </Button>
            </Space>
          </Col>
        </Row>
      </div>
      
      {/* Filters */}
      <EmployeesFilter onFilter={handleFilter} loading={isLoading} />
      
      {/* Employees Table */}
      <Card>
        <Table<Employee>
          columns={columns}
          dataSource={employeesData?.data || []}
          loading={isLoading}
          rowKey="id"
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} employees`,
            pageSizeOptions: ['10', '20', '50', '100']
          }}
          onChange={handleTableChange}
          scroll={{ x: 1300 }}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Employees;