// Error Fallback Component
// 错误边界的回退组件，用于显示友好的错误信息

import React from 'react';
import { Result, Button, Typography, Space, Card } from 'antd';
import { FrownOutlined, ReloadOutlined, HomeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { FallbackProps } from 'react-error-boundary';

const { Paragraph, Text } = Typography;

// ============================================================================
// Error Fallback Component
// ============================================================================

const ErrorFallback: React.FC<FallbackProps> = ({ error, resetErrorBoundary }) => {
  const navigate = useNavigate();
  
  const handleGoHome = () => {
    navigate('/');
    resetErrorBoundary();
  };
  
  const handleReload = () => {
    window.location.reload();
  };
  
  const isDevelopment = import.meta.env.DEV;
  
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: '#f5f5f5'
      }}
    >
      <Card
        style={{
          maxWidth: 600,
          width: '100%',
          textAlign: 'center'
        }}
      >
        <Result
          icon={<FrownOutlined style={{ color: '#ff4d4f' }} />}
          title="Oops! Something went wrong"
          subTitle="We're sorry for the inconvenience. The application encountered an unexpected error."
          extra={
            <Space direction="vertical" size="middle">
              <Space>
                <Button
                  type="primary"
                  icon={<ReloadOutlined />}
                  onClick={resetErrorBoundary}
                >
                  Try Again
                </Button>
                <Button
                  icon={<HomeOutlined />}
                  onClick={handleGoHome}
                >
                  Go Home
                </Button>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleReload}
                >
                  Reload Page
                </Button>
              </Space>
              
              {isDevelopment && (
                <Card
                  size="small"
                  title="Error Details (Development Mode)"
                  style={{
                    textAlign: 'left',
                    marginTop: 16,
                    background: '#fafafa'
                  }}
                >
                  <Paragraph>
                    <Text strong>Error Message:</Text>
                    <br />
                    <Text code>{error.message}</Text>
                  </Paragraph>
                  
                  {error.stack && (
                    <Paragraph>
                      <Text strong>Stack Trace:</Text>
                      <br />
                      <Text code style={{ whiteSpace: 'pre-wrap', fontSize: '12px' }}>
                        {error.stack}
                      </Text>
                    </Paragraph>
                  )}
                </Card>
              )}
            </Space>
          }
        />
      </Card>
    </div>
  );
};

export default ErrorFallback;