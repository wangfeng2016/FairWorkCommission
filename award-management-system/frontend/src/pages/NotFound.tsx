// 404 Not Found Page Component
// 404错误页面，当用户访问不存在的路由时显示

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Result, Button } from 'antd';
import { HomeOutlined } from '@ant-design/icons';

const NotFound: React.FC = () => {
  const navigate = useNavigate();
  
  return (
    <Result
      status="404"
      title="404"
      subTitle="Sorry, the page you visited does not exist."
      extra={
        <Button 
          type="primary" 
          icon={<HomeOutlined />}
          onClick={() => navigate('/')}
        >
          Back Home
        </Button>
      }
    />
  );
};

export default NotFound;