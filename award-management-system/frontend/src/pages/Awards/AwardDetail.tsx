// Award Detail Page Component
// Award详情页面，显示单个Award的详细信息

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
  Spin
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  TrophyOutlined
} from '@ant-design/icons';
import { useNavigationStore } from '@/store';
import { useAward } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Award } from '@/types';

const { Title, Text } = Typography;

const AwardDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  
  const {
    data: award,
    isLoading,
    error
  } = useAward(id!);
  
  useEffect(() => {
    setCurrentPage('awards');
    setBreadcrumbs([
      { title: 'Awards', path: '/awards' },
      { title: award?.title || 'Award Detail' }
    ]);
    setPageTitle(`Award: ${award?.title || 'Loading...'}`);
  }, [setCurrentPage, setBreadcrumbs, setPageTitle, award]);
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (error || !award) {
    return (
      <div>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/awards')}
          style={{ marginBottom: 16 }}
        >
          Back to Awards
        </Button>
        <Alert
          message="Award Not Found"
          description="The requested award could not be found."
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
                onClick={() => navigate('/awards')}
              >
                Back
              </Button>
              <TrophyOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  {award.title}
                </Title>
                <Text type="secondary">
                  Award Code: {award.code}
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => navigate(`/awards/${id}/edit`)}
            >
              Edit Award
            </Button>
          </Col>
        </Row>
      </div>
      
      {/* Award Details */}
      <Card>
        <Descriptions
          title="Award Information"
          bordered
          column={{ xxl: 2, xl: 2, lg: 2, md: 1, sm: 1, xs: 1 }}
        >
          <Descriptions.Item label="Award Code">
            <Text strong>{award.code}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Status">
            <Tag color={award.status === 'active' ? 'green' : award.status === 'draft' ? 'orange' : 'red'}>
              {award.status.toUpperCase()}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Industry">
            {award.industry || 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Effective Date">
            {award.effective_date ? new Date(award.effective_date).toLocaleDateString() : 'Not specified'}
          </Descriptions.Item>
          <Descriptions.Item label="Expiry Date">
            {award.expiry_date ? new Date(award.expiry_date).toLocaleDateString() : 'No expiry'}
          </Descriptions.Item>
          <Descriptions.Item label="Created">
            {new Date(award.created_at).toLocaleDateString()}
          </Descriptions.Item>
          <Descriptions.Item label="Last Updated">
            {new Date(award.updated_at).toLocaleDateString()}
          </Descriptions.Item>
        </Descriptions>
        
        {award.description && (
          <>
            <Divider />
            <div>
              <Title level={4}>Description</Title>
              <Text>{award.description}</Text>
            </div>
          </>
        )}
        
        {award.metadata && Object.keys(award.metadata).length > 0 && (
          <>
            <Divider />
            <div>
              <Title level={4}>Additional Information</Title>
              <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px' }}>
                {JSON.stringify(award.metadata, null, 2)}
              </pre>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default AwardDetail;