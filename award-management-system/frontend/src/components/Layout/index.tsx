// Main Layout Component
// 应用程序的主布局组件，包含侧边栏、头部和内容区域

import React, { useState } from 'react';
import { Layout as AntdLayout, Menu, Button, Avatar, Dropdown, Space, Typography, Breadcrumb } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  DashboardOutlined,
  TrophyOutlined,
  FileTextOutlined,
  TeamOutlined,
  FileAddOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  BellOutlined
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUIStore, useNavigationStore, useThemeStore, useAuthStore } from '@/store';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = AntdLayout;
const { Title } = Typography;

// ============================================================================
// Menu Configuration
// ============================================================================

type MenuItem = Required<MenuProps>['items'][number];

const menuItems: MenuItem[] = [
  {
    key: '/',
    icon: <DashboardOutlined />,
    label: 'Dashboard'
  },
  {
    key: '/awards',
    icon: <TrophyOutlined />,
    label: 'Awards'
  },
  {
    key: '/rules',
    icon: <FileTextOutlined />,
    label: 'Rules'
  },
  {
    key: '/employees',
    icon: <TeamOutlined />,
    label: 'Employees'
  },
  {
    key: '/documents',
    icon: <FileAddOutlined />,
    label: 'Documents'
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: 'Settings'
  }
];

// ============================================================================
// Header Component
// ============================================================================

const LayoutHeader: React.FC<{
  collapsed: boolean;
  onToggle: () => void;
}> = ({ collapsed, onToggle }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { pageTitle } = useNavigationStore();
  
  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      onClick: () => navigate('/settings')
    },
    {
      type: 'divider'
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      onClick: () => {
        logout();
        navigate('/login');
      }
    }
  ];
  
  return (
    <Header
      style={{
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #f0f0f0'
      }}
    >
      <Space align="center">
        <Button
          type="text"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={onToggle}
          style={{ fontSize: '16px', width: 40, height: 40 }}
        />
        <Title level={4} style={{ margin: 0, color: 'inherit' }}>
          {pageTitle}
        </Title>
      </Space>
      
      <Space align="center">
        <Button
          type="text"
          icon={<BellOutlined />}
          style={{ fontSize: '16px' }}
        />
        
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <Space style={{ cursor: 'pointer' }}>
            <Avatar
              size="small"
              icon={<UserOutlined />}
              src={user?.avatar}
            />
            <span>{user?.name || 'User'}</span>
          </Space>
        </Dropdown>
      </Space>
    </Header>
  );
};

// ============================================================================
// Sidebar Component
// ============================================================================

const LayoutSider: React.FC<{
  collapsed: boolean;
}> = ({ collapsed }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme } = useThemeStore();
  
  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };
  
  return (
    <Sider
      trigger={null}
      collapsible
      collapsed={collapsed}
      width={240}
      style={{
        overflow: 'auto',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0
      }}
      theme={theme === 'dark' ? 'dark' : 'light'}
    >
      <div
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? 0 : '0 16px',
          borderBottom: '1px solid #f0f0f0'
        }}
      >
        {!collapsed && (
          <Title level={5} style={{ margin: 0, color: 'inherit' }}>
            Award Management
          </Title>
        )}
        {collapsed && (
          <TrophyOutlined style={{ fontSize: '24px' }} />
        )}
      </div>
      
      <Menu
        theme={theme === 'dark' ? 'dark' : 'light'}
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={handleMenuClick}
        style={{ borderRight: 0 }}
      />
    </Sider>
  );
};

// ============================================================================
// Breadcrumb Component
// ============================================================================

const LayoutBreadcrumb: React.FC = () => {
  const { breadcrumbs } = useNavigationStore();
  const navigate = useNavigate();
  
  if (breadcrumbs.length <= 1) {
    return null;
  }
  
  const breadcrumbItems = breadcrumbs.map((item, index) => ({
    title: item.path && index < breadcrumbs.length - 1 ? (
      <a onClick={() => navigate(item.path!)}>{item.title}</a>
    ) : (
      item.title
    )
  }));
  
  return (
    <Breadcrumb
      items={breadcrumbItems}
      style={{ margin: '16px 0' }}
    />
  );
};

// ============================================================================
// Main Layout Component
// ============================================================================

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { sidebarCollapsed, setSidebarCollapsed } = useUIStore();
  const { theme } = useThemeStore();
  
  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };
  
  return (
    <AntdLayout style={{ minHeight: '100vh' }}>
      <LayoutSider collapsed={sidebarCollapsed} />
      
      <AntdLayout
        style={{
          marginLeft: sidebarCollapsed ? 80 : 240,
          transition: 'margin-left 0.2s'
        }}
      >
        <LayoutHeader
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
        />
        
        <Content
          style={{
            margin: '0 16px',
            overflow: 'initial',
            minHeight: 'calc(100vh - 64px)'
          }}
        >
          <LayoutBreadcrumb />
          
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: theme === 'dark' ? '#141414' : '#ffffff',
              borderRadius: 6
            }}
          >
            {children}
          </div>
        </Content>
      </AntdLayout>
    </AntdLayout>
  );
};

export default Layout;