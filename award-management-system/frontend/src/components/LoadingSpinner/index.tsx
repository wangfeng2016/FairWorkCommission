// Loading Spinner Component
// 全局加载动画组件

import React from 'react';
import { Spin, Typography } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';

const { Text } = Typography;

// ============================================================================
// Loading Spinner Component
// ============================================================================

interface LoadingSpinnerProps {
  size?: 'small' | 'default' | 'large';
  tip?: string;
  overlay?: boolean;
  spinning?: boolean;
  children?: React.ReactNode;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'large',
  tip = 'Loading...',
  overlay = true,
  spinning = true,
  children
}) => {
  const customIcon = <LoadingOutlined style={{ fontSize: size === 'large' ? 48 : size === 'default' ? 24 : 16 }} spin />;
  
  if (children) {
    // Wrap children with spinner
    return (
      <Spin
        spinning={spinning}
        indicator={customIcon}
        tip={tip}
        size={size}
      >
        {children}
      </Spin>
    );
  }
  
  if (overlay) {
    // Full screen overlay
    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          zIndex: 9999,
          backdropFilter: 'blur(2px)'
        }}
      >
        <Spin
          indicator={customIcon}
          size={size}
        />
        {tip && (
          <Text
            style={{
              marginTop: 16,
              fontSize: 16,
              color: '#666'
            }}
          >
            {tip}
          </Text>
        )}
      </div>
    );
  }
  
  // Inline spinner
  return (
    <div
      style={
        {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 20px'
        }
      }
    >
      <Spin
        indicator={customIcon}
        size={size}
      />
      {tip && (
        <Text
          style={{
            marginTop: 16,
            fontSize: 14,
            color: '#666'
          }}
        >
          {tip}
        </Text>
      )}
    </div>
  );
};

export default LoadingSpinner;