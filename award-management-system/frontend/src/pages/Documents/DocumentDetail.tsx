// Document Detail Page Component
// Document详情页面，显示单个Document的详细信息和解析状态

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
  Progress,
  Timeline,
  Badge
} from 'antd';
import {
  ArrowLeftOutlined,
  FileTextOutlined,
  DownloadOutlined,
  PlayCircleOutlined
} from '@ant-design/icons';
import { useNavigationStore } from '@/store';
import { useDocument } from '@/hooks/useApi';
import LoadingSpinner from '@/components/LoadingSpinner';

const { Title, Text } = Typography;

const DocumentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  
  const {
    data: document,
    isLoading,
    error
  } = useDocument(parseInt(id!, 10));
  
  useEffect(() => {
    setCurrentPage('documents');
    setBreadcrumbs([
      { title: 'Documents', path: '/documents' },
      { title: document?.data?.filename || 'Document Detail' }
    ]);
    setPageTitle(`Document: ${document?.data?.filename || 'Loading...'}`);
  }, [setCurrentPage, setBreadcrumbs, setPageTitle, document]);
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (error || !document) {
    return (
      <div>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/documents')}
          style={{ marginBottom: 16 }}
        >
          Back to Documents
        </Button>
        <Alert
          message="Document Not Found"
          description="The requested document could not be found."
          type="error"
          showIcon
        />
      </div>
    );
  }
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'green';
      case 'processing': return 'blue';
      case 'failed': return 'red';
      case 'pending': return 'orange';
      default: return 'default';
    }
  };
  
  const getProgressPercent = (status: string) => {
    switch (status) {
      case 'completed': return 100;
      case 'processing': return 50;
      case 'failed': return 0;
      case 'pending': return 0;
      default: return 0;
    }
  };
  
  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/documents')}
              >
                Back
              </Button>
              <FileTextOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
              <div>
                <Title level={2} style={{ margin: 0 }}>
                  {document.data.filename}
                </Title>
                <Text type="secondary">
                  Uploaded: {new Date(document.data.created_at).toLocaleDateString()}
                </Text>
              </div>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button
                icon={<DownloadOutlined />}
                onClick={() => window.open(document.data.file_path, '_blank')}
              >
                Download
              </Button>
              {document.data.status !== 'completed' && (
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={() => {/* TODO: Implement reparse */}}
                >
                  Reparse
                </Button>
              )}
            </Space>
          </Col>
        </Row>
      </div>
      
      {/* Document Details */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Document Information">
            <Descriptions
              bordered
              column={1}
              size="small"
            >
              <Descriptions.Item label="Filename">
                <Text strong>{document.data.filename}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="File Size">
                {document.data.file_size ? `${(document.data.file_size / 1024 / 1024).toFixed(2)} MB` : 'Unknown'}
              </Descriptions.Item>
              <Descriptions.Item label="MIME Type">
                {document.data.mime_type || 'Unknown'}
              </Descriptions.Item>
              <Descriptions.Item label="Uploaded">
                {new Date(document.data.created_at).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Last Updated">
                {new Date(document.data.updated_at).toLocaleString()}
              </Descriptions.Item>
            </Descriptions>
            
            {document.data.description && (
              <>
                <Divider />
                <div>
                  <Title level={5}>Description</Title>
                  <Text>{document.data.description}</Text>
                </div>
              </>
            )}
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Parsing Status">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Row justify="space-between" align="middle">
                  <Col>
                    <Text strong>Status:</Text>
                  </Col>
                  <Col>
                    <Tag color={getStatusColor(document.data.status)}>
                      {document.data.status?.toUpperCase() || 'UNKNOWN'}
                    </Tag>
                  </Col>
                </Row>
              </div>
              
              <Progress
                percent={getProgressPercent(document.data.status)}
                status={document.data.status === 'failed' ? 'exception' : 'normal'}
                strokeColor={getStatusColor(document.data.status)}
              />
              
              {document.data.parsing_started_at && (
                <div>
                  <Text type="secondary">
                    Started: {new Date(document.data.parsing_started_at).toLocaleString()}
                  </Text>
                </div>
              )}
              
              {document.data.parsed_at && (
                <div>
                  <Text type="secondary">
                    Completed: {new Date(document.data.parsed_at).toLocaleString()}
                  </Text>
                </div>
              )}
              
              {document.data.error_message && (
                <Alert
                  message="Parsing Error"
                  description={document.data.error_message}
                  type="error"
                  showIcon
                />
              )}
            </Space>
          </Card>
        </Col>
      </Row>
      
      {/* Parsing Results */}
      {document.data.parsing_result && (
        <Card title="Parsing Results" style={{ marginTop: 16 }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}>
              <Badge count={document.data.parsing_result?.awards_found || 0} showZero>
                <Card size="small" title="Awards Found" />
              </Badge>
            </Col>
            <Col xs={24} sm={8}>
              <Badge count={document.data.parsing_result?.rules_extracted || 0} showZero>
                <Card size="small" title="Rules Found" />
              </Badge>
            </Col>
            <Col xs={24} sm={8}>
              <Badge count={document.data.parsing_result?.classifications_found || 0} showZero>
                <Card size="small" title="Classifications Found" />
              </Badge>
            </Col>
          </Row>
          
          {document.data.parsing_result && typeof document.data.parsing_result === 'object' && document.data.parsing_result.summary && (
            <>
              <Divider />
              <div>
                <Title level={5}>Summary</Title>
                <Text>{document.data.parsing_result.summary}</Text>
              </div>
            </>
          )}
        </Card>
      )}
      
      {/* Processing Timeline */}
      {(document.data.uploaded_at || document.data.parsing_started_at || document.data.parsed_at) && (
        <Card title="Processing Timeline" style={{ marginTop: 16 }}>
          <Timeline>
            <Timeline.Item color="blue">
              <div>
                <Text strong>Document Uploaded</Text>
                <br />
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  {new Date(document.data.uploaded_at).toLocaleString()}
                </Text>
              </div>
            </Timeline.Item>
            {document.data.parsing_started_at && (
              <Timeline.Item color="orange">
                <div>
                  <Text strong>Parsing Started</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    {new Date(document.data.parsing_started_at).toLocaleString()}
                  </Text>
                </div>
              </Timeline.Item>
            )}
            {document.data.parsed_at && (
              <Timeline.Item color="green">
                <div>
                  <Text strong>Parsing Completed</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    {new Date(document.data.parsed_at).toLocaleString()}
                  </Text>
                </div>
              </Timeline.Item>
            )}
            {document.data.error_message && (
              <Timeline.Item color="red">
                <div>
                  <Text strong>Error Occurred</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    {document.data.error_message}
                  </Text>
                </div>
              </Timeline.Item>
            )}
          </Timeline>
        </Card>
      )}
    </div>
  );
};

export default DocumentDetail;