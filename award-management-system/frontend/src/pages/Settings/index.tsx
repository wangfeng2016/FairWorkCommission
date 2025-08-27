// Settings Page Component
// Settings页面，提供系统设置和配置管理功能

import React, { useState, useEffect } from 'react';
import {
  Card,
  Tabs,
  Form,
  Input,
  Button,
  Switch,
  Select,
  Space,
  Typography,
  Row,
  Col,
  Divider,
  message,
  Alert,
  Slider,
  ColorPicker,
  Upload,
  Avatar,
  List,
  Tag,
  Modal,
  Table
} from 'antd';
import {
  SettingOutlined,
  UserOutlined,
  BellOutlined,
  SecurityScanOutlined,
  DatabaseOutlined,
  ApiOutlined,
  SaveOutlined,
  ReloadOutlined,
  UploadOutlined,
  DeleteOutlined,
  PlusOutlined,
  EditOutlined
} from '@ant-design/icons';
import { useNavigationStore, useThemeStore, useAuthStore } from '@/store';
import type { Color } from 'antd/es/color-picker';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;
const { TextArea } = Input;

// ============================================================================
// General Settings Component
// ============================================================================

const GeneralSettings: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  
  const handleSave = async (values: any) => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('General settings saved successfully');
    } catch (error) {
      message.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Card title="General Settings" extra={
      <Button
        type="primary"
        icon={<SaveOutlined />}
        onClick={() => form.submit()}
        loading={loading}
      >
        Save Changes
      </Button>
    }>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSave}
        initialValues={{
          system_name: 'Award Management System',
          organization: 'Fair Work Commission',
          timezone: 'Australia/Sydney',
          date_format: 'DD/MM/YYYY',
          currency: 'AUD',
          language: 'en'
        }}
      >
        <Row gutter={[24, 0]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="system_name"
              label="System Name"
              rules={[{ required: true, message: 'Please enter system name' }]}
            >
              <Input placeholder="Enter system name" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="organization"
              label="Organization"
              rules={[{ required: true, message: 'Please enter organization name' }]}
            >
              <Input placeholder="Enter organization name" />
            </Form.Item>
          </Col>
        </Row>
        
        <Row gutter={[24, 0]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="timezone"
              label="Timezone"
              rules={[{ required: true, message: 'Please select timezone' }]}
            >
              <Select placeholder="Select timezone">
                <Option value="Australia/Sydney">Australia/Sydney</Option>
                <Option value="Australia/Melbourne">Australia/Melbourne</Option>
                <Option value="Australia/Brisbane">Australia/Brisbane</Option>
                <Option value="Australia/Perth">Australia/Perth</Option>
                <Option value="Australia/Adelaide">Australia/Adelaide</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="date_format"
              label="Date Format"
              rules={[{ required: true, message: 'Please select date format' }]}
            >
              <Select placeholder="Select date format">
                <Option value="DD/MM/YYYY">DD/MM/YYYY</Option>
                <Option value="MM/DD/YYYY">MM/DD/YYYY</Option>
                <Option value="YYYY-MM-DD">YYYY-MM-DD</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>
        
        <Row gutter={[24, 0]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="currency"
              label="Currency"
              rules={[{ required: true, message: 'Please select currency' }]}
            >
              <Select placeholder="Select currency">
                <Option value="AUD">Australian Dollar (AUD)</Option>
                <Option value="USD">US Dollar (USD)</Option>
                <Option value="EUR">Euro (EUR)</Option>
                <Option value="GBP">British Pound (GBP)</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="language"
              label="Language"
              rules={[{ required: true, message: 'Please select language' }]}
            >
              <Select placeholder="Select language">
                <Option value="en">English</Option>
                <Option value="zh">中文</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Card>
  );
};

// ============================================================================
// Theme Settings Component
// ============================================================================

const ThemeSettings: React.FC = () => {
  const { theme, primaryColor, compactMode, setTheme, setPrimaryColor, setCompactMode } = useThemeStore();
  const [tempColor, setTempColor] = useState(primaryColor);
  
  const handleColorChange = (color: Color) => {
    const hexColor = typeof color === 'string' ? color : color.toHexString();
    setTempColor(hexColor);
  };
  
  const handleApplyColor = () => {
    setPrimaryColor(tempColor);
    message.success('Theme color applied successfully');
  };
  
  const presetColors = [
    '#1890ff', // Blue
    '#52c41a', // Green
    '#fa8c16', // Orange
    '#f5222d', // Red
    '#722ed1', // Purple
    '#13c2c2', // Cyan
    '#eb2f96', // Magenta
    '#faad14'  // Gold
  ];
  
  return (
    <Card title="Theme Settings">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* Theme Mode */}
        <div>
          <Title level={5}>Theme Mode</Title>
          <Space size="large">
            <Button
              type={theme === 'light' ? 'primary' : 'default'}
              onClick={() => setTheme('light')}
            >
              Light Mode
            </Button>
            <Button
              type={theme === 'dark' ? 'primary' : 'default'}
              onClick={() => setTheme('dark')}
            >
              Dark Mode
            </Button>
            <Button
              type={theme === 'auto' ? 'primary' : 'default'}
              onClick={() => setTheme('auto')}
            >
              Auto (System)
            </Button>
          </Space>
        </div>
        
        <Divider />
        
        {/* Primary Color */}
        <div>
          <Title level={5}>Primary Color</Title>
          <Space direction="vertical" size="middle">
            <ColorPicker
              value={tempColor}
              onChange={handleColorChange}
              showText
              size="large"
            />
            
            <div>
              <Text strong>Preset Colors:</Text>
              <div style={{ marginTop: 8 }}>
                <Space wrap>
                  {presetColors.map(color => (
                    <Button
                      key={color}
                      style={{
                        backgroundColor: color,
                        borderColor: color,
                        width: 32,
                        height: 32,
                        padding: 0
                      }}
                      onClick={() => setTempColor(color)}
                    />
                  ))}
                </Space>
              </div>
            </div>
            
            <Button
              type="primary"
              onClick={handleApplyColor}
              disabled={tempColor === primaryColor}
            >
              Apply Color
            </Button>
          </Space>
        </div>
        
        <Divider />
        
        {/* Layout Settings */}
        <div>
          <Title level={5}>Layout Settings</Title>
          <Space direction="vertical" size="middle">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text strong>Compact Mode</Text>
                <br />
                <Text type="secondary">Reduce spacing and padding for more content</Text>
              </div>
              <Switch
                checked={compactMode}
                onChange={setCompactMode}
              />
            </div>
          </Space>
        </div>
      </Space>
    </Card>
  );
};

// ============================================================================
// Notification Settings Component
// ============================================================================

const NotificationSettings: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  
  const handleSave = async (values: any) => {
    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      message.success('Notification settings saved successfully');
    } catch (error) {
      message.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Card title="Notification Settings" extra={
      <Button
        type="primary"
        icon={<SaveOutlined />}
        onClick={() => form.submit()}
        loading={loading}
      >
        Save Changes
      </Button>
    }>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSave}
        initialValues={{
          email_notifications: true,
          document_processing: true,
          system_alerts: true,
          weekly_reports: false,
          notification_sound: true
        }}
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={5}>Email Notifications</Title>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <Form.Item name="email_notifications" valuePropName="checked">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text strong>Enable Email Notifications</Text>
                    <br />
                    <Text type="secondary">Receive notifications via email</Text>
                  </div>
                  <Switch />
                </div>
              </Form.Item>
              
              <Form.Item name="document_processing" valuePropName="checked">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text strong>Document Processing Updates</Text>
                    <br />
                    <Text type="secondary">Get notified when document processing completes</Text>
                  </div>
                  <Switch />
                </div>
              </Form.Item>
              
              <Form.Item name="system_alerts" valuePropName="checked">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text strong>System Alerts</Text>
                    <br />
                    <Text type="secondary">Receive important system notifications</Text>
                  </div>
                  <Switch />
                </div>
              </Form.Item>
              
              <Form.Item name="weekly_reports" valuePropName="checked">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text strong>Weekly Reports</Text>
                    <br />
                    <Text type="secondary">Receive weekly summary reports</Text>
                  </div>
                  <Switch />
                </div>
              </Form.Item>
            </Space>
          </div>
          
          <Divider />
          
          <div>
            <Title level={5}>Browser Notifications</Title>
            <Form.Item name="notification_sound" valuePropName="checked">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <Text strong>Notification Sound</Text>
                  <br />
                  <Text type="secondary">Play sound for browser notifications</Text>
                </div>
                <Switch />
              </div>
            </Form.Item>
          </div>
        </Space>
      </Form>
    </Card>
  );
};

// ============================================================================
// System Information Component
// ============================================================================

const SystemInformation: React.FC = () => {
  const systemInfo = [
    { label: 'System Version', value: '1.0.0' },
    { label: 'Build Date', value: new Date().toLocaleDateString() },
    { label: 'Environment', value: 'Production' },
    { label: 'Database Version', value: 'PostgreSQL 14.0' },
    { label: 'Node.js Version', value: 'v18.17.0' },
    { label: 'Last Updated', value: new Date().toLocaleDateString() }
  ];
  
  return (
    <Card title="System Information">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <List
          dataSource={systemInfo}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                title={item.label}
                description={item.value}
              />
            </List.Item>
          )}
        />
        
        <Divider />
        
        <div>
          <Title level={5}>System Health</Title>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text>Database Connection</Text>
              <Tag color="green">Healthy</Tag>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text>API Services</Text>
              <Tag color="green">Running</Tag>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text>PDF Processing Service</Text>
              <Tag color="green">Available</Tag>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text>File Storage</Text>
              <Tag color="green">Accessible</Tag>
            </div>
          </Space>
        </div>
      </Space>
    </Card>
  );
};

// ============================================================================
// Main Settings Component
// ============================================================================

const Settings: React.FC = () => {
  const { setCurrentPage, setBreadcrumbs, setPageTitle } = useNavigationStore();
  
  useEffect(() => {
    setCurrentPage('settings');
    setBreadcrumbs([{ title: 'Settings' }]);
    setPageTitle('System Settings');
  }, [setCurrentPage, setBreadcrumbs, setPageTitle]);
  
  const tabItems = [
    {
      key: 'general',
      label: (
        <Space>
          <SettingOutlined />
          General
        </Space>
      ),
      children: <GeneralSettings />
    },
    {
      key: 'theme',
      label: (
        <Space>
          <UserOutlined />
          Theme
        </Space>
      ),
      children: <ThemeSettings />
    },
    {
      key: 'notifications',
      label: (
        <Space>
          <BellOutlined />
          Notifications
        </Space>
      ),
      children: <NotificationSettings />
    },
    {
      key: 'system',
      label: (
        <Space>
          <DatabaseOutlined />
          System Info
        </Space>
      ),
      children: <SystemInformation />
    }
  ];
  
  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: 24 }}>
        <Space align="center">
          <SettingOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
          <div>
            <Title level={2} style={{ margin: 0 }}>
              System Settings
            </Title>
            <Text type="secondary">
              Configure system preferences and settings
            </Text>
          </div>
        </Space>
      </div>
      
      {/* Settings Tabs */}
      <Tabs
        defaultActiveKey="general"
        items={tabItems}
        size="large"
        tabPosition="top"
      />
    </div>
  );
};

export default Settings;