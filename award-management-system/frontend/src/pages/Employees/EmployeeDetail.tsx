// Employee Detail Page Component
// Employee详情页面，显示单个Employee的详细信息

import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Button,
  Space,
  Tag,
  Descriptions,
  Typography,
  Row,
  Col,
  Divider,
  Alert,
  Avatar
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  UserOutlined
} from '@ant-design/icons';
import { useNavigationStore } from '@/store';
import { useEmployee } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Employee } from '@/types';

const { Title, Text } = Typography;

const EmployeeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  
  const {
    data: employee,
    isLoading,
    error
  } = useEmployee(id!);
  
  useEffect(() => {
    setCurrentPage('employees');
    setBreadcrumbs([
      { title: 'Employees', path: '/employees' },
      { title: employee ? `${employee.first_name} ${employee.last_name}` : 'Employee Detail' }
    ]);
    setPageTitle(`Employee: ${employee ? `${employee.first_name} ${employee.last_name}` : 'Loading...'}`);
  }, [setCurrentPage, setBreadcrumbs, setPageTitle, employee]);
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (error || !employee) {
    return (
      <div>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/employees')}
          style={{ marginBottom: 16 }}
        >
          Back to Employees
        </Button>
        <Alert
          message="Employee Not Found"
          description="The requested employee could not be found."
          type="error"
          showIcon
        />
      </div>
    );
  }
  
  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/employees')}
              >
                Back
              </Button>
              <Avatar size={48} icon={<UserOutlined />} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  {employee.first_name} {employee.last_name}
                </Title>
                <Text type="secondary">
                  Employee ID: {employee.employee_id}
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => navigate(`/employees/${id}/edit`)}
            >
              Edit Employee
            </Button>
          </Col>
        </Row>
      </div>
      
      {/* Employee Details */}
      <Card>
        <Descriptions
          title="Employee Information"
          bordered
          column={{ xxl: 2, xl: 2, lg: 2, md: 1, sm: 1, xs: 1 }}
        >
          <Descriptions.Item label="Employee ID">
            <Text strong>{employee.employee_id}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Status">
            <Tag color={employee.status === 'active' ? 'green' : employee.status === 'inactive' ? 'red' : 'orange'}>
              {employee.status?.toUpperCase() || 'UNKNOWN'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Email">
            {employee.email || 'Not provided'}
          </Descriptions.Item>
          <Descriptions.Item label="Phone">
            {employee.phone || 'Not provided'}
          </Descriptions.Item>
          <Descriptions.Item label="Department">
            {employee.department || 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Position">
            {employee.position || 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Start Date">
            {employee.start_date ? new Date(employee.start_date).toLocaleDateString() : 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="End Date">
            {employee.end_date ? new Date(employee.end_date).toLocaleDateString() : 'Current'}
          </Descriptions.Item>
          <Descriptions.Item label="Created">
            {new Date(employee.created_at).toLocaleDateString()}
          </Descriptions.Item>
          <Descriptions.Item label="Last Updated">
            {new Date(employee.updated_at).toLocaleDateString()}
          </Descriptions.Item>
        </Descriptions>
        
        {employee.classification && (
          <>
            <Divider />
            <div>
              <Title level={4}>Classification</Title>
              <Descriptions bordered size="small">
                <Descriptions.Item label="Title">
                  {employee.classification.title}
                </Descriptions.Item>
                <Descriptions.Item label="Level">
                  {employee.classification.level}
                </Descriptions.Item>
                {employee.classification.minimum_wage && (
                  <Descriptions.Item label="Minimum Wage">
                    ${employee.classification.minimum_wage}
                  </Descriptions.Item>
                )}
              </Descriptions>
            </div>
          </>
        )}
        
        {employee.award && (
          <>
            <Divider />
            <div>
              <Title level={4}>Award</Title>
              <Descriptions bordered size="small">
                <Descriptions.Item label="Award Code">
                  <Button
                    type="link"
                    onClick={() => navigate(`/awards/${employee.award!.id}`)}
                    style={{ padding: 0 }}
                  >
                    {employee.award.code}
                  </Button>
                </Descriptions.Item>
                <Descriptions.Item label="Award Title">
                  {employee.award.title}
                </Descriptions.Item>
              </Descriptions>
            </div>
          </>
        )}
        
        {employee.metadata && Object.keys(employee.metadata).length > 0 && (
          <>
            <Divider />
            <div>
              <Title level={4}>Additional Information</Title>
              <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px' }}>
                {JSON.stringify(employee.metadata, null, 2)}
              </pre>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default EmployeeDetail;