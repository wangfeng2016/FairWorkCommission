// Notification Provider Component
// 全局通知管理组件

import React, { useEffect } from 'react';
import { notification } from 'antd';
import { useUIStore } from '@/store';
import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';

// ============================================================================
// Notification Configuration
// ============================================================================

// Configure notification globally
notification.config({
  placement: 'topRight',
  duration: 4.5,
  maxCount: 3,
  rtl: false
});

// ============================================================================
// Notification Provider Component
// ============================================================================

const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { notification: notificationState, hideNotification } = useUIStore();
  
  useEffect(() => {
    if (notificationState) {
      const { type, message } = notificationState;
      
      const config = {
        message: getNotificationTitle(type),
        description: message,
        icon: getNotificationIcon(type),
        onClose: hideNotification,
        style: {
          borderRadius: 8
        }
      };
      
      switch (type) {
        case 'success':
          notification.success(config);
          break;
        case 'error':
          notification.error({
            ...config,
            duration: 6 // Error notifications stay longer
          });
          break;
        case 'warning':
          notification.warning(config);
          break;
        case 'info':
          notification.info(config);
          break;
        default:
          notification.open(config);
      }
      
      // Auto hide notification after showing
      setTimeout(() => {
        hideNotification();
      }, 100);
    }
  }, [notificationState, hideNotification]);
  
  return <>{children}</>;
};

// ============================================================================
// Helper Functions
// ============================================================================

function getNotificationTitle(type: 'success' | 'error' | 'warning' | 'info'): string {
  switch (type) {
    case 'success':
      return 'Success';
    case 'error':
      return 'Error';
    case 'warning':
      return 'Warning';
    case 'info':
      return 'Information';
    default:
      return 'Notification';
  }
}

function getNotificationIcon(type: 'success' | 'error' | 'warning' | 'info'): React.ReactNode {
  const iconStyle = { fontSize: '20px' };
  
  switch (type) {
    case 'success':
      return <CheckCircleOutlined style={{ ...iconStyle, color: '#52c41a' }} />;
    case 'error':
      return <CloseCircleOutlined style={{ ...iconStyle, color: '#ff4d4f' }} />;
    case 'warning':
      return <ExclamationCircleOutlined style={{ ...iconStyle, color: '#faad14' }} />;
    case 'info':
      return <InfoCircleOutlined style={{ ...iconStyle, color: '#1890ff' }} />;
    default:
      return <InfoCircleOutlined style={{ ...iconStyle, color: '#1890ff' }} />;
  }
}

export default NotificationProvider;