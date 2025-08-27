// Dashboard Page Component
// 系统仪表板页面，显示系统概览和统计信息

import React, { useEffect } from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  Typography,
  Space,
  Button,
  Table,
  Tag,
  Progress,
  List,
  Avatar,
  Divider
} from 'antd';
import {
  TrophyOutlined,
  FileTextOutlined,
  TeamOutlined,
  FileAddOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  EyeOutlined,
  PlusOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '@/store';
import { useSystemStats, useAwards, useRules, useEmployees, useDocuments } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Award, Rule, Employee, DocumentParsingLog } from '@/types';

const { Title, Text } = Typography;

// ============================================================================
// Statistics Cards Component
// ============================================================================

const StatisticsCards: React.FC = () => {
  const navigate = useNavigate();
  const { data: systemStats, isLoading } = useSystemStats();
  
  if (isLoading) {
    return <LoadingSpinner size="default" tip="Loading statistics..." overlay={false} />;
  }
  
  const stats = systemStats?.data || {};
  
  const statisticsData = [
    {
      title: 'Total Awards',
      value: stats.awards?.total || 0,
      icon: <TrophyOutlined style={{ color: '#1890ff' }} />,
      color: '#1890ff',
      path: '/awards',
      trend: stats.awards?.trend || 0
    },
    {
      title: 'Active Rules',
      value: stats.rules?.active || 0,
      icon: <FileTextOutlined style={{ color: '#52c41a' }} />,
      color: '#52c41a',
      path: '/rules',
      trend: stats.rules?.trend || 0
    },
    {
      title: 'Employees',
      value: stats.employees?.total || 0,
      icon: <TeamOutlined style={{ color: '#722ed1' }} />,
      color: '#722ed1',
      path: '/employees',
      trend: stats.employees?.trend || 0
    },
    {
      title: 'Documents Processed',
      value: stats.documents?.processed || 0,
      icon: <FileAddOutlined style={{ color: '#fa8c16' }} />,
      color: '#fa8c16',
      path: '/documents',
      trend: stats.documents?.trend || 0
    }
  ];
  
  return (
    <Row gutter={[16, 16]}>
      {statisticsData.map((stat, index) => (
        <Col xs={24} sm={12} lg={6} key={index}>
          <Card
            hoverable
            onClick={() => navigate(stat.path)}
            style={{ cursor: 'pointer' }}
            bodyStyle={{ padding: '20px' }}
          >
            <Statistic
              title={stat.title}
              value={stat.value}
              prefix={stat.icon}
              suffix={
                stat.trend !== 0 && (
                  <span style={{ fontSize: '14px', marginLeft: '8px' }}>
                    {stat.trend > 0 ? (
                      <ArrowUpOutlined style={{ color: '#52c41a' }} />
                    ) : (
                      <ArrowDownOutlined style={{ color: '#ff4d4f' }} />
                    )}
                    {Math.abs(stat.trend)}%
                  </span>
                )
              }
              valueStyle={{ color: stat.color }}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
};

// ============================================================================
// Recent Awards Component
// ============================================================================

const RecentAwards: React.FC = () => {
  const navigate = useNavigate();
  const { data: awardsData, isLoading } = useAwards({ limit: 5, sort: 'created_at', order: 'desc' });
  
  const columns = [
    {
      title: 'Award Code',
      dataIndex: 'code',
      key: 'code',
      render: (code: string, record: Award) => (
        <Button
          type="link"
          onClick={() => navigate(`/awards/${record.id}`)}
          style={{ padding: 0 }}
        >
          {code}
        </Button>
      )
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: 'Industry',
      dataIndex: 'industry',
      key: 'industry',
      render: (industry: string) => <Tag color="blue">{industry}</Tag>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'green' : status === 'draft' ? 'orange' : 'red'}>
          {status.toUpperCase()}
        </Tag>
      )
    }
  ];
  
  return (
    <Card
      title="Recent Awards"
      extra={
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => navigate('/awards')}
        >
          View All
        </Button>
      }
    >
      <Table
        dataSource={awardsData?.data || []}
        columns={columns}
        loading={isLoading}
        pagination={false}
        size="small"
        rowKey="id"
      />
    </Card>
  );
};

// ============================================================================
// Document Processing Status Component
// ============================================================================

const DocumentProcessingStatus: React.FC = () => {
  const navigate = useNavigate();
  const { data: documentsData, isLoading } = useDocuments({ limit: 10, sort: 'created_at', order: 'desc' });
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'processing':
        return <ClockCircleOutlined style={{ color: '#1890ff' }} />;
      case 'failed':
        return <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />;
      default:
        return <ClockCircleOutlined style={{ color: '#d9d9d9' }} />;
    }
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'processing':
        return 'processing';
      case 'failed':
        return 'exception';
      default:
        return 'normal';
    }
  };
  
  return (
    <Card
      title="Document Processing Status"
      extra={
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/documents')}
            size="small"
          >
            Upload
          </Button>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => navigate('/documents')}
          >
            View All
          </Button>
        </Space>
      }
    >
      <List
        dataSource={documentsData?.data || []}
        loading={isLoading}
        size="small"
        renderItem={(item: DocumentParsingLog) => (
          <List.Item
            actions={[
              <Button
                type="link"
                size="small"
                onClick={() => navigate(`/documents/${item.id}`)}
              >
                View
              </Button>
            ]}
          >
            <List.Item.Meta
              avatar={<Avatar icon={getStatusIcon(item.status)} />}
              title={
                <Space>
                  <Text strong>{item.file_name}</Text>
                  <Tag color={getStatusColor(item.status) as any}>
                    {item.status.toUpperCase()}
                  </Tag>
                </Space>
              }
              description={
                <Space direction="vertical" size={0}>
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    Uploaded: {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                  {item.progress !== undefined && item.status === 'processing' && (
                    <Progress
                      percent={item.progress}
                      size="small"
                      status="active"
                    />
                  )}
                </Space>
              }
            />
          </List.Item>
        )}
      />
    </Card>
  );
};

// ============================================================================
// Quick Actions Component
// ============================================================================

const QuickActions: React.FC = () => {
  const navigate = useNavigate();
  
  const actions = [
    {
      title: 'Create New Award',
      description: 'Add a new award to the system',
      icon: <TrophyOutlined style={{ fontSize: '24px', color: '#1890ff' }} />,
      path: '/awards/new'
    },
    {
      title: 'Upload Document',
      description: 'Upload and parse a new PDF document',
      icon: <FileAddOutlined style={{ fontSize: '24px', color: '#52c41a' }} />,
      path: '/documents'
    },
    {
      title: 'Add Employee',
      description: 'Register a new employee',
      icon: <TeamOutlined style={{ fontSize: '24px', color: '#722ed1' }} />,
      path: '/employees/new'
    },
    {
      title: 'Create Rule',
      description: 'Define a new business rule',
      icon: <FileTextOutlined style={{ fontSize: '24px', color: '#fa8c16' }} />,
      path: '/rules/new'
    }
  ];
  
  return (
    <Card title="Quick Actions">
      <Row gutter={[16, 16]}>
        {actions.map((action, index) => (
          <Col xs={24} sm={12} key={index}>
            <Card
              size="small"
              hoverable
              onClick={() => navigate(action.path)}
              style={{ cursor: 'pointer', textAlign: 'center' }}
            >
              <Space direction="vertical" size="small">
                {action.icon}
                <div>
                  <Text strong>{action.title}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    {action.description}
                  </Text>
                </div>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </Card>
  );
};

// ============================================================================
// Main Dashboard Component
// ============================================================================

const Dashboard: React.FC = () => {
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  
  useEffect(() => {
    setCurrentPage('dashboard');
    setBreadcrumbs([{ title: 'Dashboard' }]);
    setPageTitle('Dashboard');
  }, [setCurrentPage, setBreadcrumbs, setPageTitle]);
  
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>
          Welcome to Award Management System
        </Title>
        <Text type="secondary">
          Monitor your awards, rules, employees, and document processing status
        </Text>
      </div>
      
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* Statistics Overview */}
        <StatisticsCards />
        
        <Row gutter={[16, 16]}>
          {/* Recent Awards */}
          <Col xs={24} lg={14}>
            <RecentAwards />
          </Col>
          
          {/* Quick Actions */}
          <Col xs={24} lg={10}>
            <QuickActions />
          </Col>
        </Row>
        
        {/* Document Processing Status */}
        <DocumentProcessingStatus />
      </Space>
    </div>
  );
};

export default Dashboard;