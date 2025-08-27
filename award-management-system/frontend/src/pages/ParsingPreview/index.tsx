// PDF解析预览页面
// 提供交互式确认界面，展示提取的Awards、Rules、Classifications

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Tabs,
  Button,
  Space,
  Statistic,
  Row,
  Col,
  Progress,
  message,
  Modal,
  Spin,
  Alert,
  Tag,
  Tooltip
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  DownloadOutlined,
  FilterOutlined,
  SelectOutlined
} from '@ant-design/icons';
import {
  ParsingSession,
  PendingAward,
  PendingClassification,
  PendingRule,
  SessionStats
} from '../../types';
import { parsingPreviewApi } from '../../services/parsingPreviewApi';
import { AwardsPreviewTab } from './components/AwardsPreviewTab';
import { ClassificationsPreviewTab } from './components/ClassificationsPreviewTab';
import { RulesPreviewTab } from './components/RulesPreviewTab';
// import { BatchOperationPanel } from './components/BatchOperationPanel';
// import { ConfidenceFilter } from './components/ConfidenceFilter';

const { TabPane } = Tabs;
const { confirm } = Modal;

export const ParsingPreview: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<ParsingSession | null>(null);
  const [awards, setAwards] = useState<PendingAward[]>([]);
  const [classifications, setClassifications] = useState<PendingClassification[]>([]);
  const [rules, setRules] = useState<PendingRule[]>([]);
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [activeTab, setActiveTab] = useState('awards');
  const [selectedItems, setSelectedItems] = useState<{
    awards: number[];
    classifications: number[];
    rules: number[];
  }>({ awards: [], classifications: [], rules: [] });
  const [confidenceFilter, setConfidenceFilter] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [confirming, setConfirming] = useState(false);

  // 加载会话数据
  const loadSessionData = async () => {
    if (!sessionId) {
      message.error('无效的会话令牌');
      navigate('/documents');
      return;
    }

    try {
      setLoading(true);
      const [sessionResponse, statsResponse] = await Promise.all([
        parsingPreviewApi.getSession(sessionId),
        parsingPreviewApi.getSessionStats(sessionId)
      ]);

      if (sessionResponse.success) {
        setSession(sessionResponse.data.session);
        setAwards(sessionResponse.data.awards);
        setClassifications(sessionResponse.data.classifications);
        setRules(sessionResponse.data.rules);
      }

      if (statsResponse.success) {
        setStats(statsResponse.data);
      }
    } catch (error) {
      console.error('加载会话数据失败:', error);
      message.error('加载数据失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 更新项目
  const handleUpdateItem = async (
    itemType: 'awards' | 'classifications' | 'rules',
    itemId: number,
    data: any
  ) => {
    try {
      const response = await parsingPreviewApi.updateItem(
        sessionId!,
        itemType,
        itemId,
        data
      );

      if (response.success) {
        message.success('更新成功');
        await loadSessionData(); // 重新加载数据
      }
    } catch (error) {
      console.error('更新项目失败:', error);
      message.error('更新失败，请重试');
    }
  };

  // 批量操作
  const handleBatchOperation = async (operation: any) => {
    try {
      const response = await parsingPreviewApi.batchOperation(sessionId!, operation);
      
      if (response.success) {
        message.success('批量操作成功');
        await loadSessionData();
        // 清空选择
        setSelectedItems({ awards: [], classifications: [], rules: [] });
      }
    } catch (error) {
      console.error('批量操作失败:', error);
      message.error('批量操作失败，请重试');
    }
  };

  // 确认会话
  const handleConfirmSession = () => {
    if (!stats) return;

    const totalPending = stats.pending_awards + stats.pending_classifications + stats.pending_rules;
    
    if (totalPending > 0) {
      confirm({
        title: '确认提交',
        icon: <ExclamationCircleOutlined />,
        content: (
          <div>
            <p>还有 {totalPending} 个项目未确认，是否继续提交？</p>
            <p>未确认的项目将被忽略，不会保存到数据库中。</p>
          </div>
        ),
        onOk: () => confirmSession(),
      });
    } else {
      confirmSession();
    }
  };

  const confirmSession = async () => {
    try {
      setConfirming(true);
      const response = await parsingPreviewApi.confirmSession(sessionId!);
      
      if (response.success) {
        const { awards_created, classifications_created, rules_created } = response.data;
        
        Modal.success({
          title: '提交成功',
          content: (
            <div>
              <p>成功创建：</p>
              <ul>
                <li>Awards: {awards_created} 个</li>
                <li>Classifications: {classifications_created} 个</li>
                <li>Rules: {rules_created} 个</li>
              </ul>
            </div>
          ),
          onOk: () => navigate('/documents'),
        });
      }
    } catch (error) {
      console.error('确认会话失败:', error);
      message.error('提交失败，请重试');
    } finally {
      setConfirming(false);
    }
  };

  // 取消会话
  const handleCancelSession = () => {
    confirm({
      title: '取消确认',
      icon: <ExclamationCircleOutlined />,
      content: '确定要取消此次解析预览吗？所有数据将被丢弃。',
      okText: '确定取消',
      okType: 'danger',
      onOk: async () => {
        try {
          await parsingPreviewApi.cancelSession(sessionId!);
          message.success('已取消');
          navigate('/documents');
        } catch (error) {
          console.error('取消会话失败:', error);
          message.error('取消失败，请重试');
        }
      },
    });
  };

  useEffect(() => {
    loadSessionData();
  }, [sessionId]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <p style={{ marginTop: 16 }}>加载解析结果中...</p>
      </div>
    );
  }

  if (!session || !stats) {
    return (
      <Alert
        message="会话不存在或已过期"
        description="请重新上传文档进行解析"
        type="error"
        showIcon
        action={
          <Button onClick={() => navigate('/documents')}>返回文档管理</Button>
        }
      />
    );
  }

  const totalItems = stats.total.awards + stats.total.classifications + stats.total.rules;
  const confirmedItems = stats.byStatus.confirmed.awards + stats.byStatus.confirmed.classifications + stats.byStatus.confirmed.rules;
  const progressPercent = totalItems > 0 ? Math.round((confirmedItems / totalItems) * 100) : 0;
  
  // 计算平均置信度
  const overallAverageConfidence = totalItems > 0 
    ? ((stats.confidence.average.awards * stats.total.awards + 
        stats.confidence.average.classifications * stats.total.classifications + 
        stats.confidence.average.rules * stats.total.rules) / totalItems) * 100
    : 0;

  return (
    <div style={{ padding: '24px' }}>
      {/* 页面标题和统计 */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={24} align="middle">
          <Col span={12}>
            <h2 style={{ margin: 0 }}>PDF 解析预览</h2>
            <p style={{ margin: '8px 0 0 0', color: '#666' }}>
              文件: {session.filename}
            </p>
          </Col>
          <Col span={12} style={{ textAlign: 'right' }}>
            <Space size="large">
              <Statistic
                title="总项目数"
                value={totalItems}
                prefix={<SelectOutlined />}
              />
              <Statistic
                title="已确认"
                value={confirmedItems}
                prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              />
              <Statistic
                title="平均置信度"
                value={overallAverageConfidence}
                suffix="%"
                precision={1}
              />
            </Space>
          </Col>
        </Row>
        
        <Row style={{ marginTop: 16 }}>
          <Col span={24}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span>确认进度:</span>
              <Progress
                percent={progressPercent}
                style={{ flex: 1 }}
                strokeColor={{
                  '0%': '#108ee9',
                  '100%': '#87d068',
                }}
              />
              <span>{confirmedItems}/{totalItems}</span>
            </div>
          </Col>
        </Row>
      </Card>

      {/* 操作面板 */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Space>
              {/* TODO: 添加置信度筛选和批量操作组件 */}
              {/* <ConfidenceFilter
                value={confidenceFilter}
                onChange={setConfidenceFilter}
              />
              <BatchOperationPanel
                selectedItems={selectedItems}
                onBatchOperation={handleBatchOperation}
                activeTab={activeTab as 'awards' | 'classifications' | 'rules'}
              /> */}
            </Space>
          </Col>
          <Col>
            <Space>
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={handleConfirmSession}
                loading={confirming}
                disabled={confirmedItems === 0}
              >
                确认并提交 ({confirmedItems})
              </Button>
              <Button
                icon={<CloseCircleOutlined />}
                onClick={handleCancelSession}
              >
                取消
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 主要内容区域 */}
      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'awards',
              label: (
                <span>
                  Awards
                  <Tag color="blue" style={{ marginLeft: 8 }}>
                    {stats.total.awards}
                  </Tag>
                </span>
              ),
              children: (
                <AwardsPreviewTab
                  awards={awards}
                  selectedItems={selectedItems.awards}
                  onSelectionChange={(selected) => 
                    setSelectedItems(prev => ({ ...prev, awards: selected }))
                  }
                  onUpdateItem={(id, data) => handleUpdateItem('awards', id, data)}
                  confidenceFilter={confidenceFilter}
                  statusFilter={statusFilter}
                />
              ),
            },
            {
              key: 'classifications',
              label: (
                <span>
                  Classifications
                  <Tag color="green" style={{ marginLeft: 8 }}>
                    {stats.total.classifications}
                  </Tag>
                </span>
              ),
              children: (
                <ClassificationsPreviewTab
                  classifications={classifications}
                  selectedItems={selectedItems.classifications}
                  onSelectionChange={(selected) => 
                    setSelectedItems(prev => ({ ...prev, classifications: selected }))
                  }
                  onUpdateItem={(id, data) => handleUpdateItem('classifications', id, data)}
                  confidenceFilter={confidenceFilter}
                  statusFilter={statusFilter}
                />
              ),
            },
            {
              key: 'rules',
              label: (
                <span>
                  Rules
                  <Tag color="orange" style={{ marginLeft: 8 }}>
                    {stats.total.rules}
                  </Tag>
                </span>
              ),
              children: (
                <RulesPreviewTab
                  rules={rules}
                  selectedItems={selectedItems.rules}
                  onSelectionChange={(selected) => 
                    setSelectedItems(prev => ({ ...prev, rules: selected }))
                  }
                  onUpdateItem={(id, data) => handleUpdateItem('rules', id, data)}
                  confidenceFilter={confidenceFilter}
                  statusFilter={statusFilter}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default ParsingPreview;