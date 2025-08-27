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
  SelectOutlined,
  ExperimentOutlined
} from '@ant-design/icons';
import {
  ParsingSession,
  PendingAward,
  PendingClassification,
  PendingRule,
  SessionStats
} from '../../types';
import { EnhancedParsingPreviewService } from '../../services/enhancedApiService';
import { AwardsPreviewTab } from '../ParsingPreview/components/AwardsPreviewTab';
import { ClassificationsPreviewTab } from '../ParsingPreview/components/ClassificationsPreviewTab';
import { RulesPreviewTab } from '../ParsingPreview/components/RulesPreviewTab';

interface SelectedItems {
  awards: string[];
  classifications: string[];
  rules: string[];
}

const { confirm } = Modal;

export const EnhancedParsingPreview: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  
  const [session, setSession] = useState<ParsingSession | null>(null);
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [activeTab, setActiveTab] = useState('awards');
  const [confidenceFilter, setConfidenceFilter] = useState<[number, number]>([0, 100]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedItems, setSelectedItems] = useState<SelectedItems>({
    awards: [],
    classifications: [],
    rules: []
  });

  // 从session中提取数据
  const awards = session?.pendingItems?.awards || [];
  const classifications = session?.pendingItems?.classifications || [];
  const rules = session?.pendingItems?.rules || [];

  const loadSessionData = async () => {
    if (!sessionId) return;
    
    try {
      setLoading(true);
      const [sessionData, statsData] = await Promise.all([
        EnhancedParsingPreviewService.getParsingSession(sessionId),
      EnhancedParsingPreviewService.getSessionStats(sessionId)
      ]);
      
      setSession(sessionData);
      setStats(statsData);
    } catch (error) {
      console.error('加载会话数据失败:', error);
      message.error('加载数据失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateItem = async (
    type: 'awards' | 'classifications' | 'rules',
    id: string,
    data: Partial<PendingAward | PendingClassification | PendingRule>
  ) => {
    try {
      await EnhancedParsingPreviewService.updatePendingItem(sessionId!, type, id, data);
      message.success('更新成功');
      await loadSessionData(); // 重新加载数据
    } catch (error) {
      console.error('更新项目失败:', error);
      message.error('更新失败，请重试');
    }
  };

  const handleBatchOperation = async (
    operation: 'confirm' | 'reject' | 'reset',
    type: 'awards' | 'classifications' | 'rules',
    itemIds: string[]
  ) => {
    try {
      await EnhancedParsingPreviewService.batchOperation(sessionId!, {
        operation,
        type,
        itemIds
      });
      message.success(`批量${operation === 'confirm' ? '确认' : operation === 'reject' ? '拒绝' : '重置'}成功`);
      await loadSessionData();
      // 清空选中项
      setSelectedItems(prev => ({ ...prev, [type]: [] }));
    } catch (error) {
      console.error('批量操作失败:', error);
      message.error('批量操作失败，请重试');
    }
  };

  const confirmSession = async () => {
    try {
      setConfirming(true);
      await EnhancedParsingPreviewService.confirmParsingSession(sessionId!);
      message.success('解析结果已确认并保存');
      navigate('/documents');
    } catch (error) {
      console.error('确认会话失败:', error);
      message.error('确认失败，请重试');
    } finally {
      setConfirming(false);
    }
  };

  const handleConfirmSession = () => {
    const totalItems = stats?.total.awards + stats?.total.classifications + stats?.total.rules || 0;
    const confirmedItems = stats?.byStatus.confirmed.awards + stats?.byStatus.confirmed.classifications + stats?.byStatus.confirmed.rules || 0;
    
    confirm({
      title: '确认提交解析结果',
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <p>您即将提交 <strong>{confirmedItems}</strong> 个已确认的项目（共 {totalItems} 个）。</p>
          <p>未确认的项目将被忽略。确定要继续吗？</p>
        </div>
      ),
      okText: '确定提交',
      onOk: confirmSession,
    });
  };

  const handleCancelSession = () => {
    confirm({
      title: '取消解析预览',
      icon: <ExclamationCircleOutlined />,
      content: '确定要取消此次解析预览吗？所有数据将被丢弃。',
      okText: '确定取消',
      okType: 'danger',
      onOk: async () => {
        try {
          await EnhancedParsingPreviewService.cancelParsingSession(sessionId!);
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
        <p style={{ marginTop: 16 }}>加载增强版解析结果中...</p>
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
            <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ExperimentOutlined style={{ color: '#1890ff' }} />
              增强版 PDF 解析预览
            </h2>
            <p style={{ margin: '8px 0 0 0', color: '#666' }}>
              文件: {session.filename}
            </p>
            <Tag color="blue" style={{ marginTop: 4 }}>增强版解析引擎</Tag>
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

export default EnhancedParsingPreview;