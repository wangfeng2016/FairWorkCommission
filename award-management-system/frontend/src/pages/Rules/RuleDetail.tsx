// Rule Detail Page Component
// Rule详情页面，显示单个Rule的详细信息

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
  Badge
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  BookOutlined
} from '@ant-design/icons';
import { useNavigationStore } from '@/store';
import { useRule } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Rule } from '@/types';

const { Title, Text } = Typography;

const RuleDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  
  const {
    data: rule,
    isLoading,
    error
  } = useRule(id!);
  
  useEffect(() => {
    setCurrentPage('rules');
    setBreadcrumbs([
      { title: 'Rules', path: '/rules' },
      { title: rule?.title || 'Rule Detail' }
    ]);
    setPageTitle(`Rule: ${rule?.title || 'Loading...'}`);
  }, [setCurrentPage, setBreadcrumbs, setPageTitle, rule]);
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (error || !rule) {
    return (
      <div>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/rules')}
          style={{ marginBottom: 16 }}
        >
          Back to Rules
        </Button>
        <Alert
          message="Rule Not Found"
          description="The requested rule could not be found."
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
                onClick={() => navigate('/rules')}
              >
                Back
              </Button>
              <BookOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  {rule.title}
                </Title>
                <Text type="secondary">
                  Category: {rule.category}
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => navigate(`/rules/${id}/edit`)}
            >
              Edit Rule
            </Button>
          </Col>
        </Row>
      </div>
      
      {/* Rule Details */}
      <Card>
        <Descriptions
          title="Rule Information"
          bordered
          column={{ xxl: 2, xl: 2, lg: 2, md: 1, sm: 1, xs: 1 }}
        >
          <Descriptions.Item label="Category">
            <Tag color="blue">{rule.category}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Subcategory">
            {rule.subcategory ? <Tag>{rule.subcategory}</Tag> : 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Status">
            <Tag color={rule.status === 'active' ? 'green' : rule.status === 'draft' ? 'orange' : 'red'}>
              {rule.status.toUpperCase()}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Rate">
            {rule.rate ? (
              <Space>
                <Text strong>${rule.rate}</Text>
                {rule.rate_type && <Tag color="purple">{rule.rate_type}</Tag>}
              </Space>
            ) : 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Effective Date">
            {rule.effective_date ? new Date(rule.effective_date).toLocaleDateString() : 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Expiry Date">
            {rule.expiry_date ? new Date(rule.expiry_date).toLocaleDateString() : 'No expiry'}
          </Descriptions.Item>
          <Descriptions.Item label="Created">
            {new Date(rule.created_at).toLocaleDateString()}
          </Descriptions.Item>
          <Descriptions.Item label="Last Updated">
            {new Date(rule.updated_at).toLocaleDateString()}
          </Descriptions.Item>
        </Descriptions>
        
        {rule.description && (
          <>
            <Divider />
            <div>
              <Title level={4}>Description</Title>
              <Text>{rule.description}</Text>
            </div>
          </>
        )}
        
        {rule.conditions && (
          <>
            <Divider />
            <div>
              <Title level={4}>Conditions</Title>
              <Text>{rule.conditions}</Text>
            </div>
          </>
        )}
        
        {rule.calculation_method && (
          <>
            <Divider />
            <div>
              <Title level={4}>Calculation Method</Title>
              <Text>{rule.calculation_method}</Text>
            </div>
          </>
        )}
        
        {rule.metadata && Object.keys(rule.metadata).length > 0 && (
          <>
            <Divider />
            <div>
              <Title level={4}>Additional Information</Title>
              <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px' }}>
                {JSON.stringify(rule.metadata, null, 2)}
              </pre>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default RuleDetail;